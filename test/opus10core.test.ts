/**
 * Opus 10 M1 (core): multi-bottle jars (orderless binding after 10.2, PREDICATE-PROPOSAL §11), the sameness key,
 * one pour per step from any bottle of a shared lid, and goal-free levels (10.1 Tome Tinkering, §9.10).
 * Built against stubs until the curriculum export for Opus 10 lands (EXPORT-FORMAT.md).
 */
import { describe, expect, it } from 'vitest';
import { NO_GOAL, bindEquals, bindKey, eqFor, equals, isNoGoal, keyFor, lidOf, orderFreeEquals, pourBottle, rotateLid } from '../src/core/formula';
import { checkProof, dryLineCount } from '../src/core/proof';
import { RECIPES, bind, emptyBinding, fire } from '../src/core/recipes';
import { initialState, isSolved } from '../src/core/game';
import { type LevelDef, type RawRow, levelById, parseC, rowToLine } from '../src/levels';
import { searchShortest } from '../src/verify/search';
import { checkLevel, unlocksByLevel } from '../src/verify/validity';

const P = parseC;
const phi = 'A x A y (x.fire & y.hot)';
const psi = 'A y A x (x.fire & y.hot)';

describe('the sameness key with orderless binding (§11.3)', () => {
  it('∀x∀y φ, ∀y∀x φ and a renaming that swaps the bottles are one formula; nested jars without a lid stay apart', () => {
    expect(bindEquals(P(phi), P(psi))).toBe(true);
    expect(bindEquals(P('A x A y (x.fire & y.hot)'), P('A y A x (y.fire & x.hot)'))).toBe(true); // a renaming
    expect(bindEquals(P('A x A y (x.fire & y.hot)'), P('A z A w (w.hot & z.fire)'))).toBe(true); // + order-free ∧
    expect(bindEquals(P('A x A y rel.x.scr.y'), P('A x A y rel.y.scr.x'))).toBe(true);
    expect(bindEquals(P('A x A y rel.x.scr.y'), P('A x rel.x.scr.x'))).toBe(false);
    // a connective between the jars: two lids, never merged
    expect(bindEquals(P('A x (x.fire > A y (x.hot & y.hot))'), P('A y (y.fire > A x (y.hot & x.hot))'))).toBe(true); // a renaming only
    expect(bindEquals(P('A x (x.fire > A y y.hot)'), P('A y (y.hot > A x x.fire)'))).toBe(false);
    // three bottles: any of the 6 orders
    expect(bindEquals(P('A x A y A z ((x.fire & y.hot) > rel.x.scr.z)'), P('A z A x A y ((x.fire & y.hot) > rel.x.scr.z)'))).toBe(true);
  });
  it('before the unlock, the order of nested jars matters (strict and order-free sameness keep them apart)', () => {
    expect(equals(P(phi), P(psi))).toBe(false);
    expect(orderFreeEquals(P(phi), P(psi))).toBe(false);
    expect(eqFor(true)(P(phi), P(psi))).toBe(false);
    expect(eqFor('bind')(P(phi), P(psi))).toBe(true);
    expect(keyFor('bind')(P(phi))).toBe(bindKey(P(psi)));
  });
  it('a lid: its bottles outermost first; rotating a bottle to the outside; pouring one bottle leaves the others on the lid', () => {
    expect(lidOf(P('A x A y A z (x.fire & y.hot & z.dry)'))!.vars).toEqual(['x', 'y', 'z']);
    expect(lidOf(P('A x (x.fire > A y y.hot)'))!.vars).toEqual(['x']);
    expect(equals(rotateLid(P(phi), 'y'), P('A y A x (x.fire & y.hot)'))).toBe(true);
    expect(equals(pourBottle(P(phi), 'y', 'cit')!, P('A x (x.fire & cit.hot)'))).toBe(true);
    expect(equals(pourBottle(P(phi), 'x', 'cit')!, P('A y (cit.fire & y.hot)'))).toBe(true);
  });
});

/**
 * the 10.2 model proof (§11.1: 4 Alkahest rows) as curriculum rows. Workbench v2: Sublimation takes two alembics, so
 * each seal is broken by an Alembic first (par 11 + 2 = 13, provisional until the curriculum's v2 export).
 */
const ROWS: RawRow[] = [
  { d: 1, f: phi, rule: 'AS', cites: [] },
  { d: 2, f: '[ws1]', rule: 'WS', cites: [] },
  { d: 3, f: '[ws2]', rule: 'WS', cites: [] },
  { d: 3, f: 'A y (ws2.fire & y.hot)', rule: 'AE', cites: [1] },
  { d: 3, f: 'ws2.fire & ws1.hot', rule: 'AE', cites: [4] },
  { d: 2, f: 'A x (x.fire & ws1.hot)', rule: 'AI', cites: [[3, 5]] },
  { d: 1, f: psi, rule: 'AI', cites: [[2, 6]] },
  { d: 0, f: `(${phi}) > (${psi})`, rule: '>I', cites: [[1, 7]] },
  { d: 1, f: psi, rule: 'AS', cites: [] },
  { d: 2, f: '[ws3]', rule: 'WS', cites: [] },
  { d: 3, f: '[ws4]', rule: 'WS', cites: [] },
  { d: 3, f: 'A x (x.fire & ws4.hot)', rule: 'AE', cites: [9] },
  { d: 3, f: 'ws3.fire & ws4.hot', rule: 'AE', cites: [12] },
  { d: 2, f: 'A y (ws3.fire & y.hot)', rule: 'AI', cites: [[11, 13]] },
  { d: 1, f: phi, rule: 'AI', cites: [[10, 14]] },
  { d: 0, f: `(${psi}) > (${phi})`, rule: '>I', cites: [[9, 15]] },
  { d: 0, f: `${phi} <> ${psi}`, rule: '<>I', cites: [8, 16] },
] as unknown as RawRow[];

