/**
 * Opus 11's engine (∃): formulas and sameness, Volatilisation, Fixation and the pouch rule (PREDICATE-PROPOSAL §12, EXPORT-FORMAT
 * E1–E8), the places a pouch must never reach, and the par search. Nothing here is on show yet: test/opus11hidden.test.tsx.
 */
import { describe, expect, it } from 'vitest';
import { type Formula, bindKey, eqFor, equals, key, keyFor, lidOf, orderFreeKey, show, termsOf } from '../src/core/formula';
import { type GameState, applyRecipe, closeTwin, cursor, factsLearned, hiddensInReach, initialState, isSolved, openAlkahest, openSeal, openTwin, setActive } from '../src/core/game';
import { parse } from '../src/core/parse';
import { placesOf, volatilise } from '../src/core/places';
import { pouchBook } from '../src/core/pouches';
import { type Line, checkProof, proves, structure } from '../src/core/proof';
import { type Choice, type RecipeId, autoSealBind, bind, emptyBinding } from '../src/core/recipes';
import { readFormula, termName, truthOf } from '../src/core/world';
import { ALL_LEVELS, RAW_LEVELS, levelById, parseC, rowToLine } from '../src/levels';
import { EVERY_FEAT, UNJUDGED } from '../src/levels/achievements';
import { countsAs, inscribeWhy, oneStepFrom, quillOf } from '../src/levels/tome';
import { pickOptions } from '../src/core/decoys';
import { searchShortest } from '../src/verify/search';
import { pouchStones, unlocksByLevel } from '../src/verify/validity';
import fixture from './fixtures/crosscheck.json';

type Row = [number, string, string, (number | [number, number])[]?];
const P = (rows: Row[]): Line[] => rows.map(([d, f, rule, cites]) => rowToLine({ d, f, rule, cites: cites ?? [] }));
const messages = (rows: Row[], orderFree: 'bind' | 'bind2' = 'bind') => checkProof(P(rows), { orderFree }).map((d) => `${d.line + 1}: ${d.message}`);

/** a proof played with the cards */
class Play {
  s: GameState;
  constructor(givens: string[], orderFree: 'bind' | 'bind2' = 'bind', stones: string[] = []) {
    this.s = initialState({ givens: givens.map(parseC), orderFree, stones });
  }
  card(id: RecipeId, rows: number[], choice: Partial<Choice> = {}): string {
    let b = emptyBinding(id);
    const seal = autoSealBind(this.s.lines, cursor(this.s), id, eqFor(this.s.orderFree));
    if (seal) {
      if (!seal.ok) return seal.why.kind;
      b = seal.binding;
    }
    for (const [i, row] of rows.entries()) {
      const r = bind(this.s.lines, cursor(this.s), b, i, row - 1, eqFor(this.s.orderFree));
      if (!r.ok) return r.why.kind;
      b = r.binding;
    }
    const r = applyRecipe(this.s, b, { makeIndex: 0, free: {}, ...choice });
    if (!r.ok) return r.reason;
    this.s = r.state;
    return show(this.s.lines[this.s.lastAdded!]!.formula);
  }
  get ok() {
    return checkProof(this.s.lines, { orderFree: this.s.orderFree, stones: this.s.stones });
  }
}

