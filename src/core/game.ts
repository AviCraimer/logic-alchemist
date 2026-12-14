/**
 * Game state for one level: the proof sheet plus the cursor depth, the test
 * supply and the locked prefix. Every function here is pure; the UI store keeps
 * a history of these states for undo/redo.
 */
import { type Formula, type Sameness, WHITE_CAP, WHITE_PRED, conjunctsOf, eqFor, equals, isNoGoal, isWhiteStone, termsOf, whiteLine } from './formula';
import { type Cursor, type Line, type Proof, type Source, checkProof, dryLineCount, endCursor, structure, subproofEnd, wetLines } from './proof';
import { honestyOf } from './world';
import { type Binding, type Choice, fire } from './recipes';

/**
 * Twin Retorts (∨E) still open: two sibling seals, each starting with one side of the ∨ line.
 * New lines go into the active retort (at its end), so a line can be inserted into Retort I
 * while Retort II is already on the sheet. Indices are kept up to date as lines are inserted.
 */
export interface TwinPair {
  /** the ∨ line (−1 for a mirror pair, which has no source line) */
  readonly or: number;
  /** each retort's starting (assumption) line */
  readonly starts: readonly [number, number];
  /** the retort new lines go into */
  readonly active: 0 | 1;
  /** the retort whose last line changed last (the balance dips toward it when the seals differ) */
  readonly changed: 1 | 2;
  /**
   * Sublimation (↔I, Opus 6): this pair is a MIRROR pair, not Twin Retorts. The bond A ↔ B it forges:
   * seal forth (starts[0]) assumes A and must reach B; seal back (starts[1]) assumes B and must reach A.
   * Mirror pairs live in the same list as Twin Retorts (outermost first), so the cursor, the active seal,
   * insertion and nesting work the same for both.
   */
  readonly bond?: Formula;
  /**
   * 7.5 (Reverse Factoring): one retort is a seal already closed on the sheet, reused ("one closed seal serves two
   * Twin Retorts"). Its start is outside the pair's new retort; only the other retort is open, and it is always active.
   */
  readonly reused?: 0 | 1;
  /**
   * Rebis (LEM, an Opus 8 Grimoire shortcut): this pair is a SPLIT on A, not Twin Retorts on a dumbbell line (`or`
   * is −1). Retort I assumes A, Retort II assumes ¬A; closing them works exactly like Twin Retorts but writes LEM.
   */
  readonly split?: Formula;
}

/** a Rebis split (Opus 8), as opposed to Twin Retorts on a dumbbell line */
export const isSplit = (p: TwinPair): p is TwinPair & { split: Formula } => !!p.split;

/** a mirror pair (Sublimation), as opposed to Twin Retorts */
export type Bond = { readonly kind: 'iff'; readonly left: Formula; readonly right: Formula };
export const isMirror = (p: TwinPair): p is TwinPair & { bond: Bond } => p.bond?.kind === 'iff';

export interface GameState {
  readonly lines: Proof;
  /** depth at which the next line goes (number of open seals in use) */
  readonly depth: number;
  /** tests used from the level's supply */
  readonly supplyUsed: number;
  /** lines that cannot be undone (givens, scaffolded seal) */
  readonly locked: number;
  /** index of the line added last (not always the last line: facts go above open seals) */
  readonly lastAdded?: number;
  /** open Twin Retorts, outermost first */
  readonly pairs?: readonly TwinPair[];
  /** order-free ∧ (levels from 4.7): matching, the goal and the checker ignore the order and grouping of facts in a flask */
  readonly orderFree?: Sameness;
  /** Opus 9: the bench's stones (Decantation pours onto these, or a White Stone in reach) */
  readonly stones?: readonly string[];
}

export interface LevelSetup {
  givens: readonly Formula[];
  scaffoldAssume?: Formula | null;
  orderFree?: Sameness;
  /** Opus 7 (7.3): wet ink the scribe has already written, above the givens */
  claims?: readonly { formula: Formula; mask: string }[];
  /** the bench's stones (Opus 9: Decantation) */
  stones?: readonly string[];
}

