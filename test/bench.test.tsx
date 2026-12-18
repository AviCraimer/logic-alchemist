// @vitest-environment jsdom
/**
 * The bench holds every move that writes a line (lead, Dec 11): the top bar is ◀ Levels · Undo · Redo · Restart ·
 * Hint · Library and never changes the proof. The bench, left to right: Book · Hermetic Seal · Forger / the Assembly
 * · stones. A stone opens ONE dialog: its tests (always listed) and its known facts (Recall, several at once).
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { conjunctsOf } from '../src/core/formula';
import { factParts } from '../src/core/world';
import { levelById } from '../src/levels';
import { allAnchors, spotAnchor } from '../src/levels/tutorial';
import { current, recallable, useStore } from '../src/state/store';
import { Play } from '../src/ui/Play';

const S = () => useStore.getState();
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
  setWidth(1280);
  S().resetProgress();
});
afterEach(() => {
  if (root) act(() => root!.unmount());
  div?.remove();
  div = null;
  root = null;
});
function open(id: string) {
  S().openLevel(id);
  for (const b of S().progress.library?.announce ?? []) S().dismissAnnounce(b);
  const sess = S().session!;
  useStore.setState({ session: { ...sess, introCard: sess.introCard === 'pending' ? 'done' : sess.introCard, doors: sess.doors === 'pending' ? 'done' : sess.doors, forgery: sess.forgery ? 'done' : null } });
  if (root) act(() => root!.unmount());
  div?.remove();
  div = document.createElement('div');
  document.body.appendChild(div);
  root = createRoot(div);
  act(() => root!.render(<Play />));
  return div;
}
const click = (el: Element | null | undefined) => {
  expect(el, 'element to click').toBeTruthy();
  act(() => (el as HTMLElement).click());
};
const topLabels = (c: HTMLElement) => [...c.querySelectorAll('.topbar button')].map((b) => (b.getAttribute('aria-label') ?? '').split(',')[0]);
const benchKinds = (c: HTMLElement) =>
  [...c.querySelector('.benchgrid')!.children].map((t) => (t.classList.contains('booktile') ? 'book' : t.classList.contains('sealtile') ? 'seal' : t.classList.contains('twintile') ? 'retorts' : t.classList.contains('wyaktile') ? 'alkahest' : t.classList.contains('q9tometile') ? 'tome' : t.classList.contains('stonetile') ? 'stone' : '?'));

describe('the top bar never changes the proof', () => {
  it.each(['1.1', '3.1', '4.5', '5.4', '6.4', '7.4', '7.12'])('%s: ◀ Levels · Undo · Redo · Restart · Hint · Library, nothing else', (id) => {
    const c = open(id);
    expect(topLabels(c)).toEqual(['Back to the level list', 'Undo', 'Redo', 'Restart', 'Hint', 'Library']);
    expect(c.querySelector('.topbar .testbtn, .topbar .recallbtn, .topbar .w5chip')).toBeNull();
    expect(c.querySelector('.brand')!.textContent).toContain('Levels');
  });
  it('the Library always opens the shelf, even in a level with a book (the book is on the bench)', () => {
    const c = open('4.5');
    click(c.querySelector('.topbar .libbtn'));
    expect(S().libraryView).toEqual({ book: null });
    // a quiet cue that this level has a book: the bookmark ribbon stays
    expect(c.querySelector('.topbar .libbtn .libdesk')).not.toBeNull();
  });
});

describe('the Workbench: apparatus (Hermetic Seal, Twin Retorts, Alkahest), then books, then stones', () => {
  it.each([
    ['1.1', ['stone']],
    ['3.1', ['book', 'stone']],
    ['3.3', ['seal', 'book', 'stone']],
    ['4.5', ['seal', 'retorts', 'book', 'stone']],
    ['5.4', ['seal', 'retorts', 'book', 'stone']],
    ['6.4', ['seal', 'retorts', 'book', 'stone']],
    ['7.4', ['seal', 'retorts', 'book', 'stone']],
    ['9.4', ['seal', 'retorts', 'alkahest', 'book', 'stone']],
  ] as const)('%s', (id, kinds) => {
    const c = open(id);
    const got = benchKinds(c);
    const want = [...kinds.filter((k) => k !== 'stone'), ...levelById(id)!.materials.map(() => 'stone')];
    // (the speaker's bench tile is gone: their card stays above the proof)
    expect(got).toEqual(want);
  });
  it('the Book opens the level’s volume, reading with “+ Add as a premise”; a gold dot until opened; a teal ribbon once the hint is taken', () => {
    const c = open('3.5');
    const tile = c.querySelector('.benchcard.booktile')!;
    expect(tile.querySelector('.benchdot')).not.toBeNull();
    click(tile);
    expect(S().libraryView).toEqual({ book: 'v3' });
    expect(document.querySelector('.libbook.lib-v3 .libaddbtn')).not.toBeNull();
    act(() => S().takeBookHint());
    act(() => S().closeLibrary());
    expect(c.querySelector('.benchcard.booktile .benchdot')).toBeNull();
    expect(c.querySelector('.benchcard.booktile .booktileribbon')).not.toBeNull();
    expect(c.querySelector('.benchcard.booktile')!.getAttribute('aria-label')).toMatch(/pages marked by the book hint/);
  });
  it('phones: the Forger’s card stays above the proof, with no bench tile and no way to lose it', () => {
    setWidth(390);
    const c = open('5.4');
    expect(c.querySelector('.main .w5speech')).not.toBeNull();
    expect(c.querySelector('.w5speech .w5close')).toBeNull();
    expect(c.querySelector('.speakertile')).toBeNull();
  });
  it('tests left, in one place: the Workbench tab on phones, the Workbench header on desktop', () => {
    setWidth(390);
    const c = open('2.1');
    const L = levelById('2.1')!;
    expect(c.querySelectorAll('.wb-tests')).toHaveLength(1);
    const chip = c.querySelector('.wb-tab[data-tab="bench"] .wb-tests')!;
    expect(chip.getAttribute('aria-label')).toBe(`${L.supply} ${L.supply === 1 ? 'test' : 'tests'} left`);
    expect(chip.textContent).toBe(`tests: ${L.supply}`);
    act(() => void S().runTest());
    expect(c.querySelector('.wb-tab .wb-tests b')!.textContent).toBe(String(L.supply - 1));
  });
});

describe('a stone: its tests and its known facts in one dialog', () => {
  it('the tests stay listed even when facts about the stone are known (lead’s bug), and Recall adds a line', () => {
    const c = open('4.5');
    const L = levelById('4.5')!;
    const m = L.materials[0]!;
    const known = recallable(L, S().progress.codex).filter((f) => factParts(f.kind === 'not' ? f.arg : f)?.material === m);
    expect(known.length).toBeGreaterThan(0);
    click(c.querySelector(`[data-coach="bench:${m}"]`));
    const dlg = document.querySelector('[role="dialog"]')!;
    expect(dlg.querySelector('.stonetests')).not.toBeNull();
    expect(dlg.querySelectorAll('.stonetests .instbtn').length).toBe(L.tests.length);
    expect(dlg.querySelector('.stonefacts')).not.toBeNull();
    click([...dlg.querySelectorAll('.stonefacts button')].find((b) => /Add as step|w4fact/.test(b.textContent + b.className)));
    if (L.multiRecall) click([...document.querySelectorAll('button')].find((b) => b.textContent === 'Add as step'));
    expect(current(S().session!).lines.some((l) => l.source.kind === 'recall')).toBe(true);
  });
  it('a test from the stone: the result, then back to the stone with its tests still there', () => {
    const c = open('2.1');
    const L = levelById('2.1')!;
    click(c.querySelector(`[data-coach="bench:${L.materials[0]}"]`));
    click(document.querySelector('.stonetests .instbtn'));
    expect(document.body.textContent).toMatch(/New fact discovered|No result/);
    click([...document.querySelectorAll('button')].find((b) => b.textContent === 'Back to the stone' || b.textContent === 'Back'));
    expect(document.querySelectorAll('.stonetests .instbtn').length).toBe(L.tests.length);
  });
  it('several facts at once (from 4.7): ticked facts pour into one flask', () => {
    const c = open('4.7');
    const L = levelById('4.7')!;
    const m = L.materials[0]!;
    click(c.querySelector(`[data-coach="bench:${m}"]`));
    const ticks = [...document.querySelectorAll('.stonefacts .w4fact')];
    expect(ticks.length).toBeGreaterThanOrEqual(2);
    click(ticks[0]);
    click(ticks[1]);
    click([...document.querySelectorAll('button')].find((b) => b.textContent?.includes('Add as one conjunction')));
    const last = current(S().session!).lines.at(-1)!;
    expect(last.source.kind).toBe('recalls');
    expect(conjunctsOf(last.formula)).toHaveLength(2);
  });
  it('value tests (from 5.1): the tinted-glass chips are on the stone', () => {
    const c = open('5.1');
    click(c.querySelector(`[data-coach="bench:${levelById('5.1')!.materials[0]}"]`));
    const chips = [...document.querySelectorAll('.stonetests .valuechip')];
    expect(chips.length).toBeGreaterThan(0);
    click(chips[0]);
    expect(document.body.textContent).toMatch(/Yes! A discovery\.|No! A discovery\./);
  });
  it('a stone not on the bench is offered for its known facts only (it cannot be tested here)', () => {
    S().openLevel('4.5');
    const L = levelById('4.5')!;
    const offBench = recallable(L, S().progress.codex).map((f) => factParts(f.kind === 'not' ? f.arg : f)?.material).find((m) => m && !L.materials.includes(m));
    const c = open('4.5');
    click(c.querySelector(`[data-coach="bench:${L.materials[0]}"]`));
    if (!offBench) return;
    const tab = document.querySelector('.stonetabs .offbench');
    click(tab);
    expect([...document.querySelectorAll('.stonetests .instbtn')].every((b) => (b as HTMLButtonElement).disabled)).toBe(true);
    expect(document.querySelector('.stonefacts')).not.toBeNull();
    expect(tab!.getAttribute('aria-label')).toMatch(/not on the bench/);
  });
});

describe('the coach and the spotlight point at the bench', () => {
  it('no anchor names the top bar’s old moves; the stone and book anchors exist on screen', () => {
    expect(allAnchors().filter((a) => /^top:(test|recall|book)$/.test(a))).toEqual([]);
    expect(spotAnchor('test')).toBe('bench:stone');
    expect(spotAnchor('recall')).toBe('bench:stone');
    expect(spotAnchor('value')).toBe('bench:stone');
    expect(spotAnchor('book')).toBe('bench:book');
    const c = open('3.1');
    expect(c.querySelector('[data-coach="bench:stone"]')).not.toBeNull();
    expect(c.querySelector('[data-coach="bench:book"]')).not.toBeNull();
  });
  it('3.1: the book’s spotlight is on the bench’s Book', () => {
    const c = open('3.1');
    expect(c.querySelector('.benchcard.booktile')!.className).toMatch(/\bspot\b/);
  });
  it('1.1 first run: the Archivist points at the citrine, and tapping it opens its tests', () => {
    setWidth(390);
    S().openLevel('1.1');
    S().coachAck('1.1/intro');
    S().coachAck('1.1/goal');
    if (root) act(() => root!.unmount());
    div?.remove();
    div = document.createElement('div');
    document.body.appendChild(div);
    root = createRoot(div);
    act(() => root!.render(<Play />));
    click(div.querySelector('[data-coach="bench:cit"]'));
    expect(S().session!.panel).toBe('test');
    expect(document.querySelector('[data-coach="test:instrument"]')).not.toBeNull();
  });
});
