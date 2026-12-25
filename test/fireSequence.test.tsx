// @vitest-environment jsdom
/**
 * After a recipe card fires: the card shows the line it made (with a sparkle), is put
 * down, and the new row arrives. All presentational: the line is in the proof at once,
 * and undo, a new card or a tap during the sequence never leave the screen out of step.
 */
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { levelById, parseC } from '../src/levels';
import { current, useStore } from '../src/state/store';
import { FIRE_TIMING } from '../src/ui/fireSequence';
import { genericTest } from '../src/core/world';
import { Play } from '../src/ui/Play';

// The plain sequence (the card shows its result, is put down, the step arrives) is what every card without a recipe animation
// plays. These tests drive it with cards that now have one, so here no card has one (recipeAnim.test.tsx tests those).
vi.mock('../src/art/rAnim', async (real) => ({ ...(await real<typeof import('../src/art/rAnim')>()), RA_MS: {} }));

const S = () => useStore.getState();
const lines = () => current(S().session!).lines;
const T = FIRE_TIMING;

let scrolls: { el: Element; opts: unknown }[] = [];
let reduced = false;

function setWidth(w: number) {
  Object.defineProperty(window, 'innerWidth', { value: w, configurable: true });
}

beforeAll(() => {
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
    observe() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView = function (this: Element, opts?: unknown) {
    scrolls.push({ el: this, opts });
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
  scrolls = [];
  reduced = false;
  setWidth(390);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const tick = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const row = (c: HTMLElement, i: number) => c.querySelector<HTMLElement>(`.sheet [data-line="${i}"]`)!;

/** 3.3: book page, open a seal, then Separation on the seal's line: the card fires on "keep the right side" */
function setUp33() {
  const L = levelById('3.3')!;
  S().openLevel('3.3');
  S().addBookPage(L.book[0]!);
  S().openSealWith(parseC('gol.lustrous & gol.fire'));
  S().selectCard('separation');
  S().clickRow(1);
}

describe('after a card fires (narrow, 390 px)', () => {
  it('writes the line at once and shows it in the card’s conclusion slot', () => {
    setUp33();
    const { container } = render(<Play />);
    const before = lines().length;
    act(() => S().chooseMake(1));
    // game state is immediate: the line is on the sheet and the card is put down in the store
    expect(lines()).toHaveLength(before + 1);
    expect(S().session!.card).toBeNull();
    expect(row(container, before)).not.toBeNull();
    // the card is still up, showing what it made
    const made = container.querySelector('.wb-hand .card.done .slot.made');
    expect(made).not.toBeNull();
    expect(made!.getAttribute('data-made')).toBe(String(before));
    expect(made!.querySelector('svg')).not.toBeNull();
    expect(container.querySelector('.wb-hand .card.done')!.getAttribute('aria-hidden')).toBe('true');
    // the row does not glow yet
    expect(row(container, before).classList.contains('arrived')).toBe(false);
  });

  it('puts the card down, then the new row arrives and settles', () => {
    setUp33();
    const { container } = render(<Play />);
    const n = lines().length;
    act(() => S().chooseMake(1));
    tick(T.result);
    expect(container.querySelector('.wb-hand .card.closing')).not.toBeNull();
    expect(row(container, n).classList.contains('arrived')).toBe(false);
    tick(T.close);
    expect(container.querySelector('.card')).toBeNull();
    expect(container.querySelector('.wb-hand')).toBeNull();
    expect(row(container, n).className).toMatch(/\barrived glow\b/);
    tick(T.arrive);
    expect(row(container, n).classList.contains('arrived')).toBe(false);
    // after its arrival the new line looks like any other line: no lasting gold frame (lead decision)
    expect(row(container, n).classList.contains('newest')).toBe(false);
  });

  it('scrolls the new row into view smoothly, only when it is not fully visible', () => {
    setUp33();
    const { container } = render(<Play />);
    const n = lines().length;
    act(() => S().chooseMake(1));
    const spy = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const below = this.getAttribute('data-line') === String(n);
      return { top: below ? 2000 : 0, bottom: below ? 2060 : 0, left: 0, right: 0, width: 0, height: below ? 60 : 0, x: 0, y: 0, toJSON() {} } as DOMRect;
    });
    scrolls = [];
    tick(T.result);
    tick(T.close);
    tick(20);
    const mine = scrolls.filter((s) => s.el === row(container, n));
    expect(mine).toHaveLength(1);
    expect(mine[0]!.opts).toMatchObject({ behavior: 'smooth', block: 'nearest' });
    spy.mockRestore();
  });

  it('does not scroll when the new row is already fully visible', () => {
    setUp33();
    render(<Play />);
    act(() => S().chooseMake(1));
    scrolls = [];
    tick(T.result);
    tick(T.close);
    tick(T.arrive + 50);
    expect(scrolls).toHaveLength(0);
  });

  it('undo during the sequence takes the line back and the card show with it', () => {
    setUp33();
    const { container } = render(<Play />);
    const n = lines().length;
    act(() => S().chooseMake(1));
    tick(100);
    act(() => S().undo());
    expect(lines()).toHaveLength(n);
    expect(S().session!.fired).toBeNull();
    expect(container.querySelector('.card')).toBeNull();
    expect(row(container, n)).toBeNull();
    tick(5000);
    expect(container.querySelector('.card')).toBeNull();
    expect(container.querySelector('.arrived')).toBeNull();
    // redo brings the line back without replaying the show
    act(() => S().redo());
    expect(lines()).toHaveLength(n + 1);
    expect(container.querySelector('.card')).toBeNull();
    expect(container.querySelector('.arrived')).toBeNull();
  });

  it('Ctrl+Z during the arrival leaves no glowing row behind', () => {
    setUp33();
    const { container } = render(<Play />);
    const n = lines().length;
    act(() => S().chooseMake(1));
    tick(T.result);
    tick(T.close + 10);
    expect(row(container, n).classList.contains('arrived')).toBe(true);
    fireEvent.keyDown(window, { key: 'z', ctrlKey: true });
    expect(lines()).toHaveLength(n);
    expect(container.querySelector('.arrived')).toBeNull();
  });

  it('a tap during the sequence fast-forwards to the new row', () => {
    setUp33();
    const { container } = render(<Play />);
    const n = lines().length;
    act(() => S().chooseMake(1));
    expect(container.querySelector('.card.done')).not.toBeNull();
    fireEvent.pointerDown(document.body);
    expect(container.querySelector('.card')).toBeNull();
    expect(row(container, n).classList.contains('arrived')).toBe(true);
    tick(T.arrive);
    expect(container.querySelector('.arrived')).toBeNull();
  });

  it('picking another card during the sequence opens it at once (not in the put-down state)', () => {
    setUp33();
    const { container } = render(<Play />);
    const n = lines().length;
    act(() => S().chooseMake(1));
    act(() => S().selectCard('pelican'));
    const cards = container.querySelectorAll('.card');
    expect(cards).toHaveLength(1);
    expect(cards[0]!.classList.contains('done')).toBe(false);
    expect(cards[0]!.getAttribute('aria-label')).toContain('Pelican');
    tick(5000);
    expect(container.querySelectorAll('.card')).toHaveLength(1);
    expect(container.querySelector('.wb-hand .card.closing')).toBeNull();
    // the new card works as usual
    act(() => S().clickRow(n));
    expect(lines()).toHaveLength(n + 2);
  });

  it('a seal-closing card (Alembic) shows the line written after the closed seal', () => {
    S().openLevel('3.3');
    S().openSealWith(parseC('gol.lustrous'));
    S().selectCard('pelican');
    S().clickRow(0);
    tick(5000);
    S().selectCard('alembic');
    const { container } = render(<Play />);
    const jar = container.querySelector<HTMLButtonElement>('.card .slot[data-slot="0"]')!;
    act(() => jar.click());
    expect(lines()).toHaveLength(3);
    expect(current(S().session!).depth).toBe(0);
    const made = container.querySelector('.card.done .slot.made');
    expect(made?.getAttribute('data-made')).toBe('2');
    // the flask stays shown as bound while the card is put down
    expect(container.querySelector('.card.done .slot[data-slot="0"]')!.classList.contains('bound')).toBe(true);
    tick(T.result);
    tick(T.close);
    expect(container.querySelector('.card')).toBeNull();
    expect(row(container, 2).classList.contains('arrived')).toBe(true);
  });

  it('closing a seal from its close bar with no card open just lets the row arrive', () => {
    S().openLevel('3.3');
    S().openSealWith(parseC('gol.lustrous'));
    S().selectCard('pelican');
    S().clickRow(0);
    const { container } = render(<Play />);
    act(() => S().closeSealWith('alembic'));
    expect(container.querySelector('.card')).toBeNull();
    expect(row(container, 2).classList.contains('arrived')).toBe(true);
  });

  it('announces the new line once, in the sheet’s live region', () => {
    setUp33();
    const { container } = render(<Play />);
    const live = container.querySelector('[data-testid="line-announcer"]')!;
    expect(live.getAttribute('aria-live')).toBe('polite');
    expect(container.querySelectorAll('[aria-live]:not(.cardhint)').length).toBeGreaterThan(0);
    const n = lines().length;
    act(() => S().chooseMake(1));
    expect(live.textContent).toMatch(new RegExp(`^Step ${n + 1} written: .+ Separation\\. ${n + 1} steps, par \\d+\\.$`));
    const said = live.textContent;
    tick(T.result);
    tick(T.close);
    tick(T.arrive);
    expect(live.textContent).toBe(said);
    // the top bar's count is no longer a second live region
    expect(container.querySelector('.linecount')!.hasAttribute('aria-live')).toBe(false);
  });
});

describe('after a card fires (wide)', () => {
  it('the card drops away from its place under the Recipe box', () => {
    setWidth(1280);
    setUp33();
    const { container } = render(<Play />);
    act(() => S().chooseMake(1));
    expect(container.querySelector('.cardslot .card.done .slot.made')).not.toBeNull();
    expect(container.querySelector('.cardsheet')).toBeNull();
    tick(T.result);
    expect(container.querySelector('.cardslot .card.closing')).not.toBeNull();
    tick(T.close);
    expect(container.querySelector('.cardslot .card')).toBeNull();
    // (Workbench v2: no placeholder; the Recipe box is in view above the card's place)
    expect(container.querySelector('.wb-col .wb-box')).not.toBeNull();
  });
});

describe('with prefers-reduced-motion', () => {
  it('skips the card show: no delay, a jump-scroll and a static highlight that goes', () => {
    reduced = true;
    setUp33();
    const { container } = render(<Play />);
    const n = lines().length;
    const spy = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const below = this.getAttribute('data-line') === String(n);
      return { top: below ? 2000 : 0, bottom: below ? 2060 : 0, left: 0, right: 0, width: 0, height: 0, x: 0, y: 0, toJSON() {} } as DOMRect;
    });
    act(() => S().chooseMake(1));
    expect(container.querySelector('.card')).toBeNull();
    expect(row(container, n).className).toMatch(/\barrived still\b/);
    expect(row(container, n).classList.contains('glow')).toBe(false);
    tick(20); // one frame
    const mine = scrolls.filter((s) => s.el === row(container, n));
    expect(mine).toHaveLength(1);
    expect(mine[0]!.opts).toMatchObject({ behavior: 'auto' });
    tick(T.still);
    expect(row(container, n).classList.contains('arrived')).toBe(false);
    spy.mockRestore();
  });
});

describe('no newest-line frame (lead decision)', () => {
  it('never frames any line gold as "newest": premises, tests or card lines', () => {
    S().openLevel('1.7');
    const { container } = render(<Play />);
    expect(lines()[0]!.source.kind).toBe('premise');
    expect(container.querySelector('.row.newest')).toBeNull();
    S().openLevel('1.2');
    act(() => {
      S().runTest();
      S().addTestResult(genericTest('sap', 'colour')!, 'colour');
    });
    expect(container.querySelectorAll('.sheet .row:not(.goalrow)').length).toBe(1);
    expect(container.querySelector('.row.newest')).toBeNull();
  });
});