describe('10.2 The Two Bottles: the exchange law, with nested jars (before the unlock)', () => {
  const proof = ROWS.map(rowToLine);
  it('the model proof checks with the jars nested (order-free ∧ as from 4.7), par 13 (provisional: was 11)', () => {
    expect(checkProof(proof, { orderFree: true })).toEqual([]);
    expect(dryLineCount(proof)).toBe(13);
  });
  it('after the unlock the same proof still checks (orderless binding only adds sameness)', () => {
    expect(checkProof(proof, { orderFree: 'bind' })).toEqual([]);
  });
});

describe('Decantation from a shared lid (§11.4: one pour per step, any bottle)', () => {
  const law = 'A x A y A z ((x.fire & y.hot) > rel.x.scr.z)';
  const rows = (f: string): RawRow[] => [{ d: 0, f: law, rule: 'GIVEN', cites: [] }, { d: 0, f, rule: 'AE', cites: [1] }] as unknown as RawRow[];
  it('with orderless binding, any one bottle may pour first; the others stay on the lid', () => {
    for (const f of ['A y A z ((cit.fire & y.hot) > rel.cit.scr.z)', 'A x A z ((x.fire & cit.hot) > rel.x.scr.z)', 'A x A y ((x.fire & y.hot) > rel.x.scr.cit)'])
      expect(checkProof(rows(f).map(rowToLine), { orderFree: 'bind' }), f).toEqual([]);
  });
  it('without it, only the outer bottle pours', () => {
    expect(checkProof(rows('A y A z ((cit.fire & y.hot) > rel.cit.scr.z)').map(rowToLine), { orderFree: true })).toEqual([]);
    expect(checkProof(rows('A x A z ((x.fire & cit.hot) > rel.x.scr.z)').map(rowToLine), { orderFree: true })).not.toEqual([]);
  });
  it('one pour pours one bottle: two at once is refused', () => {
    expect(checkProof(rows('A z ((cit.fire & cit.hot) > rel.cit.scr.z)').map(rowToLine), { orderFree: 'bind' })).not.toEqual([]);
  });
  it('the card: Decantation fires with a chosen bottle only under orderless binding', () => {
    const proof = [rowToLine({ d: 0, f: law, rule: 'GIVEN', cites: [] } as unknown as RawRow)];
    const at = 1;
    let b = emptyBinding('decantation');
    const r = bind(proof, at, b, 0, 0, equals);
    expect(r.ok).toBe(true);
    b = (r as { binding: typeof b }).binding;
    const ok = fire(proof, at, b, { makeIndex: 0, free: {}, term: 'cit', bottle: 'y' }, { orderFree: 'bind' });
    expect(ok.ok && equals(ok.line.formula, P('A x A z ((x.fire & cit.hot) > rel.x.scr.z)'))).toBe(true);
    const nested = fire(proof, at, b, { makeIndex: 0, free: {}, term: 'cit', bottle: 'y' }, { orderFree: true });
    expect(nested.ok).toBe(false);
    void RECIPES;
  });
});

describe('par search with orderless binding', () => {
  const base = levelById('9.3')!;
  const U = unlocksByLevel().get('9.3')!;
  it('the exchange law is one step once jars share a lid; nested, it takes the seals', () => {
    const L: LevelDef = { ...base, id: '10.x', givens: [P(phi)], goal: P(psi), book: [], par: 9, materials: [], solution: [], orderFree: 'bind' };
    const r = searchShortest(L, U, 20_000, undefined, { book: [], maxLines: 3 });
    expect(r.kind).toBe('shorter');
    const nested = searchShortest({ ...L, orderFree: true }, U, 20_000, undefined, { book: [], maxLines: 3 });
    expect(nested.kind).not.toBe('shorter');
  });
});

describe('goal-free levels (10.1 Tome Tinkering, §9.10)', () => {
  it('a workbook is never solved: it ends with Close the workbook', () => {
    const s = initialState({ givens: [P('cit.yellow')] } as never);
    expect(isNoGoal(NO_GOAL)).toBe(true);
    expect(isSolved(s, NO_GOAL)).toBe(false);
    expect(isSolved(s, P('cit.yellow'))).toBe(true);
  });
  it('the validity check of a workbook: no model proof, no givens, no instruments, every found volume, all pages true', () => {
    const base = levelById('9.3')!;
    const W: LevelDef = { ...base, id: '10.1', world: 10, goal: NO_GOAL, par: 0, givens: [], solution: [], tests: [], supply: 0, workbook: true, allVolumes: true, volume: null };
    const v = checkLevel(W, { proof: [], oath: [], claims: [] } as never, unlocksByLevel().get('9.3')!);
    expect(v.issues).toEqual([]);
    const bad = checkLevel({ ...W, tests: ['colour'], allVolumes: false }, { proof: [], oath: [], claims: [] } as never, unlocksByLevel().get('9.3')!);
    expect(bad.issues.map((i) => i.category).sort()).toEqual(['sources', 'unlocks']);
  });
});
