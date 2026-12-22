/**
 * Fitch-style proofs (forall x: Calgary TFL rules) and an independent checker.
 *
 * A proof is a flat list of lines. Each line has a depth (0 = main proof).
 * A line whose source is `assume` opens a subproof one level deeper. A subproof
 * runs over the following lines that are at least as deep, and ends before a
 * shallower line or before a sibling assumption at the same depth. So the
 * subproof structure is fully determined by `depth` + `assume` sources.
 *
 * Line indices are 0-based here; the UI shows them 1-based.
 */
import { isStone } from './world';
import { type Formula, WHITE_CAP, WHITE_CAP_TEXT, WHITE_PRED, eqFor, isConjunctPart, isHidden, isWhiteStone, keyFor, lidOf, lidsOpen, pourBottle, type Sameness, isVar, termsOf } from './formula';
import { type PouchBook, hiddenName, mentionsHidden, pouchBook, pouchScope } from './pouches';

export type RuleId =
  | 'R'
  | 'andI'
  | 'andE'
  | 'orI'
  | 'orE'
  | 'impI'
  | 'impE'
  | 'notI'
  | 'notE'
  | 'X'
  | 'iffI'
  | 'iffE'
  | 'IP'
  /** Grimoire shortcuts (derived rules, forall x): modus tollens and disjunctive syllogism */
  | 'MT'
  | 'DS'
  /** Opus 8: Rectification ⊢ (double-negation elimination, ¬¬E), the one basic classical rule: the dry way */
  | 'DNE'
  /** Workbench v2: Rectification ⊣ (double-negation introduction, ¬¬I): wet-safe */
  | 'DNI'
  /** Opus 8 secret recipes: Rebis (excluded middle: the single step A ∨ ¬A) and Inversion (De Morgan, four shapes) */
  | 'LEM'
  | 'DEM'
  /** Opus 9: Decantation (∀E: pour the white tincture onto one stone) and Distillation (∀I: an Alkahest seal on a White Stone becomes a law) */
  | 'allE'
  | 'allI'
  /** Opus 11: Fixation (∃E as existential instantiation: a Hidden Stone, core/pouches.ts) and Volatilisation (∃I: a stone melts into a red bottle) */
  | 'exE'
  | 'exI';

/** forall x rule labels, as printed in the justification column. */
export const RULE_LABEL: Record<RuleId, string> = {
  R: 'R',
  andI: '∧I',
  andE: '∧E',
  orI: '∨I',
  orE: '∨E',
  impI: '→I',
  impE: '→E',
  notI: '¬I',
  notE: '¬E',
  X: '⊥E',
  iffI: '↔I',
  iffE: '↔E',
  IP: 'IP',
  MT: 'MT',
  DS: 'DS',
  DNE: '¬¬E',
  DNI: '¬¬I',
  LEM: 'LEM',
  DEM: 'DeM',
  allE: '∀E',
  allI: '∀I',
  exE: '∃E',
  exI: '∃I',
};

export type Source =
  | { kind: 'premise' }
  | { kind: 'book'; book: string }
  /** value: a tinted-glass test (one exact value asked; Opus 5 on) */
  | { kind: 'test'; prop: string; value?: boolean }
  | { kind: 'recall'; prop: string }
  /** several known facts about one stone, recalled together as one ∧ line (from 4.7); props: their families, in order */
  | { kind: 'recalls'; props: readonly string[] }
  /**
   * an assumption opens a seal. Opus 9: `white` marks an ALKAHEST seal instead: its first line is the White Stone
   * itself (formula white(wsN)), nothing is assumed about it, and only Distillation closes it.
   */
  | { kind: 'assume'; white?: string }
  /**
   * Opus 7: a mask's testimony, "X speaks truly ↔ words", taken down from its speech card ("Take the oath").
   * Top level and solid (dry), like a book page; it counts when added.
   */
  | { kind: 'oath'; mask: string }
  /**
   * Opus 7: wet ink, a mask's words alone ("Copy the words", or 7.3's pre-placed line). A wet line and every line
   * that cites one (a seal through its last line only) is wet: it never counts, never enters the codex, never
   * deciphers a sign and never reaches the goal (see wetLines).
   */
  | { kind: 'claim'; mask: string }
  /**
   * Opus 9 (M4): a page of the player's own tome (Liber Magistri): a law they proved from trusted sources, cited like
   * a book page (top level, one line). `page`: the page's id. Par never counts on it (the par search makes none).
   */
  | { kind: 'tome'; page: string; dry?: boolean }
  /** bottle (Opus 11): Fixation on a shared red lid: which bottle of the ∃ step it took (its name in that step). Absent: worked out from the step. */
  | { kind: 'rule'; rule: RuleId; lines: readonly number[]; subproofs: readonly (readonly [number, number])[]; bottle?: string };

