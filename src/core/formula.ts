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
  | { readonly kind: BinaryKind; readonly left: Formula; readonly right: Formula }
  /**
   * Opus 9: ∀v body, the white tincture under its apothecary jar. `v` is a bottle (a variable: x y z w v); in `body`
   * the bottle stands where a stone stands in a fact. Formulas on a sheet are closed: a free bottle never appears.
   */
  | { readonly kind: 'all'; readonly v: string; readonly body: Formula }
  /** Opus 11: ∃v body, the red tincture under its footed jar ("some stone"). The same bottles as ∀. */
  | { readonly kind: 'ex'; readonly v: string; readonly body: Formula };

/** a jar of either tincture: ∀ (white) or ∃ (red) */
export type Jar = Extract<Formula, { kind: 'all' | 'ex' }>;
export const isQ = (f: Formula): f is Jar => f.kind === 'all' || f.kind === 'ex';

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
export const all = (v: string, body: Formula): Formula => ({ kind: 'all', v, body });
export const ex = (v: string, body: Formula): Formula => ({ kind: 'ex', v, body });

// ---------------------------------------------------------------- terms (Opus 9)
/** the bottles (bound variables), in the order of the designer's shapes: x diamond, y globe, z prism, w pyramid, v hexagon */
export const VARS = ['x', 'y', 'z', 'w', 'v'] as const;
export const isVar = (t: string): boolean => (VARS as readonly string[]).includes(t);
/** a White Stone (the arbitrary stone of an Alkahest seal): ws1, ws2, … (new to the sheet when its seal opens) */
export const isWhiteStone = (t: string): boolean => /^ws[0-9]+$/.test(t);
/** at most this many White Stones on one sheet: one per bottle shape (x y z w v), lead 13 Dec */
export const WHITE_CAP = 5;
export const WHITE_CAP_TEXT = 'Five white stones are all in use in this proof, one for each bottle shape. Undo one to create another.';
/**
 * A Hidden Stone (Opus 11, ∃E): the pouch that Fixation gives one bottle of one ∃ step. hs1, hs2, … in the order found,
 * shown Ⅰ, Ⅱ, … Its rule (scope, one pouch per step and bottle) is core/pouches.ts.
 */
export const isHidden = (t: string): boolean => /^hs[0-9]+$/.test(t);
export const hiddenNo = (t: string): number => Number(t.slice(2)) || 1;
/** at most this many different pouches in one proof (lead) */
export const HIDDEN_CAP = 10;
export const HIDDEN_CAP_TEXT = 'All ten velvet pouches are in use in this proof.';
/** the predicate of an Alkahest seal's opening line: white(wsN) ("the White Stone") */
export const WHITE_PRED = 'white';
/**
 * Opus 10.1 Tome Tinkering: a level with NO goal (a workbook). Its LevelDef.goal is this sentinel, which no proof can
 * reach (no card or page makes a sign of that name), and isSolved() never holds for it: the session ends by Close the
 * workbook instead. Test with isNoGoal(), never by printing it.
 */
export const NO_GOAL: Formula = { kind: 'sign', key: '__no_goal__' };
export const isNoGoal = (f: Formula): boolean => f === NO_GOAL || (f.kind === 'sign' && f.key === NO_GOAL.key);
export const whiteLine = (ws: string): Formula => ({ kind: 'atom', pred: WHITE_PRED, args: [ws] });
/** the stone-places of an atom (signs, honesty and the white-stone line aside): one-place facts and scratches */
export function atomTerms(f: Formula): readonly string[] {
  if (f.kind !== 'atom' || f.pred === 'hon') return [];
  if (f.pred === 'scratches' || f.pred === WHITE_PRED) return f.args;
  return f.args.slice(0, 1);
}
const mapAtomTerms = (f: Extract<Formula, { kind: 'atom' }>, fn: (t: string) => string): Formula => {
  if (f.pred === 'hon') return f;
  if (f.pred === 'scratches' || f.pred === WHITE_PRED) return { ...f, args: f.args.map(fn) };
  return f.args.length ? { ...f, args: [fn(f.args[0]!), ...f.args.slice(1)] } : f;
};
/** the terms occurring free in f (stones, White Stones, free bottles) */
export function termsOf(f: Formula, acc: Set<string> = new Set()): Set<string> {
  switch (f.kind) {
    case 'atom':
      for (const t of atomTerms(f)) acc.add(t);
      return acc;
    case 'sign':
    case 'bot':
      return acc;
    case 'not':
      return termsOf(f.arg, acc);
    case 'all':
    case 'ex': {
      const inner = termsOf(f.body);
      inner.delete(f.v);
      for (const t of inner) acc.add(t);
      return acc;
    }
    default:
      termsOf(f.left, acc);
      return termsOf(f.right, acc);
  }
}
/**
 * Replace the free occurrences of term `old` by `nu`. A bottle bound again inside stops it (no capture can happen:
 * stones and White Stones are never bottles).
 */
