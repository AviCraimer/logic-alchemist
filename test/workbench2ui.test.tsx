// @vitest-environment jsdom
/**
 * Workbench v2, M2 (the UI): the dock and its two tabs (phones), the one column (desktop), the Workbench's tiles, the
 * Recipe box's cards (turned by their folded corner), the two-way switch, the close strips (each with the step it makes,
 * its words on a long press), Revivification's first glint, the coin (flip, refusal with rings, frozen), a back's first
 * discovery.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { levelById, parseC } from '../src/levels';
import { current, useStore } from '../src/state/store';
import { Play } from '../src/ui/Play';
import { LONG_PRESS_MS } from '../src/ui/Workbench2';

const S = () => useStore.getState();
const P = parseC;
let div: HTMLDivElement | null = null;
let root: Root | null = null;
const setWidth = (w: number) => Object.defineProperty(window, 'innerWidth', { value: w, configurable: true });
beforeEach(() => {
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView ??= () => {};
  (globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  setWidth(390);
  S().resetProgress();
});
afterEach(() => {
  if (root) act(() => root!.unmount());
  div?.remove();
  div = null;
  root = null;
  vi.useRealTimers();
});
function won(...ids: string[]) {
  const p = S().progress;
  const levels = { ...p.levels };
  for (const id of ids) levels[id] = { stars: 3, bestLines: levelById(id)!.par };
  useStore.setState({ progress: { ...p, levels, tutorial: { ...p.tutorial!, off: true, tips: false } } });
}
function open(id: string) {
  S().openLevel(id);
  for (const b of S().progress.library?.announce ?? []) S().dismissAnnounce(b);
  const sess = S().session!;
  useStore.setState({ session: { ...sess, introCard: sess.introCard === 'pending' ? 'done' : sess.introCard, doors: sess.doors === 'pending' ? 'done' : sess.doors, forgery: sess.forgery ? 'done' : null } });
  mount();
  return div!;
}
function mount() {
  if (root) act(() => root!.unmount());
  div?.remove();
  div = document.createElement('div');
  document.body.appendChild(div);
  root = createRoot(div);
  act(() => root!.render(<Play />));
}
const click = (el: Element | null | undefined) => {
  expect(el, 'element to click').toBeTruthy();
  act(() => (el as HTMLElement).click());
};
const $ = (sel: string) => div!.querySelector<HTMLElement>(sel);
/** 8.7 up to the Caput Mortuum inside a seal on ¬✶Ⅳ (Alembic, Calcination and Revivification all fit) */
function seal87() {
  act(() => {
    S().addBookPage(levelById('8.7')!.book[0]!);
    S().openSealWith(P('~@star4'));
    S().selectCard('projection');
    S().clickRow(0);
    S().clickRow(1);
    S().selectCard('annihilation');
    S().clickRow(2);
    S().clickRow(1);
  });
}

describe('phones: the dock', () => {
  it('two tabs at the bottom; the Recipe box opens first when the level has cards; tests left only on the Workbench tab', () => {
    won(); // (the Archivist quiet: a note about the stone would open the Workbench tab)
    const c = open('2.1');
    const tabs = [...c.querySelectorAll('.wb-tab')].map((t) => [t.getAttribute('data-tab'), t.getAttribute('aria-selected')]);
    expect(tabs).toEqual([
      ['bench', 'false'],
      ['box', 'true'],
    ]);
    expect(c.querySelectorAll('.wb-tests')).toHaveLength(1);
    expect($('.wb-tab[data-tab="bench"] .wb-tests')).not.toBeNull();
    // both trays are in the document; the closed one is hidden
    expect($('.wb-pane[data-coach="bench"]')!.hidden).toBe(true);
    click($('.wb-tab[data-tab="bench"]'));
    expect($('.wb-pane[data-coach="bench"]')!.hidden).toBe(false);
    expect($('.wb-box')!.closest('.wb-pane')!.hasAttribute('hidden')).toBe(true);
  });

  it('a card in hand takes the box’s place; the tabs stay live (the Workbench can be opened without putting it down)', () => {
    const c = open('2.1');
    click($('.mc[data-id="projection"] .mc-s'));
    expect($('.wb-dock')!.classList.contains('inhand')).toBe(true);
    expect($('.wb-hand .card')).not.toBeNull();
    click($('.wb-tab[data-tab="bench"]'));
    expect(S().session!.card).toBe('projection');
    expect($('.wb-hand')!.hidden).toBe(true);
    void c;
  });

  it('the Archivist’s note about something on the Workbench opens the Workbench tab (2.1: the new instrument)', () => {
    open('2.1');
    expect($('.wb-tab[data-tab="bench"]')!.getAttribute('aria-selected')).toBe('true');
  });

  it('a level with no cards opens on the Workbench', () => {
    open('1.1');
    expect($('.wb-tab[data-tab="bench"]')!.getAttribute('aria-selected')).toBe('true');
  });
});

