/**
 * Checks on the curriculum verifier itself (the full par search runs in
 * `npm run verify:curriculum`, not in CI).
 */
import { describe, expect, it } from 'vitest';
import { checkProof } from '../src/core/proof';
import { ALL_LEVELS, RAW_LEVELS, parseC } from '../src/levels';
import { searchShortest } from '../src/verify/search';
import { checkLevel, unlocksByLevel } from '../src/verify/validity';

const U = unlocksByLevel();
const SMALL = ALL_LEVELS.filter((l) => l.par <= 8);

describe('par search', () => {
  it.each(SMALL.map((l) => [l.id, l] as const))('%s: pruned and unpruned search agree', (_, L) => {
    const a = searchShortest(L, U.get(L.id)!, 20000);
    const b = searchShortest(L, U.get(L.id)!, 20000, undefined, { noPrune: true });
    expect(a.kind).not.toBe('inconclusive');
    expect(b.kind).toBe(a.kind);
    if (a.kind === 'shorter' && b.kind === 'shorter') expect(a.lines.length).toBe(b.lines.length);
  });

  it.each(SMALL.map((l) => [l.id, l] as const))('%s: searching up to par finds a proof of at most par lines', (_, L) => {
    const r = searchShortest(L, U.get(L.id)!, 20000, undefined, { maxLines: L.par });
    expect(r.kind).toBe('shorter');
    if (r.kind === 'shorter') {
      expect(r.lines.length).toBeLessThanOrEqual(L.par);
      expect(checkProof(r.lines, { orderFree: L.orderFree })).toEqual([]);
    }
  });
});

describe('validity checker catches broken levels', () => {
  const pick = (id: string) => ({ L: ALL_LEVELS.find((l) => l.id === id)!, raw: RAW_LEVELS.find((l) => l.id === id)! });

  it('a rule used before its card is unlocked', () => {
    const { L, raw } = pick('1.2');
    const v = checkLevel({ ...L, cards: [] }, raw, U.get('1.2')!);
    expect(v.issues.map((i) => i.category)).toContain('unlocks');
  });
  it('a test result that is false in the world', () => {
    const { L, raw } = pick('1.1');
    const wrong = parseC('cit.red');
    const v = checkLevel({ ...L, goal: wrong, solution: [{ ...L.solution[0]!, formula: wrong }] }, raw, U.get('1.1')!);
    expect(v.issues.some((i) => i.category === 'world')).toBe(true);
  });
  it('a wrong par', () => {
    const { L, raw } = pick('2.1');
    expect(checkLevel({ ...L, par: 2 }, raw, U.get('2.1')!).issues.map((i) => i.category)).toContain('par');
  });
  it('a recall of a fact not known yet', () => {
    const { L, raw } = pick('1.5');
    expect(checkLevel({ ...L, knownAtStart: [] }, raw, U.get('1.5')!).issues.map((i) => i.category)).toContain('sources');
  });
  it('a test the bench does not offer', () => {
    const { L, raw } = pick('1.2');
    expect(checkLevel({ ...L, tests: [] }, raw, U.get('1.2')!).issues.map((i) => i.category)).toContain('unlocks');
  });
});
