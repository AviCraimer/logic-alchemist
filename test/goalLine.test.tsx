// @vitest-environment jsdom
/**
 * The goal on the proof sheet: a divider sits between the proof and the goal, which is faded
 * until it is reached. The move that writes the goal at the top level adds no row: the goal box
 * becomes that line (number, justification, check) and celebrates, then the win bar rises.
 */
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { levelById } from '../src/levels';
import { current, useStore } from '../src/state/store';
import { FIRE_TIMING } from '../src/ui/fireSequence';
import { Play } from '../src/ui/Play';

// The plain sequence (the card shows its result, is put down, the step arrives) is what every card without a recipe animation
// plays. These tests drive it with cards that now have one, so here no card has one (recipeAnim.test.tsx tests those).
vi.mock('../src/art/rAnim', async (real) => ({ ...(await real<typeof import('../src/art/rAnim')>()), RA_MS: {} }));

const S = () => useStore.getState();
const lines = () => current(S().session!).lines;
const T = FIRE_TIMING;

let scrolls: { el: Element; opts: unknown }[] = [];
let reduced = false;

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
  Object.defineProperty(window, 'innerWidth', { value: 390, configurable: true });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const tick = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
/** each phase's timer is set once the one before has ended, so the phases are stepped one at a time */
const toCelebration = () => {
  tick(T.result);
  tick(T.close);
};
const goal = (c: HTMLElement) => c.querySelector<HTMLElement>('.sheet .goalrow')!;
const proofRows = (c: HTMLElement) => c.querySelectorAll('.sheet .row:not(.goalrow):not(.ghost)');
const winbar = (c: HTMLElement) => c.querySelector('.winbar');

/** 1.3: one given (lustre ∧ yellow); Separation with "keep the left side" writes the goal */
function setUp13() {
  S().openLevel('1.3');
  S().selectCard('separation');
  S().clickRow(0);
}
const solve13 = () => act(() => S().chooseMake(0));

function expectUnsolved(c: HTMLElement) {
  const g = goal(c);
  expect(g.classList.contains('unsolved')).toBe(true);
  expect(g.className).not.toMatch(/\b(reached|celebrate|still)\b/);
  expect(g.querySelector('.goalcheck')).toBeNull();
  expect(g.querySelector('.goalnum')).toBeNull();
  expect(g.querySelector('.just')).toBeNull();
  expect(g.hasAttribute('data-line')).toBe(false);
  expect(g.getAttribute('aria-label')).toMatch(/^Goal, not reached yet: /);
}

describe('the goal before it is reached', () => {
  it('has a divider between the last proof line and the goal box', () => {
    S().openLevel('1.3');
    const { container } = render(<Play />);
    const sheet = container.querySelector('.sheet')!;
    const div = sheet.querySelector('[data-testid="goal-divider"]')!;
    expect(div).not.toBeNull();
    expect(div.getAttribute('aria-hidden')).toBe('true');
    expect(div.textContent).toContain('still to prove');
    // it comes right after the last row and right before the goal
    expect(div.nextElementSibling).toBe(goal(container));
    expect(div.previousElementSibling?.getAttribute('data-line')).toBe('0');
  });

  it('is faded (the faded look is not a highlight: nothing else is marked)', () => {
    S().openLevel('1.3');
    const { container } = render(<Play />);
    expectUnsolved(container);
    expect(goal(container).querySelector('.formula svg')).not.toBeNull();
    expect(container.querySelector('.arrived')).toBeNull();
  });
});