export function initialState(setup: LevelSetup): GameState {
  const lines: Line[] = [
    ...(setup.claims ?? []).map((c): Line => ({ formula: c.formula, depth: 0, source: { kind: 'claim', mask: c.mask } })),
    ...setup.givens.map((formula): Line => ({ formula, depth: 0, source: { kind: 'premise' } })),
  ];
  let depth = 0;
  if (setup.scaffoldAssume) {
    // Opus 9 (9.1): the scaffold is an Alkahest seal, opened on the white stone
    const f = setup.scaffoldAssume;
    const white = f.kind === 'atom' && f.pred === WHITE_PRED ? f.args[0] : undefined;
    lines.push({ formula: f, depth: 1, source: white ? { kind: 'assume', white } : { kind: 'assume' } });
    depth = 1;
  }
  return { lines, depth, supplyUsed: 0, locked: lines.length, ...(setup.orderFree ? { orderFree: setup.orderFree } : {}), ...(setup.stones ? { stones: setup.stones } : {}) };
}

export type MoveResult = { ok: true; state: GameState } | { ok: false; reason: string };

// ---------------------------------------------------------------- the cursor (where the next line goes)
/** the lines of retort r of a pair: its starting line … its last line */
export function retortRange(lines: Proof, p: TwinPair, r: 0 | 1, st = structure(lines)): [number, number] {
  const start = p.starts[r];
  return [start, subproofEnd(st, start)];
}

/**
 * Where the next line goes. With no Twin Retorts open: the end of the sheet, `depth` seals deep.
 * Otherwise: the end of the active retort (descending into an open pair inside it), inside every
 * seal still open there.
 */
export function cursor(s: GameState): Cursor {
  const st = structure(s.lines);
  if (!s.pairs?.length) return endCursor(s.lines, s.depth, st);
  let region: [number, number] | null = null;
  for (const p of s.pairs) {
    const start = p.starts[p.active];
    if (region && !(region[0] < start && start <= region[1])) continue; // a pair in a retort that is not active
    region = [start, subproofEnd(st, start)];
  }
  const end = region![1];
  return { at: end + 1, scope: st.enclosing[end]! };
}

/** the retort (pair index and side) whose lines contain line k, innermost pair first; null if none */
export function retortOf(s: GameState, k: number): { pair: number; side: 0 | 1 } | null {
  const ps = s.pairs ?? [];
  const st = structure(s.lines);
  for (let i = ps.length - 1; i >= 0; i--) {
    for (const side of [0, 1] as const) {
      const [a, b] = retortRange(s.lines, ps[i]!, side, st);
      if (a <= k && k <= b) return { pair: i, side };
    }
  }
  return null;
}

/** make the retorts around line k active (outer pairs too), so the cursor goes where line k is */
export function activateFor(s: GameState, k: number): GameState {
  if (!s.pairs?.length) return s;
  const st = structure(s.lines);
  let changed = false;
  const pairs = s.pairs.map((p) => {
    for (const side of [0, 1] as const) {
      if (p.reused === side) continue;
      const [a, b] = retortRange(s.lines, p, side, st);
      if (a <= k && k <= b && p.active !== side) {
        changed = true;
        return { ...p, active: side };
      }
    }
    return p;
  });
  if (!changed) return s;
  return withDepth({ ...s, pairs });
}

/** make retort `side` of open pair `i` active */
export function setActive(s: GameState, i: number, side: 0 | 1): GameState {
  const p = s.pairs?.[i];
  if (!p || p.active === side || p.reused === side) return s;
  const pairs = s.pairs!.map((q, j) => (j === i ? { ...q, active: side } : q));
  return withDepth({ ...s, pairs });
}

/** keep `depth` (the open seals at the cursor) in step with the cursor */
const withDepth = (s: GameState): GameState => (s.pairs?.length ? { ...s, depth: cursor(s).scope.length } : s);

/** shift every citation of a line at or after `at` by one (a line was inserted at `at`) */
function shiftSource(src: Source, at: number): Source {
  if (src.kind !== 'rule') return src;
  const f = (k: number) => (k >= at ? k + 1 : k);
  return { ...src, lines: src.lines.map(f), subproofs: src.subproofs.map(([a, b]) => [f(a), f(b)] as const) };
}

/**
 * Insert a line at index `at` (the lines from `at` on move down one; citations, open pairs and the
 * locked prefix follow). Open retorts around the new line become active, and the retort it went
 * into is the one changed last.
 */