export interface Line {
  readonly formula: Formula;
  readonly depth: number;
  readonly source: Source;
}

export type Proof = readonly Line[];

// ---------------------------------------------------------------- structure
export interface Structure {
  /** for each line: the assumption indices of the subproofs containing it, outermost first */
  readonly enclosing: readonly (readonly number[])[];
  /** problems with the shape itself (e.g. depth jumps) */
  readonly shapeErrors: readonly { line: number; message: string }[];
  /** the subproofs still open after the last line, outermost first */
  readonly openAtEnd: readonly number[];
}

export function structure(proof: Proof): Structure {
  const enclosing: number[][] = [];
  const shapeErrors: { line: number; message: string }[] = [];
  const stack: number[] = [];
  proof.forEach((ln, i) => {
    if (ln.source.kind === 'assume') {
      if (ln.depth < 1 || ln.depth > stack.length + 1) {
        shapeErrors.push({ line: i, message: 'An assumption must create a seal exactly one level deeper.' });
      }
      while (stack.length > Math.max(0, ln.depth - 1)) stack.pop();
      stack.push(i);
    } else {
      if (ln.depth > stack.length) {
        shapeErrors.push({ line: i, message: 'Only an assumption can create a new seal.' });
      }
      while (stack.length > ln.depth) stack.pop();
    }
    enclosing.push([...stack]);
  });
  return { enclosing, shapeErrors, openAtEnd: [...stack] };
}

const isPrefix = (a: readonly number[], b: readonly number[]) =>
  a.length <= b.length && a.every((x, i) => b[i] === x);

/** Last line of the subproof opened by the assumption at `start`. */
export function subproofEnd(st: Structure, start: number): number {
  let end = start;
  for (let j = start + 1; j < st.enclosing.length; j++) {
    if (st.enclosing[j]!.includes(start)) end = j;
    else break;
  }
  return end;
}

/**
 * The scope at a position: which subproofs (by assumption index) enclose a
 * line placed at `index` with depth `depth`. For an existing line, pass its own
 * enclosing list.
 */
export function scopeForNewLine(st: Structure, depth: number): readonly number[] {
  return st.openAtEnd.slice(0, depth);
}

/** Can a line with scope `here` cite line k? */
export function lineAccessible(st: Structure, k: number, here: readonly number[]): boolean {
  const enc = st.enclosing[k];
  return enc !== undefined && isPrefix(enc, here);
}

/** Can a line with scope `here` cite the subproof opened at `start` (as a closed whole)? */
export function subproofAccessible(st: Structure, start: number, here: readonly number[]): boolean {
  const enc = st.enclosing[start];
  if (!enc || enc[enc.length - 1] !== start) return false;
  if (here.includes(start)) return false; // still open around us
  return isPrefix(enc.slice(0, -1), here);
}

// ---------------------------------------------------------------- cursor
/**
 * Where the next line goes: inserted at index `at` (lines from `at` on move down one), inside the
 * seals `scope` (assumption indices, outermost first; the new line's depth is scope.length).
 * Without open Twin Retorts this is always the end of the sheet.
 */
export interface Cursor {
  readonly at: number;
  readonly scope: readonly number[];
}