describe('writing the goal at the top level', () => {
  it('adds no row: the goal box becomes the line, celebrates, then the win bar rises', () => {
    setUp13();
    const { container } = render(<Play />);
    expect(proofRows(container)).toHaveLength(1);
    solve13();
    // the game state has the line at once
    expect(lines()).toHaveLength(2);
    expect(S().session!.won).toBe(true);
    // while the card shows its result, the goal keeps its unsolved look and there is no new row
    expect(container.querySelector('.card.done')).not.toBeNull();
    expect(proofRows(container)).toHaveLength(1);
    expectUnsolved(container);
    expect(winbar(container)).toBeNull();
    tick(T.result);
    expect(winbar(container)).toBeNull();
    tick(T.close);
    // the card is down: the goal box is line 2, with its justification and a check, celebrating
    expect(container.querySelector('.card')).toBeNull();
    expect(proofRows(container)).toHaveLength(1);
    expect(container.querySelector('.sheet [data-line="1"]')).toBe(goal(container));
    const g = goal(container);
    expect(g.className).toMatch(/\breached celebrate\b/);
    expect(g.querySelector('.goalnum')!.textContent).toBe('2');
    expect(g.querySelector('.just .rule')!.textContent).toBe('∧E 1');
    expect(g.querySelector('.just .rname')!.textContent).toBe('Separation');
    expect(g.querySelector('.goalcheck')!.getAttribute('aria-hidden')).toBe('true');
    expect(g.querySelector('.goalsparks')).not.toBeNull();
    expect(g.getAttribute('aria-label')).toMatch(/^Step 2: .+\. ∧E 1, Separation\. Goal reached\.$/);
    expect(container.querySelector('[data-testid="goal-divider"]')!.textContent).toContain('proved');
    expect(container.querySelector('.arrived')).toBeNull();
    // the win bar waits for the celebration
    tick(T.celebrate - 10);
    expect(winbar(container)).toBeNull();
    tick(10);
    expect(winbar(container)).not.toBeNull();
    // it settles: solid, with the number and check, no celebration class
    expect(goal(container).className).toMatch(/\breached\b/);
    expect(goal(container).className).not.toMatch(/\b(celebrate|still)\b/);
    expect(goal(container).querySelector('.goalcheck')).not.toBeNull();
    expect(goal(container).querySelector('.goalsparks')).toBeNull();
  });

  it('brings the goal box into view smoothly if it is not fully visible', () => {
    setUp13();
    const { container } = render(<Play />);
    const spy = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const below = this.classList.contains('goalrow');
      return { top: below ? 2000 : 0, bottom: below ? 2060 : 0, left: 0, right: 0, width: 0, height: 0, x: 0, y: 0, toJSON() {} } as DOMRect;
    });
    solve13();
    scrolls = [];
    tick(T.result);
    tick(T.close);
    tick(20);
    const mine = scrolls.filter((s) => s.el === goal(container));
    expect(mine).toHaveLength(1);
    expect(mine[0]!.opts).toMatchObject({ behavior: 'smooth', block: 'nearest' });
    spy.mockRestore();
  });

  it('a tap fast-forwards: first past the card, then past the celebration', () => {
    setUp13();
    const { container } = render(<Play />);
    solve13();
    fireEvent.pointerDown(document.body);
    expect(container.querySelector('.card')).toBeNull();
    expect(goal(container).classList.contains('celebrate')).toBe(true);
    expect(winbar(container)).toBeNull();
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(goal(container).classList.contains('celebrate')).toBe(false);
    expect(goal(container).classList.contains('reached')).toBe(true);
    expect(winbar(container)).not.toBeNull();
  });

  it('a move that is not a card (1.1: a test) also makes the goal box the line, without a row', () => {
    const L = levelById('1.1')!;
    S().openLevel('1.1');
    const { container } = render(<Play />);
    act(() => S().addTestResult(L.solution[0]!.formula, L.tests[0]!));
    expect(S().session!.won).toBe(true);
    expect(proofRows(container)).toHaveLength(0);
    expect(container.querySelector('.sheet .empty')).toBeNull();
    const g = goal(container);
    expect(g.className).toMatch(/\breached celebrate\b/);
    expect(g.querySelector('.goalnum')!.textContent).toBe('1');
    expect(g.querySelector('.rname')!.textContent).toBe('experiment');
    expect(winbar(container)).toBeNull();
    tick(T.celebrate);
    expect(winbar(container)).not.toBeNull();
  });

  it('announces the completion once, in the sheet’s live region', () => {
    setUp13();
    const { container } = render(<Play />);
    const live = container.querySelector('[data-testid="line-announcer"]')!;
    solve13();
    expect(live.textContent).toMatch(/^Step 2 written: .+\. ∧E 1, Separation\. Goal reached! 2 steps, par 2\.$/);
    const said = live.textContent;
    toCelebration();
    tick(T.celebrate);
    expect(live.textContent).toBe(said);
    expect(container.textContent!.match(/Goal reached!/g)).toHaveLength(1);
    // the win bar is not a second live region
    expect(winbar(container)!.hasAttribute('aria-live')).toBe(false);
  });
});

