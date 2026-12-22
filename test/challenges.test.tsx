// @vitest-environment jsdom
/**
 * Star challenges (src/levels/challenges.ts). The routes in fixtures/starRoutes.json are the curriculum's own (v2/stars.py), with 10.5's.
 */
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { equals, eqFor } from '../src/core/formula';
import { type Proof, checkProof } from '../src/core/proof';
import { key } from '../src/core/formula';
import { LEVELS, RAW_LEVELS, levelById, parseC, rowToLine } from '../src/levels';
import { CHALLENGES, challengeMet, challengeOf } from '../src/levels/challenges';
import { type WinRecord, winRecord } from '../src/levels/library';
import { RUNS } from '../src/ui/Opus5Screens';
import { current, migrateProgress, useStore } from '../src/state/store';
import { App } from '../src/ui/App';
import routes from './fixtures/starRoutes.json';

const S = () => useStore.getState();
const listing = (src: string): Proof =>
  src.split('\n').map((r) => {
    const [f, rule, cites] = r.split(' ; ');
    const d = /^\|*/.exec(f!)![0].length;
    return rowToLine({ d, f: f!.slice(d), rule: rule!, cites: (cites ?? '').split(',').filter(Boolean).map((c) => (c.includes('-') ? (c.split('-').map(Number) as [number, number]) : Number(c))) } as never);
  });
const rec = (lines: Proof): WinRecord => winRecord(lines, { onOffer: ['descension', 'precipitation', 'rebis', 'decantation'], hint: 0, bookHint: false });
const judge = (id: string, lines: Proof, o: { marks?: string[]; slips?: number } = {}) => CHALLENGES[id]!.met({ lines, win: rec(lines), marks: new Set(o.marks ?? []), slips: o.slips ?? 0 });
const save = (o: object = {}) => ({ levels: {}, ...o });

beforeAll(() => {
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class { observe() {} disconnect() {} };
  Element.prototype.scrollIntoView = () => {};
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
});
beforeEach(() => {
  sessionStorage.clear();
  S().resetProgress();
  S().skipTutorial();
});
afterEach(() => cleanup());

describe('what is a challenge, and when it is met', () => {
  it('each comes from the curriculum’s own star text, and none is about hints or par alone', () => {
    for (const id of Object.keys(CHALLENGES)) expect(RAW_LEVELS.find((l) => l.id === id)!.star, id).not.toMatch(/^(No hints|Use no hints|Par.*|—)$/);
    for (const c of Object.values(CHALLENGES)) expect(c.text).toMatch(/^[a-z].*\.$/);
  });
  for (const [id, [src, n]] of Object.entries(routes as unknown as Record<string, [string, number]>))
    it(`${id}: the star route is a proof of ${n} steps and meets it; the proof at par does not`, () => {
      const L = levelById(id)!;
      const lines = listing(src);
      expect(checkProof(lines, { orderFree: L.orderFree })).toEqual([]);
      expect(eqFor(L.orderFree)(lines.at(-1)!.formula, L.goal)).toBe(true);
      expect(rec(lines).n).toBe(n);
      expect(judge(id, lines)).toBe(true);
      expect(judge(id, L.solution)).toBe(false);
    });
  it('the runs agree with the Notebook’s "where it beats par" tiles', () => {
    for (const [id, c] of Object.entries(CHALLENGES)) {
      const n = /^win in (\d+) steps/.exec(c.text)?.[1];
      if (n) expect(Object.values(RUNS).flat().some((r) => r!.level === id && r!.lines === Number(n)), id).toBe(true);
    }
  });
  it('without a test: a proof at par can go either way, so it is worth asking', () => {
    for (const id of ['2.5', '3.1', '3.4', '3.6', '6.2']) {
      const L = levelById(id)!;
      expect(judge(id, L.solution), id).toBe(true);
      // the same proof with one recalled fact read off an instrument of this bench instead
      const k = L.solution.findIndex((l) => l.source.kind === 'recall' && L.tests.includes((l.source as { prop: string }).prop as never));
      expect(k, id).toBeGreaterThanOrEqual(0);
      const tested = L.solution.map((l, i) => (i === k ? { ...l, source: { kind: 'test' as const, prop: (l.source as { prop: string }).prop } } : l)) as Proof;
      expect(judge(id, tested), id).toBe(false);
    }
    const L = levelById('4.1')!;
    expect(judge('4.1', L.solution)).toBe(false);
    expect(L.knownAtStart.some((f) => equals(f, parseC('pyr.base')) || equals(f, parseC('pyr.fine')))).toBe(true);
  });
  it('1.4 needs both routes, 2.4 an attempt without a wrong tap, 7.3 no use of step 1', () => {
    expect(judge('1.4', levelById('1.4')!.solution, { marks: ['roads:test'] })).toBe(false);
    expect(judge('1.4', levelById('1.4')!.solution, { marks: ['roads:test', 'roads:notest'] })).toBe(true);
    expect(judge('2.4', levelById('2.4')!.solution, { slips: 1 })).toBe(false);
    expect(judge('2.4', levelById('2.4')!.solution)).toBe(true);
    const p = levelById('7.3')!.solution;
    expect(judge('7.3', p)).toBe(true);
    const cites = [...p.slice(0, 5), { ...p[0]!, source: { kind: 'rule' as const, rule: 'R' as const, lines: [0], subproofs: [] } }, ...p.slice(5)] as Proof;
    expect(judge('7.3', cites)).toBe(false);
  });
  it('11.6: under par with a page of the Tome', () => {
    const lines = listing('E x (x.fire + x.earth) ; GIVEN\nA x ((x.fire + x.earth) > x.dry) ; BOOK\nhs1.fire + hs1.earth ; EIN ; 1\n(hs1.fire + hs1.earth) > hs1.dry ; AE ; 2\nhs1.dry ; >E ; 4,3\nE x x.dry ; EI ; 5');
    expect(judge('11.6', lines)).toBe(false);
    expect(judge('11.6', lines.map((l, i) => (i === 1 ? { ...l, source: { kind: 'tome', page: 'p1' } } : l)) as Proof)).toBe(true);
    expect(judge('11.6', levelById('11.6')!.solution)).toBe(false);
  });
});