describe('E1, E3: the ∃ formula and red lids', () => {
  const SOME = 'E x (x.glows & x.red)';
  it('parses the curriculum’s syntax and the game’s; keys read back; it reads aloud', () => {
    const f = parseC(SOME);
    expect(f.kind).toBe('ex');
    expect(key(parse(key(f)))).toBe(key(f));
    expect(equals(parse('∃y (light(y) & colour(y, red))'), f)).toBe(true);
    expect(readFormula(f)).toBe('For some stone x, x shines in the dark and x is red');
    expect(readFormula(parseC('hs2.hot'))).toBe('Hidden Stone Ⅱ is hot');
    expect(termName('hs10')).toBe('Hidden Stone Ⅹ');
    expect(termsOf(parseC('E x (rel.x.scr.hs1)'))).toEqual(new Set(['hs1']));
  });
  it('∃ and ∀ never match, under any sameness', () => {
    for (const s of [false, true, 'bind', 'bind2'] as const) {
      expect(eqFor(s)(parseC(SOME), parseC('A x (x.glows & x.red)')), String(s)).toBe(false);
      expect(eqFor(s)(parseC('A x A y (rel.x.scr.y)'), parseC('E x E y (rel.x.scr.y)')), String(s)).toBe(false);
      expect(eqFor(s)(parseC('A x E y (rel.x.scr.y)'), parseC('E y A x (rel.x.scr.y)')), String(s)).toBe(false);
      expect(eqFor(s)(parseC(SOME), parseC('E y (y.glows & y.red)')), String(s)).toBe(true);
    }
  });
  it('10.2 opens white lids only; red ones keep their order until 11.9 is won, and then a lid is of one tincture', () => {
    const [red, der] = ['E x E y (x.glows & rel.y.scr.x)', 'E y E x (x.glows & rel.y.scr.x)'].map(parseC) as [Formula, Formula];
    const [white, etihw] = ['A x A y (x.glows > rel.y.scr.x)', 'A y A x (x.glows > rel.y.scr.x)'].map(parseC) as [Formula, Formula];
    expect([false, true, 'bind', 'bind2'].map((s) => eqFor(s as never)(red, der))).toEqual([false, false, false, true]);
    expect([false, true, 'bind', 'bind2'].map((s) => eqFor(s as never)(white, etihw))).toEqual([false, false, true, true]);
    expect(bindKey(red)).not.toBe(bindKey(der));
    expect(keyFor('bind2')(red)).toBe(keyFor('bind2')(der));
    expect(orderFreeKey(red)).not.toBe(orderFreeKey(parseC('A x A y (x.glows & rel.y.scr.x)')));
    expect(lidOf(parseC('E x E y A z (rel.x.scr.y > z.red)'))).toMatchObject({ kind: 'ex', vars: ['x', 'y'], body: { kind: 'all' } });
  });
  it('the unlock token opens on 11.9, not before, and is no instrument', () => {
    const of = Object.fromEntries(ALL_LEVELS.filter((l) => l.world >= 10).map((l) => [l.id, l.orderFree]));
    expect(of['11.1']).toBe('bind');
    expect(of['11.9']).toBe('bind');
    expect(of['11.10']).toBe('bind2');
    expect(levelById('11.10')!.testsKnown).toEqual(levelById('10.8')!.testsKnown);
    expect([...unlocksByLevel().get('11.10')!.tests].filter((t) => /orderless|bind/i.test(t))).toEqual([]);
  });
  it('truth ranges over every stone, Star-iron too', () => {
    expect(truthOf(parseC('E x (x.air)'))).toBe(true);
    expect(truthOf(parseC('E x (x.yellow & x.blue)'))).toBe(false);
  });
});

