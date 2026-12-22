// @vitest-environment jsdom
/**
 * Until Opus 11 is playable (PLAYABLE_WORLDS), nothing about ∃ shows: no level, card, Notebook slot, feat, stone or badge, even on a
 * save that has won everything there is. The data and the engine are in the build all the same.
 * M3 makes Opus 11 playable: then most of this file goes.
 */
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { key } from '../src/core/formula';
import { MATERIAL_NAME } from '../src/core/world';
import { ALL_LEVELS, LEVELS, PLAYABLE_WORLDS, benchStones, cardsEarned, levelById, stoneMet } from '../src/levels';
import { ACHIEVEMENTS, EVERY_FEAT } from '../src/levels/achievements';
import { NOTEBOOK_CARDS } from '../src/levels/recipeBook';
import { current, openLevelToResume, rememberOpenLevel, sessionCards, useStore, workbookNew, workbookTools } from '../src/state/store';
import { App } from '../src/ui/App';

const S = () => useStore.getState();
/** words and signs of Opus 11 that no player may see yet ("Hidden" alone is fine: hidden feats) */
const LEAK = /∃|Volatilisation|Fixation|Hidden Stone|Star-iron|velvet|\bpouch|red tincture|Opus 11|\b11\.\d|There and Back Again|Jeweller’s Answer|Jeweller's Answer|Full Purse/i;
const texts = () => {
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const out: string[] = [];
  while (w.nextNode()) out.push(w.currentNode.textContent ?? '');
  return out.join(' · ');
};
/** every word on the page: its text (node by node: "par 1" and "1.2" are no "11.2") and its labels */
const page = () => `${texts()} ${[...document.querySelectorAll('[aria-label],[title],[data-reading]')].map((e) => ['aria-label', 'title', 'data-reading'].map((a) => e.getAttribute(a) ?? '').join(' ')).join(' ')}`;

beforeAll(() => {
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class { observe() {} disconnect() {} };
  Element.prototype.scrollIntoView = () => {};
  window.scrollTo = (() => {}) as never;
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
});
/** everything up to and with Opus 10 won, every book found, every fact known, the tome handed over */
beforeEach(() => {
  sessionStorage.clear();
  S().resetProgress();
  S().skipTutorial();
  const p = S().progress;
  const levels = Object.fromEntries(LEVELS.map((l) => [l.id, { stars: 3, bestLines: l.par }]));
  const codex = [...new Set(LEVELS.flatMap((l) => l.knownAtStart.map(key)))];
  const books = Object.fromEntries(['v3', 'v4', 'v5', 'v6', 'v7', 'v8', 'v9'].map((b) => [b, [] as string[]]));
  const progress = { ...p, levels, codex, tome: p.tome ?? { pages: [], inscribed: [], clock: 0 }, library: { ...p.library, books: { ...p.library?.books, ...books } }, cardsUsed: levelById('10.8')!.cards, seen: { ...p.seen, 'leaves:9.10': true, lids: true } } as typeof p;
  useStore.setState({ progress: { ...progress, workbook: { closes: 1, tools: workbookTools(levelById('10.1')!, progress) } } });
});
afterEach(() => cleanup());

describe('a save that has finished Opus 10', () => {
  it('Opus 11 is loaded but not playable', () => {
    expect(PLAYABLE_WORLDS.has(11)).toBe(false);
    expect(ALL_LEVELS.filter((l) => l.world === 11)).toHaveLength(11);
    expect(LEVELS.filter((l) => l.world > 10)).toEqual([]);
  });
  it('the workbook (10.1) gets no new card, no new stone and no "new tools" badge', () => {
    const { levels } = S().progress;
    const L = levelById('10.1')!;
    expect(cardsEarned(L, levels)).toEqual(levelById('10.8')!.cards);
    expect(workbookNew(L, S().progress)).toBe(false);
    expect(benchStones(L, levels)).toEqual(L.materials);
    S().openLevel('10.1');
    expect(sessionCards(L, S().session!).filter((c) => c === 'volatilisation' || c === 'fixation')).toEqual([]);
    expect(current(S().session!).stones).not.toContain('sti');
  });
  it('no level before Opus 11 has an ∃ card, not even with an ∃ page in the tome', () => {
    for (const L of LEVELS) expect(L.cards.filter((c) => c === 'volatilisation' || c === 'fixation'), L.id).toEqual([]);
  });
  it('no Notebook card, feat or stone, and no count that includes one', () => {
    expect(NOTEBOOK_CARDS).not.toContain('volatilisation');
    expect(NOTEBOOK_CARDS).not.toContain('fixation');
    expect(ACHIEVEMENTS).toHaveLength(31);
    expect(EVERY_FEAT).toHaveLength(34);
    expect(EVERY_FEAT.filter((a) => a.hidden)).toHaveLength(12);
    expect(EVERY_FEAT.filter((a) => !ACHIEVEMENTS.includes(a)).map((a) => a.id)).toEqual(['there-and-back', 'jewellers-answer', 'full-purse']);
    expect(Object.keys(MATERIAL_NAME).filter((m) => !stoneMet(m, S().progress.levels))).toEqual(['sti']);
  });
  it('a remembered level of Opus 11 is not reopened', () => {
    rememberOpenLevel('11.1');
    expect(openLevelToResume()).toBeNull();
    rememberOpenLevel('10.8');
    expect(openLevelToResume()).toBe('10.8');
  });
  it('the level list, the shelf, every volume leaf and every Notebook section say nothing of it', () => {
    act(() => S().toLevelSelect());
    render(<App />);
    expect(page()).toContain('10.8');
    expect(page()).not.toMatch(LEAK);
    act(() => S().openLibrary({ book: null }));
    expect(page()).not.toMatch(LEAK);
    for (const section of ['codex', 'signs', 'recipes', 'feats', 'roll']) {
      act(() => S().closeLibrary());
      act(() => S().openLibrary({ book: 'notebook', section } as never));
      expect(document.querySelector('[role="tab"][aria-selected="true"], .libtabbtn[aria-current="true"], [aria-selected="true"]')?.textContent?.toLowerCase(), section).toContain(section);
      expect(page(), section).not.toMatch(LEAK);
    }
    // fourteen specimens, not fifteen
    act(() => S().closeLibrary());
    act(() => S().openLibrary({ book: 'notebook', section: 'codex' } as never));
    expect(document.querySelectorAll('.libspec')).toHaveLength(14);
    act(() => S().openLibrary({ book: 'v9' } as never));
    expect(page()).not.toMatch(LEAK);
  });
  it('playing 10.8 to its win, and the workbook, show nothing of it', () => {
    for (const id of ['10.8', '10.1', '9.1']) {
      act(() => S().openLevel(id));
      act(() => S().setIntroCard('done'));
      const { unmount } = render(<App />);
      expect(page(), id).not.toMatch(LEAK);
      const L = levelById(id)!;
      const s = S().session!;
      act(() => useStore.setState({ session: { ...s, won: !L.workbook, history: [{ ...current(s), lines: L.sample ?? L.solution, depth: 0 }], index: 0 } }));
      expect(page(), `${id} won`).not.toMatch(LEAK);
      unmount();
    }
  });
});
