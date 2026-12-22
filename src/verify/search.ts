/**
 * Shortest-proof search over the game's own move set, counting lines exactly as
 * par does (every line on the sheet: givens, claims, book pages, tests, recalls,
 * bundles, assumptions and rule lines).
 *
 * Moves: Test (generic: the true positive value; value tests from World 5: the
 * true A or ¬A), Recall (facts the campaign knows at the start of the level),
 * Bundle (∧ of known facts about one material, nested left) and book pages (every page of the level's Opus
 * volume, src/levels/volumes.ts: the player may add any of them), all
 * of which go on the outermost sheet (made inside a seal, they are inserted above
 * the outermost open seal), the rules on the level's recipe cards, Pelican (R), opening a
 * seal (an assumption line), and ending a seal (free; forall x lets any later
 * rule cite a closed seal).
 *
 * Search space: every line's formula lies in the candidate set C, which is the
 * subformula closure of the givens, claims, book pages and goal, plus ¬φ for
 * every φ in it and ⊥ when the level has a ¬/⊥ card (Putrefaction,
 * Multiplication, Calcination, Revivification), and ¬¬φ when the level has Rectification (DNE, Opus 8). Assumptions are restricted to
 * formulas that some closing rule could discharge into C: antecedents of → in C
 * (→I), φ for ¬φ in C (¬I), ¬φ for φ in C (IP), disjuncts of ∨ in C (∨E) and
 * the sides of ↔ in C (↔I). Free choices (∨I's other side, X's target) also
 * range over C.
 *
 * Algorithm: iterative deepening on the total line count, from (fixed lines + 1)
 * up to par - 1, DFS with a transposition table keyed on the scope-aware state
 * (each open frame's assumption, its formulas, its closed sub-seals, its last
 * line, and the tests used). Pruning is safe for proofs without unused lines,
 * and every proof can be trimmed to one (removing unused lines or unused seals
 * never breaks a proof or adds lines):
 *   - never re-derive a formula already accessible (except Pelican, which only
 *     moves a formula to the last line of a seal);
 *   - with d seals open, at least d more lines are needed (each useful seal is
 *     cited by a line in its parent), and at least 1 if the goal is not yet on
 *     the outermost sheet;
 *   - a seal is only opened if there is room for its assumption, one more line
 *     inside, and the lines needed to get back out;
 *   - with one line left, only moves that put the goal on the outermost sheet.
 *
 * Opus 11 (as the curriculum's parsearch.py): a red jar's instances on every term join C, Volatilisation melts an instance back into
 * its jar, and Fixation takes the next pouch hs1…hsK, keyed by ∃ step and bottle; the pouches in scope are part of the state.
 * K is what the model proof uses (at least 1; SearchOptions.pouches adds more), and no ∃ step is copied to get a second pouch.
 *
 * So OPTIMAL means: no proof with fewer lines exists whose formulas all lie in C.
 * See docs/curriculum-verification.md for what that does and does not cover.
 */
import { type Formula, HIDDEN_CAP, conjunctsOf, equals, isHidden, isQ, isVar, isWhiteStone, key, keyFor, lidOf, lidsOpen, pourBottle, show, subformulas, termsOf, WHITE_PRED, whiteLine } from '../core/formula';
import { boundVarsOf } from '../core/places';
import { fixable, hiddensOf } from '../core/pouches';
import { type Line, type RuleId, type Source, checkProof } from '../core/proof';
import { cardRules } from '../core/recipes';
import { type Family, factParts, isStone, truth } from '../core/world';
import type { LevelDef } from '../levels';
import type { Unlocks } from './validity';
import { premisePages } from '../levels/volumes';

// ---------------------------------------------------------------- interning
interface Node {
  f: Formula;
  kind: Formula['kind'];
  a: number; // left / arg, -1 if none
  b: number; // right, -1 if none
  /** Opus 9: a jar's instances in the search space, by term (stones of the level, White Stones ws1…, pouches hs1…) */
  inst?: [string, number][];
  /** Opus 9: the White Stones the formula mentions */
  ws: string[];
  /** Opus 11: the pouches it mentions, and (an ∃ node) what Fixation writes: bottle, pouch, instance */
  hs: string[];
  fix?: { v: string; h: string; id: number }[];
}

/**
 * Formulas are interned by key, or (order-free levels, from 4.7) by orderFreeKey: one node per
 * class of formulas that match, drawn as its first representative.
 */
class Universe {
  nodes: Node[] = [];
  ids = new Map<string, number>();
  pairIndex = new Map<string, number>(); // `${kind}:${a}:${b}` -> id
  constructor(readonly keyOf: (f: Formula) => string = key) {}
  id(f: Formula): number | undefined {
    return this.ids.get(this.keyOf(f));
  }
  add(f: Formula): number {
    const k = this.keyOf(f);
    const have = this.ids.get(k);
    if (have !== undefined) return have;
    const a = f.kind === 'not' ? this.add(f.arg) : f.kind === 'and' || f.kind === 'or' || f.kind === 'imp' || f.kind === 'iff' ? this.add(f.left) : -1;
    const b = f.kind === 'and' || f.kind === 'or' || f.kind === 'imp' || f.kind === 'iff' ? this.add(f.right) : -1;
    const id = this.nodes.length;
    this.nodes.push({ f, kind: f.kind, a, b, ws: [...termsOf(f)].filter(isWhiteStone), hs: hiddensOf(f) });
    this.ids.set(k, id);
    this.pairIndex.set(`${f.kind}:${a}:${b}`, id);
    return id;
  }
  find(kind: string, a: number, b = -1): number {
    return this.pairIndex.get(`${kind}:${a}:${b}`) ?? -1;
  }
}