// the curriculum's own negative tests, by name (their rows and engine.py's verdicts are in the cross-check fixture)
const REASON: Record<string, RegExp> = {
  'left the scope': /cannot leave the seal its ∃ step stands in|needs a new pouch|inside a broken seal/,
  'needs a new pouch': /needs a new pouch/,
  '3: EIN misapplied a new ∃ step needs a new pouch': /needs a new pouch/,
  'Distillation closes an Alkahest seal': /Distillation breaks an Alkahest seal/,
  'not the tincture poured into one hidden stone': /of one Hidden Stone/,
  'not the tincture poured': /of one Hidden Stone/,
  'Fixation needs a red tincture': /of one Hidden Stone/,
  'all ten velvet pouches': /All ten velvet pouches are in use in this proof/,
  'not accessible': /of one Hidden Stone|inside a broken seal/,
  'not that step with one stone melted': /∃I does not give this step/,
  'already has its pouch': /already gave Hidden Stone Ⅰ/,
  'R misapplied': /R does not give this step/,
};
const NEG = (fixture.cases as unknown as { kind: string; note: string; same: 'bind' | 'bind2'; bad: number; proof: [number, string, string, (number | [number, number])[]][] }[]).filter((c) => c.kind.startsWith('negtest'));
describe('§12: the curriculum’s Opus 11 negative tests', () => {
  it('27 of the 29 cases are judged by their steps (Recall and tests of a pouch are below)', () => expect(NEG).toHaveLength(27));
  it.each(NEG.map((c) => [c.kind.slice(8), c] as const))('%s', (_, c) => {
    const lines = c.proof.map(([d, f, rule, cites]) => rowToLine({ d, f, rule, cites }));
    const out = checkProof(lines, { orderFree: c.same });
    if (c.bad) {
      expect(out[0]!.line + 1).toBe(c.bad);
      expect(out.filter((d) => d.line + 1 === c.bad).map((d) => d.message).join(' ')).toMatch(REASON[c.note]!);
      return;
    }
    expect(out).toEqual([]);
    // two cases are wrong for what surrounds the proof
    if (c.note.includes('goal')) expect(proves(lines, parseC('hs1.glows'), { orderFree: c.same })).toBe(false);
    if (c.note.includes('W10')) for (const L of ALL_LEVELS.filter((l) => l.world <= 10)) expect(L.cards.filter((x) => x === 'volatilisation' || x === 'fixation'), L.id).toEqual([]);
  });
  it('h, i: no Recall, test, book page, tome page or given speaks of a pouch', () => {
    const base = P([[0, 'E x (x.glows)', 'BOOK'], [0, 'hs1.glows', 'EIN', [1]]]);
    for (const source of [{ kind: 'recall', prop: 'ruling' }, { kind: 'test', prop: 'colour' }, { kind: 'book', book: 'old book' }, { kind: 'tome', page: 'x' }, { kind: 'recalls', props: ['a', 'b'] }] as Line['source'][])
      expect(checkProof([...base, { formula: parseC('hs1.sun & hs1.hot'), depth: 0, source }]).map((d) => d.line), source.kind).toEqual([2]);
    expect(checkProof([{ formula: parseC('hs1.sun'), depth: 0, source: { kind: 'premise' } }]).map((d) => d.line)).toEqual([0]);
  });
});

describe('E2: Volatilisation, with the places the player chooses', () => {
  it('melts one, some or all places of one stone', () => {
    const f = parseC('~rel.sap.scr.sap');
    expect(placesOf(f)).toEqual(['sap', 'sap']);
    expect([[0], [1], [0, 1]].map((is) => show(volatilise(f, new Set(is))!))).toEqual(['∃x ¬scratches(x, sap)', '∃x ¬scratches(sap, x)', '∃x ¬scratches(x, x)']);
    const p = new Play(['~rel.sap.scr.sap', 'rel.sap.scr.cit']);
    expect(p.card('volatilisation', [1], { places: [1] })).toBe('∃x ¬scratches(sap, x)');
    // all of them by default, when the step names one stone
    expect(p.card('volatilisation', [1])).toBe('∃x ¬scratches(x, x)');
    // two stones: the player says which, and they never share a bottle
    expect(p.card('volatilisation', [2])).toBe('Choose the stone that melts.');
    expect(p.card('volatilisation', [2], { term: 'cit' })).toBe('∃x scratches(sap, x)');
    expect(p.card('volatilisation', [2], { places: [0, 1] })).toBe('Two different stones never melt into one bottle.');
    expect(p.card('volatilisation', [2], { places: [] })).toBe('Choose at least one place to melt.');
    expect(p.ok).toEqual([]);
  });
  it('takes a bottle shape the step does not use, and stops when all five are in it', () => {
    expect(show(volatilise(parseC('E x (rel.x.scr.cit)'), new Set([0]))!)).toBe('∃y ∃x scratches(x, y)');
    expect(volatilise(parseC('E x E y E z E w E v (rel.x.scr.y & rel.z.scr.w & rel.v.scr.cit)'), new Set([0]))).toBeNull();
  });
  it('melts a White Stone and a pouch, but never the Alkahest’s own row or ⊥', () => {
    const p = new Play(['E x (x.glows)']);
    p.s = openAlkahest(p.s);
    expect(p.card('volatilisation', [2])).toBe('wrongGlass');
    p.s = openSeal(p.s, parseC('ws1.hot'));
    expect(p.card('volatilisation', [3])).toBe('∃x quality(x, hot)');
    expect(p.card('fixation', [1])).toBe('light(hs1)');
    expect(p.card('volatilisation', [5])).toBe('∃x light(x)');
    expect(p.ok).toEqual([]);
    expect(messages([[1, '[ws1]', 'WS'], [1, 'E x (x.glows)', 'EI', [1]]])).toEqual(['2: ∃I does not give this step.']);
  });
});

