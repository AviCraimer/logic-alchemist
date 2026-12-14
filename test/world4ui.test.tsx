// @vitest-environment jsdom
/**
 * World 4 on screen: the colour language (red assumption rows, gold last-line markers, premises never
 * gold), the Twin Retorts pair (seal states, Close only on a match, folding once closed), n-ary flasks
 * from 4.7 only, and the order-free tutorial after the first win of 4.6 (once).
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { levelById, parseC } from '../src/levels';
import { current, recallable, useStore } from '../src/state/store';
import { equals } from '../src/core/formula';
import { Play } from '../src/ui/Play';

const S = () => useStore.getState();
let div: HTMLDivElement;
let root: Root;

beforeAll(() => {
  Object.defineProperty(window, 'innerWidth', { value: 390, configurable: true });
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
    observe() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView = () => {};
  (globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});
beforeEach(() => S().resetProgress());
afterEach(() => {
  act(() => root?.unmount());
  div?.remove();
});
function mount() {
  div = document.createElement('div');
  document.body.appendChild(div);
  root = createRoot(div);
  act(() => root.render(<Play />));
}
const rerender = () => act(() => root.render(<Play />));
const row = (i: number) => div.querySelector<HTMLElement>(`.sheet .row[data-line="${i}"]`)!;
/** end the presentational fire sequence, as if its timers had run */
const settle = () => act(() => useStore.setState({ session: { ...S().session!, fired: null } }));

function openPair45() {
  S().openLevel('4.5');
  for (const b of levelById('4.5')!.book) S().addBookPage(b);
  S().selectCard('twinRetorts');
  S().clickRow(0);
}

describe('colour language', () => {
  it('no line is framed gold as newest (premises included); assumption rows are red', () => {
    S().openLevel('4.5');
    S().addBookPage(levelById('4.5')!.book[0]!);
    mount();
    expect(row(0).classList.contains('newest')).toBe(false);
    act(() => {
      S().selectCard('twinRetorts');
      S().clickRow(0);
    });
    settle();
    expect(row(1).classList.contains('w4as')).toBe(true);
    expect(row(1).classList.contains('w4start')).toBe(true);
    expect(row(2).classList.contains('w4start')).toBe(true);
    expect(row(0).classList.contains('newest')).toBe(false);
    // a retort's starting line names where it comes from
    expect(row(1).textContent).toContain('starts with bulb I of step 1');
  });

  it('a Hermetic Seal AS row gets the red outline class too', () => {
    S().openLevel('3.3');
    S().openSealWith(parseC('gol.lustrous & gol.fire'));
    mount();
    expect(row(0).classList.contains('w4as')).toBe(true);
  });
});

describe('the Twin Retorts pair on the sheet', () => {
  it('empty seals, then a gold last-line marker, then Close only on a match', () => {
    openPair45();
    mount();
    expect(div.querySelectorAll('section.w4retort')).toHaveLength(2);
    expect(div.querySelector('.w4retort.active')?.getAttribute('data-retort')).toBe('1');
    expect(div.querySelector('.w4close')!.textContent).toContain('Both seals are empty');
    expect(div.querySelector('.w4insert')).not.toBeNull();
    expect(div.querySelectorAll('.w4sealbtn')).toHaveLength(0); // empty seals are not buttons
    expect([...div.querySelectorAll('button')].some((b) => /Close both/.test(b.textContent ?? ''))).toBe(false);
    act(() => {
      S().selectCard('projection');
      S().clickRow(1);
      S().clickRow(3);
    });
    settle();
    expect(row(4).classList.contains('w4last')).toBe(true);
    expect(div.querySelector('.w4sealbtn')?.getAttribute('data-line')).toBe('4');
    // switching retorts by tapping the idle frame
    act(() => (div.querySelector('section.w4retort.idle') as HTMLElement).click());
    expect(current(S().session!).pairs![0]!.active).toBe(1);
    expect(div.querySelector('.w4retort.active')?.getAttribute('data-retort')).toBe('2');
  });

  it('a matched pair closes from the bar and folds into two bands', () => {
    S().openLevel('4.4');
    // (the Library, Dec 11: 4.4's dumbbell is a given now: line 1)
    S().selectCard('twinRetorts');
    S().clickRow(0);
    for (const [side, r] of [[0, 1], [1, 3]] as const) {
      S().setActiveRetort(0, side);
      S().selectCard('separation');
      S().clickRow(r);
      S().chooseMake(0);
    }
    mount();
    settle();
    expect(div.querySelector('.w4twin')!.classList.contains('matched')).toBe(true);
    const close = [...div.querySelectorAll<HTMLButtonElement>('.w4close button')].find((b) => /Close both retorts/.test(b.textContent ?? ''))!;
    act(() => close.click());
    settle();
    expect(S().session!.won).toBe(true);
    expect(div.querySelectorAll('.w4folded')).toHaveLength(2);
    expect(div.querySelector('.w4folded .row')).toBeNull(); // folded
    act(() => (div.querySelector('.w4folded') as HTMLElement).click());
    expect(div.querySelector('.w4folded .row')).not.toBeNull(); // unfolded, read-only
  });
});

describe('n-ary flasks and readings follow the level', () => {
  it('4.6 draws the book line as nested binary flasks; 4.7 draws three facts in one flask', () => {
    S().openLevel('4.6');
    // (the Library, Dec 11: 4.6's flask is a given now: line 1)
    mount();
    expect(row(0).textContent).toContain('(Salamander stone is red and Salamander stone is fire-aligned) and');
    act(() => root.unmount());
    div.remove();
    S().openLevel('4.7');
    S().addBookPage(levelById('4.7')!.book[0]!);
    mount();
    expect(row(0).textContent).toContain('If Citrine is yellow, ruled by the Sun and fire-aligned, then');
  });
});

