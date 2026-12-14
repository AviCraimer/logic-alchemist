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
import { checkProof, dryLineCount } from '../src/core/proof';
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
    host.className = 'sheet'; // (the halo lives on the proof only)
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

describe('hotfix 14 Dec (lead): no halo inside recipe cards', () => {
  const touchEv = (type: string) => {
    const E = (window.PointerEvent ?? MouseEvent) as typeof MouseEvent;
    const e = new E(type, { bubbles: true, cancelable: true });
    Object.defineProperty(e, 'pointerType', { value: 'touch' });
    return e;
  };
  it('9.1 Separation: a tap on a white stone inside a MAKE option chooses that option (mouse and touch); nothing lights', () => {
    installHalo();
    S().openLevel('9.1');
    mount();
    act(() => div!.querySelector<HTMLButtonElement>('[data-coach="bench:alkahest"]')!.click());
    act(() => S().setPanel('seal'));
    act(() => S().confirmPick(parseC('ws1.fire & ws1.hot')));
    act(() => {
      S().selectCard('separation');
      S().pickIngredient(0);
      S().clickRow(1);
    });
    const opts = [...document.querySelectorAll<HTMLButtonElement>('.card .make .choose-me')];
    expect(opts).toHaveLength(2);
    // the art in each option carries halo targets (a white stone), but they are not the halo's on a card
    const hit = opts[1]!.querySelector('.qhit, .qhitpad')!;
    expect(hit).toBeTruthy();
    const n = lines().length;
    act(() => {
      hit.dispatchEvent(touchEv('pointerdown'));
      hit.dispatchEvent(touchEv('pointerup'));
      hit.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
    expect(litBinds()).toEqual([]);
    expect(lines().length).toBe(n + 1); // the option was chosen: its step is written
    act(() => S().undo());
    act(() => {
      S().selectCard('separation');
      S().pickIngredient(0);
      S().clickRow(1);
    });
    const again = document.querySelectorAll<HTMLButtonElement>('.card .make .choose-me')[0]!.querySelector('.qhit, .qhitpad')!;
    act(() => {
      again.dispatchEvent(new (window.PointerEvent ?? MouseEvent)('pointerover', { bubbles: true }));
      again.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
    expect(litBinds()).toEqual([]);
    expect(lines().length).toBe(n + 1);
  });
  it('the CSS: halo targets take pointer events on the proof only; the halo script ignores cards, pickers and dialogs', async () => {
    const fsName = 'node:fs';
    const fs = (await import(/* @vite-ignore */ fsName)) as { readFileSync(p: string, e: string): string };
    const css = fs.readFileSync('src/styles.css', 'utf8');
    expect(css).toMatch(/\n\.qhit, \.qhitpad \{ pointer-events: none; \}/);
    expect(css).toMatch(/\.sheet \.qhit, \.sheet \.qhitpad \{ cursor: help; pointer-events: all; \}/);
    const { HALO_ZONE } = await import('../src/ui/qHalo');
    expect(HALO_ZONE).toBe('.sheet');
    // the halo still works on the proof: a white stone's row
    S().openLevel('9.1');
    mount();
    act(() => div!.querySelector<HTMLButtonElement>('[data-coach="bench:alkahest"]')!.click());
    const rowHit = div!.querySelector('.sheet .row .qhit')!;
    installHalo();
    rowHit.dispatchEvent(new (window.PointerEvent ?? MouseEvent)('pointerover', { bubbles: true }));
    expect(litBinds()).toEqual(['ws:ws1']);
    rowHit.dispatchEvent(new (window.PointerEvent ?? MouseEvent)('pointerout', { bubbles: true }));
  });
});

describe('the Alkahest, Distillation and Decantation in play', () => {
  it('9.1: the Alkahest opens a clear seal on the white stone (the player opens it: lead, 13 Dec); it closes with Distillation alone; the level is won', () => {
    S().openLevel('9.1');
    mount();
    expect(lines()).toHaveLength(0);
    // no book on 9.1's bench: the Opus 9 volume first appears in 9.2
    expect(div!.querySelector('[data-coach="bench:book"]')).toBeNull();
    expect(worldHeading(9)).toBe('Opus 9 · The Albedo');
    const tile = div!.querySelector<HTMLButtonElement>('[data-coach="bench:alkahest"]')!;
    expect(tile).toBeTruthy();
    expect(tile.getAttribute('aria-label')).toMatch(/^Alkahest: create a seal around a white stone/);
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
    expect(lines()).toHaveLength(levelById('9.1')!.par + 1); // the white stone's line is on the sheet but not counted
    expect(dryLineCount(lines())).toBe(levelById('9.1')!.par);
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
    expect(whatsNew(levelById('9.1')!).map((s) => s.id)).toContain('card:distillation');
    expect(whatsNew(levelById('9.1')!).map((s) => s.id)).toContain('alkahest'); // the player opens it (lead, 13 Dec)
    expect(whatsNew(levelById('9.1')!).map((s) => s.id)).not.toContain('book'); // no book on 9.1
    expect(whatsNew(levelById('9.2')!).map((s) => s.id)).toContain('book'); // the new book is spotlit in 9.2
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

describe('Opus 9 content (M3)', () => {
  it('is playable: 9.1–9.10 in the level list under "Opus 9", each with an intro', async () => {
    const { LEVELS } = await import('../src/levels');
    const { INTROS } = await import('../src/levels/intros');
    expect(LEVELS.filter((l) => l.world === 9).map((l) => l.id)).toEqual(['9.1', '9.2', '9.3', '9.4', '9.5', '9.6', '9.7', '9.8', '9.9', '9.10']);
    for (const L of LEVELS.filter((l) => l.world === 9)) expect(INTROS[L.id], L.id).toBeTruthy();
  });

  it('the cut scene opens 9.1 on first play: skippable, then "Begin Opus 9" starts the level', () => {
    S().openLevel('9.1');
    expect(S().session!.introCard).toBe('pending');
    mount();
    const scene = div!.querySelector('.cutscene')!;
    expect(scene).toBeTruthy();
    expect(scene.querySelectorAll('.cs-cap')).toHaveLength(5);
    const skip = [...scene.querySelectorAll('button')].find((b) => b.textContent?.startsWith('Skip'));
    if (skip) act(() => skip.click());
    act(() => div!.querySelector<HTMLButtonElement>('.csdone')!.click());
    expect(S().session!.introCard).toBe('done');
    expect(div!.querySelector('.cutscene')).toBeNull();
  });

  it('a win records its distilled laws in the Canon (once), and the first law washes the elixir over every stone', async () => {
    const { owedScreen } = await import('../src/ui/Opus5Screens');
    const { canonOf } = await import('../src/levels/opus9');
    S().openLevel('9.1');
    act(() => S().setIntroCard('done'));
    act(() => S().openAlkahestSeal());
    act(() => S().setPanel('seal'));
    act(() => S().confirmPick(parseC('ws1.fire & ws1.hot')));
    act(() => {
      S().selectCard('separation');
      S().pickIngredient(0);
      S().clickRow(1);
    });
    act(() => S().chooseMake(1));
    act(() => S().closeSealWith('alembic'));
    act(() => S().closeSealWith('distillation'));
    expect(S().session!.won).toBe(true);
    const canon = S().progress.canon!;
    expect(canon).toHaveLength(1);
    expect(canon[0]!.level).toBe('9.1');
    expect(canonOf(lines()).length).toBe(1);
    expect(S().session!.libNews?.some((t) => t.startsWith('Canon:'))).toBe(true);
    expect(owedScreen(levelById('9.1')!, S().progress)).toBe('elixir:9.1');
    // the Notebook's Canon tab shows it, stamped
    mount();
    act(() => S().openLibrary({ book: 'notebook', section: 'canon' }));
    expect(div!.querySelector('.q9canonentry')?.textContent).toMatch(/proved for every stone · proved in 9\.1/);
  });

  it('9.7 opens with the Forger’s law: the illegal line is the Distillation on gold', async () => {
    const { FORGERIES } = await import('../src/levels');
    S().openLevel('9.7');
    expect(S().session!.forgery).toBe('pending');
    expect(checkProof(FORGERIES['9.7']!).map((d) => d.line)).toEqual([1]);
    mount();
    expect(div!.querySelector('.forgery h2')?.textContent).toContain('The Forger’s law');
    act(() => div!.querySelectorAll<HTMLButtonElement>('.forgery .rowbtn')[1]!.click());
    expect(S().session!.forgery).toBe('spotted');
    expect(div!.querySelector('.forgerynote')?.textContent).toMatch(/needs a white stone/);
  });

  it('the save is v11 (v10: the Canon starts empty and stray aura keys go)', async () => {
    const { migrateProgress, SAVE_VERSION } = await import('../src/state/store');
    expect(SAVE_VERSION).toBe(11);
    const { progress } = migrateProgress({ progress: { levels: {}, codex: [], deciphered: [], cardsUsed: [], auraProofs: { rub: ['3.1#a'], ws1: ['9.1#b'], x: ['9.1#b'] } } }, 9);
    expect(progress.canon).toEqual([]);
    expect(Object.keys(progress.auraProofs!)).toEqual(['rub']);
  });
});

describe('Opus 9 transitions and access (M3)', () => {
  it('the 8.9 finale hands over to Opus 9: "Begin Opus 9" opens 9.1 with its cut scene', async () => {
    const { AfterWinScreen } = await import('../src/ui/Opus5Screens');
    S().openLevel('8.9');
    div = document.createElement('div');
    document.body.appendChild(div);
    root = createRoot(div);
    act(() => root!.render(<AfterWinScreen k="finale:8.9" onDone={() => {}} />));
    const begin = [...div.querySelectorAll('button')].find((b) => b.textContent === 'Begin Opus 9')!;
    expect(begin).toBeTruthy();
    act(() => begin.click());
    expect(S().session!.levelId).toBe('9.1');
    expect(S().session!.introCard).toBe('pending');
  });

  it('each bottle of a law row has a keyboard button with its binder and places; focus lights only that binder', () => {
    S().openLevel('9.2');
    mount();
    act(() => S().addBookPage(parseC('A x (x.mercury > x.water)')));
    const btns = [...div!.querySelectorAll<HTMLButtonElement>('.row[data-line="0"] .qbind')];
    expect(btns).toHaveLength(3); // the lid bottle and its two places
    expect(btns[0]!.getAttribute('aria-label')).toBe('x, bound by ‘for every stone’, 2 places');
    expect(btns.map((b) => b.tabIndex)).toEqual([0, -1, -1]);
    act(() => btns[0]!.focus());
    expect(div!.querySelectorAll('.row[data-line="0"] .qhalo.on')).toHaveLength(3);
    act(() => btns[0]!.blur());
    expect(div!.querySelectorAll('.qhalo.on')).toHaveLength(0);
  });
});

describe('tap targets (M4)', () => {
  it('a bottle or white stone smaller than 32 px gets a 32 px target around it; its own box (read by the pour) is unchanged', () => {
    const m = html('ws1.fire > ws1.hot');
    const pads = [...m.matchAll(/class="qhitpad" data-bind="ws:ws1" x="[\d.-]+" y="[\d.-]+" width="([\d.]+)"/g)].map((x) => Number(x[1]));
    expect(pads.length).toBe(2);
    for (const w of pads) expect(w).toBeGreaterThanOrEqual(32);
    const own = [...m.matchAll(/class="qhit" data-bind="ws:ws1" x="[\d.-]+" y="[\d.-]+" width="([\d.]+)"/g)].map((x) => Number(x[1]));
    for (const w of own) expect(w).toBeLessThan(32);
  });
});

describe('hotfix 13 Dec: a law in the goal box is never squeezed by its reading', () => {
  it('the goal box and the rows of an Opus 9 level carry qfit and their 55% floor (--qmin); the CSS lets the reading wrap', async () => {
    S().openLevel('9.1');
    act(() => S().setIntroCard('done'));
    mount();
    const goal = div!.querySelector<HTMLElement>('.row.goalrow')!;
    expect(goal.className).toMatch(/\bqfit\b/);
    const art = goal.querySelector<HTMLElement>('.formula')!;
    const natural = Number(art.querySelector('svg')!.getAttribute('viewBox')!.split(' ')[2]);
    expect(parseInt(art.style.getPropertyValue('--qmin'), 10)).toBe(Math.round(natural * 0.55));
    // (the stylesheet is read from disk: vitest gives CSS imports no text)
    const fsName = 'node:fs';
    const fs = (await import(/* @vite-ignore */ fsName)) as { readFileSync: (p: string, e: string) => string };
    const css = fs.readFileSync('src/styles.css', 'utf8');
    // the art cell keeps at least its floor at every width, the reading wraps under it rather than squeezing it
    // (row grid, hotfix 13 Dec: the reading goes under the picture by data-grid; the picture's svg keeps its 55% floor)
    expect(css).toMatch(/\.row\.qfit \.formula svg \{[^}]*min-width: var\(--qmin, 0\)/);
    expect(css).toMatch(/grid-template-columns: auto minmax\(min-content, max-content\) minmax\(0, 1fr\) auto/);
    expect(css).not.toMatch(/@media \(max-width: 640px\) \{\s*\/\* a wide law/);
  });
});

describe('lead requests (13 Dec): the rail shows the newest cards first; five white stones at most', () => {
  it('the recipe rail lists the newest card first (Grimoire shortcuts after, newest first); the Laws of the glass stay last', async () => {
    const { railOrder } = await import('../src/ui/Play');
    expect(railOrder(['conjunction', 'separation', 'projection', 'descension', 'precipitation'])).toEqual(['projection', 'separation', 'conjunction', 'precipitation', 'descension']);
    S().openLevel('9.5');
    mount();
    const rail = [...div!.querySelectorAll('.railbtn:not(.lawbtn)')].map((b) => b.getAttribute('data-coach'));
    expect(rail.slice(0, 3)).toEqual(['rail:decantation', 'rail:distillation', 'rail:rectification']);
    expect(rail.at(-1) === 'rail:conjunction' || rail.includes('rail:conjunction')).toBe(true);
    const all = [...div!.querySelectorAll('.railbtn')];
    expect(all.at(-1)!.getAttribute('data-coach')).toBe('rail:laws');
  });

  it('a sixth white stone is refused: by the checker, by the Alkahest (no line), and the tile greys out and says why', async () => {
    const { WHITE_CAP_TEXT } = await import('../src/core/formula');
    const { rowToLine } = await import('../src/levels');
    const six = Array.from({ length: 6 }, (_, k) => rowToLine({ d: k + 1, f: `[ws${k + 1}]`, rule: 'WS', cites: [] }));
    const diags = checkProof(six);
    expect(diags.map((d) => d.line)).toContain(5);
    expect(diags.find((d) => d.line === 5)!.message).toBe(WHITE_CAP_TEXT);
    expect(checkProof(six.slice(0, 5)).filter((d) => d.message === WHITE_CAP_TEXT)).toEqual([]);
    S().openLevel('9.6');
    mount();
    for (let k = 0; k < 6; k++) act(() => S().openAlkahestSeal());
    expect(lines().filter((l) => l.source.kind === 'assume' && l.source.white)).toHaveLength(5);
    expect(S().session!.feedback).toEqual(expect.objectContaining({ kind: 'note', text: WHITE_CAP_TEXT }));
    const tile = div!.querySelector('[data-coach="bench:alkahest"]')!;
    expect(tile.className).toMatch(/\bcapped\b/);
    expect(tile.getAttribute('aria-label')).toContain('Five white stones');
  });
});

describe('9.1’s guide (lead, 13 Dec)', () => {
  it('points at the Alkahest, then the white stone, then the Hermetic Seal, and stops once that seal is open; Distillation’s tip waits for the inner seal to close', async () => {
    const { coachFor } = await import('../src/levels/tutorial');
    S().openLevel('9.1');
    act(() => S().setIntroCard('done'));
    const view = () => coachFor(levelById('9.1')!, S().session!, S().progress);
    expect(view()).toMatchObject({ kind: 'step', anchor: 'bench:alkahest' });
    act(() => S().openAlkahestSeal());
    expect(view()).toMatchObject({ kind: 'step', anchor: 'seal:wax' });
    act(() => S().coachAck('9.1/white'));
    expect(view()).toMatchObject({ kind: 'step', anchor: 'bench:seal' });
    act(() => S().setPanel('seal'));
    act(() => S().confirmPick(parseC('ws1.fire & ws1.hot')));
    expect(view()).toBeNull(); // the guide is done; Distillation's tip waits
    act(() => {
      S().selectCard('separation');
      S().pickIngredient(0);
      S().clickRow(1);
    });
    act(() => S().chooseMake(1));
    act(() => S().closeSealWith('alembic'));
    expect(view()).toMatchObject({ kind: 'tip', anchor: 'rail:distillation' });
  });

  it('the × on a guide step closes that step only: the next one waits until it makes sense, and closing the last ends the guide', async () => {
    const { coachFor } = await import('../src/levels/tutorial');
    S().openLevel('9.1');
    act(() => S().setIntroCard('done'));
    const view = () => coachFor(levelById('9.1')!, S().session!, S().progress);
    const a = view()!;
    expect(a).toMatchObject({ kind: 'step', anchor: 'bench:alkahest' });
    act(() => S().closeTip(a.id, a.kind));
    expect(S().progress.tutorial!.acked).toContain(a.id);
    expect(view()).toBeNull(); // step b talks about the white stone: it waits for one
    expect(S().progress.tutorial!.off).toBeFalsy(); // not Skip tutorial
    act(() => S().openAlkahestSeal());
    const b = view()!;
    expect(b).toMatchObject({ kind: 'step', anchor: 'seal:wax' });
    act(() => S().closeTip(b.id, b.kind));
    const c = view()!;
    expect(c).toMatchObject({ kind: 'step', anchor: 'bench:seal' });
    act(() => S().closeTip(c.id, c.kind));
    expect(view()?.kind ?? null).not.toBe('step'); // the guide has ended
    // reopening the level does not bring the closed steps back
    S().openLevel('9.1');
    act(() => S().setIntroCard('done'));
    act(() => S().openAlkahestSeal());
    expect(view()?.kind ?? null).not.toBe('step');
  });
});

describe('the Alkahest row has no step number (lead, 14 Dec)', () => {
  it('stepNo: counted steps are numbered 1, 2, 3… around Alkahest rows (nested too); an Alkahest row takes the next step\'s number for ranges', async () => {
    const { stepNo, stepRange, isUncounted } = await import('../src/core/proof');
    const W = (ws: string, depth: number) => ({ formula: parseC(`[${ws}]`), depth, source: { kind: 'assume' as const, white: ws } });
    const A = (f: string, depth: number) => ({ formula: parseC(f), depth, source: { kind: 'assume' as const } });
    // [ws1] { [ws2] { ws1.fire & ws2.fire (AS) } }
    const proof = [W('ws1', 1), W('ws2', 2), A('ws1.fire & ws2.fire', 3), A('ws1.hot', 4)];
    expect(proof.map((l) => isUncounted(l as never))).toEqual([true, true, false, false]);
    expect(proof.map((_, i) => stepNo(proof as never, i))).toEqual([1, 1, 1, 2]);
    expect(stepNo(proof as never, proof.length)).toBe(3); // the next step
    expect(stepRange(proof as never, 0, 3)).toBe('1–2');
  });

  it('9.1 on screen: the Alkahest row shows a mark, not a number; the steps are 1, 2, 3…; Distillation cites "∀I 1–3"; the goal and the announcer agree', () => {
    S().openLevel('9.1');
    mount();
    act(() => div!.querySelector<HTMLButtonElement>('[data-coach="bench:alkahest"]')!.click());
    const white = div!.querySelector('.sheet .row[data-line="0"]')!;
    expect(white.querySelector('.num.qnonum')).toBeTruthy();
    expect(white.querySelector('.num')!.textContent!.trim()).toBe('');
    expect(white.querySelector('.rowbtn')!.getAttribute('aria-label')).toMatch(/^Not a step: /);
    act(() => S().setPanel('seal'));
    act(() => S().confirmPick(parseC('ws1.fire & ws1.hot')));
    act(() => {
      S().selectCard('separation');
      S().pickIngredient(0);
      S().clickRow(1);
    });
    act(() => S().chooseMake(1));
    act(() => S().closeSealWith('alembic'));
    act(() => S().closeSealWith('distillation'));
    expect(S().session!.won).toBe(true);
    const nums = [...div!.querySelectorAll('.sheet .row:not(.goalrow) .num')].map((n) => n.textContent!.trim());
    expect(nums).toEqual(['', '1', '2', '3']);
    const last = lines().length - 1;
    expect(div!.querySelector('.goalrow .goalnum')!.textContent).toBe(String(last)); // 4 lines + the Alkahest row: step 4
    expect(div!.querySelector('.goalrow .just .rule')!.textContent).toBe('∀I 1–3');
    expect(div!.querySelector('.goalrow')!.getAttribute('aria-label')).toMatch(/^Step 4: /);
    // the inner seal's citation and the Alkahest seal's label use the same numbers
    expect(div!.querySelector('.sheet .row[data-line="3"] .rule')!.textContent).toBe('→I 1–2');
    expect(div!.querySelector('.seal.wyakseal')!.getAttribute('aria-label')).toMatch(/steps 1 to 3/);
    expect(lines().length).toBe(levelById('9.1')!.par + 1);
  });

  it('the Forger of 9.7 names the step by its visible number', async () => {
    const { FORGERY_9 } = await import('../src/levels/opus9');
    expect(FORGERY_9.caught(3)).toMatch(/^Caught! Step 3 /);
    expect(FORGERY_9.wrong(2)).toMatch(/^Step 2 follows/);
  });
});

