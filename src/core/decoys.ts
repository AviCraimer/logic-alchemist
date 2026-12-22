/**
 * The proposition picker's options (Hermetic Seal and Dissolution): the needed proposition plus
 * four decoys, in a seeded random order. Port of the designer's reference (WORLD4-DESIGN.md §2.5,
 * scripts/decoys.mts). Pure: no DOM.
 *
 * Determinism: seed = FNV-1a(`${levelId}|${attempt}|${use}|${anchor}`) fed to mulberry32. The store
 * computes the options once, when the picker opens, and keeps them in the session, so re-renders
 * and re-opening the same picker in the same attempt never reshuffle.
 */
import { type Formula, type Sameness, atomsOf, eqFor, equals, isHidden, isNoGoal, isQ, isVar, isWhiteStone, key, subformulas, subst, termsOf } from './formula';
import type { Proof } from './proof';
import { FAMILY_VALUES, type Family, UNARY, atomFromKey, factParts } from './world';

// ---------------------------------------------------------------- seeded randomness
/** FNV-1a 32-bit */
export function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return h >>> 0;
}

/** mulberry32, the same generator as art/svg.ts */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(xs: readonly T[], r: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

// ---------------------------------------------------------------- the spec
/**
 * seal: what a Hermetic Seal assumes; dissolve: Dissolution's free bulb; multiply: what Multiplication draws from ⊥;
 * bond: the bond Sublimation forges (Opus 6): every option is a twin alembic (↔)
 */
/** rebis: what a Rebis split (Opus 8) is made on: Retort I assumes it, Retort II its bell jar */
export type PickUse = 'seal' | 'dissolve' | 'multiply' | 'bond' | 'rebis';

export interface PickContext {
  use: PickUse;
  levelId: string;
  /** goes up on Restart and on opening the level again; kept in the session */
  attempt: number;
  /** dissolve: key of the bulb you have + '|' + side; seal: 'depth:d|seals:k' */
  anchor: string;
  /** the needed proposition, or null (then five decoys) */
  answer: Formula | null;
  goal: Formula;
  sheet: readonly Formula[];
  book: readonly Formula[];
  known: readonly Formula[];
  materials: readonly string[];
  /** families the player can name: tests unlocked so far, plus families in the goal, book or sheet */
  families: ReadonlySet<string>;
  /** ¬ and ⊥ are in play (World 5 on) */
  negation: boolean;
  /** dissolve: what is in the bulb you have */
  have?: Formula;
  /** order-free ∧ (from 4.7): a decoy that is the answer's flask in another order would be the answer too */
  orderFree?: Sameness;
  /** Opus 9: the White Stones whose Alkahest seal is open here (a law's instances on them are offered) */
  whites?: readonly string[];
  /** Opus 11: the pouches in scope here (offered like the White Stones; one out of scope never is) */
  hiddens?: readonly string[];
}

export const OPTION_COUNT = 5;

/**
 * Opus 9: the closed subformulas of f: a law ∀x φ gives itself and its instances φ(t) on the level's stones and the
 * White Stones in reach (never φ(x) with the bottle left open).
 */
function closedSubs(f: Formula, terms: readonly string[], acc: Formula[] = []): Formula[] {
  for (const g of subformulas(f)) {
    if (isQ(g)) for (const t of terms) closedSubs(subst(g.body, g.v, t), terms, acc);
    if (![...termsOf(g)].some(isVar)) acc.push(g);
  }
  return acc;
}

/** connective count */
const size = (f: Formula): number => subformulas(f).filter((s) => s.kind !== 'atom' && s.kind !== 'sign' && s.kind !== 'bot').length;
const stones = (f: Formula): Set<string> =>
  new Set(atomsOf(f).map((a) => (a.kind === 'sign' ? `sign:${a.key}` : a.kind === 'atom' ? (a.args[0] as string) : '⊥')));
const shareStone = (a: Formula, b: Formula) => {
  const sb = stones(b);
  return [...stones(a)].some((m) => sb.has(m));
};
const shapeOf = (f: Formula) => (f.kind === 'atom' || f.kind === 'sign' ? 'atom' : f.kind);

/** one fact changed: the same stone with another value of the family, or the same value on another stone in play */
function perturbAtom(a: Formula, ctx: PickContext): Formula[] {
  // Opus 7: another mask of the same session ("the Peacock speaks truly" for "the Lion speaks truly")
  if (a.kind === 'atom' && a.pred === 'hon') {
    const out: Formula[] = [];
    for (const f of [ctx.goal, ...ctx.sheet, ...ctx.book])
      for (const b of atomsOf(f)) if (b.kind === 'atom' && b.pred === 'hon' && b.args[0] === a.args[0] && b.args[1] !== a.args[1] && !out.some((o) => equals(o, b))) out.push(b);
    return out;
  }
  const p = factParts(a);
  if (!p) return [];
  const out: Formula[] = [];
  if (!UNARY.has(p.family)) for (const v of FAMILY_VALUES[p.family]) if (v !== p.value) out.push(atomFromKey(`${p.material}.${v}`));
  for (const m of ctx.materials) if (m !== p.material) out.push(atomFromKey(`${m}.${p.value}`));
  return out;
}

function replaceAtom(f: Formula, target: Formula, g: Formula): Formula {
  if (equals(f, target)) return g;
  switch (f.kind) {
    case 'not':
      return { kind: 'not', arg: replaceAtom(f.arg, target, g) };
    case 'and':
    case 'or':
    case 'imp':
    case 'iff':
      return { kind: f.kind, left: replaceAtom(f.left, target, g), right: replaceAtom(f.right, target, g) };
    default:
      return f;
  }
}

export interface PickResult {
  options: Formula[];
  /** the answer's slot, or -1 when there is no answer */
  answerIndex: number;
}

export function pickOptions(ctx: PickContext): PickResult {
  if (ctx.answer && atomsOf(ctx.answer).some(isNoGoal)) return pickOptions({ ...ctx, answer: null });
  const r = rng(hash(`${ctx.levelId}|${ctx.attempt}|${ctx.use}|${ctx.anchor}`));
  const A = ctx.answer;
  const seen: Formula[] = A ? [A] : [];
  const fits = (c: Formula, strictSize: boolean): boolean => {
    if (seen.some((s) => eqFor(ctx.orderFree)(s, c))) return false;
    if (c.kind === 'bot') return false;
    // the workbook (10.1) has no goal: its placeholder is no statement (it was once offered, and could not be drawn)
    if (atomsOf(c).some(isNoGoal)) return false;
    // Opus 9: never a bottle left open, and a White Stone only inside its own seal
    if ([...termsOf(c)].some((t) => isVar(t) || (isWhiteStone(t) && !(ctx.whites ?? []).includes(t)) || (isHidden(t) && !(ctx.hiddens ?? []).includes(t)))) return false;
    // Sublimation forges a bond: only twin alembics are offered
    if (ctx.use === 'bond' && c.kind !== 'iff') return false;
    if (!ctx.negation && subformulas(c).some((s) => s.kind === 'not' || s.kind === 'bot')) return false;
    for (const a of atomsOf(c)) {
      if (a.kind !== 'atom') continue;
      const p = factParts(a);
      if (!p || !ctx.families.has(p.family)) return false;
    }
    if (strictSize && A && Math.abs(size(c) - size(A)) > 1) return false;
    // dissolve: nothing that already holds the bulb you have (the goal itself, a bigger dumbbell)
    if (ctx.use === 'dissolve' && ctx.have && subformulas(c).slice(1).some((s) => equals(s, ctx.have!))) return false;
    return true;
  };
  const tiers: Formula[][] = [];
  /** perturbation group: at most 2 decoys from one (e.g. not four "Emerald is <another colour>") */
  const group = new Map<string, string>();
  if (A) {
    const t1: Formula[] = [];
    if (A.kind === 'and' || A.kind === 'or' || A.kind === 'imp' || A.kind === 'iff') t1.push({ kind: A.kind, left: A.right, right: A.left });
    if (A.kind !== 'atom' && A.kind !== 'sign') t1.push(...closedSubs(A, [...ctx.materials, ...(ctx.whites ?? []), ...(ctx.hiddens ?? [])]).slice(1));
    if (ctx.negation) t1.push(A.kind === 'not' ? A.arg : { kind: 'not', arg: A });
    // a bond: the same bond with one side under the bell jar (or out of it)
    if (ctx.use === 'bond' && A.kind === 'iff' && ctx.negation)
      for (const side of ['left', 'right'] as const) {
        const x = A[side];
        const y: Formula = x.kind === 'not' ? x.arg : { kind: 'not', arg: x };
        t1.push(side === 'left' ? { kind: 'iff', left: y, right: A.right } : { kind: 'iff', left: A.left, right: y });
      }
    for (const at of atomsOf(A))
      for (const g of perturbAtom(at, ctx)) {
        const c = replaceAtom(A, at, g);
        group.set(key(c), `${key(at)}>${factParts(g)?.material === factParts(at)?.material ? 'value' : 'stone'}`);
        t1.push(c);
      }
    tiers.push(t1);
  }
  const t2: Formula[] = [];
  for (const f of [ctx.goal, ...ctx.book, ...ctx.sheet]) t2.push(...closedSubs(f, [...ctx.materials, ...(ctx.whites ?? []), ...(ctx.hiddens ?? [])]));
  if (ctx.have) t2.push(ctx.have);
  tiers.push(t2);
  const t3: Formula[] = [...ctx.known];
  for (const m of ctx.materials)
    for (const fam of ctx.families) for (const v of FAMILY_VALUES[fam as Family] ?? []) t3.push(atomFromKey(`${m}.${v}`));
  tiers.push(t3);

  const pool: Formula[] = [];
  const shuffled = tiers.map((t) => shuffle(t, r));
  for (const t of shuffled) for (const c of t) if (fits(c, true)) (seen.push(c), pool.push(c));
  // too few within ±1 of the answer's size: relax the size rule rather than show fewer than five
  if (pool.length < OPTION_COUNT - (A ? 1 : 0)) for (const t of shuffled) for (const c of t) if (fits(c, false)) (seen.push(c), pool.push(c));

  const decoys: Formula[] = [];
  const want = (pred: (c: Formula) => boolean, n: number) => {
    for (const c of pool) {
      if (decoys.length >= OPTION_COUNT - 1 || decoys.filter(pred).length >= n) break;
      const g = group.get(key(c));
      const full = g !== undefined && decoys.filter((d) => group.get(key(d)) === g).length >= 2;
      if (!decoys.includes(c) && !full && pred(c)) decoys.push(c);
    }
  };
  if (A) {
    want((c) => shapeOf(c) === shapeOf(A), 2);
    want((c) => shareStone(c, A), 2);
  }
  want(() => true, OPTION_COUNT - 1);
  // the group quota can leave a gap in a tiny pool: fill it from what is left
  for (const c of pool) if (decoys.length < OPTION_COUNT - 1 && !decoys.includes(c)) decoys.push(c);
  const all = A ? [A, ...decoys.slice(0, OPTION_COUNT - 1)] : pool.slice(0, OPTION_COUNT);
  const options = shuffle(all, r);
  return { options, answerIndex: A ? options.findIndex((o) => equals(o, A)) : -1 };
}

// ---------------------------------------------------------------- the needed proposition
/** model AS lines that start a Twin Retort or a mirror seal (the game writes those itself, with the pair) */
function retortStarts(model: Proof): Set<number> {
  const out = new Set<number>();
  for (const l of model) if (l.source.kind === 'rule' && (l.source.rule === 'orE' || l.source.rule === 'iffI')) for (const [a] of l.source.subproofs) out.add(a);
  return out;
}

/**
 * Sublimation: the bond to forge. The model's first ↔I line at this depth that is not on the sheet yet;
 * else the goal (if it is a bond), else the first bond inside the goal.
 */
export function bondAnswer(model: Proof, sheet: Proof, depth: number, goal: Formula, eq: (a: Formula, b: Formula) => boolean = equals): Formula | null {
  for (const l of model) {
    if (l.source.kind !== 'rule' || l.source.rule !== 'iffI' || l.depth !== depth) continue;
    if (!sheet.some((m) => m.depth === l.depth && eq(m.formula, l.formula))) return l.formula;
  }
  for (const l of model) if (l.source.kind === 'rule' && l.source.rule === 'iffI') return l.formula;
  return subformulas(goal).find((s) => s.kind === 'iff') ?? null;
}

/**
 * Hermetic Seal: the first assumption of the model solution, at the depth the new seal would have,
 * that is not on the sheet yet (as an assumption at that depth). Otherwise the left side of an → (or
 * the inside of a ¬) in the goal.
 */
export function sealAnswer(model: Proof, sheet: Proof, depth: number, goal: Formula, eq: (a: Formula, b: Formula) => boolean = equals): Formula | null {
  const twins = retortStarts(model);
  for (let i = 0; i < model.length; i++) {
    const l = model[i]!;
    // (an Alkahest seal's white stone is opened by the Alkahest, never chosen in the picker)
    if (l.source.kind !== 'assume' || l.source.white || twins.has(i) || l.depth !== depth + 1) continue;
    const onSheet = sheet.some((m) => m.source.kind === 'assume' && m.depth === l.depth && eq(m.formula, l.formula));
    if (!onSheet) return l.formula;
  }
  for (const s of subformulas(goal)) {
    // (never a part with a bottle left open: Opus 9's laws)
    if ([...termsOf(s)].some(isVar)) continue;
    if (s.kind === 'imp') return s.left;
    if (s.kind === 'not') return s.arg;
  }
  return null;
}

/**
 * Dissolution: what goes in the other bulb. The model's ∨I line made from the bulb you have (on the
 * side you kept, if there is one); else an ∨ in the goal, book or sheet that holds it, and its other side.
 * `side`: where your free choice goes ('left' or 'right').
 */
export function dissolveAnswer(model: Proof, have: Formula, side: 'left' | 'right', places: readonly Formula[], eq: (a: Formula, b: Formula) => boolean = equals): Formula | null {
  const other = (f: Formula): Formula | null => {
    if (f.kind !== 'or') return null;
    if (side === 'right' && eq(f.left, have)) return f.right;
    if (side === 'left' && eq(f.right, have)) return f.left;
    return null;
  };
  const anySide = (f: Formula): Formula | null => (f.kind !== 'or' ? null : eq(f.left, have) ? f.right : eq(f.right, have) ? f.left : null);
  const orI = model.filter((l) => l.source.kind === 'rule' && l.source.rule === 'orI' && eq(model[l.source.lines[0]!]!.formula, have));
  for (const l of orI) {
    const o = other(l.formula);
    if (o) return o;
  }
  for (const l of orI) {
    const o = anySide(l.formula);
    if (o) return o;
  }
  for (const p of places)
    for (const s of subformulas(p)) {
      const o = other(s);
      if (o) return o;
    }
  for (const p of places)
    for (const s of subformulas(p)) {
      const o = anySide(s);
      if (o) return o;
    }
  return null;
}

/**
 * Multiplication: what to draw from the Caput Mortuum. The model's first X line at this depth whose result
 * is not on the sheet yet; else the goal (or, for a goal alembic, its right flask, as in 5.3).
 */
export function multiplyAnswer(model: Proof, sheet: Proof, depth: number, goal: Formula, eq: (a: Formula, b: Formula) => boolean = equals): Formula | null {
  for (const l of model) {
    if (l.source.kind !== 'rule' || l.source.rule !== 'X' || l.depth !== depth) continue;
    if (!sheet.some((m) => m.depth === l.depth && eq(m.formula, l.formula))) return l.formula;
  }
  for (const l of model) if (l.source.kind === 'rule' && l.source.rule === 'X') return l.formula;
  return goal.kind === 'imp' ? goal.right : goal;
}

/** bond anchor: like a seal's (the mirror opens two seals at the cursor) */
/**
 * Rebis (Opus 8): what to split on. A plain fact the book's first recipe or dumbbell turns on (its left side, or the
 * fact inside its bell jar); else, for a goal that is a dumbbell of recipes, the right side of its first recipe;
 * else the goal's first fact. A guess at a useful split, never a spoiler of a route: any split is allowed.
 */
export function rebisAnswer(book: readonly Formula[], goal: Formula): Formula | null {
  const plain = (f: Formula): Formula => (f.kind === 'not' ? plain(f.arg) : f);
  for (const b of book) {
    const x = b.kind === 'not' ? b.arg : b;
    if (x.kind === 'imp' || x.kind === 'or' || x.kind === 'and') {
      const l = plain(x.left);
      if (l.kind === 'atom' || l.kind === 'sign') return l;
    }
  }
  if (goal.kind === 'or' && goal.left.kind === 'imp') return plain(goal.left.right);
  return atomsOf(goal)[0] ?? null;
}
export const rebisAnchor = (sheet: Proof, depth: number) => `rebis|${sealAnchor(sheet, depth)}`;

export const bondAnchor = (sheet: Proof, depth: number) => `bond|${sealAnchor(sheet, depth)}`;

/** seal anchor: the depth of the new seal and how many seals the sheet has opened so far */
export function sealAnchor(sheet: Proof, depth: number): string {
  const opened = sheet.filter((l) => l.source.kind === 'assume').length;
  return `depth:${depth}|seals:${opened}`;
}

export const dissolveAnchor = (have: Formula, side: 'left' | 'right') => `${key(have)}|${side}`;