describe('no spoilers', () => {
  it('a secret-recipe challenge waits for its recipe, 11.6’s for the Tome', () => {
    expect(challengeOf(save(), '5.7')).toBeNull();
    expect(challengeOf(save({ levels: { '5.5': {} } }), '5.7')).toEqual({ text: 'win in 4 steps with the secret recipe Descension.', met: false });
    expect(challengeOf(save({ levels: { '5.7': {} } }), '5.8')).toBeNull();
    expect(challengeOf(save({ levels: { '8.3': {} } }), '8.5')).toBeNull();
    expect(challengeOf(save({ levels: { '8.4': {} } }), '8.5')?.met).toBe(false);
    expect(challengeOf(save(), '11.6')).toBeNull();
    expect(challengeOf(save({ tome: {} }), '11.6')?.met).toBe(false);
    expect(challengeOf(save(), '8.3')).toBeNull();
  });
});

describe('old saves', () => {
  const wins = (id: string, lines: Proof, o: Partial<WinRecord> = {}) => save({ wins: { [id]: [{ ...rec(lines), ...o }] } });
  it('a stored win that proves it counts; one that does not, or none, shows as not yet', () => {
    for (const [id, [src]] of Object.entries(routes as unknown as Record<string, [string, number]>)) if (id !== '8.9') expect(challengeMet(wins(id, listing(src)), id), id).toBe(true);
    expect(challengeMet(save({ wetWay: ['8.9'] }), '8.9')).toBe(true);
    expect(challengeMet(wins('3.1', levelById('3.1')!.solution), '3.1')).toBe(true);
    expect(challengeMet(wins('7.3', levelById('7.3')!.solution, { dashed: 2 }), '7.3')).toBe(false);
    expect(challengeMet(save({ featMarks: ['roads:test', 'roads:notest'] }), '1.4')).toBe(true);
    expect(challengeMet(save({ masterStamp: ['11.6'] }), '11.6')).toBe(true);
    for (const id of Object.keys(CHALLENGES)) expect(challengeMet(save({ levels: { [id]: { stars: 3, bestLines: 1 } } }), id), id).toBe(false);
  });
  it('a record from before the rules changed is no proof (Rebis with no step of its own; Sublimation’s mirror seal)', () => {
    const old = (id: string, drop: string) => {
      const r = rec(listing((routes as unknown as Record<string, [string, number]>)[id]![0]));
      return save({ wins: { [id]: [{ ...r, rules: r.rules.filter((x) => x !== drop) }] } });
    };
    expect(challengeMet(old('8.5', 'orE'), '8.5')).toBe(false);
    expect(challengeMet(old('7.9', 'impI'), '7.9')).toBe(false);
  });
  it('a migrated save keeps its stars and reads its old wins under the new level numbers', () => {
    const r = rec(listing(routes['8.8'][0] as string));
    const p = { ...S().progress, levels: { '8.7': { stars: 2, bestLines: 5 } }, wins: { '8.7': [r] } };
    const { progress } = migrateProgress({ progress: p }, 13);
    expect(progress.levels['8.8']).toEqual({ stars: 2, bestLines: 5 });
    expect(challengeMet(progress, '8.8')).toBe(true);
  });
});

