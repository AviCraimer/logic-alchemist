// @vitest-environment jsdom
/**
 * Opus 11's cards, pickers and refusals on the page (layout and touch are checked in a browser: tools/, dev/opus11/scripts).
 * The levels are opened directly: Opus 11 is not playable yet.
 */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { type Formula, isVar, key } from '../src/core/formula';
import { placesOf } from '../src/core/places';
import { ALL_LEVELS, levelById, parseC } from '../src/levels';
import { SHEET, layout, nodeOf } from '../src/art/vessels';
import { current, useStore } from '../src/state/store';
import { App } from '../src/ui/App';
import { installHalo } from '../src/ui/qHalo';
import { placeBoxes } from '../src/ui/Opus11Screens';

const S = () => useStore.getState();
const lines = () => current(S().session!).lines;
const says = (i: number) => key(lines()[i]!.formula);
const row = (i: number) => document.querySelector<HTMLElement>(`.sheet .row[data-line="${i}"]`)!;
const open = (id: string) => {
  act(() => S().openLevel(id));
  act(() => S().setIntroCard('done'));
  act(() => S().setForgery('done'));
  render(<App />);
};
const use = (card: 'fixation' | 'volatilisation' | 'decantation' | 'conjunction', ...rows: number[]) => {
  act(() => S().selectCard(card));
  for (const r of rows) act(() => S().clickRow(r));
};
beforeAll(() => {
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class { observe() {} disconnect() {} };
  Element.prototype.scrollIntoView = () => {};
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  installHalo();
});
beforeEach(() => {
  sessionStorage.clear();
  S().resetProgress();
  S().skipTutorial();
});
afterEach(() => cleanup());