describe('E2: Fixation, its pouches and their scope', () => {
  it('the same bottle of the same step gives the same pouch, wherever it is asked for; another step gives the next', () => {
    const p = new Play(['E x (x.glows)', 'E x (x.glows)']);
    expect(p.card('fixation', [1])).toBe('light(hs1)');
    expect(p.card('fixation', [1])).toBe('light(hs1)');
    expect(p.card('fixation', [2])).toBe('light(hs2)');
    p.s = openSeal(p.s, parseC('sal.red'));
    expect(p.card('fixation', [1])).toBe('light(hs1)');
    expect(p.ok).toEqual([]);
  });
  it('a shared red lid: each bottle has a pouch of its own, and the step remembers which it took', () => {
    const p = new Play(['E x E y (x.hard & y.nail)'], 'bind2');
    expect(p.card('fixation', [1], { bottle: 'y' })).toBe('∃x (hardness(x, hard) ∧ hardness(hs1, nail))');
    expect(p.s.lines.at(-1)!.source).toMatchObject({ rule: 'exE', bottle: 'y' });
    expect(p.card('fixation', [1], { bottle: 'x' })).toBe('∃y (hardness(hs2, hard) ∧ hardness(y, nail))');
    expect(p.card('fixation', [1], { bottle: 'y' })).toContain('hs1');
    expect(p.card('fixation', [1], { bottle: 'z' })).toBe('That bottle is not on this lid.');
    expect(p.ok).toEqual([]);
    // before 11.9 only the outer bottle pours
    expect(new Play(['E x E y (x.hard & y.nail)']).card('fixation', [1], { bottle: 'y' })).toBe('Only the outer bottle pours (the jars are nested).');
  });
  it('the bottle is known by its place, even when the lid’s bottles are interchangeable', () => {
    const p = new Play(['E x E y (x.glows & y.glows)'], 'bind2');
    p.card('fixation', [1], { bottle: 'x' });
    expect(p.card('fixation', [1], { bottle: 'y' })).toBe('∃x (light(x) ∧ light(hs2))');
    expect(p.card('fixation', [1], { bottle: 'x' })).toBe('∃y (light(hs1) ∧ light(y))');
    expect(p.ok).toEqual([]);
  });
  it('no closing card carries a pouch out of the seal it was found in; an outer pouch may go in and come out', () => {
    const p = new Play([]);
    p.s = openSeal(p.s, parseC('E x (x.glows)'));
    expect(p.card('fixation', [1])).toBe('light(hs1)');
    expect(p.card('alembic', [])).toBe('Hidden Stone Ⅰ was found inside this seal, so it can’t leave. End the seal on a step without it.');
    p.card('volatilisation', [2]);
    expect(p.card('alembic', [])).toBe('∃x light(x) → ∃x light(x)');
    expect(p.ok).toEqual([]);
    const q = new Play(['E x (x.glows)']);
    q.card('fixation', [1]);
    q.s = openSeal(q.s, parseC('hs1.red'));
    expect(q.card('alembic', [])).toBe('sealTooShort');
    q.card('pelican', [2]);
    expect(q.card('alembic', [])).toBe('colour(hs1, red) → light(hs1)');
    expect(q.ok).toEqual([]);
  });
  it('the ∀∃ ⊢ ∃∀ trap: Distillation refuses the pouch; the valid door ∃∀ ⊢ ∀∃ goes through', () => {
    const p = new Play(['A x E y (rel.x.scr.y + rel.y.scr.x)'], 'bind');
    p.s = openAlkahest(p.s);
    p.card('decantation', [1], { term: 'ws1' });
    p.card('fixation', [3]);
    expect(p.card('distillation', [])).toMatch(/^Hidden Stone Ⅰ was found inside this seal/);
    const q = new Play(['E y A x (rel.x.scr.y + rel.y.scr.x)'], 'bind');
    q.card('fixation', [1]);
    q.s = openAlkahest(q.s);
    expect(q.card('decantation', [2], { term: 'ws1' })).toBe('scratches(ws1, hs1) ∨ scratches(hs1, ws1)');
    q.card('volatilisation', [4], { term: 'hs1' });
    expect(q.card('distillation', [])).toBe('∀y ∃x (scratches(y, x) ∨ scratches(x, y))');
    expect(q.ok).toEqual([]);
  });
  it('Twin Retorts: one outer pouch serves both; a retort’s own pouch can’t come out; a step written into Retort I keeps the numbers', () => {
    const p = new Play(['E x (x.fire + x.earth)', '(E x (x.glows)) + (E x (x.glows))']);
    let r = openTwin(p.s, 1);
    if (!r.ok) throw new Error();
    // Retort II first: its ∃ step takes Ⅰ; the outer step, asked in Retort I (above it), takes Ⅱ; asked again in II it is still Ⅱ
    p.s = setActive(r.state, 0, 1);
    expect(p.card('fixation', [4])).toBe('light(hs1)');
    p.s = setActive(p.s, 0, 0);
    expect(p.card('fixation', [1])).toBe('element(hs2, fire) ∨ element(hs2, earth)');
    expect(p.s.lines.findIndex((l) => show(l.formula).includes('hs2'))).toBe(3);
    p.s = setActive(p.s, 0, 1);
    expect(hiddensInReach(p.s)).toEqual(['hs1', 'hs2']);
    expect(p.card('fixation', [1])).toBe('element(hs2, fire) ∨ element(hs2, earth)');
    expect(p.ok).toEqual([]);
    // both retorts end in the outer pouch's step: it comes out
    r = closeTwin(p.s, 0);
    expect(r.ok).toBe(true);
    if (r.ok) expect(checkProof(r.state.lines, { orderFree: 'bind' })).toEqual([]);
  });
  it('a pouch found only in Retort II is not in reach in Retort I until its ∃ step is fixed there too', () => {
    const p = new Play(['E x (x.glows)', 'cit.fire + cit.earth', 'A x (x.glows > x.sun)']);
    const r = openTwin(p.s, 1);
    if (!r.ok) throw new Error();
    p.s = setActive(r.state, 0, 1);
    p.card('fixation', [1]);
    p.s = setActive(p.s, 0, 0);
    expect(hiddensInReach(p.s)).toEqual([]);
    expect(p.card('decantation', [3], { term: 'hs1' })).toBe('That Hidden Stone is not in reach here.');
    expect(p.card('fixation', [1])).toBe('light(hs1)');
    expect(p.card('decantation', [3], { term: 'hs1' })).toBe('light(hs1) → ruling(hs1, sun)');
    expect(p.ok).toEqual([]);
  });
  it('ten pouches, and the eleventh is refused with the approved words; fixing an old bottle again is still allowed', () => {
    const p = new Play(Array.from({ length: 11 }, () => 'E x (x.glows)'));
    for (let i = 1; i <= 10; i++) expect(p.card('fixation', [i])).toBe(`light(hs${i})`);
    expect(p.card('fixation', [11])).toBe('All ten velvet pouches are in use in this proof.');
    expect(p.card('fixation', [3])).toBe('light(hs3)');
    expect(p.ok).toEqual([]);
  });
  it('a pouch’s number is free again when its step is undone (the book is worked out, never stored)', () => {
    const p = new Play(['E x (x.glows)', 'E x (x.red)']);
    const before = p.s;
    p.card('fixation', [1]);
    p.s = before;
    expect(p.card('fixation', [2])).toBe('colour(hs1, red)');
    expect(pouchBook(p.s.lines, structure(p.s.lines).enclosing, 'bind').home.get('hs1')).toEqual({ step: 1, at: 2 });
  });
  it('Decantation pours onto a pouch in scope beside the bench’s stones, and nowhere else', () => {
    const p = new Play(['E x (x.glows)', 'A x (x.glows > x.sun)'], 'bind', ['cit']);
    expect(p.card('decantation', [2], { term: 'hs1' })).toBe('That Hidden Stone is not in reach here.');
    p.card('fixation', [1]);
    expect(p.card('decantation', [2], { term: 'hs1' })).toBe('light(hs1) → ruling(hs1, sun)');
    expect(p.card('decantation', [2], { term: 'gol' })).toBe('Pour onto a stone on your bench.');
    expect(p.ok).toEqual([]);
  });
});