describe('desktop: one column', () => {
  it('the Workbench, the Recipe box with HAVE → MAKE, tests left in the Workbench header; no left rail', () => {
    setWidth(1280);
    const c = open('5.9');
    expect($('.wb-dock')).toBeNull();
    expect($('nav.recipes')).toBeNull();
    expect($('.wb-col h2 .wb-tests')).toBeNull(); // 5.9 has no tests
    expect(c.querySelectorAll('.wb-col .mc.md .md-st').length).toBeGreaterThan(5);
    const t = open('2.1');
    expect(t.querySelectorAll('.wb-tests')).toHaveLength(1);
    expect($('.wb-col h2 .wb-tests')!.textContent).toMatch(/^tests left: \d$/);
  });
});

describe('the Recipe box: cards and their backs', () => {
  it('a card with a discovered back has a folded corner; it turns where it stands and the face persists', () => {
    won('5.5');
    open('5.9');
    expect($('.mc[data-id="conjunction"] .mc-turn')).toBeNull();
    const corner = $('.mc[data-id="projection"] .mc-turn')!;
    expect(corner.getAttribute('aria-label')).toBe('Turn the card over: Descension');
    click(corner);
    expect(S().progress.faces?.projection).toBe('back');
    const card = $('.mc[data-id="projection"]')!;
    expect(card.classList.contains('back')).toBe(true);
    expect(card.classList.contains('flipping')).toBe(true);
    expect(card.querySelector('.mc-n')!.textContent).toBe('Descension');
    // picking it up holds the back
    click(card.querySelector('.mc-s'));
    expect(S().session!.card).toBe('descension');
    expect($('.wb-hand .card.rcback')).not.toBeNull();
    // the full card's corner turns it back
    click($('.wb-hand .card .rc-turn'));
    expect(S().session!.card).toBe('projection');
    expect($('.wb-hand .card.rcback')).toBeNull();
  });

  it('a card with no discovered back has no corner and cannot be turned', () => {
    open('5.9');
    expect($('.mc[data-id="projection"] .mc-turn')).toBeNull();
    expect($('.mc[data-id="projection"]')!.classList.contains('turnable')).toBe(false);
  });
});

describe('the two-way switch', () => {
  it('Rectification: the turnstile turns to ⊣ (¬¬I); its line changes; no words on the switch', () => {
    won();
    open('8.1');
    click($('.mc[data-id="rectification"] .mc-s'));
    const sw = $('.card .tsw')!;
    expect(sw.textContent).toBe('');
    expect(sw.getAttribute('aria-label')).toBe('Which way Rectification runs: lift. Press for cover');
    expect($('.card')!.textContent).toContain('Tap a step under two jars.');
    expect($('.card .drychip')).not.toBeNull();
    click(sw);
    expect(S().session!.card).toBe('rectificationI');
    expect($('.card .tsw')!.getAttribute('data-dir')).toBe('1');
    expect($('.card')!.textContent).toContain('Tap any step to put two jars over it.');
    expect($('.card .drychip')).toBeNull();
    expect($('.card .tag')!.textContent).toBe('¬¬I');
  });
});