export function insertLine(s: GameState, line: Line, at: number): GameState {
  const f = (k: number) => (k >= at ? k + 1 : k);
  const lines = [...s.lines.slice(0, at), line, ...s.lines.slice(at).map((l) => ({ ...l, source: shiftSource(l.source, at) }))];
  // the cursor follows a line written at the end; a fact inserted above leaves it where it was
  let next: GameState = { ...s, lines, locked: at < s.locked ? s.locked + 1 : s.locked, lastAdded: at, depth: at === s.lines.length ? line.depth : s.depth };
  if (s.pairs?.length) {
    const st = structure(lines);
    const pairs = s.pairs.map((p) => {
      const q: TwinPair = { ...p, or: p.or < 0 ? p.or : f(p.or), starts: [f(p.starts[0]), f(p.starts[1])] };
      for (const side of [0, 1] as const) {
        if (q.reused === side) continue;
        const [a, b] = retortRange(lines, q, side, st);
        if (a <= at && at <= b) return { ...q, active: side, changed: side === 0 ? 1 : 2 } as TwinPair;
      }
      return q;
    });
    next = withDepth({ ...next, pairs });
  }
  return next;
}

/** write a line at the cursor */
const append = (s: GameState, line: Line): GameState => insertLine(s, line, cursor(s).at);

/**
 * A fact from the bench (Test, Recall, book page) always goes on the outermost
 * sheet. With no seal open it is appended; inside a seal it is inserted just above
 * the outermost open seal (above both retorts, if that is a retort), so it stays
 * usable everywhere. Citations are renumbered.
 */
export function placeFact(s: GameState, formula: Formula, source: Source): GameState {
  const cur = cursor(s);
  if (cur.scope.length === 0) return append(s, { formula, depth: 0, source });
  let at = cur.scope[0]!;
  const pair = s.pairs?.find((p) => p.starts.includes(at));
  if (pair) at = pair.starts[0];
  return insertLine(s, { formula, depth: 0, source }, at);
}

/**
 * Running a test costs one from the supply (whether or not its result becomes a line).
 * Adding the result as a line is a separate, free step (`addTestLine`).
 */
export function addTestLine(s: GameState, fact: Formula, family: string, value = false): GameState {
  return placeFact(s, fact, { kind: 'test', prop: family, ...(value ? { value: true } : {}) });
}

/** Run a test: costs one from the supply. */
export function spendTest(s: GameState, supply: number): MoveResult {
  if (s.supplyUsed >= supply) return { ok: false, reason: 'No tests left in this level’s supply.' };
  return { ok: true, state: { ...s, supplyUsed: s.supplyUsed + 1 } };
}

export function addRecall(s: GameState, fact: Formula, family: string): GameState {
  return placeFact(s, fact, { kind: 'recall', prop: family });
}

/** Recall several known facts about one stone at once: one ∧ line, the facts left to right in the order given. */
export function addRecalls(s: GameState, facts: readonly Formula[], families: readonly string[]): GameState {
  if (facts.length < 2) throw new Error('addRecalls: at least two facts');
  const f = facts.slice(1).reduce<Formula>((acc, g) => ({ kind: 'and', left: acc, right: g }), facts[0]!);
  return placeFact(s, f, { kind: 'recalls', props: [...families] });
}

/** A book premise: always on the outermost sheet (above any open seal). */
export function addBook(s: GameState, f: Formula, book: string): MoveResult {
  if (s.lines.some((l) => l.source.kind === 'book' && equals(l.formula, f)))
    return { ok: false, reason: 'That page is already in the proof.' };
  return { ok: true, state: placeFact(s, f, { kind: 'book', book }) };
}

/** Opus 9 (M4): a page of the player's tome, on the outermost sheet like a book page (once per page) */
export function addTome(s: GameState, f: Formula, page: string, dry = false): MoveResult {
  if (s.lines.some((l) => l.source.kind === 'tome' && l.source.page === page)) return { ok: false, reason: 'That page is already in the proof.' };
  return { ok: true, state: placeFact(s, f, { kind: 'tome', page, ...(dry ? { dry: true } : {}) }) };
}

/**
 * Take the oath (Opus 7): a mask's testimony "X speaks truly ↔ words" goes on the outer sheet, dry, like a book
 * page. Once per mask.
 */