describe('E7: where a pouch must never go', () => {
  it('not the goal: a proof that reaches "Hidden Stone Ⅰ glows" solves nothing', () => {
    const p = new Play(['E x (x.glows)']);
    p.card('fixation', [1]);
    expect(isSolved(p.s, parseC('hs1.glows'))).toBe(false);
  });
  it('not the codex: 11.4 teaches nothing about its pouch, nor does any later level know a pouch', () => {
    const L = levelById('11.4')!;
    const s: GameState = { ...initialState({ givens: L.givens }), lines: L.solution };
    expect(L.solution.some((l) => l.depth === 0 && show(l.formula).includes('hs1'))).toBe(true);
    expect(factsLearned(s)).toEqual([]);
    for (const l of ALL_LEVELS) expect(l.knownAtStart.filter((f) => [...termsOf(f)].some((t) => /^[hw]s\d/.test(t))), l.id).toEqual([]);
  });
  it('not the tome: such a step is struck, with its own reason; ∃ statements may be pages, and one melted from a page is padding', () => {
    const lines = P([[0, 'E x (x.glows)', 'BOOK'], [0, 'hs1.glows', 'EIN', [1]], [0, 'hs1.glows + hs1.red', '+I', [2]], [0, 'E x (x.glows + x.red)', 'EI', [3]]]);
    expect(inscribeWhy(lines, 2, undefined)).toBe('pouch');
    expect(quillOf(lines, 2, undefined, [])).toEqual({ state: 'struck', why: 'hiddenStone' });
    expect(inscribeWhy(lines, 3, undefined)).toBeNull();
    expect(oneStepFrom(parseC('E x (x.glows)'), parseC('sal.glows'))).toBe(true);
    expect(oneStepFrom(parseC('E x (x.glows)'), parseC('sal.red'))).toBe(false);
    expect(countsAs(parseC('E x (x.glows + x.red)'), [])).toBe('counts');
  });
  it('the seal picker offers a pouch in scope, never one out of it, and never an open bottle', () => {
    const ctx = { use: 'seal' as const, levelId: 'x', attempt: 1, anchor: 'a', answer: parseC('hs1.fire'), goal: parseC('E x (x.dry)'), sheet: [parseC('E x (x.fire + x.earth)'), parseC('hs1.fire + hs1.earth'), parseC('hs2.red')], book: [], known: [], materials: ['cit'], families: new Set(['element', 'quality', 'colour']), negation: true };
    const out = pickOptions({ ...ctx, hiddens: ['hs1'] }).options.map((f) => show(f)).join(' ');
    expect(out).toContain('hs1');
    expect(out).not.toMatch(/hs2|\([xy][,)](?!.*[∃∀])/);
    expect(pickOptions({ ...ctx, answer: null }).options.map((f) => show(f)).join(' ')).not.toContain('hs');
  });
  it('the campaign check gives each outer pouch a real stone (11.5: a yellow one and a blue one)', () => {
    const L = levelById('11.5')!;
    const st = pouchStones(L.solution, L.orderFree);
    expect(truthOf(parseC(`${st.get('hs1')}.yellow & ${st.get('hs2')}.blue`))).toBe(true);
    // inside a seal the ∃ step is only assumed: no stone (11.3)
    expect(pouchStones(levelById('11.3')!.solution, 'bind').size).toBe(0);
  });
});