const isWhiteLine = (f: Formula) => f.kind === 'atom' && f.pred === WHITE_PRED;

// ---------------------------------------------------------------- level setup
/** a premise-like move and the test supply it spends (a Test line: 1; a Bundle: one per part learned by Keep testing) */
type Premise = { id: number; source: Source; cost: number };

interface Setup {
  U: Universe;
  /** Opus 9: the stones a law may be poured onto (the level's own), and how many White Stones a proof may use */
  stones: string[];
  whites: number;
  /** Opus 11: how many pouches a proof may use */
  hiddens: number;
  /** Opus 9: for each White Stone, its line's node (the Alkahest seal's opener) */
  whiteNode: Map<string, number>;
  goal: number;
  bot: number; // -1 if ⊥ not in C
  fixed: number[];
  premiseMoves: Premise[]; // tests, recalls, bundles (any depth)
  bookMoves: number[]; // top level only
  oathMoves: { id: number; mask: string }[]; // top level only (Opus 7: Take the oath)
  assumptions: number[];
  rules: Set<RuleId>;
  supply: number;
}

const NEG_CARDS = ['annihilation', 'ashes', 'calcination', 'philosophersStone'] as const;
/** Opus 9: at most this many Alkahest seals (White Stones) in a searched proof */
const WHITES = 3;

/**
 * `book`: the pages the level may add (default: its whole Opus volume, src/levels/volumes.ts, so every page of the
 * volume is an optional premise; pass the level's own pages to search as before the Library).
 */
