/**
 * Formula AST for Logic Alchemist.
 *
 * Atoms are quantifier-free facts about materials, e.g. colour(citrine, yellow)
 * or shine(citrine). `sign` atoms are the alchemical-symbol unknowns found in old
 * books: opaque propositions that the UI may later reveal. `bot` is ⊥ (the
 * caput mortuum, "dead head").
 *
 * This module is pure: no DOM, no React.
 */

export type BinaryKind = 'and' | 'or' | 'imp' | 'iff';

export type Formula =
  | { readonly kind: 'atom'; readonly pred: string; readonly args: readonly string[] }
  | { readonly kind: 'sign'; readonly key: string }
  | { readonly kind: 'bot' }
  | { readonly kind: 'not'; readonly arg: Formula }
  | { readonly kind: BinaryKind; readonly left: Formula; readonly right: Formula };

export type Atom = Extract<Formula, { kind: 'atom' }>;

// ---------------------------------------------------------------- constructors
export const atom = (pred: string, ...args: string[]): Formula => ({ kind: 'atom', pred, args });
export const sign = (key: string): Formula => ({ kind: 'sign', key });
export const bot: Formula = { kind: 'bot' };
export const not = (arg: Formula): Formula => ({ kind: 'not', arg });
export const and = (left: Formula, right: Formula): Formula => ({ kind: 'and', left, right });
export const or = (left: Formula, right: Formula): Formula => ({ kind: 'or', left, right });
export const imp = (left: Formula, right: Formula): Formula => ({ kind: 'imp', left, right });
export const iff = (left: Formula, right: Formula): Formula => ({ kind: 'iff', left, right });

export const isBinary = (f: Formula): f is Extract<Formula, { kind: BinaryKind }> =>
  f.kind === 'and' || f.kind === 'or' || f.kind === 'imp' || f.kind === 'iff';

// ---------------------------------------------------------------- equality & keys
export function equals(a: Formula, b: Formula): boolean {
  if (a === b) return true;
  switch (a.kind) {
    case 'atom':
      return (
        b.kind === 'atom' &&
        a.pred === b.pred &&
        a.args.length === b.args.length &&
        a.args.every((x, i) => x === b.args[i])
      );
    case 'sign':
      return b.kind === 'sign' && a.key === b.key;
    case 'bot':
      return b.kind === 'bot';
    case 'not':
      return b.kind === 'not' && equals(a.arg, b.arg);
    default:
      return b.kind === a.kind && isBinary(b) && equals(a.left, b.left) && equals(a.right, b.right);
  }
}

// ---------------------------------------------------------------- order-free ∧ (from level 4.7)
/**
 * Every conjunct of an ∧ tree, in reading order, through any grouping:
 * (A ∧ B) ∧ C, A ∧ (B ∧ C) → [A, B, C]. Only ∧ is opened; anything else → [f].
 */
export function conjunctsOf(f: Formula): Formula[] {
  return f.kind === 'and' ? [...conjunctsOf(f.left), ...conjunctsOf(f.right)] : [f];
}

/**
 * A key that is equal exactly when two formulas match under order-free ∧: every ∧ tree is the
 * multiset of its conjuncts (any order, any grouping, at every depth); ∨, →, ↔ keep their order;
 * nothing is merged (A ∧ A does not match A). Same as the designer's reference in art/w4Nary.ts.
 */
export function orderFreeKey(f: Formula): string {
  switch (f.kind) {
    case 'atom':
      return `${f.pred}(${f.args.join(',')})`;
    case 'sign':
      return `@${f.key}`;
    case 'bot':
      return '#';
    case 'not':
      return `~${orderFreeKey(f.arg)}`;
    case 'and':
      return `&[${conjunctsOf(f).map(orderFreeKey).sort().join(';')}]`;
    default:
      return `${f.kind}(${orderFreeKey(f.left)},${orderFreeKey(f.right)})`;
  }
}

export const orderFreeEquals = (a: Formula, b: Formula): boolean => a === b || orderFreeKey(a) === orderFreeKey(b);

/** formula equality for a level: strict (up to 4.6, and replays of those levels) or order-free ∧ (from 4.7) */
export type Eq = (a: Formula, b: Formula) => boolean;
export const eqFor = (orderFree: boolean | undefined): Eq => (orderFree ? orderFreeEquals : equals);

/** key matching eqFor: key() or orderFreeKey() */
export const keyFor = (orderFree: boolean | undefined): ((f: Formula) => string) => (orderFree ? orderFreeKey : key);

/**
 * Under order-free ∧: the conjuncts of `part` are a non-empty proper sub-multiset of the conjuncts of
 * `whole` (an ∧). Separation's results (and the checker's ∧E) under order-free.
 */
