// @vitest-environment jsdom
/**
 * The polish pass (12 Dec): notes and toasts keep clear of what they talk about, sticky pair headers stack,
 * wide testimony rows fit phones, the top bar's icon-only moves at 1100–1180 px, the bench holds its place
 * while a card is put down, and the sheet follows the work to a twin seal on phones.
 */
import { act, cleanup, render } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { levelById, parseC } from '../src/levels';
import { useStore } from '../src/state/store';
import { FIRE_TIMING } from '../src/ui/fireSequence';
import { placeToast } from '../src/ui/Panels';
import { Play, SLOT_EASE_MS } from '../src/ui/Play';
import { fitsRow, stackStickyHeads } from '../src/ui/ProofSheet';

// The plain sequence (the card shows its result, is put down, the step arrives) is what every card without a recipe animation
// plays. These tests drive it with cards that now have one, so here no card has one (recipeAnim.test.tsx tests those).
vi.mock('../src/art/rAnim', async (real) => ({ ...(await real<typeof import('../src/art/rAnim')>()), RA_MS: {} }));

const S = () => useStore.getState();

describe('toasts on wide screens', () => {
  // 7.3 at 1280×800: two folded speech cards and the ruling at the top of the side column, the bench below
  const side = [
    { left: 919, top: 78, right: 1262, bottom: 136 },
    { left: 919, top: 146, right: 1262, bottom: 218 },
    { left: 919, top: 228, right: 1262, bottom: 362 },
    { left: 919, top: 437, right: 1028, bottom: 533 },
    { left: 1036, top: 437, right: 1145, bottom: 533 },
  ];
  it('stay at the top right when nothing is in the way', () => {
    expect(placeToast(76, 842, 1262, 87, [], 800)).toBe(76);
    expect(placeToast(76, 842, 1262, 87, [{ left: 0, top: 0, right: 800, bottom: 800 }], 800)).toBe(76);
  });
  it('step below the speech cards, the ruling and the bench, never over them', () => {
    const y = placeToast(76, 842, 1262, 87, side, 800);
    expect(y).toBe(543);
    for (const q of side) expect(y >= q.bottom || y + 87 <= q.top).toBe(true);
  });
  it('take the spot that covers least when every spot covers something, and never leave the screen', () => {
    const full = [{ left: 900, top: 60, right: 1262, bottom: 790 }];
    const y = placeToast(76, 842, 1262, 87, full, 800);
    expect(y).toBeGreaterThanOrEqual(76);
    expect(y + 87).toBeLessThanOrEqual(800);
  });
});