export function setupLevel(L: LevelDef, unlocks: Unlocks, book: readonly Formula[] = premisePages(L), extraPouches = 0): Setup {
  const U = new Universe(keyFor(L.orderFree));
  const negs = NEG_CARDS.some((c) => L.cards.includes(c));
  const base: Formula[] = [];
  // a two-way card offers both its ways (Rectification: ¬¬E and ¬¬I)
  const rules0 = new Set(L.cards.flatMap(cardRules));
  // Workbench v2: a wet-only level refuses every dry rule (the coin is frozen on its wet side)
  if (L.way === 'wet') for (const r of ['DNE', 'IP', 'LEM'] as const) rules0.delete(r);
  // Opus 9: laws are poured onto the level's own stones, and onto at most WHITES White Stones (one per Alkahest seal)
  const stones = [...new Set(L.materials as string[])];
  // A White Stone only helps to derive a law that is not on offer as a premise (a book line or a given costs one line,
  // an Alkahest seal at least three): one White Stone per bottle of each such law (∀x∀y… needs one per bottle), capped
  const premiseKeys = new Set([...L.givens, ...book].map(key));
  const bottles = (f: Formula): number => (f.kind === 'all' ? 1 + bottles(f.body) : 0);
  let needed = 0;
  // (only a closed law counts: the inner jar of ∀x∀y φ, with x free, is no law of its own)
  const closed = (g: Formula) => [...termsOf(g)].every((t) => !isVar(t) || boundVarsOf(g).has(t));
  for (const f of [...L.givens, ...book, L.goal]) for (const g of subformulas(f)) if (g.kind === 'all' && closed(g) && !premiseKeys.has(key(g))) needed += bottles(g);
  const whites = rules0.has('allI') ? Math.min(WHITES, needed) : 0;
  // Opus 11: pouches as many as the model proof uses, at least one (parsearch.py's caveat too)
  const hiddens = rules0.has('exE') ? Math.min(HIDDEN_CAP, Math.max(1, new Set(L.solution.flatMap((l) => hiddensOf(l.formula))).size) + extraPouches) : 0;
  const terms = [...stones, ...Array.from({ length: whites }, (_, i) => `ws${i + 1}`), ...Array.from({ length: hiddens }, (_, i) => `hs${i + 1}`)];
  // Opus 10 (orderless binding, after 10.2): a pour may take any bottle of a shared lid (at most 3 choices per jar)
  const pours = (g: Formula): [string, Formula][] =>
    !isQ(g)
      ? []
      : (g.kind === 'ex' ? fixable(g, L.orderFree) : lidsOpen('all', L.orderFree) ? lidOf(g)!.vars : [g.v]).flatMap((v) => terms.map((t): [string, Formula] => [t, pourBottle(g, v, t)!]));
  /** subformulas, with a jar's instances (on every term) in place of its open body */
  const subsQ = (f: Formula, acc: Formula[]): void => {
    for (const g of subformulas(f)) {
      if (isQ(g)) {
        if (termsOf(g).size && [...termsOf(g)].some(isVar)) continue; // an inner jar with an outer bottle in it: its instances come through the outer one
        if (!acc.some((h) => equals(h, g))) acc.push(g);
        for (const [, h] of pours(g)) subsQ(h, acc);
      } else if (termsOf(g).size === 0 || ![...termsOf(g)].some((t) => /^[xyzwv]$/.test(t))) {
        if (!acc.some((h) => equals(h, g))) acc.push(g);
      }
    }
  };
  // Opus 7: the testimonies waiting on speech cards (Take the oath) are premise-like moves too. Wet ink (claims,
  // Copy the words) never helps: a line citing it is wet, and par counts dry lines and needs a dry goal.
  const oaths = L.speech.filter((sp) => sp.testimony && !sp.given).map((sp) => ({ f: sp.testimony!, mask: sp.mask }));
  for (const f of [...L.givens, ...book, ...oaths.map((o) => o.f), L.goal]) subsQ(f, base);
  for (const f of base) U.add(f);
  // Workbench v2 (Sublimation from two alembics): each bond's two alembics are in reach, so →I can build them
  if (rules0.has('iffI'))
    for (const f of [...base]) if (f.kind === 'iff') for (const g of [{ kind: 'imp', left: f.left, right: f.right }, { kind: 'imp', left: f.right, right: f.left }] as Formula[]) if (!base.some((h) => equals(h, g))) (base.push(g), U.add(g));
  // Opus 9: each ∀ node knows its instances; each White Stone its opening line
  for (const n of U.nodes) {
    if (!isQ(n.f)) continue;
    const law = n.f;
    n.inst = [];
    for (const [t, h] of pours(law)) {
      const id = U.id(h);
      if (id !== undefined && !n.inst.some(([u, j]) => u === t && j === id)) n.inst.push([t, id]);
    }
    if (law.kind === 'ex')
      n.fix = fixable(law, L.orderFree).flatMap((v) =>
        terms.filter((t) => isHidden(t) && !n.hs.includes(t)).flatMap((h) => {
          const id = U.id(pourBottle(law, v, h)!);
          return id === undefined ? [] : [{ v, h, id }];
        }),
      );
  }
  const whiteNode = new Map<string, number>();
  for (let i = 1; i <= whites; i++) whiteNode.set(`ws${i}`, U.add(whiteLine(`ws${i}`)));
  if (negs) {
    for (const f of base) if (f.kind !== 'bot') U.add({ kind: 'not', arg: f });
    U.add({ kind: 'bot' });
  }
  const rules = rules0;
  // Opus 8 (Rectification, DNE): ¬¬φ for every φ in the closure, so the dry way's pattern (seal ¬φ … ⊥, Calcination,
  // Rectification) is in reach; ¬φ then becomes a seal candidate through ¬I (as parsearch.py's dry-way seals)
  if (rules.has('DNE')) for (const f of base) if (f.kind !== 'bot') U.add({ kind: 'not', arg: { kind: 'not', arg: f } });
  const inC = (f: Formula) => U.id(f) !== undefined;

  const premiseMoves: Premise[] = [];
  // tests: offered and unlocked families, on atoms in C (other atoms can never help)
  for (const node of [...U.nodes]) {
    const a = node.f;
    if (a.kind !== 'atom') continue;
    const p = factParts(a);
    if (!p || !isStone(p.material) || !L.tests.includes(p.family as Family) || !unlocks.tests.has(p.family)) continue;
    const t = truth(a);
    if (t) premiseMoves.push({ id: U.id(a)!, source: { kind: 'test', prop: p.family }, cost: 1 });
    else if (unlocks.value && inC({ kind: 'not', arg: a })) premiseMoves.push({ id: U.id({ kind: 'not', arg: a })!, source: { kind: 'test', prop: p.family }, cost: 1 });
  }
  // recalls: known facts in C
  for (const k of L.knownAtStart) {
    const id = U.id(k);
    if (id !== undefined) premiseMoves.push({ id, source: { kind: 'recall', prop: k.kind === 'not' ? (k.arg as { pred: string }).pred : (k as { pred: string }).pred }, cost: 0 });
  }
  // bundles: ∧-formulas in C, nested left, all parts known facts of one material
  if (unlocks.bundle) {
    for (const node of U.nodes) {
      if (node.kind !== 'and') continue;
      const parts: Formula[] = conjunctsOf(node.f);
      const mats = new Set(parts.map((p) => factParts(p.kind === 'not' ? p.arg : p)?.material));
      // each part must be known at the start of the level: as in the game, a fact tested in this attempt is
      // provisional (it goes in the codex only when the level is won), so Recall never offers it in the same attempt
      const known = (p: Formula) => L.knownAtStart.some((k) => equals(k, p));
      if (parts.length >= 2 && mats.size === 1 && !mats.has(undefined) && parts.every((p) => known(p)))
        premiseMoves.push({ id: U.id(node.f)!, source: { kind: 'recalls', props: parts.map((p) => (p.kind === 'not' ? p.arg : p).kind === 'atom' ? ((p.kind === 'not' ? p.arg : p) as { pred: string }).pred : '?') }, cost: parts.filter((p) => !known(p)).length });
    }
  }
  const bookMoves = book.map((b) => U.id(b)!);
  const oathMoves = oaths.map((o) => ({ id: U.id(o.f)!, mask: o.mask }));

  // assumptions that some rule could discharge into C
  const assumptions = new Set<number>();
  for (const node of U.nodes) {
    if (node.kind === 'imp' && rules.has('impI')) assumptions.add(node.a);
    if (node.kind === 'not' && rules.has('notI')) assumptions.add(node.a);
    if (node.kind === 'or' && rules.has('orE')) {
      assumptions.add(node.a);
      assumptions.add(node.b);
    }
    if (rules.has('IP') && node.kind !== 'bot') {
      const n = U.find('not', U.nodes.indexOf(node));
      if (n >= 0) assumptions.add(n);
    }
  }
  return {
    U,
    stones,
    whites,
    hiddens,
    whiteNode,
    goal: U.id(L.goal)!,
    bot: U.id({ kind: 'bot' }) ?? -1,
    fixed: L.givens.map((g) => U.id(g)!),
    premiseMoves,
    bookMoves,
    oathMoves,
    assumptions: [...assumptions],
    rules,
    supply: L.supply,
  };
}