describe('the place picker', () => {
  it('its boxes stand on the places in the engine’s order, in every step of Opus 11', () => {
    // place i gets the white stone ws5 instead: its target in the drawing must be box i
    const mark = (f: Formula, i: number): Formula => {
      let n = 0;
      const go = (g: Formula): Formula =>
        g.kind === 'atom'
          ? { ...g, args: g.args.map((t, k) => ((g.pred === 'scratches' || k === 0) && !isVar(t) && n++ === i ? 'ws5' : t)) }
          : g.kind === 'not'
            ? { ...g, arg: go(g.arg) }
            : g.kind === 'all' || g.kind === 'ex'
              ? { ...g, body: go(g.body) }
              : g.kind === 'and' || g.kind === 'or' || g.kind === 'imp' || g.kind === 'iff'
                ? { ...g, left: go(g.left), right: go(g.right) }
                : g;
      return go(f);
    };
    let checked = 0;
    for (const L of ALL_LEVELS.filter((l) => l.world === 11))
      for (const l of L.solution) {
        if (l.source.kind === 'assume' && l.source.white) continue;
        const places = placesOf(l.formula);
        const { boxes } = placeBoxes(l.formula, L.orderFree, SHEET.unit);
        expect(boxes, key(l.formula)).toHaveLength(places.length);
        places.forEach((t, i) => {
          if (/^hs/.test(t) || places.some((x) => /^hs/.test(x))) return; // (a pouch stands taller: other boxes move)
          const m = layout(nodeOf(mark(l.formula, i), L.orderFree), SHEET).draw(0, 0);
          const hit = /class="qhit" data-bind="ws:ws5" x="([\d.-]+)" y="([\d.-]+)"/.exec(m)!;
          // (the marker's slot can be a few px wider: box i must be the nearest one, and near)
          const far = boxes.map((b) => Math.hypot(+hit[1]! - b.x, +hit[2]! - b.y));
          expect(far.indexOf(Math.min(...far)), `${key(l.formula)} place ${i}`).toBe(i);
          expect(far[i]!).toBeLessThan(6);
          checked++;
        });
      }
    expect(checked).toBeGreaterThan(20);
  });
  it('asks for the places when a stone stands twice, one stone at a time, and writes the chosen ones', () => {
    open('11.10');
    act(() => S().recall(parseC('rel.sap.scr.cit'), 'scratch'));
    act(() => S().recall(parseC('rel.cit.scr.sel'), 'scratch'));
    use('conjunction', 0, 1);
    use('volatilisation', 2);
    expect(S().session!.panel).toBe('places');
    const at = () => [...document.querySelectorAll<HTMLElement>('.q11place')];
    const go = screen.getByRole('button', { name: 'Volatilise' }) as HTMLButtonElement;
    expect(at()).toHaveLength(4);
    expect(go.disabled).toBe(true);
    fireEvent.click(at()[0]!);
    fireEvent.click(at()[1]!); // Citrine: Sapphire is let go
    expect(at().map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false', 'false']);
    fireEvent.click(at()[2]!);
    fireEvent.click(go);
    expect(says(3)).toBe(key(parseC('E x (rel.sap.scr.x & rel.x.scr.sel)')));
  });
  it('is not needed for a stone in one place; closing it lets the step go', () => {
    open('11.10');
    act(() => S().recall(parseC('cit.yellow'), 'colour'));
    use('volatilisation', 0);
    expect(says(1)).toBe(key(parseC('E x x.yellow')));
    act(() => S().recall(parseC('rel.sap.scr.cit'), 'scratch'));
    use('volatilisation', 2);
    expect(S().session!.panel).toBe('places');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(S().session!.panel).toBeNull();
    expect(S().session!.binding!.bound).toEqual([null]);
    expect(S().session!.picked).toBe(0);
  });
  it('the focus stays on the place just chosen', () => {
    open('11.10');
    act(() => S().recall(parseC('rel.sap.scr.cit'), 'scratch'));
    use('volatilisation', 0);
    const b = document.querySelector<HTMLElement>('.q11place')!;
    b.focus();
    fireEvent.click(b);
    expect(document.activeElement).toBe(b);
  });
});

describe('Fixation', () => {
  it('two ∃ steps give two pouches; the same step gives the same one, and says so', () => {
    open('11.5');
    use('fixation', 0);
    use('fixation', 1);
    use('fixation', 0);
    expect([says(2), says(3), says(4)].map((k) => /hs\d+/.exec(k)![0])).toEqual(['hs1', 'hs2', 'hs1']);
    expect(row(4).querySelector('.q11same')!.textContent).toBe('same pouch as step 3');
    expect(row(3).querySelector('.q11same')).toBeNull();
    expect([row(0).dataset.gives, row(1).dataset.gives, row(2).dataset.gives]).toEqual(['hs1', 'hs2', undefined]);
  });
  it('from a shared red lid the player picks the bottle; each bottle has its own pouch', () => {
    open('11.10');
    act(() => S().recall(parseC('rel.sap.scr.cit'), 'scratch'));
    use('volatilisation', 0);
    act(() => S().choosePlaces([0]));
    use('volatilisation', 1);
    use('fixation', 2);
    expect(S().session!.panel).toBe('redbottle');
    const bots = [...document.querySelectorAll<HTMLElement>('.q11bot')];
    expect(bots).toHaveLength(2);
    fireEvent.click(bots[1]!);
    use('fixation', 2);
    fireEvent.click(document.querySelectorAll<HTMLElement>('.q11bot')[0]!);
    expect(says(3)).toContain('hs1');
    expect(says(4)).toContain('hs2');
    expect(row(2).dataset.gives).toBe('hs1 hs2');
    expect(row(2).querySelectorAll('.q11tag')).toHaveLength(2);
  });
  it('at ten pouches the card is greyed and a new one is refused, but a step that gave one still may', () => {
    open('11.5');
    use('fixation', 0);
    use('fixation', 1);
    for (let n = 3; n <= 10; n++) {
      use('volatilisation', lines().length - 1);
      use('fixation', lines().length - 1);
    }
    use('volatilisation', lines().length - 1);
    const n = lines().length;
    act(() => S().selectCard('fixation'));
    expect(document.querySelector('.rcard .q11capbar')!.textContent).toContain('All ten pouches are in use');
    act(() => S().clickRow(n - 1));
    expect(lines()).toHaveLength(n);
    expect((S().session!.feedback as { text: string }).text).toBe('All ten velvet pouches are in use in this proof.');
    act(() => S().clickRow(0));
    expect(lines()).toHaveLength(n + 1);
    expect(says(n)).toContain('hs1');
  });
});

describe('refusals', () => {
  const inSeal = () => {
    open('11.3');
    act(() => S().addBookPage(parseC('A x ~rel.x.scr.x')));
    act(() => S().openSealWith(parseC('E x rel.x.scr.x')));
    use('fixation', 1);
  };
  it('a pouch may not leave its seal: the way out is greyed, does nothing, and the bar says why', () => {
    inSeal();
    const strip = document.querySelector<HTMLElement>('.closer[data-closer="alembic"]')!;
    const why = 'Hidden Stone Ⅰ was found inside this seal, so it can’t leave. End the seal on a step without it.';
    expect(strip.getAttribute('aria-disabled')).toBe('true');
    expect(strip.getAttribute('aria-label')).toContain(why);
    expect(document.querySelector('.closebar .q11keptnote')!.textContent).toBe(why);
    fireEvent.click(strip);
    expect(lines()).toHaveLength(3);
  });
  it('out of its seal a pouch can’t be poured onto, and the picker says so', () => {
    inSeal();
    use('volatilisation', 2);
    act(() => S().choosePlaces([0, 1]));
    act(() => S().closeSealWith('alembic'));
    use('decantation', 0);
    expect(document.querySelectorAll('.q9pouropt')).toHaveLength(0);
    expect(document.querySelector('.q11away')!.textContent).toBe('Hidden Stone Ⅰ was found inside another seal, so you can’t pour onto it here.');
  });
  it('the wrong step on each card is named in the card’s own words', () => {
    open('11.4');
    act(() => S().addBookPage(levelById('11.4')!.book[0]!));
    use('fixation', 1);
    expect(document.querySelector('.rcard .cardhint')!.textContent).toContain('that step isn’t a red jar');
    use('volatilisation', 1);
    expect(document.querySelector('.rcard .cardhint')!.textContent).toContain('that step names no stone');
  });
});

it('a lit pouch lights every copy of it and rings its ∃ step, and nothing else', () => {
  open('11.5');
  use('fixation', 0);
  use('fixation', 1);
  use('conjunction', 2, 3);
  const lit = () => [...document.querySelectorAll('.sheet .qhalo.on')].map((e) => `${e.getAttribute('data-bind')}@${e.closest<HTMLElement>('.row')!.dataset.line}`);
  const b = row(3).querySelector<HTMLElement>('.qhit[data-bind="hs:hs2"]')!;
  fireEvent.pointerOver(b, { pointerType: 'mouse' });
  expect(lit()).toEqual(['hs:hs2@3', 'hs:hs2@4']);
  expect([...document.querySelectorAll<HTMLElement>('.q11src')].map((r) => r.dataset.line)).toEqual(['1']);
  fireEvent.pointerOut(b, { pointerType: 'mouse' });
  expect(lit()).toEqual([]);
  expect(document.querySelector('.q11src')).toBeNull();
});

it('when an outer step says of a pouch what the goal says of some stone, a note names what is left', () => {
  open('11.5');
  use('fixation', 0);
  use('fixation', 1);
  use('conjunction', 2, 3);
  expect(document.querySelector('.q11near')).toBeNull();
  use('volatilisation', 4);
  act(() => S().choosePlaces([1]));
  expect(document.querySelector('.q11near')!.textContent).toBe('Step 6 says it of Hidden Stone Ⅰ, and the goal says it of some stone. One Volatilisation is left.');
});

it('known scratches are recalled one at a time, from Opus 11 on (11.10 needs them; Opus 9 and 10 are as they were)', () => {
  for (const [id, n] of [['11.10', 3], ['9.8', 0], ['10.1', 0]] as const) {
    act(() => S().openLevel(id));
    act(() => S().setIntroCard('done'));
    const { unmount } = render(<App />);
    act(() => S().setPanel('test'));
    const tab = [...document.querySelectorAll<HTMLElement>('.stonetabs .matbtn')].find((b) => b.textContent === 'Sapphire');
    if (tab) fireEvent.click(tab);
    expect(document.querySelectorAll('.q11scratch'), id).toHaveLength(n);
    unmount();
  }
});