export function isConjunctPart(part: Formula, whole: Formula): boolean {
  if (whole.kind !== 'and') return false;
  const big = conjunctsOf(whole).map(orderFreeKey);
  const small = conjunctsOf(part).map(orderFreeKey);
  if (small.length >= big.length) return false;
  for (const k of small) {
    const i = big.indexOf(k);
    if (i < 0) return false;
    big.splice(i, 1);
  }
  return true;
}

/** Canonical ASCII string; equal formulas have equal keys. Also re-parseable. */
export function key(f: Formula): string {
  return show(f, { ascii: true });
}

// ---------------------------------------------------------------- printing
const PREC: Record<Formula['kind'], number> = {
  iff: 1,
  imp: 2,
  or: 3,
  and: 4,
  not: 5,
  atom: 6,
  sign: 6,
  bot: 6,
};
const SYM: Record<BinaryKind, { uni: string; ascii: string }> = {
  and: { uni: '∧', ascii: '&' },
  or: { uni: '∨', ascii: '|' },
  imp: { uni: '→', ascii: '->' },
  iff: { uni: '↔', ascii: '<->' },
};

export interface ShowOpts {
  ascii?: boolean;
}

/**
 * Prints with minimal, unambiguous brackets. Binary connectives are printed
 * fully bracketed when nested in another binary of the same kind, so that
 * readers never have to know associativity conventions.
 */
export function show(f: Formula, opts: ShowOpts = {}): string {
  const ascii = opts.ascii ?? false;
  const go = (g: Formula, parentPrec: number): string => {
    let s: string;
    switch (g.kind) {
      case 'atom':
        s = g.args.length ? `${g.pred}(${g.args.join(', ')})` : g.pred;
        return s;
      case 'sign':
        return `@${g.key}`;
      case 'bot':
        return ascii ? '#' : '⊥';
      case 'not':
        return (ascii ? '~' : '¬') + go(g.arg, PREC.not);
      default: {
        const p = PREC[g.kind];
        const sym = ascii ? SYM[g.kind].ascii : SYM[g.kind].uni;
        // children of a binary are bracketed whenever they are binary themselves
        s = `${go(g.left, p + 1)} ${sym} ${go(g.right, p + 1)}`;
        return parentPrec > 0 ? `(${s})` : s;
      }
    }
  };
  return go(f, 0);
}

// ---------------------------------------------------------------- structure helpers
export function subformulas(f: Formula, acc: Formula[] = []): Formula[] {
  if (!acc.some((g) => equals(g, f))) acc.push(f);
  if (f.kind === 'not') subformulas(f.arg, acc);
  else if (isBinary(f)) {
    subformulas(f.left, acc);
    subformulas(f.right, acc);
  }
  return acc;
}

export function atomsOf(f: Formula, acc: Formula[] = []): Formula[] {
  if (f.kind === 'atom' || f.kind === 'sign') {
    if (!acc.some((g) => equals(g, f))) acc.push(f);
  } else if (f.kind === 'not') atomsOf(f.arg, acc);
  else if (isBinary(f)) {
    atomsOf(f.left, acc);
    atomsOf(f.right, acc);
  }
  return acc;
}

export function depth(f: Formula): number {
  if (f.kind === 'not') return 1 + depth(f.arg);
  if (isBinary(f)) return 1 + Math.max(depth(f.left), depth(f.right));
  return 0;
}

/** Truth-functional evaluation; `val` gives the value of each atom/sign by key. */
export function evaluate(f: Formula, val: (atomKey: string) => boolean): boolean {
  switch (f.kind) {
    case 'atom':
    case 'sign':
      return val(key(f));
    case 'bot':
      return false;
    case 'not':
      return !evaluate(f.arg, val);
    case 'and':
      return evaluate(f.left, val) && evaluate(f.right, val);
    case 'or':
      return evaluate(f.left, val) || evaluate(f.right, val);
    case 'imp':
      return !evaluate(f.left, val) || evaluate(f.right, val);
    case 'iff':
      return evaluate(f.left, val) === evaluate(f.right, val);
  }
}

/** Classical semantic entailment by truth table (small formulas only). */
export function entails(premises: readonly Formula[], conclusion: Formula): boolean {
  const atoms: Formula[] = [];
  for (const p of premises) atomsOf(p, atoms);
  atomsOf(conclusion, atoms);
  const keys = atoms.map(key);
  if (keys.length > 16) throw new Error('entails: too many atoms');
  for (let mask = 0; mask < 1 << keys.length; mask++) {
    const val = (k: string) => ((mask >> keys.indexOf(k)) & 1) === 1;
    if (premises.every((p) => evaluate(p, val)) && !evaluate(conclusion, val)) return false;
  }
  return true;
}