// ---------------------------------------------------------------- search state
interface Pair {
  a: number;
  b: number;
  start: number;
  end: number;
  /** Opus 9: an Alkahest seal's White Stone (only Distillation closes it) */
  white?: string;
}
interface Frame {
  assume: number; // formula id, -1 for the outermost sheet
  have: Map<number, number>; // formula id -> line index
  pairs: Pair[];
  last: number;
  lastIdx: number;
  n: number; // lines in this frame
  idxs: number[]; // line indices in this frame
  /** Opus 9: the White Stone of an Alkahest seal */
  white?: string;
}

export type SearchOutcome =
  | { kind: 'optimal'; exhausted: number; nodes: number; ms: number }
  | { kind: 'shorter'; lines: Line[]; nodes: number; ms: number }
  | { kind: 'inconclusive'; exhausted: number; nodes: number; ms: number };

class Timeout extends Error {}
/** formula id, source, is a Pelican line, test supply spent */
type Move = [number, Source, boolean, number];
const MEMO_CAP = 4_000_000;

export interface SearchOptions {
  /** switch off the lower bounds and canonical-form restrictions (for cross-checking them in tests) */
  noPrune?: boolean;
  /** search up to this many lines instead of par - 1 (tests) */
  maxLines?: number;
  /** the book pages on offer (default: the level's whole Opus volume) */
  book?: readonly Formula[];
  /** Opus 11: pouches allowed beyond the model proof's */
  pouches?: number;
}