export function addOath(s: GameState, f: Formula, mask: string): MoveResult {
  if (s.lines.some((l) => l.source.kind === 'oath' && l.source.mask === mask)) return { ok: false, reason: 'That oath is already in your proof.' };
  return { ok: true, state: placeFact(s, f, { kind: 'oath', mask }) };
}

/**
 * Copy the words (Opus 7): the mask's words alone, in wet ink, at the cursor (it may go inside an open seal).
 * A scratchpad: wet ink never counts, never enters the codex and never reaches the goal.
 */
export function addClaim(s: GameState, f: Formula, mask: string): GameState {
  return append(s, { formula: f, depth: cursor(s).scope.length, source: { kind: 'claim', mask } });
}

/** Open a Hermetic Seal: an assumption line one level deeper, at the cursor. */
export function openSeal(s: GameState, f: Formula): GameState {
  return append(s, { formula: f, depth: cursor(s).scope.length + 1, source: { kind: 'assume' } });
}

/**
 * Opus 9: the Alkahest opens a seal around a new White Stone (∀I's opening line). The stone is new to the whole sheet:
 * the next number after every White Stone already written (ws1, ws2, …), so it is always fresh.
 */
export function openAlkahest(s: GameState): GameState {
  if (whitesOn(s.lines) >= WHITE_CAP) return s;
  return append(s, { formula: whiteLine(nextWhite(s.lines)), depth: cursor(s).scope.length + 1, source: { kind: 'assume', white: nextWhite(s.lines) } });
}
/** the White Stones opened on a sheet (each Alkahest seal, open or closed) */
export const whitesOn = (lines: Proof): number => lines.filter((l) => l.source.kind === 'assume' && !!l.source.white).length;
/** the next White Stone for a sheet: one past the highest written */
export function nextWhite(lines: Proof): string {
  let n = 0;
  for (const l of lines) for (const t of termsOf(l.formula)) if (isWhiteStone(t)) n = Math.max(n, Number(t.slice(2)) || 0);
  return `ws${n + 1}`;
}
/** Opus 9: the White Stone of an Alkahest seal opening at line i, or null (a Hermetic seal) */
export const whiteOf = (lines: Proof, i: number): string | null => {
  const src = lines[i]?.source;
  return src?.kind === 'assume' && src.white ? src.white : null;
};

// ---------------------------------------------------------------- Twin Retorts (∨E)
/**
 * Open Twin Retorts on the ∨ line `orLine`: two retorts at the cursor, each starting with one side
 * of it (filled in automatically). Retort I is active.
 */
export function openTwin(s: GameState, orLine: number): MoveResult {
  const d = s.lines[orLine];
  if (!d || d.formula.kind !== 'or') return { ok: false, reason: 'Twin Retorts need a dumbbell (∨) step.' };
  const cur = cursor(s);
  const st = structure(s.lines);
  const enc = st.enclosing[orLine]!;
  if (orLine >= cur.at || !enc.every((x, i) => cur.scope[i] === x) || enc.length > cur.scope.length)
    return { ok: false, reason: 'That dumbbell is out of reach here.' };
  const depth = cur.scope.length + 1;
  let next = insertLine(s, { formula: d.formula.left, depth, source: { kind: 'assume' } }, cur.at);
  next = insertLine(next, { formula: d.formula.right, depth, source: { kind: 'assume' } }, cur.at + 1);
  const pair: TwinPair = { or: orLine, starts: [cur.at, cur.at + 1], active: 0, changed: 1 };
  return { ok: true, state: withDepth({ ...next, pairs: [...(next.pairs ?? []), pair], lastAdded: cur.at }) };
}

/**
 * Rebis (Opus 8): split on A. Two retorts at the cursor, Retort I assuming A and Retort II assuming ¬A (both written
 * at once, filled in automatically). Retort I is active. Closed like Twin Retorts, when both end in the same thing.
 */
