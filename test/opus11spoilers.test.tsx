// @vitest-environment jsdom
/**
 * A player who has not reached Opus 11 sees none of what it holds: no red card by name, no Star-iron, no pouch, no ∃. (The level
 * list shows every Opus's titles and goals, as it always has; 11.1's own section is the one place left out here.) And the hand-over:
 * a save that won 10.8, now or long ago, is offered 11.1.
 */
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { key } from '../src/core/formula';
import { MATERIAL_NAME } from '../src/core/world';
import { LEVELS, benchStones, cardsEarned, levelById, stoneMet } from '../src/levels';
import { current, migrateProgress, sessionCards, useStore, workbookNew, workbookTools } from '../src/state/store';
import { App } from '../src/ui/App';

const S = () => useStore.getState();
const LEAK = /∃|Volatilisation|Fixation|Hidden Stone [ⅠⅡⅢⅣⅤ]|Star-iron|velvet|\bpouch|red tincture|red jar|red lid/i;
const texts = () => {
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const out: string[] = [];
  while (w.nextNode()) out.push(w.currentNode.textContent ?? '');
  return out.join(' · ');
};
const page = () => `${texts()} ${[...document.querySelectorAll('[aria-label],[title],[data-reading]')].map((e) => ['aria-label', 'title', 'data-reading'].map((a) => e.getAttribute(a) ?? '').join(' ')).join(' ')}`;
const order = (id: string) => LEVELS.findIndex((l) => l.id === id);

/** a save that has won everything up to and with a level, found the books on the way and knows what the campaign taught */
const winUpTo = (last: string) => {
  sessionStorage.clear();
  S().resetProgress();
  S().skipTutorial();
  const p = S().progress;
  const won = LEVELS.slice(0, order(last) + 1);
  const L = levelById(last)!;
  const levels = Object.fromEntries(won.map((l) => [l.id, { stars: 3, bestLines: l.par }]));
  const books = Object.fromEntries([3, 4, 5, 6, 7, 8, 9].filter((n) => n <= L.world).map((n) => [`v${n}`, [] as string[]]));
  const progress = { ...p, levels, codex: L.knownAtStart.map(key), tome: { pages: [], inscribed: [], clock: 0 }, library: { ...p.library, books: { ...p.library?.books, ...books } }, cardsUsed: L.cards, seen: { ...p.seen, orderFree: true, 'leaves:9.10': true, lids: true } } as unknown as typeof p;
  useStore.setState({ progress: { ...progress, workbook: { closes: 1, tools: workbookTools(levelById('10.1')!, progress) } } });
};
beforeAll(() => {
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class { observe() {} disconnect() {} };
  Element.prototype.scrollIntoView = () => {};
  window.scrollTo = (() => {}) as never;
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
});
beforeEach(() => winUpTo('10.7'));
afterEach(() => cleanup());

describe('before Opus 11 is reached', () => {
  for (const last of ['4.7', '9.10', '10.7'])
    it(`after ${last}: the shelf, the books and every Notebook section say nothing of it`, () => {
      winUpTo(last);
      render(<App />);
      document.querySelectorAll('.world').forEach((w) => w.querySelector('h2')?.textContent?.startsWith('Opus 11') && w.remove());
      expect(page()).not.toMatch(LEAK);
      act(() => S().openLibrary({ book: null }));
      expect(document.querySelector('[role="dialog"]')).toBeTruthy();
      const read = () => [...document.querySelectorAll('[role="dialog"]')].map((d) => `${d.textContent} ${[...d.querySelectorAll('[aria-label]')].map((e) => e.getAttribute('aria-label')).join(' ')}`).join(' ');
      expect(read()).not.toMatch(LEAK);
      for (const section of ['codex', 'signs', 'recipes', 'feats', 'roll']) {
        act(() => S().closeLibrary());
        act(() => S().openLibrary({ book: 'notebook', section } as never));
        expect(read(), section).not.toMatch(LEAK);
      }
      act(() => S().closeLibrary());
      act(() => S().openLibrary({ book: 'notebook', section: 'codex' } as never));
      expect(document.querySelectorAll('.libspec')).toHaveLength(14);
    });
  it('no level before it has a red card, the seal picker offers no red jar, and the workbook has no new tool', () => {
    for (const L of LEVELS.filter((l) => l.world < 11)) expect(L.cards.filter((c) => c === 'volatilisation' || c === 'fixation'), L.id).toEqual([]);
    for (const id of ['10.8', '10.1', '9.1']) {
      act(() => S().openLevel(id));
      act(() => S().setIntroCard('done'));
      const { unmount } = render(<App />);
      expect(page(), id).not.toMatch(LEAK);
      unmount();
    }
    expect(workbookNew(levelById('10.1')!, S().progress)).toBe(false);
  });
  it('Star-iron is met with 11.8 and no sooner', () => {
    for (const last of ['10.8', '11.6']) {
      winUpTo(last);
      expect(Object.keys(MATERIAL_NAME).filter((m) => !stoneMet(m, S().progress.levels)), last).toEqual(['sti']);
    }
    winUpTo('11.7');
    expect(stoneMet('sti', S().progress.levels)).toBe(true);
  });
});