describe('on screen', () => {
  const winBar = () => document.querySelector('.winbar .challenge')?.textContent ?? null;
  const settle = () => act(() => useStore.setState({ session: { ...S().session!, fired: null } }));
  it('3.1: not yet with a test, met without one; stars and par untouched; remembered, and marked in the list', () => {
    const L = levelById('3.1')!;
    const play = (test: boolean) => {
      act(() => S().openLevel('3.1'));
      act(() => S().addBookPage(L.book[0]!));
      if (test) (S().runTest(), S().addTestResult(parseC('rub.fire'), 'element'));
      else act(() => S().recall(parseC('rub.fire'), 'element'));
      act(() => S().selectCard('projection'));
      for (const r of [0, 1]) act(() => S().clickRow(r));
      expect(S().session!.won).toBe(true);
      settle();
    };
    play(true);
    render(<App />);
    expect(winBar()).toBe('Challenge: win without a test. Not yet.');
    expect(S().progress.levels['3.1']!.stars).toBe(3);
    cleanup();
    play(false);
    render(<App />);
    expect(winBar()).toBe('Challenge met: win without a test.');
    expect(S().progress.challenges).toEqual(['3.1']);
    cleanup();
    play(true); // once met, it stays met
    render(<App />);
    expect(winBar()).toBe('Challenge met: win without a test.');
    act(() => S().toLevelSelect());
    expect([...document.querySelectorAll('.challengelist')].map((e) => e.closest<HTMLElement>('.levelbtn')!.dataset.level)).toEqual(['3.1']);
  });
  it('a level without one shows no line', () => {
    act(() => S().openLevel('1.1'));
    act(() => void S().runTest());
    act(() => S().addTestResult(levelById('1.1')!.goal, 'colour'));
    settle();
    render(<App />);
    expect(document.querySelector('.winbar')).not.toBeNull();
    expect(winBar()).toBeNull();
  });
});

describe('the workbook’s seal: build your own', () => {
  const $ = (sel: string) => document.querySelector<HTMLButtonElement>(sel)!;
  const tap = (sel: string) => fireEvent.click($(sel));
  const open = (id: string) => {
    act(() => S().openLevel(id));
    render(<App />);
  };
  const sealed = () => key(current(S().session!).lines.at(-1)!.formula);
  it('two facts joined, a bell jar on one, and a further part', () => {
    open('10.1');
    act(() => S().openAlkahestSeal());
    act(() => S().setPanel('seal'));
    expect(document.querySelectorAll('.w4opt')).toHaveLength(5);
    tap('[data-build]');
    const go = () => $('.w4pick-actions .primary');
    expect(go().disabled).toBe(true);
    tap('[data-value="fire"]'); // the white stone comes first
    expect(go().disabled).toBe(false);
    tap('[data-join="or"]');
    expect(go().disabled).toBe(true);
    tap('[data-value="earth"]');
    tap('[data-more="further"]');
    tap('[data-join="imp"]');
    tap('[data-stone="gol"]');
    tap('[data-not]');
    tap('[data-value="cold"]');
    fireEvent.click(go());
    expect(sealed()).toBe(key(parseC('(ws1.fire + ws1.earth) > ~gol.cold')));
  });
  it('offers only stones in reach: no white stone outside its seal, a pouch once there is one', () => {
    open('10.1');
    act(() => S().setPanel('seal'));
    tap('[data-build]');
    const stones = () => [...document.querySelectorAll<HTMLElement>('[data-stone]')].map((b) => b.dataset.stone!);
    expect(stones().filter((s) => /^(ws|hs)/.test(s))).toEqual([]);
    expect(stones()).toHaveLength(levelById('10.1')!.materials.length);
  });
  it('on an empty page every picker opens: the workbook’s missing goal is never offered', () => {
    open('10.1');
    act(() => S().setPanel('seal'));
    expect(document.querySelectorAll('.w4opt')).toHaveLength(5);
    act(() => S().setPanel(null));
    act(() => S().openSealWith(parseC('cit.yellow & ~cit.yellow')));
    act(() => S().selectCard('separation'));
    act(() => S().clickRow(0));
    act(() => S().chooseMake(0));
    act(() => S().selectCard('separation'));
    act(() => S().clickRow(0));
    act(() => S().chooseMake(1));
    act(() => S().selectCard('annihilation'));
    for (const r of [1, 2]) act(() => S().clickRow(r));
    act(() => S().selectCard('ashes'));
    act(() => S().clickRow(3));
    expect(S().session!.picker?.use).toBe('multiply');
    expect(document.querySelectorAll('.w4opt')).toHaveLength(5);
  });
  it('is the workbook’s alone', () => {
    for (const L of LEVELS.filter((l) => l.cards.includes('alembic') && ['3.3', '9.5', '11.3'].includes(l.id))) {
      open(L.id);
      act(() => S().setIntroCard('done'));
      act(() => S().setPanel('seal'));
      expect($('.w4opt'), L.id).toBeTruthy();
      expect($('[data-build]'), L.id).toBeNull();
      cleanup();
    }
  });
});