describe('Opus 11’s data', () => {
  const O11 = ALL_LEVELS.filter((l) => l.world === 11);
  it('eleven levels; every model proof checks on its own bench and wins at par, with no dry step', () => {
    expect(O11.map((l) => l.id)).toEqual(Array.from({ length: 11 }, (_, i) => `11.${i + 1}`));
    for (const L of O11) {
      expect(checkProof(L.solution, { orderFree: L.orderFree, stones: L.materials }), L.id).toEqual([]);
      expect(isSolved({ ...initialState({ givens: L.givens, orderFree: L.orderFree, stones: L.materials }), lines: L.solution }, L.goal), L.id).toBe(true);
    }
    expect(levelById('11.1')!.cards).toContain('volatilisation');
    expect(levelById('11.2')!.cards).not.toContain('fixation');
    expect(levelById('11.3')!.cards).toContain('fixation');
  });
  it('the Forger’s proof in 11.5 breaks at exactly the step the curriculum names', () => {
    const f = RAW_LEVELS.find((l) => l.id === '11.5')!.forgery!;
    expect(checkProof(f.proof.map(rowToLine), { orderFree: 'bind' }).map((d) => d.line + 1)).toEqual([f.bad]);
  });
  it('the three new feats have judges, and the curriculum’s routes earn them', () => {
    expect(UNJUDGED).toEqual([]);
    const lines = (k: string) => fixture.cases.find((c) => c.kind === `feat ${k}`)!.proof.map(([d, f, rule, cites]) => rowToLine({ d, f, rule, cites } as never));
    const earns = (id: string, level: string, proof: Line[]) => EVERY_FEAT.find((a) => a.id === id)!.judge({ level: levelById(level)!, lines: proof } as never);
    for (const [id, lv] of [['there-and-back', '11.9'], ['jewellers-answer', '11.2'], ['full-purse', '11.4']] as const) {
      expect(earns(id, lv, lines(id)), id).toBe(true);
      expect(earns(id, lv, levelById(lv)!.solution), `${id}: the model proof`).toBe(false);
    }
  });
});