export function openRebis(s: GameState, a: Formula): MoveResult {
  if (a.kind === 'bot') return { ok: false, reason: 'Split on a thing, not on the Caput Mortuum.' };
  const cur = cursor(s);
  const depth = cur.scope.length + 1;
  let next = insertLine(s, { formula: a, depth, source: { kind: 'assume' } }, cur.at);
  next = insertLine(next, { formula: { kind: 'not', arg: a }, depth, source: { kind: 'assume' } }, cur.at + 1);
  const pair: TwinPair = { or: -1, starts: [cur.at, cur.at + 1], active: 0, changed: 1, split: a };
  return { ok: true, state: withDepth({ ...next, pairs: [...(next.pairs ?? []), pair], lastAdded: cur.at }) };
}

/**
 * A closed seal on the sheet that can serve as one retort of Twin Retorts on `orLine` (7.5): it assumes that bulb,
 * has a conclusion, and can be cited at the cursor. Returns the side it serves and its range, or null.
 */
export function reusableRetort(s: GameState, orLine: number): { side: 0 | 1; seal: [number, number] } | null {
  const d = s.lines[orLine]?.formula;
  if (!d || d.kind !== 'or') return null;
  const cur = cursor(s);
  const st = structure(s.lines);
  const eq = eqFor(s.orderFree);
  for (let a = 0; a < cur.at; a++) {
    const l = s.lines[a]!;
    if (l.source.kind !== 'assume' || cur.scope.includes(a)) continue;
    // (a retort of an open pair counts too, when the cursor is in its twin: 7.5's ☽Ⅳ retort)
    if ((s.pairs ?? []).some((p) => isMirror(p) && p.starts.includes(a))) continue;
    const enc = st.enclosing[a]!;
    // closed, and its parent seals are all open around the cursor (a sibling seal, as ∨E cites it)
    if (!enc.slice(0, -1).every((x, i) => cur.scope[i] === x)) continue;
    const b = subproofEnd(st, a);
    if (b <= a || b >= cur.at || s.lines[b]!.depth !== l.depth) continue;
    for (const side of [0, 1] as const) if (eq(l.formula, side === 0 ? d.left : d.right)) return { side, seal: [a, b] };
  }
  return null;
}

/** Open Twin Retorts on `orLine` reusing a closed seal as one retort (7.5): only the other retort is written, at the cursor. */
export function openTwinReusing(s: GameState, orLine: number, reuse: { side: 0 | 1; seal: [number, number] }): MoveResult {
  const d = s.lines[orLine];
  if (!d || d.formula.kind !== 'or') return { ok: false, reason: 'Twin Retorts need a dumbbell (∨) step.' };
  const cur = cursor(s);
  const other = (1 - reuse.side) as 0 | 1;
  const depth = cur.scope.length + 1;
  const next = insertLine(s, { formula: other === 0 ? d.formula.left : d.formula.right, depth, source: { kind: 'assume' } }, cur.at);
  const starts: [number, number] = reuse.side === 0 ? [reuse.seal[0], cur.at] : [cur.at, reuse.seal[0]];
  const pair: TwinPair = { or: orLine, starts, active: other, changed: other === 0 ? 1 : 2, reused: reuse.side };
  return { ok: true, state: withDepth({ ...next, pairs: [...(next.pairs ?? []), pair], lastAdded: cur.at }) };
}

/** a retort's conclusion: its last line, once it has one after its starting line (and directly in the retort, not in a seal inside it) */
export function retortLast(s: GameState, p: TwinPair, side: 0 | 1): number | null {
  const [a, b] = retortRange(s.lines, p, side);
  return b > a && s.lines[b]!.depth === s.lines[a]!.depth ? b : null;
}

/** the two retorts' last lines match (the same formula; order-free ∧ from 4.7): they can be closed */
export function twinMatches(s: GameState, i: number): boolean {
  const p = s.pairs?.[i];
  if (!p) return false;
  const a = retortLast(s, p, 0);
  const b = retortLast(s, p, 1);
  return a !== null && b !== null && eqFor(s.orderFree)(s.lines[a]!.formula, s.lines[b]!.formula);
}

