// @vitest-environment jsdom
/**
 * Spotlight: what a level newly introduces (a card, a bench or top-bar move, an instrument,
 * multi-recall, Laws of the glass) breathes gold with a NEW tag until it is used or opened,
 * and never after the level is won. Worked out from the level data (src/levels/whatsNew.ts).
 * "Used" is global and persisted: progress.cardsUsed, instrumentsUsed and spotsDone.
 */
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { levelById, parseC } from '../src/levels';
import { activeSpots, spotAnnouncement, whatsNew } from '../src/levels/whatsNew';
import { current, useStore } from '../src/state/store';
import { Play } from '../src/ui/Play';

const S = () => useStore.getState();
let reduced = false;
let scrolled: Element[] = [];

beforeAll(() => {
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
    observe() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView = function (this: Element) {
    scrolled.push(this);
  };
  window.matchMedia = ((q: string) => ({
    matches: q.includes('reduce') ? reduced : false,
    media: q,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
});

beforeEach(() => {
  vi.useFakeTimers();
  S().resetProgress();
  // the spotlight on its own: the Archivist's notes quiet other spots while a slip shows (tested in tutorial.test.tsx)
  useStore.setState((st) => ({ progress: { ...st.progress, tutorial: { acked: [], levels: [], tipsSeen: [], off: true, tips: false } } }));
  reduced = false;
  scrolled = [];
  Object.defineProperty(window, 'innerWidth', { value: 390, configurable: true });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const tick = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const news = (id: string) => whatsNew(levelById(id)!).map((s) => (s.primary ? `${s.id}*` : s.id));
const open = (id: string) => {
  S().openLevel(id);
  const r = render(<Play />);
  tick(20); // the reveal runs on the next frame
  return r.container;
};
const spots = (c: HTMLElement) => [...c.querySelectorAll<HTMLElement>('.spot')];

describe('what a level introduces, from the data', () => {
  it('1.1: Run test (the Prism & candle), the first thing to do', () => {
    expect(news('1.1')).toEqual(['test*']);
    expect(whatsNew(levelById('1.1')!)[0]!.instruments).toEqual(['colour']);
  });
  it('1.3: the Separation card', () => expect(news('1.3')).toEqual(['card:separation*']));
  it('1.5: Recall (the first level whose solution recalls a fact)', () => expect(news('1.5')).toEqual(['recall*']));
  it('2.1: the Athanor first (the model solution tests before it projects), then the Projection card', () => {
    expect(news('2.1')).toEqual(['test*', 'card:projection']);
    expect(whatsNew(levelById('2.1')!)[0]!.instruments).toEqual(['element']);
  });
  it('3.1: the Old book first, and the Agate burnisher', () => expect(news('3.1')).toEqual(['book*', 'test']));
  it('3.2: the Alembic card; the Hermetic Seal waits for 3.3, where the player opens a seal (override)', () => {
    expect(news('3.2')).toEqual(['card:alembic*']);
    expect(news('3.3')).toEqual(['seal*']);
  });
  it('4.1: the Touchstone first, then the Dissolution card', () => expect(news('4.1')).toEqual(['test*', 'card:dissolution']));
  it('4.3: the Twin Retorts card', () => expect(news('4.3')).toEqual(['card:twinRetorts*']));
  it('4.7: Recall several facts (first), and Laws of the glass', () => expect(news('4.7')).toEqual(['multiRecall*', 'laws']));
  it('levels that introduce nothing light nothing', () => {
    for (const id of ['1.4', '1.6', '2.2', '3.4', '4.4', '4.9']) expect(news(id)).toEqual([]);
  });
  it('the announcement lists the first thing to do first', () => {
    expect(spotAnnouncement(whatsNew(levelById('1.3')!))).toBe('New in this level: Separation card.');
    expect(spotAnnouncement(whatsNew(levelById('2.1')!))).toBe('New in this level: the Athanor (Test) and Projection card.');
    expect(spotAnnouncement([])).toBe('');
  });
});

describe('the spotlight on screen', () => {
  it('1.1: the stone on the bench (its tests) pulses strongly, with a NEW tag and ", new" in its name; nothing else does', () => {
    const c = open('1.1');
    const lit = spots(c);
    expect(lit).toHaveLength(1);
    const test = lit[0]!;
    expect(test.classList.contains('stonetile')).toBe(true);
    expect(test.classList.contains('spot-first')).toBe(true);
    expect(test.classList.contains('still')).toBe(false);
    expect(test.getAttribute('aria-label')).toBe('Citrine: test it, new');
    expect(test.querySelector('.spottag')!.textContent).toBe('NEW');
    expect(test.querySelector('.spottag')!.getAttribute('aria-hidden')).toBe('true');
    // never a proof row, and focus stays put
    expect(c.querySelector('.sheet .spot')).toBeNull();
    expect(document.activeElement).toBe(document.body);
    // it is brought into view
    expect(scrolled).toContain(test);
  });

  it('1.1: announces what is new once, politely, in the sheet’s live region', () => {
    const c = open('1.1');
    const live = c.querySelector('[data-testid="line-announcer"]')!;
    expect(live.getAttribute('aria-live')).toBe('polite');
    tick(400);
    expect(live.textContent).toBe('New in this level: Run test (the Prism & candle).');
  });

  it('1.3: the Separation card in the recipe box; it stops once the card is opened, and stays stopped', () => {
    const c = open('1.3');
    const card = c.querySelector<HTMLElement>('.card-separation')!;
    expect(card.classList.contains('spot')).toBe(true);
    expect(card.getAttribute('aria-label')).toBe('Separation, ∧E, new');
    expect(c.querySelector('.card-conjunction')!.classList.contains('spot')).toBe(false);
    expect(scrolled).toContain(card);
    fireEvent.click(card);
    expect(card.classList.contains('spot')).toBe(false);
    expect(card.querySelector('.spottag')).toBeNull();
    act(() => S().selectCard(null));
    expect(card.classList.contains('spot')).toBe(false);
    // the NEW pill (and ", new") stay until the card is used
    expect(card.querySelector('.mc-new')).not.toBeNull();
    expect(card.getAttribute('aria-label')).toBe('Separation, ∧E, new');
    expect(S().progress.spotsDone).toContain('card:separation');
  });

  it('2.1: the stone (the Athanor is new) strongly, the Projection card gently', () => {
    const c = open('2.1');
    expect(spots(c)).toHaveLength(2);
    expect(c.querySelector('.stonetile')!.className).toMatch(/\bspot spot-first\b/);
    const proj = c.querySelector('.card-projection')!;
    expect(proj.classList.contains('spot')).toBe(true);
    expect(proj.classList.contains('spot-first')).toBe(false);
  });

  it('2.1: the stone’s spotlight stops once the new instrument has been used; the new instrument is lit in the dialog until then', () => {
    const c = open('2.1');
    act(() => S().setPanel('test'));
    const inst = [...c.querySelectorAll<HTMLElement>('.instbtn')];
    const athanor = inst.find((b) => b.textContent!.includes('Athanor'))!;
    expect(athanor.classList.contains('spot')).toBe(true);
    expect(athanor.getAttribute('aria-label')).toMatch(/, new$/);
    expect(inst.find((b) => b.textContent!.includes('Prism'))!.classList.contains('spot')).toBe(false);
    act(() => S().useInstrument('element'));
    expect(c.querySelector('.stonetile')!.classList.contains('spot')).toBe(false);
    expect(c.querySelector('.stonetile')!.getAttribute('aria-label')).not.toMatch(/new/);
  });

  it('3.3: the Hermetic Seal tile on the bench, until a seal is opened', () => {
    const c = open('3.3');
    const tile = c.querySelector<HTMLElement>('.sealtile')!;
    expect(tile.className).toMatch(/\bspot spot-first\b/);
    expect(tile.getAttribute('aria-label')).toBe('Hermetic Seal: create a new seal, new');
    expect(scrolled[scrolled.length - 1]).toBe(tile);
    act(() => S().openSealWith(parseC('ame.lustrous')));
    expect(tile.classList.contains('spot')).toBe(false);
    expect(tile.getAttribute('aria-label')).toBe('Hermetic Seal: create a new seal');
  });

  it('3.2: the scaffolded level lights the Alembic strip on the seal’s close bar, not the Hermetic Seal', () => {
    const c = open('3.2');
    expect(c.querySelector('.sealtile')!.classList.contains('spot')).toBe(false);
    act(() => {
      S().selectCard('separation');
      S().clickRow(0);
      S().chooseMake(1);
    });
    expect(c.querySelector('.cl[data-k="alembic"]')?.classList.contains('spot')).toBe(true);
  });

  it('4.7: the stone (Recall several facts) strongly and Laws of the glass gently; the law stops once opened', () => {
    const c = open('4.7');
    const recall = c.querySelector<HTMLElement>('.stonetile')!;
    expect(recall.className).toMatch(/\bspot spot-first\b/);
    expect(recall.getAttribute('aria-label')).toMatch(/: test it or recall what you know, new$/);
    const law = c.querySelector<HTMLElement>('.lawbtn')!;
    expect(law.classList.contains('spot')).toBe(true);
    fireEvent.click(law);
    expect(law.classList.contains('spot')).toBe(false);
    // Recall stops only for several facts at once
    const L = levelById('4.7')!;
    act(() => S().recall(L.knownAtStart[0]!, 'colour'));
    expect(recall.classList.contains('spot')).toBe(true);
  });

  it('stops after the level is won, even if the new thing was never used', () => {
    const c = open('1.1');
    expect(spots(c)).toHaveLength(1);
    const goal = levelById('1.1')!.goal;
    act(() => {
      S().runTest();
      S().addTestResult(goal, 'colour');
    });
    expect(S().session!.won).toBe(true);
    expect(spots(c)).toHaveLength(0);
    expect(c.querySelector('.spottag')).toBeNull();
    expect(activeSpots(levelById('1.1')!, S().progress, true)).toEqual([]);
    // not used, so it is still new the next time
    expect(activeSpots(levelById('1.1')!, S().progress)).toHaveLength(1);
  });

  it('persists across a reload until used ("used" is global: progress.cardsUsed / instrumentsUsed / spotsDone)', async () => {
    S().openLevel('1.3');
    S().selectCard('separation');
    const saved = localStorage.getItem('logic-alchemist')!;
    expect(JSON.parse(saved).state.progress.spotsDone).toContain('card:separation');
    S().resetProgress();
    localStorage.setItem('logic-alchemist', saved);
    await useStore.persist.rehydrate();
    expect(activeSpots(levelById('1.3')!, S().progress)).toEqual([]);
    // 2.1 has not been touched: still lit after the reload
    expect(activeSpots(levelById('2.1')!, S().progress).map((s) => s.id)).toEqual(['test', 'card:projection']);
    // and a card used (fired) anywhere counts too
    useStore.setState({ progress: { ...S().progress, cardsUsed: ['projection'] } });
    expect(activeSpots(levelById('2.1')!, S().progress).map((s) => s.id)).toEqual(['test']);
  });

  it('reduced motion: a still ring and the NEW tag, no pulse', () => {
    reduced = true;
    const c = open('1.1');
    const test = c.querySelector<HTMLElement>('.stonetile')!;
    expect(test.className).toMatch(/\bspot spot-first still\b/);
    expect(test.querySelector('.spottag')).not.toBeNull();
  });

  it('a level with nothing new lights nothing and says nothing', () => {
    const c = open('1.4');
    expect(spots(c)).toHaveLength(0);
    tick(400);
    expect(c.querySelector('[data-testid="line-announcer"]')!.textContent).toBe('');
    expect(current(S().session!).lines.length).toBeGreaterThan(0);
  });
});