/** the cursor at the end of the sheet, `depth` seals deep (the seals still open there) */
export function endCursor(proof: Proof, depth: number, st: Structure = structure(proof)): Cursor {
  return { at: proof.length, scope: st.openAtEnd.slice(0, depth) };
}

export interface CheckOptions {
  /** order-free ∧ (levels from 4.7) */
  orderFree?: Sameness;
  /**
   * Opus 9 (lead, 13 Dec): the stones on the level's bench. Decantation pours only onto one of them (or a White Stone in
   * reach). Left out (no level in view), any stone of the world.
   */
  stones?: readonly string[];
}

// ---------------------------------------------------------------- the checker
export interface Diagnostic {
  line: number;
  message: string;
}

/**
 * Checks every line of a proof against the forall x rules. Independent of the
 * UI and of the recipe/binding engine, so it can audit both.
 */
export function checkProof(proof: Proof, opts: CheckOptions = {}): Diagnostic[] {
  const st = structure(proof);
  const out: Diagnostic[] = st.shapeErrors.map((e) => ({ ...e }));
  const pouches = pouchBook(proof, st.enclosing, opts.orderFree);
  proof.forEach((_ln, i) => {
    const msg = checkLine(proof, st, i, opts, pouches);
    if (msg) out.push({ line: i, message: msg });
  });
  return out.sort((a, b) => a.line - b.line);
}