describe('the hand-over', () => {
  it('10.8 won: 11.1 is "Continue" in the list, and its win offers it next; nothing of its cards is named yet', () => {
    winUpTo('10.8');
    const { unmount } = render(<App />);
    expect(document.querySelector<HTMLElement>('.levelbtn.next')!.dataset.level).toBe('11.1');
    unmount();
    expect(workbookNew(levelById('10.1')!, S().progress)).toBe(false);
    act(() => S().openLevel('10.8'));
    const s = S().session!;
    act(() => useStore.setState({ session: { ...s, won: true, history: [{ ...current(s), lines: levelById('10.8')!.solution, depth: 0 }], index: 0 } }));
    render(<App />);
    expect(document.querySelector('.winbar')!.textContent!.replace(/\s+/g, ' ')).toContain('Next: 11.1 Some Stone Is Black');
  });
  it('saves of v11 to v14 that finished Opus 10 are offered it too, with everything they had', () => {
    winUpTo('10.8');
    const old = JSON.parse(JSON.stringify(S().progress));
    // (before v14 Opus 8 had one level fewer: 8.3 was 8.2, …)
    for (const v of [11, 12, 13, 14]) {
      const levels = v < 14 ? Object.fromEntries(Object.entries(old.levels).flatMap(([id, x]) => (id === '8.2' ? [] : id.startsWith('8.') && id !== '8.1' ? [[`8.${Number(id.slice(2)) - 1}`, x]] : [[id, x]]))) : old.levels;
      sessionStorage.clear();
      const { progress } = migrateProgress({ progress: { ...old, levels, seen: v < 14 ? {} : old.seen } }, v);
      expect(Object.keys(progress.levels).filter((id) => id.startsWith('10.')), `v${v}`).toHaveLength(8);
      act(() => useStore.setState({ progress, session: null, screen: 'select' }));
      const { unmount } = render(<App />);
      const next = document.querySelector<HTMLElement>('.levelbtn.next')!.dataset.level;
      // (8.2 was new in v14: such a save still has it to play, so "Continue" stands there and Opus 11 is marked as new)
      expect(next, `v${v}`).toBe(v < 14 ? '8.2' : '11.1');
      expect(document.querySelector('.levelbtn[data-level="11.1"] .nexttag')?.textContent, `v${v}`).toBe(v < 14 ? 'New Opus' : 'Continue');
      act(() => S().openLevel('11.1'));
      expect(S().session!.introCard, `v${v}`).toBe('pending');
      unmount();
    }
  });
  it('the workbook gets each red card once its level is won, Star-iron after 11.8, and says it has new tools', () => {
    const L = levelById('10.1')!;
    const has = () => cardsEarned(L, S().progress.levels).filter((c) => c === 'volatilisation' || c === 'fixation');
    winUpTo('10.8');
    expect(has()).toEqual([]);
    const win = (...ids: string[]) => {
      const p = S().progress;
      act(() => useStore.setState({ progress: { ...p, levels: { ...p.levels, ...Object.fromEntries(ids.map((id) => [id, { stars: 3, bestLines: levelById(id)!.par }])) } } }));
    };
    win('11.1');
    expect(has()).toEqual(['volatilisation']);
    expect(workbookNew(L, S().progress)).toBe(true);
    act(() => S().openLevel('10.1'));
    expect(workbookNew(L, S().progress)).toBe(false);
    expect(sessionCards(L, S().session!)).toContain('volatilisation');
    win('11.2', '11.3');
    expect(has()).toEqual(['volatilisation', 'fixation']);
    expect(workbookNew(L, S().progress)).toBe(true);
    act(() => S().openLevel('10.1'));
    expect(benchStones(L, S().progress.levels)).not.toContain('sti');
    win('11.4', '11.5', '11.6', '11.7', '11.8');
    expect(benchStones(L, S().progress.levels)).toContain('sti');
    expect(workbookNew(L, S().progress), 'Star-iron is a new tool').toBe(true);
  });
});