export function searchShortest(L: LevelDef, unlocks: Unlocks, budgetMs: number, now: () => number = () => Date.now(), opts: SearchOptions = {}): SearchOutcome {
  // a workbook (10.1) has no goal and no par: nothing to search
  if (L.workbook) return { kind: 'optimal', exhausted: 0, nodes: 0, ms: 0 };
  const P = !opts.noPrune;
  const limit = opts.maxLines ?? L.par - 1;
  const t0 = now();
  const S = setupLevel(L, unlocks, opts.book, opts.pouches);
  const U = S.U;
  const N = U.nodes;
  const OF = !!L.orderFree;
  // ∧I: the two lines a flask can be made from. Ordered: its left and right. Order-free: any split of
  // its facts into two non-empty groups that are both formulas of the search space.
  const andSplits: [number, number][][] = N.map((n) => {
    if (n.kind !== 'and') return [];
    if (!OF) return [[n.a, n.b]];
    const items = conjunctsOf(n.f).map(keyFor(L.orderFree));
    if (items.length > 10) return [[n.a, n.b]];
    const idOf = (ks: string[]) => U.ids.get(ks.length === 1 ? ks[0]! : `&[${[...ks].sort().join(';')}]`);
    const out: [number, number][] = [];
    for (let m = 1; m < (1 << items.length) - 1; m++) {
      const x = idOf(items.filter((_, i) => m & (1 << i)));
      const y = idOf(items.filter((_, i) => !(m & (1 << i))));
      if (x !== undefined && y !== undefined && !out.some(([p, q]) => p === x && q === y)) out.push([x, y]);
    }
    return out;
  });
  // ∧E: what Separation takes out. Ordered: either side. Order-free: any one of its facts.
  const andParts: number[][] = N.map((n) => {
    if (n.kind !== 'and') return [];
    if (!OF) return [n.a, n.b];
    return [...new Set(conjunctsOf(n.f).map((c) => U.id(c)!))];
  });
  const lines: Line[] = [];
  const frames: Frame[] = [{ assume: -1, have: new Map(), pairs: [], last: -1, lastIdx: -1, n: 0, idxs: [] }];
  const cites: number[] = [];
  const prefixIds: number[] = [];
  const lineIds: number[] = [];
  let supplyUsed = 0;
  let nodes = 0;
  const memo = new Map<string, number>();

  for (const id of S.fixed) {
    frames[0]!.have.set(id, lines.length);
    lines.push({ formula: N[id]!.f, depth: 0, source: { kind: 'premise' } });
    cites.push(0);
    lineIds.push(id);
  }
  const fixedCount = lines.length;

  // ---- lower bound on the lines still needed to get the goal on the outermost sheet
  const subs: Set<number>[] = N.map(() => new Set<number>());
  const closeSubs = (id: number): Set<number> => {
    const st = subs[id]!;
    if (st.size) return st;
    st.add(id);
    const n = N[id]!;
    if (n.a >= 0) for (const x of closeSubs(n.a)) st.add(x);
    if (n.b >= 0) for (const x of closeSubs(n.b)) st.add(x);
    // a law's instances are what Decantation can extract from it
    if (n.inst) for (const [, t] of n.inst) if (t !== id) for (const x of closeSubs(t)) st.add(x);
    return st;
  };
  N.forEach((_, i) => closeSubs(i));
  const R0 = S.rules;
  const hasOr = N.some((n) => n.kind === 'or');
  const anyRoute = Math.min(
    R0.has('X') && S.bot >= 0 ? 2 : Infinity,
    R0.has('IP') && S.bot >= 0 ? 3 : Infinity,
    // seal ¬A, ⊥, Calcination (¬¬A), Rectification (A)
    R0.has('DNE') && R0.has('notI') && S.bot >= 0 ? 4 : Infinity,
    R0.has('impI') && R0.has('impE') ? 4 : Infinity,
    R0.has('orE') && hasOr ? 5 : Infinity,
  );
  const lbGoal = (moves: Move[]): number => {
    // E: everything an elimination (or a premise move) could ever extract
    const E = new Set<number>();
    for (const f of frames) for (const id of f.have.keys()) for (const x of subs[id]!) E.add(x);
    for (const m of S.premiseMoves) if (supplyUsed + m.cost <= S.supply) for (const x of subs[m.id]!) E.add(x);
    for (const b of S.bookMoves) for (const x of subs[b]!) E.add(x);
    for (const o of S.oathMoves) for (const x of subs[o.id]!) E.add(x);
    // anything a single line move makes right now (rules on closed seals, X from an existing ⊥, …)
    for (const [id] of moves) E.add(id);
    const memoLb = new Map<number, number>();
    const lb = (id: number): number => {
      if (accessible(id) !== undefined) return 0;
      const c = memoLb.get(id);
      if (c !== undefined) return c;
      memoLb.set(id, 1); // cycles cannot lower the bound below 1
      const n = N[id]!;
      let v = E.has(id) ? 1 : anyRoute;
      if (n.kind === 'and' && R0.has('andI')) for (const [x, y] of andSplits[id]!) v = Math.min(v, 1 + Math.max(lb(x), lb(y)));
      if (n.kind === 'or' && R0.has('orI')) v = Math.min(v, 1 + Math.min(lb(n.a), lb(n.b)));
      if (n.kind === 'imp' && R0.has('impI')) v = Math.min(v, 3);
      if (n.kind === 'not' && R0.has('notI')) v = Math.min(v, 3);
      // ↔I from two alembics (Workbench v2): at least the longer of the two, and the bond's own line
      if (n.kind === 'iff' && R0.has('iffI')) {
        const f = U.find('imp', n.a, n.b);
        const g = U.find('imp', n.b, n.a);
        if (f >= 0 && g >= 0) v = Math.min(v, 1 + Math.max(lb(f), lb(g)));
      }
      if (n.kind === 'bot' && R0.has('notE')) v = Math.min(v, 1);
      // Opus 9: a law needs an Alkahest seal: the white stone (not counted), at least one line, and Distillation
      if (n.kind === 'all' && R0.has('allI') && S.whites > 0) v = Math.min(v, 2);
      // Opus 11: Volatilisation of an instance that is not there yet (one that is, is a move already)
      if (n.kind === 'ex' && R0.has('exI')) v = Math.min(v, 2);
      memoLb.set(id, v);
      return v;
    };
    return lb(S.goal);
  };

  const accessible = (id: number): number | undefined => {
    for (let i = frames.length - 1; i >= 0; i--) {
      const x = frames[i]!.have.get(id);
      if (x !== undefined) return x;
    }
    return undefined;
  };
  const top = () => frames[frames.length - 1]!;
  const depth = () => frames.length - 1;

  /** formula ids of lines that a minimal proof must still cite (not givens, not a seal's assumption or last line) */
  const uncited = (f: Frame, fi: number): number[] => {
    const out: number[] = [];
    for (const idx of f.idxs) {
      if (cites[idx]! > 0 || idx < fixedCount) continue;
      if (fi > 0 && (idx === f.idxs[0] || idx === f.lastIdx)) continue;
      out.push(lineIds[idx]!);
    }
    return out.sort((x, y) => x - y);
  };
  let totalUncited = 0;
  const stateKey = () => {
    totalUncited = 0;
    return (
      frames
        .map((f, fi) => {
          const u = uncited(f, fi);
          totalUncited += u.length;
          return `${f.assume}:${f.n >= 2 ? 1 : 0}:${f.assume < 0 ? -1 : f.last}:${[...f.have.keys()].sort((x, y) => x - y).join(',')}:${f.pairs.map((p) => `${p.a}>${p.b}`).sort().join(',')}:${u.join(',')}`;
        })
        .join('|') + `#${supplyUsed}#w${whitesUsed}#h${pouchesUsed}:${live.map((p) => `${p.home},${p.ex},${p.v},${p.h}`).join(';')}`
    );
  };

  /** add a line with formula id to the current frame; returns an undo function */
  const addLine = (id: number, source: Source, isR = false): (() => void) => {
    const fr = top();
    const idx = lines.length;
    lines.push({ formula: N[id]!.f, depth: depth(), source });
    cites.push(0);
    lineIds.push(id);
    const cited = source.kind === 'rule' ? source.lines : [];
    for (const c of cited) cites[c]!++;
    const prev = { last: fr.last, lastIdx: fr.lastIdx, had: fr.have.get(id) };
    if (!isR || !fr.have.has(id)) fr.have.set(id, idx);
    fr.last = id;
    fr.lastIdx = idx;
    fr.n++;
    fr.idxs.push(idx);
    return () => {
      lines.pop();
      cites.pop();
      lineIds.pop();
      for (const c of cited) cites[c]!--;
      fr.idxs.pop();
      fr.n--;
      fr.last = prev.last;
      fr.lastIdx = prev.lastIdx;
      if (prev.had === undefined) fr.have.delete(id);
      else fr.have.set(id, prev.had);
    };
  };

  const isPremiseLike = (src: Source, isAssumption: boolean) =>
    !isAssumption && (src.kind === 'test' || src.kind === 'recall' || src.kind === 'recalls' || src.kind === 'book' || src.kind === 'oath' || (src.kind === 'rule' && src.rule === 'R'));
  const rule = (r: RuleId, ls: number[], sps: [number, number][] = []): Source => ({ kind: 'rule', rule: r, lines: ls, subproofs: sps });

  /** all line-producing moves at the current state: [formula id, source, isR] */
  const orWith: number[][] = N.map(() => []);
  const andWith: [number, number][][] = N.map(() => []);
  N.forEach((n, id) => {
    if (n.kind === 'or') {
      orWith[n.a]!.push(id);
      if (n.b !== n.a) orWith[n.b]!.push(id);
    }
    for (const [x, y] of andSplits[id]!) andWith[x]!.push([y, id]);
  });
  // Opus 9: White Stone + instance → the laws Distillation can write
  const lawsOf = new Map<string, number[]>();
  N.forEach((n, id) => {
    if (n.kind === 'all' && n.inst) for (const [t, i] of n.inst) if (isWhiteStone(t) && !n.ws.includes(t)) lawsOf.set(`${t}|${i}`, [...(lawsOf.get(`${t}|${i}`) ?? []), id]);
  });
  const hasLaw = N.some((n) => n.kind === 'all');
  let whitesUsed = 0;
  // Opus 11: instance → the red jars it can melt into; the pouches whose ∃ step is still in reach; how many were ever found
  const meltsTo: number[][] = N.map(() => []);
  N.forEach((n, id) => {
    if (n.kind === 'ex') for (const [, i] of n.inst!) if (!meltsTo[i]!.includes(id)) meltsTo[i]!.push(id);
  });
  interface Live { home: number; ex: number; step: number; v: string; h: string; id: number }
  let live: Live[] = [];
  let pouchesUsed = 0;
  const inReach = (id: number, plus?: string) => N[id]!.hs.every((h) => h === plus || live.some((p) => p.h === h));
  const lineMoves = (): Move[] => {
    const out: Move[] = [];
    const acc: [number, number][] = [];
    for (const f of frames) for (const [id, idx] of f.have) acc.push([id, idx]);
    const pairs: Pair[] = frames.flatMap((f) => f.pairs);
    const R = S.rules;
    // Opus 9: a formula with a White Stone may stand only inside that stone's open seal
    const openWhite = new Set(frames.map((f) => f.white).filter((w): w is string => !!w));
    const push = (id: number, src: Source, cost = 0, pouch?: string) => {
      if (id >= 0 && inReach(id, pouch) && accessible(id) === undefined && !out.some((m) => m[0] === id) && N[id]!.ws.every((w) => openWhite.has(w)) && !isWhiteLine(N[id]!.f)) out.push([id, src, false, cost]);
    };
    for (const [x, xi] of acc) {
      const n = N[x]!;
      if (n.kind === 'and' && R.has('andE')) for (const c of andParts[x]!) push(c, rule('andE', [xi]));
      if (n.kind === 'imp' && R.has('impE')) {
        const ai = accessible(n.a);
        if (ai !== undefined) push(n.b, rule('impE', [xi, ai]));
      }
      if (n.kind === 'iff' && R.has('iffE')) {
        const ai = accessible(n.a);
        if (ai !== undefined) push(n.b, rule('iffE', [xi, ai]));
        const bi = accessible(n.b);
        if (bi !== undefined) push(n.a, rule('iffE', [xi, bi]));
      }
      if (n.kind === 'not' && R.has('notE') && S.bot >= 0) {
        const ai = accessible(n.a);
        if (ai !== undefined) push(S.bot, rule('notE', [ai, xi]));
      }
      if (n.kind === 'not' && R.has('DNE') && N[n.a]!.kind === 'not') push(N[n.a]!.a, rule('DNE', [xi]));
      // ¬¬I: put two jars over a step (when the double jar is in the search space)
      if (R.has('DNI')) {
        const nn = U.find('not', U.find('not', x));
        if (nn >= 0 && U.find('not', x) >= 0) push(nn, rule('DNI', [xi]));
      }
      // ↔I (Workbench v2): two opposite alembics give the bond
      if (n.kind === 'imp' && R.has('iffI')) {
        const back = accessible(U.find('imp', n.b, n.a));
        if (back !== undefined) push(U.find('iff', n.a, n.b), rule('iffI', [xi, back]));
      }
      if (n.kind === 'bot' && R.has('X')) for (let t = 0; t < N.length; t++) if (t !== x) push(t, rule('X', [xi]));
      if (R.has('orI')) for (const o of orWith[x]!) push(o, rule('orI', [xi]));
      if (R.has('andI'))
        for (const [y, id] of andWith[x]!) {
          const yi = accessible(y);
          if (yi !== undefined) push(id, rule('andI', [xi, yi]));
        }
      if (n.kind === 'or' && R.has('orE')) {
        for (const p of pairs)
          if (p.a === n.a && !p.white)
            for (const q of pairs) if (q.a === n.b && q.b === p.b && !q.white) push(p.b, rule('orE', [xi], [[p.start, p.end], [q.start, q.end]]));
      }
      // Opus 9: Decantation pours a law onto a stone of the level, or onto the White Stone of an open seal
      if (n.kind === 'all' && R.has('allE') && n.inst) for (const [t, id] of n.inst) if (!isWhiteStone(t) || openWhite.has(t)) push(id, rule('allE', [xi]));
      // Opus 11: Volatilisation; Fixation (its step is the outermost line that says so: the widest scope)
      if (R.has('exI')) for (const q of meltsTo[x]!) push(q, rule('exI', [xi]));
      if (n.kind === 'ex' && R.has('exE')) {
        const step = frames.find((f) => f.have.has(x))!.have.get(x)!;
        const src = (v: string): Source => ({ kind: 'rule', rule: 'exE', lines: [step], subproofs: [], bottle: v });
        for (const p of live) if (p.step === step) push(p.id, src(p.v));
        if (pouchesUsed < S.hiddens) {
          const h = `hs${pouchesUsed + 1}`;
          for (const q of n.fix!) if (q.h === h && !live.some((p) => p.step === step && p.v === q.v)) push(q.id, src(q.v), 0, h);
        }
      }
    }
    for (const p of pairs) {
      if (p.white) {
        // Opus 9: Distillation: the laws whose instance on this White Stone is the seal's last line
        if (R.has('allI')) for (const A of lawsOf.get(`${p.white}|${p.b}`) ?? []) push(A, rule('allI', [], [[p.start, p.end]]));
        continue;
      }
      if (R.has('impI')) push(U.find('imp', p.a, p.b), rule('impI', [], [[p.start, p.end]]));
      if (R.has('notI') && p.b === S.bot && S.bot >= 0) push(U.find('not', p.a), rule('notI', [], [[p.start, p.end]]));
      if (R.has('IP') && p.b === S.bot && S.bot >= 0 && N[p.a]!.kind === 'not') push(N[p.a]!.a, rule('IP', [], [[p.start, p.end]]));
    }
    // Rebis (LEM, Workbench v2): the single step A ∨ ¬A, from nothing, for each such dumbbell in the search space
    if (R.has('LEM')) for (let id = 0; id < N.length; id++) if (N[id]!.kind === 'or' && N[N[id]!.b]!.kind === 'not' && N[N[id]!.b]!.a === N[id]!.a) push(id, rule('LEM', []));
    // premise-like moves always land on the outermost sheet (a Test, Recall or book page made inside a seal is
    // inserted above the outermost open seal), so they can only be cited from there. Canonical form: they all
    // come first, in increasing order (moving them earlier never changes the line count or breaks a citation).
    const inPrefix = !P || (depth() === 0 && lines.length === fixedCount + prefixIds.length);
    const lastPrefix = P && prefixIds.length ? prefixIds[prefixIds.length - 1]! : -1;
    if (inPrefix && depth() === 0) {
      for (const m of S.premiseMoves) if (supplyUsed + m.cost <= S.supply && m.id > lastPrefix) push(m.id, m.source, m.cost);
      for (const b of S.bookMoves) if (b > lastPrefix) push(b, { kind: 'book', book: 'old book' });
      for (const o of S.oathMoves) if (o.id > lastPrefix) push(o.id, { kind: 'oath', mask: o.mask });
    }
    // Pelican: move an accessible formula to the last line of the current seal
    if (depth() > 0 && R.has('R')) {
      for (const [x, xi] of acc) if ((x !== top().last || top().n === 1) && !isWhiteLine(N[x]!.f) && !out.some((m) => m[0] === x && m[2])) out.push([x, rule('R', [xi]), true, 0]);
    }
    return out;
  };

  const dfs = (budget: number): boolean => {
    if (++nodes % 2048 === 0 && now() - t0 > budgetMs) throw new Timeout();
    const d = depth();
    if (d === 0 && frames[0]!.have.has(S.goal)) return true;
    if (budget < Math.max(1, d)) return false;
    const k = stateKey();
    // every uncited line must be cited later; a new line cites at most two lines and is itself
    // uncited unless it is the goal, so it lowers the count by at most one (the goal line by two)
    if (P && budget < totalUncited - 1) return false;
    const moves = lineMoves();
    if (P && d === 0 && budget < lbGoal(moves)) return false;
    const seen = memo.get(k);
    if (seen !== undefined && seen >= budget) return false;

    // 1. line moves
    // after a Pelican line inside a seal, the seal must close next (canonical form)
    const mustClose = P && d > 0 && isPremiseLike(lines[top().lastIdx]!.source, top().lastIdx === top().idxs[0]);
    for (const [id, src, isR, cost] of mustClose ? [] : moves) {
      if (budget === 1 && !(d === 0 && id === S.goal)) continue;
      const premise = isPremiseLike(src, false);
      supplyUsed += cost;
      const was = live;
      const found = pouchesUsed;
      if (src.kind === 'rule' && src.rule === 'exE' && !live.some((p) => p.step === src.lines[0] && p.v === src.bottle)) {
        const step = src.lines[0]!;
        pouchesUsed++;
        live = [...live, { home: frames.findIndex((f) => f.idxs.includes(step) || (f === frames[0] && step < fixedCount)), ex: lineIds[step]!, step, v: src.bottle!, h: `hs${pouchesUsed}`, id }];
      }
      const undo = addLine(id, src, isR);
      const prefix = d === 0 && premise;
      if (prefix) prefixIds.push(id);
      const ok = dfs(budget - 1);
      if (ok) return true;
      if (prefix) prefixIds.pop();
      undo();
      supplyUsed -= cost;
      live = was;
      pouchesUsed = found;
    }
    // 2. open a seal: room for the assumption, one line inside and the way back out
    if (!mustClose && budget >= 2 + (d + 1)) {
      for (const a of S.assumptions) {
        // Opus 9: a White Stone may be assumed of only inside its own Alkahest seal
        if (N[a]!.ws.length && !N[a]!.ws.every((w) => frames.some((f) => f.white === w))) continue;
        if (!inReach(a)) continue;
        const fr: Frame = { assume: a, have: new Map([[a, lines.length]]), pairs: [], last: a, lastIdx: lines.length, n: 1, idxs: [lines.length] };
        lines.push({ formula: N[a]!.f, depth: d + 1, source: { kind: 'assume' } });
        cites.push(0);
        lineIds.push(a);
        frames.push(fr);
        const ok = dfs(budget - 1);
        if (ok) return true;
        frames.pop();
        lines.pop();
        cites.pop();
        lineIds.pop();
      }
    }
    // 2b. Opus 9: open an Alkahest seal on a new White Stone (room for it, one line inside, Distillation)
    // (lead, 13 Dec: the white stone's line is not counted, so opening the seal costs no budget)
    if (!mustClose && S.rules.has('allI') && hasLaw && whitesUsed < S.whites && budget >= 1 + (d + 1)) {
      const ws = `ws${whitesUsed + 1}`;
      const a = S.whiteNode.get(ws)!;
      const fr: Frame = { assume: a, have: new Map([[a, lines.length]]), pairs: [], last: a, lastIdx: lines.length, n: 1, idxs: [lines.length], white: ws };
      lines.push({ formula: N[a]!.f, depth: d + 1, source: { kind: 'assume', white: ws } });
      cites.push(0);
      lineIds.push(a);
      frames.push(fr);
      whitesUsed++;
      const ok = dfs(budget);
      if (ok) return true;
      whitesUsed--;
      frames.pop();
      lines.pop();
      cites.pop();
      lineIds.pop();
    }
    // 3. end the current seal (free): its (assumption, last line) pair becomes citable
    if (d > 0 && top().n >= 2 && (!P || uncited(top(), d).length === 0)) {
      const fr = frames.pop()!;
      const start = fr.have.get(fr.assume)!;
      const startIdx = Math.min(start, ...[...fr.have.values()]);
      const parent = top();
      const pair: Pair = { a: fr.assume, b: fr.last, start: startIdx, end: fr.lastIdx, ...(fr.white ? { white: fr.white } : {}) };
      parent.pairs.push(pair);
      // Opus 11: the pouches of the seal's own ∃ steps go with it
      const was = live;
      live = live.filter((p) => p.home < d);
      const ok = dfs(budget);
      if (ok) return true;
      live = was;
      parent.pairs.pop();
      frames.push(fr);
    }
    if (memo.size >= MEMO_CAP) memo.clear(); // a cache only: clearing it never changes the answer
    memo.set(k, Math.max(seen ?? -1, budget));
    return false;
  };

  let exhausted = fixedCount; // no proof with ≤ exhausted lines (the fixed lines alone never prove the goal here)
  try {
    for (let max = fixedCount + 1; max <= limit; max++) {
      const found = dfs(max - lines.length);
      if (found) {
        // order-free: a ∧I line holds its two lines' facts in the order they were cited (lines keep the order written)
        const proof = lines.map((l) => {
          const src = l.source;
          if (!OF || src.kind !== 'rule' || src.rule !== 'andI') return l;
          return { ...l, formula: { kind: 'and' as const, left: lines[src.lines[0]!]!.formula, right: lines[src.lines[1]!]!.formula } };
        });
        const diags = checkProof(proof, { orderFree: L.orderFree, stones: L.materials });
        if (diags.length) throw new Error(`search produced an invalid proof for ${L.id}: ${diags.map((x) => x.message).join('; ')}`);
        return { kind: 'shorter', lines: proof, nodes, ms: now() - t0 };
      }
      exhausted = max;
    }
  } catch (e) {
    if (e instanceof Timeout) return { kind: 'inconclusive', exhausted, nodes, ms: now() - t0 };
    throw e;
  }
  return { kind: 'optimal', exhausted, nodes, ms: now() - t0 };
}

export function renderProof(lines: Line[]): string {
  return lines
    .map((l, i) => {
      const just =
        l.source.kind === 'rule'
          ? `${l.source.rule} ${[...l.source.lines.map((k) => k + 1), ...l.source.subproofs.map(([a, b]) => `${a + 1}–${b + 1}`)].join(', ')}`
          : l.source.kind === 'test'
            ? `Test: ${l.source.prop}`
            : l.source.kind === 'recall'
              ? `Recall: ${l.source.prop}`
              : l.source.kind === 'recalls'
                ? `Recalled facts: ${l.source.props.join(' · ')}`
              : l.source.kind === 'assume'
                ? 'AS'
                : l.source.kind === 'book'
                  ? 'old book'
                  : l.source.kind === 'oath'
                    ? `oath: ${l.source.mask}`
                    : 'given';
      return `${String(i + 1).padStart(2)}  ${'│ '.repeat(l.depth)}${show(l.formula)}   ;  ${just}`;
    })
    .join('\n');
}
