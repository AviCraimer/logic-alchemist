/**
 * Game state for one level: the proof sheet plus the cursor depth, the test
 * supply and the locked prefix. Every function here is pure; the UI store keeps
 * a history of these states for undo/redo.
 */
import { type Formula, equals } from './formula';
import { type Line, type Proof, type Source, checkProof, structure } from './proof';
import { type Binding, type Choice, fire } from './recipes';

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
}

export interface LevelSetup {
  givens: readonly Formula[];
  scaffoldAssume?: Formula | null;
}

export function initialState(setup: LevelSetup): GameState {
  const lines: Line[] = setup.givens.map((formula) => ({ formula, depth: 0, source: { kind: 'premise' } }));
  let depth = 0;
  if (setup.scaffoldAssume) {
    lines.push({ formula: setup.scaffoldAssume, depth: 1, source: { kind: 'assume' } });
    depth = 1;
  }
  return { lines, depth, supplyUsed: 0, locked: lines.length };
}

export type MoveResult = { ok: true; state: GameState } | { ok: false; reason: string };

const append = (s: GameState, line: Line, extra: Partial<GameState> = {}): GameState => ({
  ...s,
  ...extra,
  lines: [...s.lines, line],
  depth: line.depth,
  lastAdded: s.lines.length,
});

/** shift every citation of a line at or after `at` by one (a line was inserted at `at`) */
function shiftSource(src: Source, at: number): Source {
  if (src.kind !== 'rule') return src;
  const f = (k: number) => (k >= at ? k + 1 : k);
  return { ...src, lines: src.lines.map(f), subproofs: src.subproofs.map(([a, b]) => [f(a), f(b)] as const) };
}

/**
 * A fact from the bench (Test, Recall, book page) always goes on the outermost
 * sheet. With no seal open it is appended; inside a seal it is inserted just above
 * the outermost open seal, so it stays usable everywhere. Citations are renumbered.
 */
export function placeFact(s: GameState, formula: Formula, source: Source): GameState {
  if (s.depth === 0) return append(s, { formula, depth: 0, source });
  const at = structure(s.lines).openAtEnd[0]!;
  const lines = [...s.lines.slice(0, at), { formula, depth: 0, source }, ...s.lines.slice(at).map((l) => ({ ...l, source: shiftSource(l.source, at) }))];
  return { ...s, lines, locked: at < s.locked ? s.locked + 1 : s.locked, lastAdded: at };
}

/**
 * Running a test costs one from the supply (whether or not its result becomes a line).
 * Adding the result as a line is a separate, free step (`addTestLine`).
 */
export function addTestLine(s: GameState, fact: Formula, family: string): GameState {
  return placeFact(s, fact, { kind: 'test', prop: family });
}

/** Run a test: costs one from the supply. */
export function spendTest(s: GameState, supply: number): MoveResult {
  if (s.supplyUsed >= supply) return { ok: false, reason: 'No tests left in this level’s supply.' };
  return { ok: true, state: { ...s, supplyUsed: s.supplyUsed + 1 } };
}

export function addRecall(s: GameState, fact: Formula, family: string): GameState {
  return placeFact(s, fact, { kind: 'recall', prop: family });
}

/** A book premise: always on the outermost sheet (above any open seal). */
export function addBook(s: GameState, f: Formula, book: string): MoveResult {
  if (s.lines.some((l) => l.source.kind === 'book' && equals(l.formula, f)))
    return { ok: false, reason: 'That page is already on the sheet.' };
  return { ok: true, state: placeFact(s, f, { kind: 'book', book }) };
}

/** Open a Hermetic Seal: an assumption line one level deeper. */
export function openSeal(s: GameState, f: Formula): GameState {
  return append(s, { formula: f, depth: s.depth + 1, source: { kind: 'assume' } });
}

/** End the innermost seal without a rule (needed before a second Twin Retort seal). */
export function closeSealPlain(s: GameState): MoveResult {
  if (s.depth === 0) return { ok: false, reason: 'No seal is open.' };
  return { ok: true, state: { ...s, depth: s.depth - 1 } };
}

export function applyRecipe(s: GameState, b: Binding, choice: Choice): MoveResult {
  const r = fire(s.lines, s.depth, b, choice);
  if (!r.ok) return r;
  return { ok: true, state: append(s, r.line) };
}

/** The seals still open at the cursor, outermost first (assumption line indices). */
export function openSeals(s: GameState): number[] {
  return structure(s.lines).openAtEnd.slice(0, s.depth);
}

export function isSolved(s: GameState, goal: Formula): boolean {
  return (
    s.lines.some((l) => l.depth === 0 && equals(l.formula, goal)) && checkProof(s.lines).length === 0
  );
}

/** Par counts every line on the sheet (curriculum v3.1). */
export const lineCount = (s: GameState) => s.lines.length;

export function stars(solved: boolean, lines: number, par: number, hintsUsed: boolean): 0 | 1 | 2 | 3 {
  if (!solved) return 0;
  if (lines > par) return 1;
  return hintsUsed ? 2 : 3;
}

/** Signs that stand alone on a top-level line: deciphered. */
export function decipheredBy(s: GameState): string[] {
  const out: string[] = [];
  for (const l of s.lines) {
    if (l.depth === 0 && l.formula.kind === 'sign' && !out.includes(l.formula.key)) out.push(l.formula.key);
  }
  return out;
}

/** Facts this sheet adds to the codex: top-level atoms and negated atoms. */
export function factsLearned(s: GameState): Formula[] {
  const out: Formula[] = [];
  for (const l of s.lines) {
    if (l.depth !== 0) continue;
    const a = l.formula.kind === 'not' ? l.formula.arg : l.formula;
    if (a.kind === 'atom' && !out.some((g) => equals(g, l.formula))) out.push(l.formula);
  }
  return out;
}

/**
 * Tier-3 hint: the next line of the model solution, if the sheet so far follows
 * the model (same formulas at the same depths). Otherwise, how far to undo.
 */
export function nextModelLine(s: GameState, model: Proof): { kind: 'next'; line: Line } | { kind: 'diverged'; at: number } | { kind: 'done' } {
  for (let i = 0; i < s.lines.length; i++) {
    const a = s.lines[i]!;
    const b = model[i];
    if (!b || !equals(a.formula, b.formula) || a.depth !== b.depth) return { kind: 'diverged', at: i };
  }
  const next = model[s.lines.length];
  return next ? { kind: 'next', line: next } : { kind: 'done' };
}

/** Tier-1 hint, from the goal's outer vessel. */
export function strategyHint(goal: Formula): string {
  switch (goal.kind) {
    case 'and':
      return 'Your goal is a round flask: make each of its two contents, then use Conjunction.';
    case 'imp':
      return 'Your goal is an alembic: open a Hermetic Seal from your bench holding its left flask, reach its right flask inside, then close the seal with the Alembic card.';
    case 'or':
      return 'Your goal is a dumbbell: one side is enough.';
    case 'not':
      return 'Your goal is a bell jar: seal what is inside it, reach the Caput Mortuum (⊥), then close the seal with Calcination.';
    case 'iff':
      return 'Your goal is a twin alembic: two seals, one each way.';
    default:
      return 'Your goal is a single fact. Which line or recipe could produce it?';
  }
}