function checkLine(proof: Proof, st: Structure, i: number, opts: CheckOptions, pouches: PouchBook): string | null {
  const equals = eqFor(opts.orderFree);
  const ln = proof[i]!;
  const src = ln.source;
  const here = st.enclosing[i]!;
  // Opus 11: a pouch comes only from Fixation, so nothing else that enters a proof speaks of one
  if (src.kind !== 'rule' && src.kind !== 'assume' && mentionsHidden(ln.formula)) return src.kind === 'test' ? 'No instrument can test a Hidden Stone.' : 'Nothing is known of a Hidden Stone but what its ∃ step says.';
  switch (src.kind) {
    case 'premise':
      // 7.3: the scribe's wet ink may stand above the givens
      return ln.depth === 0 && proof.slice(0, i).every((l) => l.source.kind === 'premise' || (l.source.kind === 'claim' && l.depth === 0))
        ? null
        : 'Premises come first, outside every seal.';
    case 'oath':
      return ln.depth === 0 && ln.formula.kind === 'iff' && isHonestyAtom(ln.formula.left) ? null : 'A testimony is taken down in the outer proof.';
    case 'test':
      // honesty is deduce-only: no instrument reads a mask
      if ([...termsOf(ln.formula)].some(isWhiteStone)) return 'No instrument can test the White Stone.';
      return isHonestyAtom(ln.formula.kind === 'not' ? ln.formula.arg : ln.formula) ? 'No instrument can test a mask’s honesty.' : null;
    case 'tome':
      // a page is closed (it never mentions a White Stone) and stands on the outer sheet
      return ln.depth !== 0 ? 'A page of your tome goes in the outer proof.' : [...termsOf(ln.formula)].some(isWhiteStone) ? 'Nothing is known of the White Stone but what its seal proves.' : null;
    case 'claim':
    case 'book':
    case 'recall':
      // nothing is known of the White Stone: no page, no codex fact, no words are about it
      return [...termsOf(ln.formula)].some(isWhiteStone) ? 'Nothing is known of the White Stone but what its seal proves.' : null;
    case 'assume': {
      const ws = src.white;
      if (ws === undefined) return whiteScope(proof, st, i) ?? hiddenScope(proof, st, i, pouches);
      // the Alkahest: a White Stone new to the whole sheet (no line above mentions it)
      if (!isWhiteStone(ws) || ln.formula.kind !== 'atom' || ln.formula.pred !== WHITE_PRED || ln.formula.args[0] !== ws) return 'An Alkahest seal starts with a White Stone.';
      if (proof.slice(0, i).some((l) => termsOf(l.formula).has(ws))) return 'The White Stone must be new to the proof.';
      // one White Stone per bottle shape: five on a sheet at most (a closed seal's stone is not reused)
      if (proof.slice(0, i).filter((l) => l.source.kind === 'assume' && !!l.source.white).length >= WHITE_CAP) return WHITE_CAP_TEXT;
      return null;
    }
    case 'recalls':
      return ln.formula.kind === 'and' ? null : 'Recalled facts make one conjunction.';
    case 'rule':
      break;
  }
  for (const k of src.lines) {
    if (k < 0 || k >= i) return `Step ${stepNo(proof, k)} is not above this step.`;
    if (!lineAccessible(st, k, here)) return `Step ${stepNo(proof, k)} is inside a broken seal.`;
  }
  const scoped = pouches.bad.get(i) ?? whiteScope(proof, st, i) ?? hiddenScope(proof, st, i, pouches);
  if (scoped) return scoped;
  const sub: [Formula, Formula][] = [];
  for (const [a, b] of src.subproofs) {
    if (a < 0 || b >= i || a > b) return 'Bad subproof citation.';
    const opener = proof[a]!.source;
    if (opener.kind !== 'assume') return `Step ${stepNo(proof, a)} is not an assumption.`;
    // an Alkahest seal is closed by Distillation alone; Distillation closes nothing else
    if ((opener.white !== undefined) !== (src.rule === 'allI')) return opener.white !== undefined ? 'Only Distillation breaks an Alkahest seal.' : 'Distillation breaks an Alkahest seal.';
    if (!subproofAccessible(st, a, here)) return `The seal ${stepRange(proof, a, b)} cannot be used here.`;
    if (subproofEnd(st, a) !== b) return `The seal created at ${stepNo(proof, a)} does not end at ${stepNo(proof, b)}.`;
    sub.push([proof[a]!.formula, proof[b]!.formula]);
  }
  const L = src.lines.map((k) => proof[k]!.formula);
  const C = ln.formula;
  const need = (nl: number, ns: number) => L.length === nl && sub.length === ns;
  const bad = `${RULE_LABEL[src.rule]} does not give this step.`;
  const ok = (b: boolean) => (b ? null : bad);
  switch (src.rule) {
    case 'R':
      return need(1, 0) ? ok(equals(L[0]!, C)) : bad;
    case 'andI':
      if (!need(2, 0) || C.kind !== 'and') return bad;
      // order-free: the new flask holds the two lines' facts, in any order and grouping
      if (opts.orderFree) return ok(equals(C, { kind: 'and', left: L[0]!, right: L[1]! }));
      return ok(equals(C.left, L[0]!) && equals(C.right, L[1]!));
    case 'andE': {
      const a = L[0];
      if (!need(1, 0) || a?.kind !== 'and') return bad;
      // order-free: any of its facts (or several of them, as one flask)
      if (opts.orderFree) return ok(isConjunctPart(C, a, keyFor(opts.orderFree)));
      return ok(equals(a.left, C) || equals(a.right, C));
    }
    case 'orI':
      return need(1, 0) && C.kind === 'or' ? ok(equals(C.left, L[0]!) || equals(C.right, L[0]!)) : bad;
    case 'orE': {
      const d = L[0];
      if (!need(1, 2) || d?.kind !== 'or') return bad;
      const [[a1, c1], [a2, c2]] = sub as [[Formula, Formula], [Formula, Formula]];
      return ok(equals(a1, d.left) && equals(a2, d.right) && equals(c1, C) && equals(c2, C));
    }
    case 'impI': {
      if (!need(0, 1) || C.kind !== 'imp') return bad;
      const [a, b] = sub[0]!;
      return ok(equals(a, C.left) && equals(b, C.right));
    }
    case 'impE': {
      const [x, y] = L;
      return need(2, 0) && x?.kind === 'imp' ? ok(equals(x.left, y!) && equals(x.right, C)) : bad;
    }
    case 'notI': {
      if (!need(0, 1) || C.kind !== 'not') return bad;
      const [a, b] = sub[0]!;
      return ok(equals(a, C.arg) && b.kind === 'bot');
    }
    case 'notE': {
      if (!need(2, 0) || C.kind !== 'bot') return bad;
      const [x, y] = L as [Formula, Formula];
      return ok((y.kind === 'not' && equals(y.arg, x)) || (x.kind === 'not' && equals(x.arg, y)));
    }
    case 'X':
      return need(1, 0) ? ok(L[0]!.kind === 'bot') : bad;
    case 'iffI': {
      // Workbench v2 (Sublimation, a plain recipe): A → B and B → A (either order) give A ↔ B
      if (!need(2, 0) || C.kind !== 'iff') return bad;
      const [x, y] = L as [Formula, Formula];
      const fits = (f: Formula, a: Formula, b: Formula) => f.kind === 'imp' && equals(f.left, a) && equals(f.right, b);
      return ok((fits(x, C.left, C.right) && fits(y, C.right, C.left)) || (fits(y, C.left, C.right) && fits(x, C.right, C.left)));
    }
    case 'iffE': {
      const [x, y] = L;
      if (!need(2, 0) || x?.kind !== 'iff') return bad;
      return ok((equals(x.left, y!) && equals(x.right, C)) || (equals(x.right, y!) && equals(x.left, C)));
    }
    case 'IP': {
      if (!need(0, 1)) return bad;
      const [a, b] = sub[0]!;
      return ok(a.kind === 'not' && equals(a.arg, C) && b.kind === 'bot');
    }
    case 'MT': {
      // A → B and ¬B (either order) give ¬A
      if (!need(2, 0) || C.kind !== 'not') return bad;
      const [x, y] = L as [Formula, Formula];
      const mt = (i: Formula, n: Formula) => i.kind === 'imp' && n.kind === 'not' && equals(n.arg, i.right) && equals(C.arg, i.left);
      return ok(mt(x, y) || mt(y, x));
    }
    case 'DS': {
      // A ∨ B and ¬A give B; A ∨ B and ¬B give A (either order of the two lines)
      if (!need(2, 0)) return bad;
      const [x, y] = L as [Formula, Formula];
      const ds = (d: Formula, n: Formula) =>
        d.kind === 'or' && n.kind === 'not' && ((equals(n.arg, d.left) && equals(C, d.right)) || (equals(n.arg, d.right) && equals(C, d.left)));
      return ok(ds(x, y) || ds(y, x));
    }
    case 'DNE': {
      // ¬¬A gives A
      const a = L[0];
      return need(1, 0) && a?.kind === 'not' && a.arg.kind === 'not' ? ok(equals(a.arg.arg, C)) : bad;
    }
    case 'DNI':
      // A gives ¬¬A
      return need(1, 0) && C.kind === 'not' && C.arg.kind === 'not' ? ok(equals(C.arg.arg, L[0]!)) : bad;
    case 'LEM':
      // Workbench v2 (Rebis): the single step A ∨ ¬A, from nothing
      return need(0, 0) && C.kind === 'or' && C.right.kind === 'not' ? ok(equals(C.right.arg, C.left)) : bad;
    case 'DEM':
      // De Morgan, all four shapes, either way round (Inversion)
      return need(1, 0) ? ok(deMorgan(L[0]!, C, equals) || deMorgan(C, L[0]!, equals)) : bad;
    case 'allE': {
      // ∀x φ gives φ[t/x]: t a stone, or a White Stone whose seal is open here (the scope check above)
      const a = L[0];
      if (!need(1, 0) || a?.kind !== 'all') return bad;
      // Opus 10 (after 10.2, orderless binding): any ONE bottle of the lid may be poured, the others stay on it (§11.4)
      const lid = lidOf(a)!;
      let why: string | null = bad;
      for (const v of lidsOpen('all', opts.orderFree) ? lid.vars : lid.vars.slice(0, 1)) {
        // an empty jar (its bottle stands nowhere) pours onto any stone
        if (!termsOf(lid.body).has(v)) {
          if (equals(pourBottle(a, v, v)!, C)) return null;
          continue;
        }
        for (const t of termsOf(C)) {
          if (isVar(t) || !equals(pourBottle(a, v, t)!, C)) continue;
          // poured onto a stone of the bench (lead, 13 Dec; any stone of the world when no level is in view), or a White
          // Stone or a pouch in reach (the scope checks above)
          if (isWhiteStone(t) || isHidden(t)) return null;
          if (!isStone(t)) why = 'Decantation pours onto a stone.';
          else if (opts.stones && !opts.stones.includes(t)) why = 'Decantation pours onto a stone on your bench.';
          else return null;
        }
      }
      return why;
    }
    case 'allI': {
      // an Alkahest seal on wsN ending in φ(wsN) gives ∀x φ(x); the White Stone may not stay in the law
      if (!need(0, 1) || C.kind !== 'all') return bad;
      const [a] = src.subproofs[0]!;
      const ws = (proof[a]!.source as { white?: string }).white!;
      const last = sub[0]![1];
      if (termsOf(C).has(ws)) return 'The White Stone cannot stay in the law.';
      // (on a shared white lid the new bottle may stand anywhere)
      return ok((lidsOpen('all', opts.orderFree) ? lidOf(C)!.vars : [C.v]).some((v) => equals(pourBottle(C, v, ws)!, last)));
    }
    case 'exE':
      // the whole rule is the pouch book's: checked above (pouches.bad)
      return need(1, 0) ? null : bad;
    case 'exI': {
      // φ(t) gives ∃x φ(x): ONE stone of the step (a stone, a White Stone or a pouch) melts, in some of its places or all
      const a = L[0];
      if (!need(1, 0) || !a || C.kind !== 'ex' || (a.kind === 'atom' && a.pred === WHITE_PRED)) return bad;
      const lid = lidOf(C)!;
      const stands = termsOf(lid.body);
      for (const v of lidsOpen('ex', opts.orderFree) ? lid.vars : lid.vars.slice(0, 1)) {
        // (the bottle stands somewhere: no empty red jar)
        if (stands.has(v) && [...termsOf(a)].some((t) => !isVar(t) && equals(pourBottle(C, v, t)!, a))) return null;
      }
      return bad;
    }
  }
}

