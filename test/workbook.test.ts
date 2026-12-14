/**
 * Opus 10.1, the inscription ladder (PREDICATE-PROPOSAL §9.10): the counting key, tautologies refused, padding
 * (one step from a page or a counted statement) not counted, counts never undone by scrapping; the quill's states.
 */
import { describe, expect, it } from 'vitest';
import { parseC } from '../src/levels';
import { countsAs, emptyTome, inscribeLeaf, inscriptionKey, isTautology, oneStepFrom, scrap } from '../src/levels/tome';

const P = parseC;

describe('the counting key', () => {
  it('order-free ∧ and ∨, symmetric ↔, repeats dropped, bottles of a lid as a set, α', () => {
    expect(inscriptionKey(P('cit.fire & cit.hot'))).toBe(inscriptionKey(P('cit.hot & cit.fire')));
    expect(inscriptionKey(P('cit.fire + cit.hot'))).toBe(inscriptionKey(P('cit.hot + (cit.fire + cit.fire)')));
    expect(inscriptionKey(P('cit.fire <> cit.hot'))).toBe(inscriptionKey(P('cit.hot <> cit.fire')));
    expect(inscriptionKey(P('cit.fire > cit.hot'))).not.toBe(inscriptionKey(P('cit.hot > cit.fire')));
    expect(inscriptionKey(P('A x A y (x.fire & y.hot)'))).toBe(inscriptionKey(P('A y A x (x.fire & y.hot)')));
    expect(inscriptionKey(P('A x x.fire'))).toBe(inscriptionKey(P('A y y.fire')));
  });
});

describe('what counts', () => {
  it('a tautology never counts (its skeleton is true in every world)', () => {
    expect(isTautology(P('cit.fire > cit.fire'))).toBe(true);
    expect(isTautology(P('cit.fire + ~cit.fire'))).toBe(true);
    expect(isTautology(P('A x (x.fire > x.hot) > A x (x.fire > x.hot)'))).toBe(true);
    expect(isTautology(P('cit.fire > cit.hot'))).toBe(false);
    expect(countsAs(P('cit.fire > cit.fire'), [])).toBe('tautology');
  });
  it('padding: one Separation, Dissolution or Decantation from a page or a counted statement', () => {
    const law = P('A x (x.fire > x.hot)');
    expect(oneStepFrom(P('cit.fire > cit.hot'), law)).toBe(true);
    expect(oneStepFrom(P('A x (x.fire > x.hot) + cit.cold'), law)).toBe(true);
    expect(oneStepFrom(P('cit.fire'), P('cit.fire & cit.hot'))).toBe(true);
    expect(oneStepFrom(P('cit.cold > cit.hot'), law)).toBe(false);
    // any bottle of a lid
    expect(oneStepFrom(P('A x (sap.hard > ~rel.x.scr.sap)'), P('A x A y (y.hard > ~rel.x.scr.y)'))).toBe(true);
    expect(countsAs(P('cit.fire > cit.hot'), [], [law])).toBe('padding');
    expect(countsAs(P('A x (x.sulphur > x.hot)'), [], [law])).toBe('counts');
    expect(countsAs(P('A y (y.sulphur > y.hot)'), [P('A x (x.sulphur > x.hot)')], [law])).toBe('again');
  });
  it('the ladder counts distinct statements ever inscribed; scrapping never undoes a count; long proofs are remembered', () => {
    let t = emptyTome();
    t = inscribeLeaf(t, P('A x (x.sulphur > x.hot)'), { level: '10.1', day: 'd', lines: 4, dry: false });
    expect(t.counted).toHaveLength(1);
    t = inscribeLeaf(t, P('A y (y.sulphur > y.hot)'), { level: '10.1', day: 'd', lines: 4, dry: false });
    expect(t.counted).toHaveLength(1);
    t = scrap(t, t.pages[0]!.id);
    expect(t.counted).toHaveLength(1);
    t = inscribeLeaf(t, P('A x (x.glows > ~x.moon)'), { level: '10.1', day: 'd', lines: 21, dry: false });
    expect(t.counted).toHaveLength(2);
    expect(t.longest).toBe(21);
  });
});

import { checkProof } from '../src/core/proof';
import { levelById } from '../src/levels';
import { key } from '../src/core/formula';
describe('10.1: no model proof; the curriculum sample session (when exported) checks, and allows its inscriptions', () => {
  it('the sample checks step by step; each listed inscription is a top-level step of it', () => {
    const L = levelById('10.1')!;
    expect(L.workbook).toBe(true);
    expect(L.solution).toEqual([]);
    if (!L.sample) return; // the developer's stub has none
    expect(checkProof(L.sample, { orderFree: L.orderFree })).toEqual([]);
    for (const f of L.inscribable ?? []) expect(L.sample.some((l) => l.depth === 0 && key(l.formula) === key(parseC(f))), f).toBe(true);
  });
});