describe('the par search knows both rules', () => {
  const U = unlocksByLevel();
  const run = (id: string, o: object = {}) => searchShortest(levelById(id)!, U.get(id)!, 60000, undefined, { book: levelById(id)!.book, ...o });
  it.each(['11.1', '11.2', '11.3', '11.4', '11.5', '11.9'])('%s: nothing shorter than par exists, and a proof at par is found', (id) => {
    const L = levelById(id)!;
    expect(run(id).kind).toBe('optimal');
    const r = run(id, { maxLines: L.par });
    expect(r.kind).toBe('shorter');
    if (r.kind === 'shorter') expect(proves(r.lines, L.goal, { orderFree: L.orderFree, stones: L.materials })).toBe(true);
  }, 90000);
  it('one more pouch than the model uses changes nothing (11.4, 11.5)', () => {
    for (const id of ['11.4', '11.5']) expect(run(id, { pouches: 1 }).kind, id).toBe('optimal');
  }, 90000);
  it('it never finds the Forger’s stone: one yellow and blue (11.5), nor the ∀∃ ⊢ ∃∀ door', () => {
    const L = levelById('11.5')!;
    const forged = { ...L, goal: parseC('E x (x.yellow & x.blue)') };
    expect(searchShortest(forged, U.get('11.5')!, 60000, undefined, { book: [], maxLines: 7 }).kind).toBe('optimal');
    const door = { ...levelById('11.9')!, givens: [parseC('A x E y (rel.x.scr.y + rel.y.scr.x)')], goal: parseC('E y A x (rel.x.scr.y + rel.y.scr.x)') };
    expect(searchShortest(door, U.get('11.9')!, 60000, undefined, { book: [], maxLines: 7 }).kind).toBe('optimal');
  }, 120000);
});