/**
 * Opus 9: a White Stone lives only inside its own Alkahest seal (it never escapes onto an outer sheet, into a premise
 * or a closed seal's result). Every White Stone a line mentions must have its seal open around the line.
 */
function whiteScope(proof: Proof, st: Structure, i: number): string | null {
  const here = st.enclosing[i]!;
  for (const t of termsOf(proof[i]!.formula)) {
    if (!isWhiteStone(t)) continue;
    const opener = here.find((k) => (proof[k]!.source as { white?: string }).white === t);
    if (opener === undefined) return proof.slice(0, i).some((l) => (l.source as { white?: string }).white === t) ? 'The White Stone cannot leave its Alkahest seal.' : 'A White Stone comes only from the Alkahest.';
  }
  return null;
}

/**
 * Opus 11: a pouch never leaves the scope of its ∃ step. Every seal around the ∃ step must be open around each step that
 * mentions the pouch, so no closing card's result can carry it out, and it can't be found again once the seal is broken.
 */
function hiddenScope(proof: Proof, st: Structure, i: number, pouches: PouchBook): string | null {
  const r = pouchScope(proof[i]!.formula, i, st.enclosing[i]!, st.enclosing, pouches);
  return !r ? null : r.why === 'unknown' ? 'A pouch comes only from Fixation, on a step above.' : `${hiddenName(r.pouch)} cannot leave the seal its ∃ step stands in.`;
}