export function subst(f: Formula, old: string, nu: string): Formula {
  switch (f.kind) {
    case 'atom':
      return mapAtomTerms(f, (t) => (t === old ? nu : t));
    case 'sign':
    case 'bot':
      return f;
    case 'not':
      return { kind: 'not', arg: subst(f.arg, old, nu) };
    case 'all':
    case 'ex':
      return f.v === old ? f : { kind: f.kind, v: f.v, body: subst(f.body, old, nu) };
    default:
      return { kind: f.kind, left: subst(f.left, old, nu), right: subst(f.right, old, nu) };
  }
}
/**
 * Decantation's match: the term t with body[t/v] = target (under `eq`), or undefined. A body without the bottle
 * (a vacuous jar) matches with any term: then '' is returned and the caller may pour any stone.
 */
export function instanceTerm(body: Formula, v: string, target: Formula, eq: (a: Formula, b: Formula) => boolean = equals): string | undefined {
  const t = firstMatch(body, v, target);
  if (t === null) return eq(body, target) ? '' : undefined;
  // a bottle is never poured onto another bottle (that would capture it: ∀x∀y R(x,y) does not give ∀y R(y,y))
  if (t === undefined || isVar(t)) return undefined;
  return eq(subst(body, v, t), target) ? t : undefined;
}
/** where the bottle v first stands in body, the term in the same place of target (null: v does not occur; undefined: shapes differ) */
function firstMatch(body: Formula, v: string, target: Formula): string | null | undefined {
  if (body.kind === 'atom') {
    if (target.kind !== 'atom' || target.pred !== body.pred || target.args.length !== body.args.length) return termsOf(body).has(v) ? undefined : null;
    const bt = atomTerms(body);
    const tt = atomTerms(target);
    for (let i = 0; i < bt.length; i++) if (bt[i] === v) return tt[i];
    return null;
  }
  if (body.kind === 'sign' || body.kind === 'bot') return null;
  if (body.kind === 'not') return target.kind === 'not' ? firstMatch(body.arg, v, target.arg) : termsOf(body).has(v) ? undefined : null;
  if (isQ(body)) {
    if (body.v === v) return null;
    return isQ(target) && target.kind === body.kind ? firstMatch(body.body, v, subst(target.body, target.v, body.v)) : termsOf(body).has(v) ? undefined : null;
  }
  if (target.kind !== body.kind || !isBinary(target)) return termsOf(body).has(v) ? undefined : null;
  const l = firstMatch(body.left, v, target.left);
  if (l !== null) return l;
  return firstMatch(body.right, v, target.right);
}
/** bound bottles renamed by nesting depth (x for the outermost jar, then y, z …): the α-canonical form, for keys */
export function canonical(f: Formula, d = 0): Formula {
  switch (f.kind) {
    case 'atom':
    case 'sign':
    case 'bot':
      return f;
    case 'not':
      return { kind: 'not', arg: canonical(f.arg, d) };
    case 'all':
    case 'ex': {
      const nv = d < VARS.length ? VARS[d]! : `v${d}`;
      // rename through a fresh placeholder, canonicalise the body first (its jars take the deeper names), then
      // name this bottle: nothing inside binds nv any more, so nothing is captured
      const tmp = `_q${d}`;
      return { kind: f.kind, v: nv, body: subst(canonical(subst(f.body, f.v, tmp), d + 1), tmp, nv) };
    }
    default:
      return { kind: f.kind, left: canonical(f.left, d), right: canonical(f.right, d) };
  }
}
export const isQuantified = (f: Formula): boolean => isQ(f) || (f.kind === 'not' ? isQuantified(f.arg) : isBinary(f) ? isQuantified(f.left) || isQuantified(f.right) : false);

export const isBinary = (f: Formula): f is Extract<Formula, { kind: BinaryKind }> =>
  f.kind === 'and' || f.kind === 'or' || f.kind === 'imp' || f.kind === 'iff';