// ---------------------------------------------------------------- the bench holds its place (wide)
describe('wide screens: the card slot eases shut when a card is put down', () => {
  let reduced = false;
  const realRect = Element.prototype.getBoundingClientRect;
  beforeAll(() => {
    (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
      observe() {}
      disconnect() {}
    };
    Element.prototype.scrollIntoView = () => {};
    window.matchMedia = ((q: string) => ({ matches: q.includes('reduce') ? reduced : false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
    // the slot is 500 px tall with a card in it, 100 px without (or its set height while it eases)
    Element.prototype.getBoundingClientRect = function (this: Element) {
      if (!(this as HTMLElement).classList?.contains('cardslot')) return realRect.call(this);
      const set = (this as HTMLElement).style.height;
      const h = set ? parseFloat(set) : this.querySelector('.card') ? 500 : 100;
      return { x: 0, y: 0, left: 0, top: 0, right: 380, bottom: h, width: 380, height: h, toJSON() {} } as DOMRect;
    };
  });
  afterAll(() => {
    Element.prototype.getBoundingClientRect = realRect;
  });
  beforeEach(() => {
    vi.useFakeTimers();
    S().resetProgress();
    reduced = false;
    Object.defineProperty(window, 'innerWidth', { value: 1280, configurable: true });
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });
  const tick = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
  const setUp33 = () => {
    const L = levelById('3.3')!;
    S().openLevel('3.3');
    S().addBookPage(L.book[0]!);
    S().openSealWith(parseC('gol.lustrous & gol.fire'));
    S().selectCard('separation');
    S().clickRow(1);
  };

  it('holds the space while the card is down, then eases to the new height (no jump), and lets go after', () => {
    setUp33();
    const { container } = render(<Play />);
    const slot = container.querySelector<HTMLElement>('.cardslot')!;
    act(() => S().chooseMake(1));
    // the card is still up, and the Escape line keeps its room (hidden) so nothing moves yet
    expect(slot.querySelector('.card.done')).not.toBeNull();
    const esc = [...slot.querySelectorAll('p')].find((p) => p.textContent?.includes('Escape'));
    expect(esc?.style.visibility).toBe('hidden');
    expect(slot.style.height).toBe('');
    tick(FIRE_TIMING.result);
    tick(FIRE_TIMING.close);
    expect(slot.querySelector('.card')).toBeNull();
    expect(slot.style.height).toBe('100px');
    expect(slot.style.transition).toContain('height');
    expect(slot.style.flexShrink).toBe('0');
    tick(SLOT_EASE_MS + 50);
    expect(slot.style.height).toBe('');
    expect(slot.style.transition).toBe('');
  });

  it('reduced motion: no ease (the slot simply takes its new height)', () => {
    reduced = true;
    setUp33();
    const { container } = render(<Play />);
    const slot = container.querySelector<HTMLElement>('.cardslot')!;
    act(() => S().chooseMake(1));
    tick(FIRE_TIMING.still + 50);
    expect(slot.querySelector('.card')).toBeNull();
    expect(slot.style.height).toBe('');
  });

  it('a new card opened while it eases ends the ease at once', () => {
    setUp33();
    const { container } = render(<Play />);
    const slot = container.querySelector<HTMLElement>('.cardslot')!;
    act(() => S().chooseMake(1));
    tick(FIRE_TIMING.result);
    tick(FIRE_TIMING.close);
    expect(slot.style.height).toBe('100px');
    act(() => S().selectCard('conjunction'));
    expect(slot.querySelector('.card')).not.toBeNull();
    expect(slot.style.height).toBe('');
  });
});

// ---------------------------------------------------------------- phones: the sheet follows the work to a twin seal
describe('phones: the work moves to the other seal of a pair', () => {
  let scrolls: Element[] = [];
  const realRect = Element.prototype.getBoundingClientRect;
  beforeAll(() => {
    (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
      observe() {}
      disconnect() {}
    };
    Element.prototype.scrollIntoView = function (this: Element) {
      scrolls.push(this);
    };
    window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
    // the marker is below the fold (anything else measures as jsdom's zero box)
    Element.prototype.getBoundingClientRect = function (this: Element) {
      if ((this as HTMLElement).classList?.contains('w4insert')) return { x: 0, y: 2000, left: 0, top: 2000, right: 300, bottom: 2026, width: 300, height: 26, toJSON() {} } as DOMRect;
      return realRect.call(this);
    };
  });
  afterAll(() => {
    Element.prototype.getBoundingClientRect = realRect;
  });
  beforeEach(() => {
    vi.useFakeTimers();
    S().resetProgress();
    scrolls = [];
    Object.defineProperty(window, 'innerWidth', { value: 390, configurable: true });
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });
  const tick = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
  const marker = () => scrolls.filter((e) => e.classList.contains('w4insert')).length;

  it('4.3: a card binds a step of Retort II, the work moves there: its marker is brought into view once the card is down, never on the taps', () => {
    // Workbench v2 (no mirror pair): Twin Retorts in 4.3, a card that binds a step of Retort II moves the work there
    S().openLevel('4.3');
    const L = levelById('4.3')!;
    for (const b of L.book) S().addBookPage(b);
    S().selectCard('twinRetorts');
    S().clickRow(0);
    render(<Play />);
    tick(50);
    scrolls = [];
    act(() => S().selectCard('projection'));
    act(() => {
      S().pickIngredient(0);
      S().clickRow(2);
    });
    tick(50);
    expect(marker()).toBe(0); // opening a card and tapping a line never scroll to it
    act(() => {
      S().pickIngredient(1);
      S().clickRow(4);
    });
    expect(S().session!.switched).toMatchObject({ pair: 0, side: 1 });
    tick(16);
    expect(marker()).toBe(0); // not while the card is being put down
    tick(FIRE_TIMING.result);
    tick(FIRE_TIMING.close);
    tick(FIRE_TIMING.arrive);
    tick(50);
    expect(marker()).toBe(1);
    // once only
    tick(1000);
    expect(marker()).toBe(1);
  });

  it('wide screens never scroll to it', () => {
    Object.defineProperty(window, 'innerWidth', { value: 1280, configurable: true });
    // Workbench v2 (no mirror pair): Twin Retorts in 4.3, a card that binds a step of Retort II moves the work there
    S().openLevel('4.3');
    const L = levelById('4.3')!;
    for (const b of L.book) S().addBookPage(b);
    S().selectCard('twinRetorts');
    S().clickRow(0);
    render(<Play />);
    act(() => S().selectCard('projection'));
    act(() => {
      S().pickIngredient(0);
      S().clickRow(2);
      S().pickIngredient(1);
      S().clickRow(4);
    });
    tick(3000);
    expect(marker()).toBe(0);
  });
});

// ---------------------------------------------------------------- sticky pair headers stack (6.9)
describe('sticky pair headers stack instead of overlapping', () => {
  it('a Twin Retorts header inside a mirror seal sticks below the mirror header, and slides under it', () => {
    const sheet = document.createElement('div');
    sheet.innerHTML = `
      <div class="w6mirror"><div class="w4twin-head sticky" id="m"></div>
        <div class="seal"><div class="w4twin"><div class="w4twin-head sticky" id="t"></div>
          <div class="w6mirror"><div class="w4twin-head sticky" id="m2"></div></div>
        </div></div>
      </div>
      <div class="w4twin"><div class="w4twin-head sticky" id="solo"></div></div>`;
    document.body.appendChild(sheet);
    const h = (id: string, px: number) => Object.defineProperty(sheet.querySelector(`#${id}`)!, 'offsetHeight', { value: px });
    h('m', 46);
    h('t', 38);
    h('m2', 40);
    h('solo', 44);
    expect(stackStickyHeads(sheet)).toEqual([0, 46, 84, 0]);
    const el = (id: string) => sheet.querySelector<HTMLElement>(`#${id}`)!;
    expect(el('m').style.top).toBe('');
    expect(el('t').style.top).toBe('46px');
    expect(el('m2').style.top).toBe('84px');
    expect(el('solo').style.top).toBe('');
    // inner headers sit lower in the stack, so a pair scrolling away slides its header under the outer one
    expect(Number(el('t').style.zIndex)).toBeLessThan(4);
    expect(Number(el('m2').style.zIndex)).toBeLessThan(Number(el('t').style.zIndex));
    sheet.remove();
  });
});

// ---------------------------------------------------------------- phones: very wide testimonies fit their row
describe('phones: a testimony too wide for its row is scaled to it, its words under it', () => {
  beforeAll(() => {
    (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
      observe() {}
      disconnect() {}
    };
    Element.prototype.scrollIntoView = () => {};
  });
  beforeEach(() => S().resetProgress());
  afterEach(() => cleanup());
  const oathRow = (w: number, lid: string, mask: string) => {
    Object.defineProperty(window, 'innerWidth', { value: w, configurable: true });
    S().openLevel(lid);
    act(() => S().takeOath(mask));
    const { container } = render(<Play />);
    const st = S().session!.history[S().session!.index]!;
    const at = st.lines.findIndex((l) => l.source.kind === 'oath');
    return container.querySelector<HTMLElement>(`.sheet .row[data-line="${at}"]`)!;
  };
  it('7.4 the Lion and 7.11 the Peacock on a phone', () => {
    expect(oathRow(390, '7.4', 'lion').className).toContain('fitrow');
    cleanup();
    S().resetProgress();
    expect(oathRow(390, '7.11', 'peacock').className).toContain('fitrow');
  });
  it('not on wide screens (the row is wide enough there)', () => {
    expect(oathRow(1280, '7.4', 'lion').className).not.toContain('fitrow');
  });
  it('only testimonies, and only when they do not fit', () => {
    const t = parseC('hon.s4.lion <> rub.red');
    expect(fitsRow(t, 600, 370)).toBe(true);
    expect(fitsRow(t, 200, 370)).toBe(false);
    expect(fitsRow(parseC('rub.red <> rub.fire'), 600, 370)).toBe(false);
    expect(fitsRow(t, 600, undefined)).toBe(false);
  });
});

// ---------------------------------------------------------------- the top bar at 1100–1180 px
describe('top bar: Undo, Redo and Restart can go icon-only and keep their names', () => {
  beforeAll(() => {
    (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
      observe() {}
      disconnect() {}
    };
    Element.prototype.scrollIntoView = () => {};
  });
  afterEach(() => cleanup());
  it('each has an accessible name, a tooltip and an icon', () => {
    Object.defineProperty(window, 'innerWidth', { value: 1140, configurable: true });
    S().resetProgress();
    S().openLevel('7.4');
    const { container } = render(<Play />);
    const btns = [...container.querySelectorAll<HTMLButtonElement>('.topbar .btn.moveicon')];
    expect(btns.map((b) => b.getAttribute('aria-label'))).toEqual(['Undo', 'Redo', 'Restart']);
    expect(btns.map((b) => b.title)).toEqual(['Undo (Ctrl+Z)', 'Redo (Ctrl+Shift+Z)', 'Restart']);
    for (const b of btns) expect(b.querySelector('.ico')?.textContent).toBeTruthy();
  });
});
