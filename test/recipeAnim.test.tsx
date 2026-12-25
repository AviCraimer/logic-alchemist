// @vitest-environment jsdom
/**
 * A card with a recipe animation (art/rAnim.ts): the step is written at once, the animation plays on the proof while the
 * card is put down, and the new step's own picture shows when it is over. A tap skips it; reduced motion never mounts it.
 */
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { RA_CARD_MS, RA_MS } from '../src/art/rAnim';
import { levelById, parseC } from '../src/levels';
import { current, useStore } from '../src/state/store';
import { FIRE_TIMING } from '../src/ui/fireSequence';
import { Play } from '../src/ui/Play';

const S = () => useStore.getState();
const lines = () => current(S().session!).lines;
let reduced = false;
beforeAll(() => {
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
    observe() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView = function () {};
  window.matchMedia = ((q: string) => ({ matches: q.includes('reduce') ? reduced : false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
});
beforeEach(() => {
  vi.useFakeTimers();
  S().resetProgress();
  S().setRecipeAnim(true);
  reduced = false;
  Object.defineProperty(window, 'innerWidth', { value: 390, configurable: true });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
const tick = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const row = (c: HTMLElement, i: number) => c.querySelector<HTMLElement>(`.sheet .row[data-line="${i}"]`)!;
/** 3.3: a book page, a seal, then Separation on the seal's step: the card fires when a side is chosen */
function setUp33() {
  const L = levelById('3.3')!;
  S().openLevel('3.3');
  S().addBookPage(L.book[0]!);
  S().openSealWith(parseC('gol.lustrous & gol.fire'));
  S().selectCard('separation');
  S().clickRow(1);
}

describe('a recipe animation', () => {
  it('plays on the proof at once, with the card put down meanwhile and the new picture waiting under it', () => {
    setUp33();
    const { container } = render(<Play />);
    const n = lines().length;
    act(() => S().chooseMake(1));
    expect(lines()).toHaveLength(n + 1);
    expect(container.querySelector('.sheet .ra-ov.ra-sep')).not.toBeNull();
    expect(row(container, n).classList.contains('ra-wait')).toBe(true);
    // Separation draws its flask open in the overlay: the flask's own picture waits under it (the row itself stays)
    expect(row(container, 1).querySelector('.formula svg')!.classList.contains('ra-apart')).toBe(true);
    expect(container.querySelector('.wb-hand .card.done.closing')).not.toBeNull();
    tick(RA_CARD_MS);
    expect(container.querySelector('.card')).toBeNull();
    expect(container.querySelector('.sheet .ra-ov')).not.toBeNull();
  });
  it('is over within its time: no overlay, the picture shown, no glow after it', () => {
    setUp33();
    const { container } = render(<Play />);
    const n = lines().length;
    act(() => S().chooseMake(1));
    tick(RA_MS.separation + 150);
    expect(container.querySelector('.ra-ov')).toBeNull();
    expect(container.querySelector('.ra-apart')).toBeNull();
    expect(row(container, n).classList.contains('ra-wait')).toBe(false);
    expect(row(container, n).classList.contains('arrived')).toBe(false);
  });
  it('a tap skips it', () => {
    setUp33();
    const { container } = render(<Play />);
    const n = lines().length;
    act(() => S().chooseMake(1));
    tick(120);
    fireEvent.pointerDown(document.body);
    expect(container.querySelector('.ra-ov')).toBeNull();
    expect(container.querySelector('.ra-apart')).toBeNull();
    expect(row(container, n).classList.contains('ra-wait')).toBe(false);
  });
  it('undo during it leaves nothing behind', () => {
    setUp33();
    const { container } = render(<Play />);
    const n = lines().length;
    act(() => S().chooseMake(1));
    tick(100);
    act(() => S().undo());
    expect(lines()).toHaveLength(n);
    expect(container.querySelector('.ra-ov')).toBeNull();
    expect(container.querySelector('.ra-apart')).toBeNull();
    expect(container.querySelector('.ra-wait')).toBeNull();
  });
  it('under reduced motion nothing moves: the new row gets the still highlight', () => {
    reduced = true;
    setUp33();
    const { container } = render(<Play />);
    const n = lines().length;
    act(() => S().chooseMake(1));
    expect(container.querySelector('.ra-ov')).toBeNull();
    expect(row(container, n).className).toMatch(/\barrived still\b/);
    tick(FIRE_TIMING.still);
    expect(row(container, n).classList.contains('arrived')).toBe(false);
  });
  it('on the goal, the goal box keeps its unsolved look until the animation ends, then celebrates without inking in again', () => {
    S().openLevel('1.3');
    S().selectCard('separation');
    S().clickRow(0);
    const { container } = render(<Play />);
    act(() => S().chooseMake(0));
    expect(S().session!.won).toBe(true);
    expect(container.querySelector('.row.goalrow.unsolved')).not.toBeNull();
    expect(container.querySelector('.ra-ov.ra-goal')).not.toBeNull();
    tick(RA_MS.separation + 150);
    expect(container.querySelector('.ra-ov')).toBeNull();
    expect(container.querySelector('.row.goalrow.reached.celebrate.ra-inked')).not.toBeNull();
    expect(container.querySelector('.winbar')).toBeNull();
    tick(FIRE_TIMING.celebrate);
    expect(container.querySelector('.winbar')).not.toBeNull();
  });
  it('a card without an animation of its own keeps the old sequence', () => {
    S().openLevel('3.2');
    const { container } = render(<Play />);
    act(() => S().openSealWith(parseC('cit.yellow & cit.lustrous')));
    act(() => (S().selectCard('separation'), S().clickRow(0), S().chooseMake(1)));
    tick(RA_MS.separation + 200);
    const n = lines().length;
    act(() => S().closeSealWith('alembic'));
    expect(lines()).toHaveLength(n + 1);
    expect(container.querySelector('.ra-ov')).toBeNull();
  });
  it('the win bar comes after the animation, and after a tap that skips it', () => {
    const win = (skip: boolean) => {
      S().openLevel('1.3');
      S().selectCard('separation');
      S().clickRow(0);
      const { container } = render(<Play />);
      act(() => S().chooseMake(0));
      if (skip) {
        fireEvent.pointerDown(document.body); // the animation goes, the goal celebrates
        expect(container.querySelector('.ra-ov')).toBeNull();
        expect(container.querySelector('.row.goalrow.celebrate')).not.toBeNull();
        expect(container.querySelector('.winbar')).toBeNull();
        fireEvent.pointerDown(document.body); // and the celebration goes
      } else {
        tick(RA_MS.separation + 150);
        tick(FIRE_TIMING.celebrate);
      }
      expect(container.querySelector('.winbar')).not.toBeNull();
      expect(container.querySelector('.ra-ov, .ra-wait, .ra-apart')).toBeNull();
      cleanup();
    };
    win(false);
    win(true);
  });
  it('one that cannot play (nothing to measure, or an error) falls back to the step arriving with its glow', () => {
    for (const how of ['no picture', 'throws'] as const) {
      setUp33();
      const { container } = render(<Play />);
      const n = lines().length;
      const err = vi.spyOn(console, 'error').mockImplementation(() => {});
      // the overlay asks for the new row's picture first: none there; or the browser refuses to measure
      const real = Element.prototype.querySelector;
      const q = vi.spyOn(Element.prototype, 'querySelector').mockImplementation(function (this: Element, s: string) {
        if (s === '.formula svg' && this.getAttribute('data-line') === String(n) && new Error().stack?.includes('RecipeAnim')) {
          if (how === 'throws') throw new Error('cannot measure');
          return null;
        }
        return real.call(this, s);
      });
      act(() => S().chooseMake(1));
      q.mockRestore();
      err.mockRestore();
      expect(lines()).toHaveLength(n + 1);
      expect(container.querySelector('.ra-ov, .ra-wait, .ra-apart')).toBeNull();
      expect(row(container, n).className).toMatch(/\barrived glow\b/);
      tick(FIRE_TIMING.arrive);
      expect(row(container, n).classList.contains('arrived')).toBe(false);
      cleanup();
    }
  });
});

describe('the player’s switch off: every recipe’s step is there at once', () => {
  beforeEach(() => S().setRecipeAnim(false));
  const atOnce = (c: HTMLElement, i: number) => {
    // no card shown or put down, nothing over the proof, and the new row already glows
    expect(c.querySelector('.card')).toBeNull();
    expect(c.querySelector('.ra-ov, .ra-wait, .ra-apart, .q9ov')).toBeNull();
    expect(row(c, i).className).toMatch(/\barrived glow\b/);
    tick(FIRE_TIMING.arrive);
    expect(row(c, i).classList.contains('arrived')).toBe(false);
  };
  it('a card with a recipe animation', () => {
    setUp33();
    const { container } = render(<Play />);
    const n = lines().length;
    act(() => S().chooseMake(1));
    expect(lines()).toHaveLength(n + 1);
    atOnce(container, n);
  });
  it('a plain card (Annihilation), which with the switch on is shown and put down first', () => {
    const play = (check: (c: HTMLElement) => void) => {
      S().openLevel('5.2'); // (its seal is open from the start)
      S().recall(parseC('~ame.blue'), 'observed');
      const { container } = render(<Play />);
      act(() => S().selectCard('annihilation'));
      act(() => S().clickRow(0));
      act(() => S().clickRow(1));
      expect(lines()).toHaveLength(3);
      check(container);
      cleanup();
    };
    play((c) => atOnce(c, 2));
    S().setRecipeAnim(true);
    play((c) => {
      expect(c.querySelector('.wb-hand .card.done .slot.made')).not.toBeNull();
      expect(row(c, 2).classList.contains('arrived')).toBe(false);
      tick(FIRE_TIMING.result);
      tick(FIRE_TIMING.close);
      expect(row(c, 2).className).toMatch(/\barrived glow\b/);
    });
  });
  it('a tincture card (Decantation): no pour, only the glow; with the switch on it pours', () => {
    const play = () => {
      S().openLevel('9.2');
      S().addBookPage(parseC('A x (x.mercury > x.water)'));
      const { container } = render(<Play />);
      act(() => S().selectCard('decantation'));
      act(() => S().clickRow(0));
      act(() => S().chooseTerm('mer'));
      expect(lines()).toHaveLength(2);
      return container;
    };
    const off = play();
    expect(off.querySelector('.qpour, .qpouring')).toBeNull();
    atOnce(off, 1);
    cleanup();
    S().setRecipeAnim(true);
    const on = play();
    tick(FIRE_TIMING.result);
    tick(FIRE_TIMING.close);
    expect(row(on, 1).classList.contains('qpour')).toBe(true);
    tick(FIRE_TIMING.arrive);
    expect(row(on, 1).classList.contains('qpour')).toBe(true); // 1.4 s, not the plain glow's half second
  });
  it('the goal celebrates at once, and the win bar follows', () => {
    S().openLevel('1.3');
    S().selectCard('separation');
    S().clickRow(0);
    const { container } = render(<Play />);
    act(() => S().chooseMake(0));
    expect(container.querySelector('.card, .ra-ov')).toBeNull();
    expect(container.querySelector('.row.goalrow.reached.celebrate')).not.toBeNull();
    expect(container.querySelector('.row.goalrow.ra-inked')).toBeNull();
    expect(container.querySelector('.winbar')).toBeNull();
    tick(FIRE_TIMING.celebrate);
    expect(container.querySelector('.winbar')).not.toBeNull();
  });
  it('a tincture card that writes the goal (Distillation, 9.1) goes straight to the celebration', () => {
    S().openLevel('9.1');
    S().openAlkahestSeal();
    S().openSealWith(parseC('ws1.fire & ws1.hot'));
    S().selectCard('separation');
    S().clickRow(1);
    S().chooseMake(1);
    S().closeSealWith('alembic');
    const { container } = render(<Play />);
    act(() => S().closeSealWith('distillation'));
    expect(S().session!.won).toBe(true);
    expect(container.querySelector('.qdistil, .q9ov')).toBeNull();
    expect(container.querySelector('.row.goalrow.reached.celebrate')).not.toBeNull();
    tick(FIRE_TIMING.celebrate);
    expect(container.querySelector('.winbar, .scrim')).not.toBeNull(); // (9.1's first win shows its reward first)
  });
  it('under reduced motion too the highlight stays still', () => {
    reduced = true;
    setUp33();
    const { container } = render(<Play />);
    const n = lines().length;
    act(() => S().chooseMake(1));
    expect(row(container, n).className).toMatch(/\barrived still\b/);
  });
});