/** ¬(A ∧ B) ⟷ ¬A ∨ ¬B, ¬(A ∨ B) ⟷ ¬A ∧ ¬B: `from` is the jarred flask or dumbbell, `to` its inversion (either order of A and B) */
function deMorgan(from: Formula, to: Formula, equals: (a: Formula, b: Formula) => boolean): boolean {
  if (from.kind !== 'not' || (from.arg.kind !== 'and' && from.arg.kind !== 'or')) return false;
  const { left: A, right: B } = from.arg;
  const op = from.arg.kind === 'and' ? 'or' : 'and';
  if (to.kind !== op) return false;
  const nl = { kind: 'not', arg: A } as const;
  const nr = { kind: 'not', arg: B } as const;
  return (equals(to.left, nl) && equals(to.right, nr)) || (equals(to.left, nr) && equals(to.right, nl));
}

/** the inversion of ¬(A ∧ B) to ¬A ∨ ¬B: the one classical shape of De Morgan (the other three are constructive) */
export function classicalInversion(proof: Proof, i: number): boolean {
  const s = proof[i]?.source;
  if (s?.kind !== 'rule' || s.rule !== 'DEM') return false;
  const from = proof[s.lines[0]!]?.formula;
  return from?.kind === 'not' && from.arg.kind === 'and';
}