/** Close both retorts of open pair `i` (only on a match): ∨E, written below the pair, outside both retorts. */
export function closeTwin(s: GameState, i: number): MoveResult {
  const p = s.pairs?.[i];
  if (!p || isMirror(p)) return { ok: false, reason: 'No Twin Retorts are open.' };
  if (!twinMatches(s, i)) return { ok: false, reason: 'The two retorts do not end in the same thing yet.' };
  const st = structure(s.lines);
  const [s1, e1] = retortRange(s.lines, p, 0, st);
  const [s2, e2] = retortRange(s.lines, p, 1, st);
  const line: Line = {
    formula: s.lines[e1]!.formula,
    // a reused retort (7.5) lies outside: the result goes beside the retort that was open
    depth: s.lines[p.reused === 0 ? s2 : s1]!.depth - 1,
    source: p.split
      ? { kind: 'rule', rule: 'LEM', lines: [], subproofs: [[s1, e1], [s2, e2]] }
      : { kind: 'rule', rule: 'orE', lines: [p.or], subproofs: [[s1, e1], [s2, e2]] },
  };
  const rest = { ...s, pairs: s.pairs!.filter((_, j) => j !== i) };
  const next = insertLine(rest, line, Math.max(e1, e2) + 1);
  return { ok: true, state: next.pairs?.length ? next : { ...next, pairs: undefined } };
}

// ---------------------------------------------------------------- Sublimation (↔I): the mirror pair
/**
 * Open a mirror pair for the bond A ↔ B: two seals at the cursor, seal forth assuming A and seal back
 * assuming B (both written at once). Seal forth is active. Each must reach the other's start.
 */
export function openMirror(s: GameState, bond: Formula): MoveResult {
  if (bond.kind !== 'iff') return { ok: false, reason: 'Sublimation forges a bond: a twin alembic (↔).' };
  const cur = cursor(s);
  const depth = cur.scope.length + 1;
  let next = insertLine(s, { formula: bond.left, depth, source: { kind: 'assume' } }, cur.at);
  next = insertLine(next, { formula: bond.right, depth, source: { kind: 'assume' } }, cur.at + 1);
  const pair: TwinPair = { or: -1, starts: [cur.at, cur.at + 1], active: 0, changed: 1, bond };
  return { ok: true, state: withDepth({ ...next, pairs: [...(next.pairs ?? []), pair], lastAdded: cur.at }) };
}

/** what a mirror seal must reach: forth (0) the bond's right side, back (1) its left side */
export function mirrorMark(p: TwinPair, side: 0 | 1): Formula | null {
  if (!isMirror(p)) return null;
  return side === 0 ? p.bond.right : p.bond.left;
}

/** the line that reaches a mirror seal's mark (its current last line, directly in the seal), or null */
export function mirrorHit(s: GameState, p: TwinPair, side: 0 | 1): number | null {
  const mark = mirrorMark(p, side);
  const last = retortLast(s, p, side);
  return mark && last !== null && eqFor(s.orderFree)(s.lines[last]!.formula, mark) ? last : null;
}

/** both mirror seals have reached their marks (full moon): the mirror may close */
export function mirrorReady(s: GameState, i: number): boolean {
  const p = s.pairs?.[i];
  return !!p && isMirror(p) && mirrorHit(s, p, 0) !== null && mirrorHit(s, p, 1) !== null;
}

/**
 * After a move: when the line just written makes the active mirror seal reach its mark while its twin has
 * not reached its own, new lines go to the twin (it is the work left). Returns the pair and side switched to.
 */
export function mirrorAdvance(s: GameState): { state: GameState; switched: { pair: number; side: 0 | 1 } | null } {
  const ps = s.pairs ?? [];
  for (let i = ps.length - 1; i >= 0; i--) {
    const p = ps[i]!;
    if (!isMirror(p)) continue;
    const other = (1 - p.active) as 0 | 1;
    if (s.lastAdded !== undefined && mirrorHit(s, p, p.active) === s.lastAdded && mirrorHit(s, p, other) === null)
      return { state: setActive(s, i, other), switched: { pair: i, side: other } };
  }
  return { state: s, switched: null };
}

/** Close the mirror pair `i` (only at full moon): ↔I, written below the pair, outside both seals. */
export function closeMirror(s: GameState, i: number): MoveResult {
  const p = s.pairs?.[i];
  if (!p || !isMirror(p)) return { ok: false, reason: 'No mirror is open.' };
  if (!mirrorReady(s, i)) return { ok: false, reason: 'Each seal must reach its mark first: forth the right side, back the left side.' };
  const st = structure(s.lines);
  const [s1, e1] = retortRange(s.lines, p, 0, st);
  const [s2, e2] = retortRange(s.lines, p, 1, st);
  const line: Line = {
    formula: p.bond,
    depth: s.lines[s1]!.depth - 1,
    source: { kind: 'rule', rule: 'iffI', lines: [], subproofs: [[s1, e1], [s2, e2]] },
  };
  const rest = { ...s, pairs: s.pairs!.filter((_, j) => j !== i) };
  const next = insertLine(rest, line, e2 + 1);
  return { ok: true, state: next.pairs?.length ? next : { ...next, pairs: undefined } };
}