describe('the order-free tutorial', () => {
  function win46() {
    S().openLevel('4.6');
    // (the Library, Dec 11: 4.6's flask is a given now: line 1)
    const sep = (r: number, k: number) => {
      S().selectCard('separation');
      S().clickRow(r);
      S().chooseMake(k);
    };
    sep(0, 0);
    sep(0, 1);
    sep(1, 0);
    sep(1, 1);
    for (const [a, b] of [[2, 4], [5, 3]]) {
      S().selectCard('conjunction');
      S().clickRow(a!);
      S().clickRow(b!);
    }
    expect(S().session!.won).toBe(true);
  }

  it('shows once after the first win of 4.6, then the unlock banner rises; never again', () => {
    win46();
    mount();
    settle();
    expect(div.querySelector('.w4t h2')?.textContent).toBe('Order-free conjunctions');
    expect(div.querySelector('.winbar')).toBeNull();
    act(() => [...div.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent === 'Got it')!.click());
    expect(S().progress.seen?.orderFree).toBe(true);
    expect(div.querySelector('.w4t')).toBeNull();
    expect(div.querySelector('.w4unlock')?.textContent).toContain('Recall many facts in one conjunction');
    expect(div.querySelector('.winbar')).not.toBeNull();
    expect(div.textContent).not.toMatch(/bundle/i);
    // replaying 4.6
    act(() => root.unmount());
    div.remove();
    win46();
    mount();
    settle();
    expect(div.querySelector('.w4t')).toBeNull();
    expect(div.querySelector('.winbar')).not.toBeNull();
  });

  it('Recall in 4.7 is multi-select and never says "bundle"', () => {
    S().openLevel('4.7');
    mount();
    act(() => S().setPanel('recall'));
    rerender();
    const L = levelById('4.7')!;
    expect(recallable(L, S().progress.codex).some((f) => equals(f, parseC('cit.yellow')))).toBe(true);
    const boxes = div.querySelectorAll<HTMLButtonElement>('.w4fact[role="checkbox"]');
    expect(boxes.length).toBeGreaterThan(2);
    act(() => boxes[0]!.click());
    act(() => boxes[1]!.click());
    expect(div.textContent).toContain('Add as one conjunction (∧)');
    expect(div.textContent).not.toMatch(/bundle/i);
  });
});

describe('Dissolution side choice (regression: card preview and written line agree)', () => {
  for (const side of ['left', 'right'] as const) {
    it(`writes the free choice in the ${side} bulb when that arrangement is tapped`, () => {
      S().openLevel('4.5');
      S().addBookPage(parseC('eme.sulphur > eme.base'));
      mount();
      act(() => {
        S().selectCard('dissolution');
        S().clickRow(0);
      });
      const slots = div.querySelectorAll<HTMLButtonElement>('.card .slot.choose-me');
      expect(slots).toHaveLength(2);
      const btn = [...slots].find((b) => b.getAttribute('aria-label')!.includes(`${side} bulb`))!;
      act(() => btn.click());
      expect(S().session!.picker?.side).toBe(side);
      const pick = parseC('pyr.fine');
      act(() => S().confirmPick(pick));
      const ls = current(S().session!).lines;
      const f = ls[ls.length - 1]!.formula;
      expect(f.kind).toBe('or');
      if (f.kind === 'or') expect(equals(side === 'left' ? f.left : f.right, pick)).toBe(true);
    });
  }
});

describe('Dissolution picker cancel (regression)', () => {
  it('cancelling the picker goes back to choosing a side, and choosing again reopens the picker', () => {
    S().openLevel('4.5');
    S().addBookPage(parseC('eme.sulphur > eme.base'));
    mount();
    act(() => {
      S().selectCard('dissolution');
      S().clickRow(0);
    });
    const first = div.querySelectorAll<HTMLButtonElement>('.card .slot.choose-me');
    act(() => first[1]!.click());
    expect(S().session!.panel).toBe('choose');
    act(() => S().setPanel(null));
    expect(S().session!.makeIndex).toBeNull();
    expect(S().session!.picker).toBeNull();
    const again = div.querySelectorAll<HTMLButtonElement>('.card .slot.choose-me');
    expect(again).toHaveLength(2);
    act(() => again[0]!.click());
    expect(S().session!.panel).toBe('choose');
    expect(S().session!.picker?.side).toBe('right');
  });
});

describe('opening or binding a card never scrolls the sheet (regression)', () => {
  it('no row is scrolled into view when a card opens, or when Dissolution grows after a line is tapped', () => {
    S().openLevel('4.5');
    for (const b of levelById('4.5')!.book) S().addBookPage(b);
    mount();
    const rowsScrolled: string[] = [];
    const orig = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (this: Element) {
      if (this.classList.contains('row')) rowsScrolled.push((this as HTMLElement).dataset.line ?? '?');
    };
    try {
      act(() => S().selectCard('separation'));
      act(() => S().selectCard(null));
      act(() => S().selectCard('dissolution'));
      act(() => S().clickRow(0));
      expect(div.querySelectorAll('.card .slot.choose-me')).toHaveLength(2);
      expect(rowsScrolled).toEqual([]);
    } finally {
      Element.prototype.scrollIntoView = orig;
    }
  });
});