/**
 * A step made DIRECTLY by a dry rule (Workbench v2): Rectification ⊢ (¬¬E), Revivification (IP), Rebis (LEM), or the
 * classical Inversion (¬(A ∧ B) to ¬A ∨ ¬B). The wet way refuses exactly these; the coin rings exactly these.
 */
export function isDryRuleStep(proof: Proof, i: number): boolean {
  const s = proof[i]?.source;
  return s?.kind === 'rule' && (s.rule === 'DNE' || s.rule === 'IP' || s.rule === 'LEM' || classicalInversion(proof, i));
}

/** the steps of a proof made directly by a dry rule, in order (the coin's refusal rings these) */
export const dryRuleSteps = (proof: Proof): number[] => proof.flatMap((_, i) => (isDryRuleStep(proof, i) ? [i] : []));

/**
 * The dry way (Opus 8, B12; once "the Stone mark"): the lines on the dry way (via sicca). A Rectification, Revivification
 * or Rebis line, a classical Inversion (¬(A ∧ B) to ¬A ∨ ¬B), and every line that cites a line on the dry way (a seal
 * through its last line only), exactly as wet ink spreads (curriculum engine.py, _stone). The proof stays valid: the
 * mark only says "the masters of the wet way (via humida) would take a longer road". A dry tome page (Opus 9) is on it too.
 */
export function dryWayLines(proof: Proof): Set<number> {
  const stone = new Set<number>();
  proof.forEach((l, i) => {
    const s = l.source;
    // Opus 9: a tome page proved on the dry way carries the mark onto every sheet that cites it
    if (s.kind === 'tome' && s.dry) stone.add(i);
    if (s.kind !== 'rule') return;
    if (isDryRuleStep(proof, i)) stone.add(i);
    else if (s.lines.some((k) => stone.has(k)) || s.subproofs.some(([, b]) => stone.has(b))) stone.add(i);
  });
  return stone;
}

const isHonestyAtom = (f: Formula) => f.kind === 'atom' && f.pred === 'hon';

/**
 * Wet ink (Opus 7, as the curriculum checker engine.py): the indices of the wet (dashed) lines. A claim line is
 * wet; a rule line is wet when a line it cites directly is wet, or when the LAST line of a seal it cites is wet.
 * An assumption is never wet, so a seal with a wet scratch line inside still closes dry unless its last line is
 * wet. No dry line can cite a wet one, so blotting the wet lines leaves a sound proof.
 */
export function wetLines(proof: Proof): Set<number> {
  const wet = new Set<number>();
  proof.forEach((l, i) => {
    const s = l.source;
    if (s.kind === 'claim') wet.add(i);
    else if (s.kind === 'rule' && (s.lines.some((k) => wet.has(k)) || s.subproofs.some(([, b]) => wet.has(b)))) wet.add(i);
  });
  return wet;
}

/**
 * Opus 9 (lead, 13 Dec): an Alkahest seal's first line (the white stone) introduces a name and asserts nothing, so it
 * is never counted as a line (the Hermetic Seal's assumption is). It still stands on the sheet and can be cited.
 */