// ---------------------------------------------------------------- equality & keys
export function equals(a: Formula, b: Formula): boolean {
  if (a === b) return true;
  switch (a.kind) {
    case 'all':
    case 'ex':
      // α-equivalence: the bottle's shape does not matter, only what it binds
      if (b.kind !== a.kind) return false;
      if (a.v === b.v) return equals(a.body, b.body);
      return equals(subst(a.body, a.v, `_a${depthOfQ(a)}`), subst(b.body, b.v, `_a${depthOfQ(a)}`));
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

const depthOfQ = (f: Formula): number => (isQ(f) ? 1 + depthOfQ(f.body) : f.kind === 'not' ? depthOfQ(f.arg) : isBinary(f) ? Math.max(depthOfQ(f.left), depthOfQ(f.right)) : 0);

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
const JAR_KEY = { all: 'A', ex: 'E' } as const;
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
    case 'all':
    case 'ex': {
      const c = canonical(f) as Jar;
      return `${JAR_KEY[c.kind]}${c.v}(${orderFreeKeyC(c.body, 1)})`;
    }
    case 'and':
      return `&[${conjunctsOf(f).map(orderFreeKey).sort().join(';')}]`;
    default:
      return `${f.kind}(${orderFreeKey(f.left)},${orderFreeKey(f.right)})`;
  }
}

/** orderFreeKey of a body already canonical from depth d (its jars are renamed by depth, so keys stay α-invariant) */
function orderFreeKeyC(f: Formula, d: number): string {
  switch (f.kind) {
    case 'atom':
    case 'sign':
    case 'bot':
      return orderFreeKey(f);
    case 'not':
      return `~${orderFreeKeyC(f.arg, d)}`;
    case 'all':
    case 'ex':
      return `${JAR_KEY[f.kind]}${f.v}(${orderFreeKeyC(f.body, d + 1)})`;
    case 'and':
      return `&[${conjunctsOf(f).map((g) => orderFreeKeyC(g, d)).sort().join(';')}]`;
    default:
      return `${f.kind}(${orderFreeKeyC(f.left, d)},${orderFreeKeyC(f.right, d)})`;
  }
}

export const orderFreeEquals = (a: Formula, b: Formula): boolean => a === b || orderFreeKey(a) === orderFreeKey(b);

// ---------------------------------------------------------------- orderless binding (Opus 10, after 10.2)
/**
 * A level's sameness: strict (up to 4.6), order-free ∧ (true, from 4.7), or order-free ∧ AND orderless binding
 * ('bind', after 10.2's exchange law: PREDICATE-PROPOSAL §11). Every truthy value includes order-free ∧.
 * 'bind' opens white lids only: two red jars keep their order until 11.9 is won ('bind2', EXPORT-FORMAT E3).
 */
export type Sameness = boolean | 'bind' | 'bind2';
/** do the bottles of a lid of this tincture count as a set? (white from 10.2, red from 11.9) */
export const lidsOpen = (kind: 'all' | 'ex', s: Sameness | undefined): boolean => s === 'bind2' || (s === 'bind' && kind === 'all');
/** at most this many bottles on one lid (one jar): LIDS-DESIGN */
export const LID_MAX = 3;

/**
 * The lid of a jar: the block of jars directly inside one another (∀x∀y φ, no connective between them), outermost
 * first, and the body under the innermost. With orderless binding the block is ONE jar carrying several bottles.
 * Jars of one tincture only: a red and a white jar never share a lid.
 */
export function lidOf(f: Formula): { kind: 'all' | 'ex'; vars: string[]; body: Formula } | null {
  if (!isQ(f)) return null;
  const vars: string[] = [];
  let g: Formula = f;
  while (isQ(g) && g.kind === f.kind) {
    vars.push(g.v);
    g = g.body;
  }
  return { kind: f.kind, vars, body: g };
}

/** the same law with bottle v moved to the outside of its lid (∀x∀y φ, y → ∀y∀x φ): sound under orderless binding */
export function rotateLid(f: Formula, v: string): Formula {
  const lid = lidOf(f);
  if (!lid || !lid.vars.includes(v)) return f;
  const rest = lid.vars.filter((x) => x !== v);
  return [v, ...rest].reduceRight<Formula>((body, x) => ({ kind: lid.kind, v: x, body }), lid.body);
}

/** Decantation from a shared lid (and Fixation from a red one): bottle v poured onto term t; the other bottles stay on the lid (§11.4) */
export function pourBottle(f: Formula, v: string, t: string): Formula | null {
  const r = rotateLid(f, v);
  return isQ(r) && r.v === v ? subst(r.body, v, t) : null;
}

const perms = <T>(xs: readonly T[]): T[][] => (xs.length <= 1 ? [[...xs]] : xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p])));

