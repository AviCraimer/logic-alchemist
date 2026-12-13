// @vitest-environment jsdom
/**
 * The reading overlay (src/ui/ReadingTip.tsx): a long press (touch) or a resting mouse shows a
 * proposition's reading; the long press never counts as a tap; dismiss rules; one pill at a time.
 */
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { parseC } from '../src/levels';
import { current, useStore } from '../src/state/store';
import { FormulaArt } from '../src/ui/Art';
import { Play } from '../src/ui/Play';
import { HOVER_MS, LINGER_MS, LONG_PRESS_MS, ReadingTip, placeTip } from '../src/ui/ReadingTip';

const S = () => useStore.getState();
const tip = () => document.querySelector<HTMLElement>('[data-testid="readtip"]');
const touch = { pointerType: 'touch', pointerId: 7, clientX: 100, clientY: 300, isPrimary: true };
const mouse = { pointerType: 'mouse', pointerId: 1, clientX: 100, clientY: 300 };

beforeAll(() => {
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
    observe() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView = function () {};
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
});
beforeEach(() => {
  vi.useFakeTimers();
  S().resetProgress();
  Object.defineProperty(window, 'innerWidth', { value: 390, configurable: true });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function Harness({ onClick }: { onClick: () => void }) {
  return (
    <>
      <button type="button" id="row" onClick={onClick}>
        <FormulaArt f={parseC('cit.yellow & pyr.lustrous')} labelled={false} />
      </button>
      <button type="button" id="other">
        other
      </button>
      <ReadingTip />
    </>
  );
}

describe('long press (touch)', () => {
  it('shows the reading after the long press, and the click that follows is swallowed', () => {
    const click = vi.fn();
    const { container } = render(<Harness onClick={click} />);
    const art = container.querySelector('[data-reading]')!;
    expect(art.getAttribute('data-reading')).toBe('Citrine is yellow and Pyrite is lustrous');
    fireEvent.pointerDown(art, touch);
    act(() => vi.advanceTimersByTime(LONG_PRESS_MS - 50));
    expect(tip()).toBeNull();
    act(() => vi.advanceTimersByTime(60));
    expect(tip()!.querySelector('.readtip-text')!.textContent).toBe('Citrine is yellow and Pyrite is lustrous');
    expect(tip()!.getAttribute('aria-hidden')).toBe('true');
    // the native menu / callout is prevented
    const menu = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    art.dispatchEvent(menu);
    expect(menu.defaultPrevented).toBe(true);
    fireEvent.pointerUp(art, touch);
    fireEvent.click(art);
    expect(click).not.toHaveBeenCalled();
    // it stays a moment after release, then goes
    expect(tip()).not.toBeNull();
    act(() => vi.advanceTimersByTime(LINGER_MS + 10));
    expect(tip()).toBeNull();
    // the next tap is an ordinary tap again
    fireEvent.pointerDown(art, touch);
    fireEvent.pointerUp(art, touch);
    fireEvent.click(art);
    expect(click).toHaveBeenCalledTimes(1);
  });

  it('a short tap clicks and shows nothing', () => {
    const click = vi.fn();
    const { container } = render(<Harness onClick={click} />);
    const art = container.querySelector('[data-reading]')!;
    fireEvent.pointerDown(art, touch);
    act(() => vi.advanceTimersByTime(120));
    fireEvent.pointerUp(art, touch);
    fireEvent.click(art);
    act(() => vi.advanceTimersByTime(LONG_PRESS_MS * 2));
    expect(tip()).toBeNull();
    expect(click).toHaveBeenCalledTimes(1);
  });

  it('a finger that moves (a scroll) cancels the press; a scroll hides a shown pill', () => {
    const { container } = render(<Harness onClick={() => {}} />);
    const art = container.querySelector('[data-reading]')!;
    fireEvent.pointerDown(art, touch);
    fireEvent.pointerMove(art, { ...touch, clientY: 330 });
    act(() => vi.advanceTimersByTime(LONG_PRESS_MS + 50));
    expect(tip()).toBeNull();
    fireEvent.pointerDown(art, touch);
    act(() => vi.advanceTimersByTime(LONG_PRESS_MS + 50));
    expect(tip()).not.toBeNull();
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    expect(tip()).toBeNull();
  });

  it('a tap elsewhere hides it; only one pill is ever shown', () => {
    const { container } = render(<Harness onClick={() => {}} />);
    const art = container.querySelector('[data-reading]')!;
    fireEvent.pointerDown(art, touch);
    act(() => vi.advanceTimersByTime(LONG_PRESS_MS + 50));
    fireEvent.pointerUp(art, touch);
    expect(document.querySelectorAll('[data-testid="readtip"]')).toHaveLength(1);
    fireEvent.pointerDown(container.querySelector('#other')!, touch);
    expect(tip()).toBeNull();
  });
});

describe('the × (Close tip)', () => {
  it('a long-press pill has a 32 px "Close tip" button: pressing it does not hide-and-click-through; its click closes the pill', () => {
    const click = vi.fn();
    const { container } = render(<Harness onClick={click} />);
    const art = container.querySelector('[data-reading]')!;
    fireEvent.pointerDown(art, touch);
    act(() => vi.advanceTimersByTime(LONG_PRESS_MS + 50));
    fireEvent.pointerUp(art, touch);
    const x = tip()!.querySelector<HTMLButtonElement>('button.readtip-close')!;
    expect(x.getAttribute('aria-label')).toBe('Close tip');
    expect(x.getAttribute('type')).toBe('button');
    expect(x.tabIndex).toBe(-1); // the pill is aria-hidden: its × is not in the tab order
    fireEvent.pointerDown(x, touch);
    expect(tip()).not.toBeNull();
    fireEvent.pointerUp(x, touch);
    fireEvent.click(x); // within the long press's swallow window: still the ×'s own click
    expect(tip()).toBeNull();
    expect(click).not.toHaveBeenCalled();
  });

  it('a hover pill stays while the mouse goes onto its ×, and Esc closes it', () => {
    const { container } = render(<Harness onClick={() => {}} />);
    const art = container.querySelector('[data-reading]')!;
    fireEvent.pointerMove(art, mouse);
    act(() => vi.advanceTimersByTime(HOVER_MS + 20));
    const x = tip()!.querySelector('button.readtip-close')!;
    fireEvent.pointerOut(art, { ...mouse, relatedTarget: x });
    fireEvent.pointerMove(x, mouse);
    expect(tip()).not.toBeNull();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(tip()).toBeNull();
  });

  it('the pill takes pointer events now (so its × can be pressed) and the × is at least 32 px', async () => {
    const fsName = 'node:fs';
    const fs = (await import(/* @vite-ignore */ fsName)) as { readFileSync(p: string, e: string): string };
    const css = fs.readFileSync('src/styles.css', 'utf8');
    expect(css).toMatch(/\.readtip \{[^}]*pointer-events: auto/);
    expect(css).toMatch(/\.coach-close \{[^}]*width: 32px; height: 32px; min-width: 32px; min-height: 32px/);
  });
});

describe('hover (mouse)', () => {
  it('shows after the hover delay, hides on leaving', () => {
    const { container } = render(<Harness onClick={() => {}} />);
    const art = container.querySelector('[data-reading]')!;
    fireEvent.pointerMove(art, mouse);
    act(() => vi.advanceTimersByTime(HOVER_MS - 100));
    expect(tip()).toBeNull();
    act(() => vi.advanceTimersByTime(120));
    expect(tip()!.querySelector('.readtip-text')!.textContent).toBe('Citrine is yellow and Pyrite is lustrous');
    fireEvent.pointerOut(art, { ...mouse, relatedTarget: container.querySelector('#other') });
    expect(tip()).toBeNull();
  });

  it('leaving before the delay shows nothing; a mouse click is never swallowed', () => {
    const click = vi.fn();
    const { container } = render(<Harness onClick={click} />);
    const art = container.querySelector('[data-reading]')!;
    fireEvent.pointerMove(art, mouse);
    act(() => vi.advanceTimersByTime(200));
    fireEvent.pointerMove(container.querySelector('#other')!, mouse);
    act(() => vi.advanceTimersByTime(HOVER_MS + 50));
    expect(tip()).toBeNull();
    fireEvent.pointerMove(art, mouse);
    act(() => vi.advanceTimersByTime(HOVER_MS + 50));
    expect(tip()).not.toBeNull();
    fireEvent.pointerDown(art, mouse);
    expect(tip()).toBeNull();
    fireEvent.click(art);
    expect(click).toHaveBeenCalledTimes(1);
  });

  it('a key press hides it (keyboard users already have the reading in the accessible name)', () => {
    const { container } = render(<Harness onClick={() => {}} />);
    fireEvent.pointerMove(container.querySelector('[data-reading]')!, mouse);
    act(() => vi.advanceTimersByTime(HOVER_MS + 50));
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(tip()).toBeNull();
  });
});

describe('placement', () => {
  const view = { w: 390, h: 844 };
  it('above the finger, centred and clamped inside the viewport', () => {
    const p = placeTip({ x: 380, y: 400, touch: true }, { w: 200, h: 40 }, view);
    expect(p.below).toBe(false);
    expect(p.top + 40).toBeLessThan(400 - 30); // clear of the fingertip
    expect(p.left + 200).toBeLessThanOrEqual(390 - 8);
    expect(placeTip({ x: 2, y: 400, touch: true }, { w: 200, h: 40 }, view).left).toBe(8);
  });
  it('below only when there is no room above, and then not under the finger', () => {
    const p = placeTip({ x: 200, y: 30, touch: true }, { w: 200, h: 40 }, view);
    expect(p.below).toBe(true);
    expect(p.top).toBeGreaterThan(30 + 40);
  });
});

describe('in the game', () => {
  it('a long press on a proof row while a card is picking does not bind it; a tap does', () => {
    S().openLevel('1.3');
    const { container } = render(
      <>
        <Play />
        <ReadingTip />
      </>,
    );
    act(() => S().selectCard('separation'));
    const art = container.querySelector('.row[data-line="0"] .formula [data-reading]')!;
    expect(art).not.toBeNull();
    fireEvent.pointerDown(art, touch);
    act(() => vi.advanceTimersByTime(LONG_PRESS_MS + 50));
    expect(tip()!.textContent).toMatch(/Pyrite/);
    fireEvent.pointerUp(art, touch);
    fireEvent.click(art);
    expect(S().session!.binding!.bound[0]).toBeNull();
    act(() => vi.advanceTimersByTime(LINGER_MS + 10));
    fireEvent.pointerDown(art, touch);
    fireEvent.pointerUp(art, touch);
    fireEvent.click(art);
    expect(S().session!.binding!.bound[0]).not.toBeNull();
    expect(current(S().session!).lines).toHaveLength(1);
  });

  it('the goal box and recipe card slots carry their readings', () => {
    S().openLevel('1.3');
    const { container } = render(<Play />);
    expect(container.querySelector('.goalrow [data-reading]')!.getAttribute('data-reading')).toBe('Pyrite is lustrous');
    act(() => S().selectCard('separation'));
    act(() => S().clickRow(0));
    const slot = container.querySelector('.slot[data-slot="0"] [data-reading]');
    expect(slot!.getAttribute('data-reading')).toBe('Pyrite is lustrous and Pyrite is yellow');
  });
});