describe('breaking a seal: the close bar', () => {
  it('lists every way that fits, each with the step it makes; a long press shows the step in words, and does not break the seal', () => {
    vi.useFakeTimers();
    won('8.2');
    open('8.7');
    seal87();
    const kinds = [...div!.querySelectorAll('.clbar .cl')].map((e) => e.getAttribute('data-k'));
    expect(kinds).toEqual(['alembic', 'calcination', 'philosophersStone']);
    expect($('.cl[data-k="calcination"] .cl-tip')!.textContent).toBe('Not (not ✶Ⅳ)');
    expect($('.cl[data-k="philosophersStone"]')!.classList.contains('secret')).toBe(true);
    const b = $('.cl[data-k="calcination"] .cl-b')!;
    act(() => {
      b.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
      vi.advanceTimersByTime(LONG_PRESS_MS + 20);
    });
    expect($('.cl[data-k="calcination"]')!.classList.contains('tip')).toBe(true);
    const n = current(S().session!).lines.length;
    act(() => {
      b.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
      b.click();
    });
    expect(current(S().session!).lines.length).toBe(n);
    click($('.cl[data-k="philosophersStone"] .cl-b'));
    expect(S().session!.won).toBe(true);
  });

  it('Revivification glints in once, with its line; greyed with the coin wet side up', () => {
    won('8.2');
    open('8.7');
    seal87();
    expect($('.cl[data-k="philosophersStone"]')!.classList.contains('isnew')).toBe(true);
    expect($('.clbar-n')!.textContent).toBe('A secret recipe: Revivification gives back the thing itself.');
    expect(S().progress.seen?.['closer:philosophersStone']).toBe(true);
    act(() => S().flipCoin());
    expect($('.cl[data-k="philosophersStone"]')!.classList.contains('off')).toBe(true);
    // a fresh view: no glint, no line
    mount();
    expect($('.cl[data-k="philosophersStone"]')!.classList.contains('isnew')).toBe(false);
    expect($('.clbar-n')).toBeNull();
  });

  it('Revivification is offered only once discovered, and only for a seal that assumes a bell jar', () => {
    open('8.7');
    seal87();
    expect([...div!.querySelectorAll('.clbar .cl')].map((e) => e.getAttribute('data-k'))).toEqual(['alembic', 'calcination']);
  });
});

describe('the coin', () => {
  it('sits on the “still to prove” line from Opus 8; a tap flips it; never before Opus 8', () => {
    open('7.4');
    expect($('.wy')).toBeNull();
    open('8.1');
    const coin = $('.goaldivider .wy')!;
    expect(coin.classList.contains('dry')).toBe(true);
    expect(coin.querySelector('.wy-tip')!.textContent).toBe('The dry way');
    click(coin.querySelector('.wy-b'));
    expect($('.goaldivider .wy')!.classList.contains('wet')).toBe(true);
    expect($('.goaldivider .wy-tip')!.textContent).toBe('The wet way');
  });

  it('refuses over a step made by a dry rule: it shakes, rings that step, and says why under the line', () => {
    won('8.3');
    open('8.5');
    act(() => {
      S().selectCard('rebis');
      S().confirmPick(P('sil.lustrous'));
    });
    click($('.goaldivider .wy-b'));
    expect(S().session!.way).toBe('dry');
    expect($('.goaldivider .wy')!.classList.contains('refuse')).toBe(true);
    expect($('.row[data-line="0"] .wy-ring')).not.toBeNull();
    expect($('.wy-note')!.textContent).toBe('Step 1 was made by a dry rule. Undo back past it to work the wet way.');
    act(() => S().undo());
    expect($('.wy-ring')).toBeNull();
    expect($('.wy-note')).toBeNull();
  });

  it('frozen on a wet-only level: an ice glaze; a tap shivers it and says so', () => {
    const L = levelById('8.8')!;
    L.way = 'wet';
    try {
      open('8.8');
      const coin = $('.goaldivider .wy')!;
      expect(coin.classList.contains('frozen') && coin.classList.contains('wet')).toBe(true);
      expect(coin.querySelector('.wy-ice')).not.toBeNull();
      expect(coin.querySelector('.wy-tip')!.textContent).toBe('The wet way only');
      click(coin.querySelector('.wy-b'));
      expect($('.wy-note.ice')!.textContent).toBe('Frozen. This proof must be done the wet way.');
    } finally {
      delete L.way;
    }
  });
});

describe('a back’s first discovery', () => {
  it('after the win that earns it: the card turns to its back, the line names it; Keep it puts it away', () => {
    vi.useFakeTimers();
    open('5.5');
    const p = S().progress;
    act(() => {
      useStore.setState({ progress: { ...p, levels: { ...p.levels, '5.5': { stars: 3, bestLines: 9 } }, seen: { ...p.seen, 'talk:5.5': true } }, session: { ...S().session!, won: true } });
    });
    const dlg = $('.wb-disc')!;
    expect(dlg).not.toBeNull();
    expect(dlg.textContent).toContain('A secret recipe is written on the back of Projection: Descension.');
    act(() => void vi.advanceTimersByTime(2500));
    expect($('.wb-disc')!.classList.contains('said')).toBe(true);
    click($('.wb-keep'));
    expect(S().progress.seen?.['back:descension']).toBe(true);
    expect($('.wb-disc')).toBeNull();
  });
});
