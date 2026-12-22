/**
 * Checks on the curriculum verifier itself (the full par search runs in
 * `npm run verify:curriculum`, not in CI).
 */
import { describe, expect, it } from 'vitest';
import { checkProof, dryLineCount } from '../src/core/proof';
import { ALL_LEVELS, RAW_LEVELS, parseC } from '../src/levels';
import { searchShortest, setupLevel } from '../src/verify/search';
import { volumeFor } from '../src/levels/volumes';
import { checkLevel, unlocksByLevel } from '../src/verify/validity';

const U = unlocksByLevel();
// (a workbook, 10.1, has no goal and no par: never searched)
// (11.8 and 11.10: with Rectification's double jars, or five stones on three bottles, their spaces are too large for a test; the
// curriculum's fastsearch.cpp proves both optimal. test/opus11core.test.ts has more on Opus 11)
const SMALL = ALL_LEVELS.filter((l) => l.par <= 8 && !l.workbook && !['11.8', '11.10'].includes(l.id));
// Opus 9: the quantifier levels' closure is larger (a law's instances on every stone): a longer budget and timeout
const BUDGET = (L: { world: number }) => (L.world >= 9 ? 60000 : 20000);
const SLOW = 90000;
/**
 * "Finds a proof up to par" is budgeted in search nodes, not wall time, so a loaded machine (the full suite) can't
 * turn it inconclusive: the search reads its clock every 2048 nodes, and this clock counts those reads. 9.3, the
 * largest, needs about 17M nodes (~8,300 reads); the budget allows 64M. Its timeout is generous for the same reason.
 */
const NODE_BUDGET = 64_000_000 / 2048;
const nodeClock = () => {
  let reads = 0;
  return () => reads++;
};
const FIND_TIMEOUT = 400000;

describe('par search', () => {
  it.each(SMALL.map((l) => [l.id, l] as const))('%s: pruned and unpruned search agree', (_, L) => {
    // the pruning cross-check runs on the level's own pages (the whole-volume search is npm run verify:curriculum's)
    const a = searchShortest(L, U.get(L.id)!, BUDGET(L), undefined, { book: L.book });
    const b = searchShortest(L, U.get(L.id)!, BUDGET(L), undefined, { noPrune: true, book: L.book });
    expect(a.kind).not.toBe('inconclusive');
    expect(b.kind).toBe(a.kind);
    if (a.kind === 'shorter' && b.kind === 'shorter') expect(a.lines.length).toBe(b.lines.length);
  }, SLOW);

  it.each(SMALL.map((l) => [l.id, l] as const))('%s: searching up to par finds a proof of at most par lines', (_, L) => {
    const r = searchShortest(L, U.get(L.id)!, NODE_BUDGET, nodeClock(), { maxLines: L.par, book: L.book });
    expect(r.kind).toBe('shorter');
    if (r.kind === 'shorter') {
      expect(dryLineCount(r.lines)).toBeLessThanOrEqual(L.par);
      expect(checkProof(r.lines, { orderFree: L.orderFree })).toEqual([]);
    }
  }, FIND_TIMEOUT);
});

describe('par search reads the whole Opus volume', () => {
  it('every page of the volume is an optional premise (book moves), the level’s own pages included', () => {
    const L = ALL_LEVELS.find((l) => l.id === '3.2')!; // no page of its own: the volume still offers Opus 3's pages
    const S = setupLevel(L, U.get(L.id)!);
    const vol = volumeFor(L)!;
    expect(S.bookMoves.length).toBe(vol.pages.length);
    for (const p of vol.pages) expect(S.U.id(p.formula)).toBeDefined();
    const own = setupLevel(L, U.get(L.id)!, L.book);
    expect(own.bookMoves).toEqual([]);
  });
  it('3.1 with the whole volume: still no proof under par, and a par proof is found', () => {
    const L = ALL_LEVELS.find((l) => l.id === '3.1')!;
    expect(searchShortest(L, U.get(L.id)!, 20000).kind).toBe('optimal');
    const r = searchShortest(L, U.get(L.id)!, 20000, undefined, { maxLines: L.par });
    expect(r.kind).toBe('shorter');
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
