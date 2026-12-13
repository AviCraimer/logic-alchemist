// @vitest-environment jsdom
/**
 * Opus 9 M2 (UI): quantified lines drawn with the jar, bottles and white stones; the halo (binder identity); the
 * Alkahest tile and its seal; Distillation from the seal's close bar; Decantation's stone picker; the pour and
 * distillation arrivals; the seal picker offering instances on the white stone (never an open bottle).
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { type Formula, equals, termsOf, isVar } from '../src/core/formula';
import { checkProof } from '../src/core/proof';
import { type RecipeId } from '../src/core/recipes';
import { levelById, parseC, worldHeading } from '../src/levels';
import { HOWTO } from '../src/levels/tutorial';
import { whatsNew } from '../src/levels/whatsNew';
import { SHEET, CARD, nodeOf, svgFor } from '../src/art/vessels';
import { whiteShape } from '../src/art/qJar';
import { current, useStore } from '../src/state/store';
import { Play } from '../src/ui/Play';
import { QUANT_ARRIVAL } from '../src/ui/fireSequence';
import { installHalo, litBinds } from '../src/ui/qHalo';
import { pickOptions } from '../src/core/decoys';

const S = () => useStore.getState();
const lines = () => current(S().session!).lines;
let div: HTMLDivElement | undefined;
let root: Root | undefined;

beforeAll(() => {
  Object.defineProperty(window, 'innerWidth', { value: 1280, configurable: true });
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
    observe() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView = () => {};
  (globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  if (!(globalThis as { CSS?: unknown }).CSS) (globalThis as unknown as { CSS: { escape: (s: string) => string } }).CSS = { escape: (s: string) => s.replace(/"/g, '\\"') };
});
beforeEach(() => S().resetProgress());
afterEach(() => {
  if (root) act(() => root!.unmount());
  div?.remove();
  root = undefined;
  div = undefined;
});
function mount() {
  div = document.createElement('div');
  document.body.appendChild(div);
  root = createRoot(div);
  act(() => root!.render(<Play />));
}
const html = (f: string, card = false) => svgFor(nodeOf(parseC(f)), card ? CARD : SHEET).markup;
const binds = (m: string, cls: string) => [...m.matchAll(new RegExp(`class="${cls}" data-bind="([^"]*)"`, 'g'))].map((x) => x[1]);

describe('quantified lines on the sheet', () => {
  it('a law is a jar whose lid bottle and places share one binder id; a nested jar has its own', () => {
    const m = html('A x (x.fire > x.hot)');
    expect(m).toContain('class="qjar"');
    expect(new Set(binds(m, 'qhit'))).toEqual(new Set(['q']));
    expect(binds(m, 'qhalo')).toHaveLength(3); // the lid bottle and both places
    const n = html('A x A y ((x.file & y.nail) > rel.x.scr.y)');
    const ids = binds(n, 'qhit');
    expect(new Set(ids)).toEqual(new Set(['q', 'qb']));
    expect(ids.filter((i) => i === 'q')).toHaveLength(3); // x: lid, x.file, the scratcher
    expect(ids.filter((i) => i === 'qb')).toHaveLength(3); // y: lid, y.nail, the scratched
  });
  it('two jars binding the same bottle shape light separately (binder identity, not shape)', () => {
    const m = html('(A x x.fire) > (A x x.hot)');
    expect(new Set(binds(m, 'qhit'))).toEqual(new Set(['ql', 'qr']));
  });
  it('a white stone stands where a stone stands, cut like its bottle; it lights across the sheet by its own id', () => {
    const m = html('ws1.fire > ws1.hot');
    expect(binds(m, 'qhit')).toEqual(['ws:ws1', 'ws:ws1']);
    expect(whiteShape('ws1')).toBe('diamond');
    expect(whiteShape('ws2')).toBe('round');
    expect(html('[ws1]')).toContain('qhit');
    // on a card: the parchment glass
    expect(html('A x (x.fire > x.hot)', true)).toContain('class="qjar"');
  });
  it('the halo: hover lights only its binder, instantly; leaving clears it', () => {
    installHalo();
    const host = document.createElement('div');
    host.innerHTML = html('A x A y ((x.file & y.nail) > rel.x.scr.y)');
    document.body.appendChild(host);
    const hit = host.querySelector('.qhit[data-bind="qb"]')!;
    hit.dispatchEvent(new (window.PointerEvent ?? MouseEvent)('pointerover', { bubbles: true }));
    expect(litBinds()).toEqual(['qb']);
    expect(host.querySelectorAll('.qhalo.on')).toHaveLength(3);
    hit.dispatchEvent(new (window.PointerEvent ?? MouseEvent)('pointerout', { bubbles: true }));
    expect(litBinds()).toEqual([]);
    host.remove();
  });
});

describe('the Alkahest, Distillation and Decantation in play', () => {
  it('9.1: the Alkahest tile opens a clear seal on the white stone; the seal closes with Distillation alone; the level is won', () => {
    S().openLevel('9.1');
    mount();
    expect(worldHeading(9)).toBe('Opus 9');
    const tile = div!.querySelector<HTMLButtonElement>('[data-coach="bench:alkahest"]')!;
    expect(tile).toBeTruthy();
    expect(tile.getAttribute('aria-label')).toMatch(/^Alkahest: open a seal around a white stone/);
    act(() => tile.click());
    expect(lines()).toHaveLength(1);
    expect(lines()[0]!.source).toEqual({ kind: 'assume', white: 'ws1' });
    expect(div!.querySelector('.seal.wyakseal')?.getAttribute('aria-label')).toMatch(/Alkahest seal: a white stone/);
    // a Hermetic seal inside: the picker offers the white stone's facts, never an open bottle
    act(() => S().setPanel('seal'));
    const opts = S().session!.picker!.options;
    expect(opts.some((o) => equals(o, parseC('ws1.fire & ws1.hot')))).toBe(true);
    for (const o of opts) expect([...termsOf(o)].some(isVar), JSON.stringify(o)).toBe(false);
    act(() => S().confirmPick(parseC('ws1.fire & ws1.hot')));
    act(() => {
      S().selectCard('separation');
      S().pickIngredient(0);
      S().clickRow(1);
    });
    act(() => S().chooseMake(1));
    act(() => S().closeSealWith('alembic'));
    // the Alkahest seal's close bar offers Distillation only
    const closers = [...div!.querySelectorAll('.seal.wyakseal .closebar .closer')].map((b) => b.textContent);
    expect(closers).toHaveLength(1);
    expect(closers[0]).toMatch(/Distillation/);
    act(() => S().closeSealWith('distillation'));
    expect(S().session!.won).toBe(true);
    expect(checkProof(lines())).toEqual([]);
    expect(lines()).toHaveLength(levelById('9.1')!.par);
  });

  it('9.2: Decantation asks for the stone, pours onto it, and closing the picker lets the law go', () => {
    S().openLevel('9.2');
    mount();
    act(() => S().addBookPage(parseC('A x (x.mercury > x.water)')));
    act(() => {
      S().selectCard('decantation');
      S().pickIngredient(0);
      S().clickRow(0);
    });
    expect(S().session!.panel).toBe('pour');
    const opts = [...div!.querySelectorAll<HTMLButtonElement>('.q9pouropt')].map((b) => b.dataset.term);
    expect(opts).toEqual(['mer']);
    // cancel: the law is let go
    act(() => S().setPanel(null));
    expect(S().session!.binding!.bound[0]).toBeNull();
    act(() => {
      S().pickIngredient(0);
      S().clickRow(0);
    });
    act(() => div!.querySelector<HTMLButtonElement>('.q9pouropt[data-term="mer"]')!.click());
    expect(lines()).toHaveLength(2);
    expect(equals(lines()[1]!.formula, parseC('mer.mercury > mer.water'))).toBe(true);
    expect(S().session!.term).toBeNull(); // the next Decantation asks again
    // the new row plays the pour once the card is put down (fireSequence: QUANT_ARRIVAL)
    expect(S().session!.fired?.card).toBe('decantation');
    expect(QUANT_ARRIVAL.decantation).toBe('qpour');
    expect(QUANT_ARRIVAL.distillation).toBe('qdistil');
    act(() => S().recall(parseC('mer.mercury'), 'principle'));
    act(() => {
      S().selectCard('projection');
      S().pickIngredient(0);
      S().clickRow(1);
      S().pickIngredient(1);
      S().clickRow(2);
    });
    expect(S().session!.won).toBe(true);
  });

  it('inside an Alkahest seal, Decantation offers the white stone too', () => {
    S().openLevel('9.6');
    mount();
    act(() => S().addBookPage(parseC('A x (x.sulphur > x.fire)')));
    act(() => S().openAlkahestSeal());
    act(() => {
      S().selectCard('decantation');
      S().pickIngredient(0);
      S().clickRow(0);
    });
    const opts = [...div!.querySelectorAll<HTMLButtonElement>('.q9pouropt')].map((b) => b.dataset.term);
    expect(opts[0]).toBe('ws1');
    act(() => S().chooseTerm('ws1'));
    expect(equals(lines()[2]!.formula, parseC('ws1.sulphur > ws1.fire'))).toBe(true);
    // a second Alkahest seal opens a new white stone
    act(() => S().openAlkahestSeal());
    expect(lines()[3]!.source).toEqual({ kind: 'assume', white: 'ws2' });
  });
});

describe('cards, spots and copy', () => {
  it('9.1 spotlights the Alkahest and Distillation; 9.2 Decantation; both cards have How it works', () => {
    expect(whatsNew(levelById('9.1')!).map((s) => s.id)).toEqual(expect.arrayContaining(['alkahest', 'card:distillation']));
    expect(whatsNew(levelById('9.2')!).map((s) => s.id)).toContain('card:decantation');
    for (const id of ['decantation', 'distillation'] as RecipeId[]) expect(HOWTO[id], id).toBeTruthy();
  });
  it('decoys never leave a bottle open, and offer white stones only in reach', () => {
    const base = { use: 'seal' as const, levelId: '9.1', attempt: 0, anchor: 'a', answer: parseC('ws1.fire & ws1.hot'), goal: parseC('A x ((x.fire & x.hot) > x.hot)'), sheet: [], book: [], known: [], materials: ['cit'], families: new Set(['element', 'quality']), negation: true };
    const a = pickOptions({ ...base, whites: ['ws1'] }).options;
    const b = pickOptions({ ...base, answer: null, whites: [] }).options;
    const open = (fs: Formula[]) => fs.some((f) => [...termsOf(f)].some(isVar));
    expect(open(a)).toBe(false);
    expect(open(b)).toBe(false);
    expect(b.some((f) => [...termsOf(f)].some((t) => t.startsWith('ws')))).toBe(false);
  });
});