/** End the innermost seal without a rule (needed before a second Twin Retort seal). */
export function closeSealPlain(s: GameState): MoveResult {
  if (s.depth === 0) return { ok: false, reason: 'You’re not working inside a seal.' };
  return { ok: true, state: { ...s, depth: s.depth - 1 } };
}

export function applyRecipe(s: GameState, b: Binding, choice: Choice): MoveResult {
  const cur = cursor(s);
  const r = fire(s.lines, cur, b, choice, { orderFree: s.orderFree, ...(s.stones ? { stones: s.stones } : {}) });
  if (!r.ok) return r;
  return { ok: true, state: insertLine(s, r.line, cur.at) };
}

/** The seals still open at the cursor, outermost first (assumption line indices). */
export function openSeals(s: GameState): number[] {
  return [...cursor(s).scope];
}

export function isSolved(s: GameState, goal: Formula): boolean {
  // a workbook (10.1) has no goal: it is never "solved", the player closes it
  if (isNoGoal(goal)) return false;
  const eq = eqFor(s.orderFree);
  // the goal must be reached in dry ink (Opus 7): a wet goal line does not count
  const wet = wetLines(s.lines);
  return (
    s.lines.some((l, i) => l.depth === 0 && !wet.has(i) && eq(l.formula, goal)) && checkProof(s.lines, { orderFree: s.orderFree, ...(s.stones ? { stones: s.stones } : {}) }).length === 0
  );
}

/** the goal's formula stands on the outer sheet only in wet ink (Opus 7: "Wet ink doesn't count") */
export function goalOnlyWet(s: GameState, goal: Formula): number | null {
  const eq = eqFor(s.orderFree);
  const wet = wetLines(s.lines);
  let at: number | null = null;
  for (let i = 0; i < s.lines.length; i++) {
    const l = s.lines[i]!;
    if (l.depth !== 0 || !eq(l.formula, goal)) continue;
    if (!wet.has(i)) return null;
    at ??= i;
  }
  return at;
}

/**
 * Par counts the lines on the sheet (curriculum v3.1), dry lines only (Opus 7, provisional, lead to confirm:
 * wet ink is blotted at the end). Without wet ink, every line.
 */
/** par counts dry lines, and never an Alkahest seal's white stone (proof.dryLineCount) */
export const lineCount = (s: GameState) => dryLineCount(s.lines);
/** wet lines on the sheet ("+N wet" in the counter) */
export const wetCount = (s: GameState) => wetLines(s.lines).size;

/**
 * Stars (lead, 10 Dec, second rule):
 *  - 3: at par (or under) with no hint used;
 *  - 2: at par (or under) with a hint, or exactly one line over par (hint or not);
 *  - 1: two or more lines over par (hint or not).
 * So a hint only ever turns three stars into two.
 * A hint is any tier taken in the attempt (Session.hintTier > 0). The best result per level is kept.
 * A level's optional challenge (LevelDef.challenge, e.g. "No hints") never lowers these base stars.
 */
export function stars(solved: boolean, lines: number, par: number, hinted = false): 0 | 1 | 2 | 3 {
  if (!solved) return 0;
  const over = lines - par;
  if (over <= 0) return hinted ? 2 : 3;
  return over === 1 ? 2 : 1;
}

/** why the stars are what they are, for the win bar: "at par", "one over par", "at par, with a hint"… */
export function starsWhy(lines: number, par: number, hinted: boolean): string {
  const over = lines - par;
  const where = over < 0 ? 'under par' : over === 0 ? 'at par' : over === 1 ? 'one over par' : `${over} over par`;
  // over par the hint changes nothing, so it is not given as a reason
  return hinted && over <= 0 ? `${where}, with a hint` : where;
}