describe('the goal formula inside an open seal', () => {
  it('is just a row: no completion, the goal stays faded', () => {
    const L = levelById('3.2')!;
    S().openLevel('3.2');
    S().openSealWith(L.goal);
    const { container } = render(<Play />);
    expect(S().session!.won).toBe(false);
    const r = container.querySelector('.sheet .seal [data-line="0"]');
    expect(r).not.toBeNull();
    expect(r!.classList.contains('goalrow')).toBe(false);
    expectUnsolved(container);
    expect(winbar(container)).toBeNull();
  });
});

describe('undo, restart and solved levels seen again', () => {
  it('undo during the celebration restores the faded goal, with no class left behind', () => {
    setUp13();
    const { container } = render(<Play />);
    solve13();
    toCelebration();
    tick(300);
    expect(goal(container).classList.contains('celebrate')).toBe(true);
    act(() => S().undo());
    expect(lines()).toHaveLength(1);
    expectUnsolved(container);
    expect(proofRows(container)).toHaveLength(1);
    expect(container.querySelector('.goalsparks, .goalcheck, .arrived')).toBeNull();
    expect(container.querySelector('[data-testid="goal-divider"]')!.textContent).toContain('still to prove');
    tick(5000);
    expectUnsolved(container);
    expect(winbar(container)).toBeNull();
  });

  it('undo after the celebration (from the win bar) restores the faded goal', () => {
    setUp13();
    const { container } = render(<Play />);
    solve13();
    toCelebration();
    tick(T.celebrate);
    const undo = [...winbar(container)!.querySelectorAll('button')].find((b) => b.textContent === 'Undo')!;
    act(() => undo.click());
    expectUnsolved(container);
    expect(winbar(container)).toBeNull();
  });

  it('restart during the card show leaves an unsolved, empty-of-new-lines sheet', () => {
    setUp13();
    const { container } = render(<Play />);
    solve13();
    tick(100);
    act(() => S().restart());
    tick(5000);
    expectUnsolved(container);
    expect(container.querySelector('.card, .winbar, .celebrate')).toBeNull();
  });

  it('redo into the solved state shows the goal solved at once, without the celebration', () => {
    setUp13();
    const { container } = render(<Play />);
    solve13();
    tick(5000);
    act(() => S().undo());
    act(() => S().redo());
    const g = goal(container);
    expect(g.className).toMatch(/\breached\b/);
    expect(g.className).not.toMatch(/\b(celebrate|still)\b/);
    expect(g.querySelector('.goalcheck')).not.toBeNull();
    expect(g.querySelector('.goalnum')!.textContent).toBe('2');
    expect(proofRows(container)).toHaveLength(1);
    expect(winbar(container)).not.toBeNull();
  });

  it('a solved level shown fresh (mounted already won) shows the goal solved, without the celebration', () => {
    setUp13();
    solve13();
    // the sequence's history index has moved on (as after a reload or review): no show is replayed
    useStore.setState({ session: { ...S().session!, fired: null } });
    const { container } = render(<Play />);
    expect(goal(container).className).toMatch(/\breached\b/);
    expect(goal(container).className).not.toMatch(/\bcelebrate\b/);
    expect(container.querySelector('.card')).toBeNull();
    expect(winbar(container)).not.toBeNull();
  });
});

describe('with prefers-reduced-motion', () => {
  it('turns the goal solid with the check at once, no motion, then the win bar', () => {
    reduced = true;
    setUp13();
    const { container } = render(<Play />);
    const live = container.querySelector('[data-testid="line-announcer"]')!;
    solve13();
    // no card show: straight to the solved goal, with a static highlight and no sparkles
    expect(container.querySelector('.card')).toBeNull();
    const g = goal(container);
    expect(g.className).toMatch(/\breached still\b/);
    expect(g.classList.contains('celebrate')).toBe(false);
    expect(g.querySelector('.goalcheck')).not.toBeNull();
    expect(g.querySelector('.goalsparks')).toBeNull();
    expect(live.textContent).toMatch(/Goal reached!/);
    expect(winbar(container)).toBeNull();
    tick(T.still);
    expect(goal(container).classList.contains('still')).toBe(false);
    expect(winbar(container)).not.toBeNull();
  });
});