/**
 * The sameness key with orderless binding (§11.3): order-free ∧, bound bottles renamed by depth, and every lid's
 * bottles taken as a SET (the body is keyed under every order of its block, at most 3! = 6, and the least key wins).
 * ∀x∀y φ, ∀y∀x φ and ∀x,y φ share one key; a role swap that is only a renaming does too. Red lids (∃) are sets only with
 * `red` (from 11.9); before, their order counts. White and red have their own letters, so they never share a key.
 */
export function bindKey(f: Formula, red = false): string {
  const bk = (g: Formula, d: number): string => {
    switch (g.kind) {
      case 'atom':
      case 'sign':
      case 'bot':
        return orderFreeKey(g);
      case 'not':
        return `~${bk(g.arg, d)}`;
      case 'and':
        return `&[${conjunctsOf(g).map((h) => bk(h, d)).sort().join(';')}]`;
      case 'all':
      case 'ex': {
        const lid = lidOf(g)!;
        let best: string | null = null;
        for (const order of g.kind === 'all' || red ? perms(lid.vars) : [lid.vars]) {
          let body = lid.body;
          order.forEach((v, i) => (body = subst(body, v, `_b${d + i}`)));
          const k = bk(body, d + order.length);
          if (best === null || k < best) best = k;
        }
        return `${JAR_KEY[g.kind]}${lid.vars.length}(${best})`;
      }
      default:
        return `${g.kind}(${bk(g.left, d)},${bk(g.right, d)})`;
    }
  };
  return bk(f, 0);
}
export const bindEquals = (a: Formula, b: Formula): boolean => a === b || bindKey(a) === bindKey(b);
const bindKey2 = (f: Formula): string => bindKey(f, true);
const bindEquals2 = (a: Formula, b: Formula): boolean => a === b || bindKey2(a) === bindKey2(b);

/** formula equality for a level: strict (up to 4.6, and replays of those levels), order-free ∧ (from 4.7), or also orderless binding (after 10.2) */
export type Eq = (a: Formula, b: Formula) => boolean;
export const eqFor = (orderFree: Sameness | undefined): Eq => (orderFree === 'bind2' ? bindEquals2 : orderFree === 'bind' ? bindEquals : orderFree ? orderFreeEquals : equals);

/** key matching eqFor: key(), orderFreeKey() or bindKey() */
export const keyFor = (orderFree: Sameness | undefined): ((f: Formula) => string) => (orderFree === 'bind2' ? bindKey2 : orderFree === 'bind' ? (f) => bindKey(f) : orderFree ? orderFreeKey : key);

/**
 * Under order-free ∧: the conjuncts of `part` are a non-empty proper sub-multiset of the conjuncts of
 * `whole` (an ∧). Separation's results (and the checker's ∧E) under order-free.
 */
export function isConjunctPart(part: Formula, whole: Formula, k: (f: Formula) => string = orderFreeKey): boolean {
  if (whole.kind !== 'and') return false;
  const big = conjunctsOf(whole).map(k);
  const small = conjunctsOf(part).map(k);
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
  return show(isQuantified(f) ? canonical(f) : f, { ascii: true });
}

// ---------------------------------------------------------------- printing
const PREC: Record<Formula['kind'], number> = {
  iff: 1,
  imp: 2,
  or: 3,
  and: 4,
  not: 5,
  all: 5,
  ex: 5,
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
      case 'ex':
        return `${ascii ? 'exists ' : '∃'}${g.v} ${go(g.body, PREC.ex + 1)}`;
      case 'all':
        return `${ascii ? 'forall ' : '∀'}${g.v} ${go(g.body, PREC.all + 1)}`;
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
  else if (isQ(f)) subformulas(f.body, acc);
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
  else if (isQ(f)) atomsOf(f.body, acc);
  else if (isBinary(f)) {
    atomsOf(f.left, acc);
    atomsOf(f.right, acc);
  }
  return acc;
}

export function depth(f: Formula): number {
  if (f.kind === 'not') return 1 + depth(f.arg);
  if (isQ(f)) return 1 + depth(f.body);
  if (isBinary(f)) return 1 + Math.max(depth(f.left), depth(f.right));
  return 0;
}

/** Truth-functional evaluation; `val` gives the value of each atom/sign by key. */
export function evaluate(f: Formula, val: (atomKey: string) => boolean): boolean {
  switch (f.kind) {
    case 'atom':
    case 'sign':
    case 'all':
    case 'ex':
      // a jar is a letter of its own for truth tables (its truth over the stones is world.truthQ's business)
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