/** Signs that stand alone on a top-level line: deciphered. */
export function decipheredBy(s: GameState): string[] {
  const out: string[] = [];
  const wet = wetLines(s.lines);
  s.lines.forEach((l, i) => {
    // wet ink never deciphers a sign
    if (l.depth === 0 && !wet.has(i) && l.formula.kind === 'sign' && !out.includes(l.formula.key)) out.push(l.formula.key);
  });
  return out;
}

/**
 * The Roll of the Assembly (Opus 7): honesty facts proved on the outer sheet in dry ink, as
 * `hon.<session>.<mask>` → true ("speaks truly") / false ("speaks falsely", the Forger).
 */
export function rollLearned(s: GameState): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  const wet = wetLines(s.lines);
  s.lines.forEach((l, i) => {
    if (l.depth !== 0 || wet.has(i)) return;
    const neg = l.formula.kind === 'not';
    const h = honestyOf(neg ? (l.formula as { arg: Formula }).arg : l.formula);
    if (h) out[`hon.${h.session}.${h.mask}`] = !neg;
  });
  return out;
}

/**
 * Facts this sheet adds to the codex: top-level atoms and negated atoms. Also (Opus 6) the Qualities in a
 * top-level flask: hot, cold, wet and dry are deduce-only (no instrument reads them), and 6.1 deduces them
 * as one flask, so the stone's codex page can show them (the Qualities token, B8). Provisional, lead to confirm.
 */
export function factsLearned(s: GameState): Formula[] {
  const out: Formula[] = [];
  const add = (f: Formula) => {
    if (!out.some((g) => equals(g, f))) out.push(f);
  };
  // wet ink never enters the codex; honesty facts go on the Roll of the Assembly, not in the codex
  const wet = wetLines(s.lines);
  s.lines.forEach((l, i) => {
    if (l.depth !== 0 || wet.has(i)) return;
    const a = l.formula.kind === 'not' ? l.formula.arg : l.formula;
    if (a.kind === 'atom' && a.pred !== 'hon') add(l.formula);
    else if (l.formula.kind === 'and') for (const c of conjunctsOf(l.formula)) if (c.kind === 'atom' && c.pred === 'quality') add(c);
  });
  return out;
}

/**
 * Tier-3 hint: the next line of the model solution, if the sheet so far follows
 * the model (same formulas at the same depths). Otherwise, how far to undo.
 * The sheet follows the model when its lines are the model's lines in the model's order, with
 * model lines still to come in between (Twin Retorts write Retort II's starting line early).
 * `index` is the next line's index in the model.
 */
export function nextModelLine(s: GameState, model: Proof): { kind: 'next'; line: Line; index: number } | { kind: 'diverged'; at: number } | { kind: 'done' } {
  const eq = eqFor(s.orderFree);
  const used = new Set<number>();
  let j = 0;
  for (let i = 0; i < s.lines.length; i++) {
    const a = s.lines[i]!;
    let k = j;
    while (k < model.length && !(eq(a.formula, model[k]!.formula) && a.depth === model[k]!.depth)) k++;
    if (k >= model.length) return { kind: 'diverged', at: i };
    used.add(k);
    j = k + 1;
  }
  for (let k = 0; k < model.length; k++) if (!used.has(k)) return { kind: 'next', line: model[k]!, index: k };
  return { kind: 'done' };
}

/** Tier-1 hint, from the goal's outer vessel. */
export function strategyHint(goal: Formula): string {
  switch (goal.kind) {
    case 'and':
      return 'Your goal is a conjunction: make each of its two parts, then use Conjunction.';
    case 'imp':
      return 'Your goal is an alembic: create a Hermetic Seal from your bench holding its left flask, reach its right flask inside, then break the seal with the Alembic card.';
    case 'or':
      return 'Your goal is a dumbbell: one side is enough.';
    case 'not':
      return 'Your goal is a bell jar: seal what is inside it, reach the Caput Mortuum (⊥), then break the seal with the Calcination card.';
    case 'iff':
      return 'Your goal is a twin alembic: two seals, one each way.';
    case 'all':
      return 'Your goal is a law in the white jar: create an Alkahest seal from your bench, prove it of the white stone inside, then break the seal with the Distillation card.';
    default:
      return 'Your goal is a single fact. Which step or recipe could produce it?';
  }
}