export const isUncounted = (l: Line): boolean => l.source.kind === 'assume' && !!l.source.white;
/**
 * The number a player sees for line i (lead, 14 Dec): the Alkahest row has NO step number (it is not a step), and the
 * counted steps are numbered 1, 2, 3… around it. For the Alkahest row itself (or a position past the end) this is the
 * number the next counted step there takes: so a seal's range "a–b" starts at its first numbered step.
 */
export function stepNo(proof: readonly Line[], i: number): number {
  if (i < 0) return i + 1;
  let n = 0;
  for (let k = 0; k < i && k < proof.length; k++) if (!isUncounted(proof[k]!)) n++;
  return n + 1 + Math.max(0, i - proof.length);
}
/** a seal's range as the player sees it: "first numbered step–last step" */
export const stepRange = (proof: readonly Line[], a: number, b: number): string => `${stepNo(proof, a)}–${stepNo(proof, b)}`;
/** the lines par counts: dry ink (wet ink is blotted at the end), not an Alkahest seal's white stone */
export const dryLineCount = (proof: Proof): number => {
  const wet = wetLines(proof);
  return proof.filter((l, i) => !wet.has(i) && !isUncounted(l)).length;
};

/**
 * After blotting: the proof without its wet lines, every citation renumbered. Sound, because no dry line cites a
 * wet one. `map[i]` is the new index of old line i (null for a wet line).
 */
export function blot(proof: Proof): { proof: Line[]; map: (number | null)[] } {
  const wet = wetLines(proof);
  const map: (number | null)[] = [];
  let k = 0;
  proof.forEach((_, i) => map.push(wet.has(i) ? null : k++));
  const m = (i: number) => map[i] ?? i;
  const out: Line[] = [];
  proof.forEach((l, i) => {
    if (wet.has(i)) return;
    const s = l.source;
    out.push(s.kind === 'rule' ? { ...l, source: { ...s, lines: s.lines.map(m), subproofs: s.subproofs.map(([a, b]) => [m(a), lastDry(b, a)] as const) } } : l);
  });
  // a cited seal whose last line was wet cannot be cited by a dry line, so its end is always dry; kept for safety
  function lastDry(b: number, a: number): number {
    let j = b;
    while (j > a && map[j] === null) j--;
    return m(j);
  }
  return { proof: out, map };
}

/** A proof proves `goal` when it checks and the goal stands on a dry line outside every seal. */
export function proves(proof: Proof, goal: Formula, opts: CheckOptions = {}): boolean {
  const equals = eqFor(opts.orderFree);
  const wet = wetLines(proof);
  // Opus 11: a pouch is no answer: you only know that some stone is in it
  if (mentionsHidden(goal)) return false;
  return (
    checkProof(proof, opts).length === 0 && proof.some((l, i) => l.depth === 0 && !wet.has(i) && equals(l.formula, goal))
  );
}

/** Steps = lines after the premises (tests, recalls, assumptions and rule lines all count). */
export function stepCount(proof: Proof): number {
  return proof.filter((l) => l.source.kind !== 'premise' && !isUncounted(l)).length;
}

export function justificationText(proof: Proof, i: number): string {
  const s = proof[i]!.source;
  switch (s.kind) {
    case 'premise':
      return 'premise';
    case 'book':
      return 'book';
    case 'tome':
      return 'tome';
    case 'test':
      return `${s.value ? 'Test (value)' : 'Test'}: ${s.prop}`;
    case 'recall':
      return `Recall: ${s.prop}`;
    case 'recalls':
      return 'Recalled facts';
    case 'assume':
      // Opus 9: the Alkahest seal's first line assumes nothing: it names a white stone
      return s.white ? 'white stone' : 'AS';
    case 'oath':
      return 'oath';
    case 'claim':
      return 'wet ink';
    case 'rule': {
      const parts = [
        ...s.lines.map((k) => String(stepNo(proof, k))),
        ...s.subproofs.map(([a, b]) => stepRange(proof, a, b)),
      ];
      return `${RULE_LABEL[s.rule]} ${parts.join(', ')}`.trim();
    }
  }
}
