// @vitest-environment jsdom
/**
 * The Courier scroll (COURIER-DESIGN.md): progress carried to another device by link. Encoding (compressed, plain,
 * the bundled inflate), checksums and damage, older scrolls through the migrations, the fragment read once and
 * stripped, the welcome / overwrite / damaged flows, copying, where it appears (after Opus 1) and its reveal (once).
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COURIER_COPY } from '../src/art/libCourier';
import { LEVELS, levelById } from '../src/levels';
import { COURIER_COPIED, COURIER_REVEAL_SEEN, crc32, decodeScroll, deflate, encodeScroll, fromBase64Url, inflate, scrollInHash, scrollLink, slimForScroll, summarize, toBase64Url } from '../src/state/courier';
import { inflateRaw } from '../src/state/inflate';
import { type Progress, SAVE_VERSION, openLevelToResume, rememberOpenLevel, useStore } from '../src/state/store';
import { App } from '../src/ui/App';
import { WELCOME_BEGIN, arriveFromUrl } from '../src/ui/Courier';
import { LevelSelect } from '../src/ui/Play';
import { LibraryScreen } from '../src/ui/Library';

const S = () => useStore.getState();
let div: HTMLDivElement | null = null;
let root: Root | null = null;
const OPUS1 = LEVELS.filter((l) => l.world === 1).map((l) => l.id);
beforeEach(() => {
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView ??= () => {};
  S().resetProgress();
  S().setCourier(null);
  S().setCourierToast(null);
  localStorage.clear();
  sessionStorage.clear();
  history.replaceState(null, '', '/logic-alchemist/');
});
afterEach(() => {
  if (root) act(() => root!.unmount());
  div?.remove();
  div = null;
  root = null;
  vi.restoreAllMocks();
});
function mount(el: React.ReactElement) {
  if (root) act(() => root!.unmount());
  div?.remove();
  div = document.createElement('div');
  document.body.appendChild(div);
  root = createRoot(div);
  act(() => root!.render(el));
}
const $ = (sel: string) => document.querySelector(sel);
const $$ = (sel: string) => [...document.querySelectorAll(sel)];
const click = (el: Element | null | undefined) => {
  expect(el, 'element to click').toBeTruthy();
  act(() => (el as HTMLElement).click());
};
const button = (t: string) => $$('button').find((b) => b.textContent?.trim() === t);
/** let the async encode / decode settle */
const settle = async () => {
  for (let i = 0; i < 6; i++) await act(async () => await new Promise((r) => setTimeout(r, 5)));
};

/** a save that has won `ids` (3 stars at par), read some signs, earned a feat */
function save(ids: string[], extra: Partial<Progress> = {}): Progress {
  const levels = Object.fromEntries(ids.map((id) => [id, { stars: 3, bestLines: levelById(id)!.par }]));
  return { ...S().progress, levels, codex: ['colour(cit, yellow)'], deciphered: ids.length > 20 ? ['sun1', 'moon0'] : [], achievements: { 'magnum-opus': '2026-12-11' }, ...extra };
}
const upTo = (id: string) => LEVELS.slice(0, LEVELS.findIndex((l) => l.id === id) + 1).map((l) => l.id);
const withHash = async (code: string) => {
  history.replaceState(null, '', `/logic-alchemist/#scroll=${code}`);
  await act(async () => await arriveFromUrl());
};

// ---------------------------------------------------------------- the scroll itself
describe('writing and reading a scroll', () => {
  it('round trip: compressed (deflate-raw), with the browser’s inflate and with the bundled one; and plain', async () => {
    const p = save(upTo('4.5'), { wins: { '1.1': [{ n: 1, cards: [], rules: [], tests: 1, recalls: 0, pages: 0, seals: 0, hint: 0, day: '2026-12-11' }] }, library: { books: { notebook: ['@open'] }, last: { v3: 4 }, announce: ['v4'] } });
    const code = await encodeScroll(p);
    expect(code).toMatch(new RegExp(`^v${SAVE_VERSION}\\.d\\.[0-9a-f]{8}\\.[A-Za-z0-9_-]+$`));
    for (const native of [true, false]) {
      const r = await decodeScroll(code, { native });
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.progress.levels).toEqual(p.levels);
      expect(r.progress.achievements).toEqual(p.achievements);
      expect(r.progress.codex).toEqual(p.codex);
      // what stays on this device: the win log and the Library's passing state
      expect(r.progress.wins).toEqual({});
      expect(r.progress.library).toEqual({ books: { notebook: ['@open'] } });
    }
    const plain = await encodeScroll(p, { compress: false });
    expect(plain.startsWith(`v${SAVE_VERSION}.j.`)).toBe(true);
    const r = await decodeScroll(plain);
    expect(r.ok && r.progress.levels).toEqual(p.levels);
    expect(slimForScroll(p).wins).toEqual({});
  });
  it('the bundled inflate reads what CompressionStream writes (fixed, dynamic and stored blocks)', async () => {
    const text = new TextEncoder().encode(JSON.stringify(save(upTo('8.9'))).repeat(3));
    let seed = 7;
    const noise = Uint8Array.from({ length: 70000 }, () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) & 0xff);
    for (const bytes of [new TextEncoder().encode('a'), text, noise, new Uint8Array(0)]) {
      const packed = (await deflate(bytes))!;
      expect(packed).not.toBeNull();
      expect(Array.from(inflateRaw(packed))).toEqual(Array.from(bytes));
      expect(Array.from(await inflate(packed, false))).toEqual(Array.from(bytes));
    }
    expect(() => inflateRaw(Uint8Array.of(0xff, 0xff, 0xff))).toThrow();
  });
  it('base64url and CRC-32', () => {
    const b = Uint8Array.from({ length: 300 }, (_, i) => (i * 37) & 0xff);
    expect(Array.from(fromBase64Url(toBase64Url(b)))).toEqual(Array.from(b));
    expect(toBase64Url(b)).not.toMatch(/[+/=]/);
    expect(crc32(new TextEncoder().encode('123456789'))).toBe('cbf43926');
  });
  it('a scroll from an older game (save v3) goes through the migrations: 3.6’s best rises to its new par', async () => {
    const old = { v: 1, levels: { '1.1': { stars: 3, bestLines: 1 }, '3.6': { stars: 3, bestLines: 3 } }, codex: [], deciphered: ['sun1'], cardsUsed: ['conjunction', 'noSuchCard'] };
    const json = new TextEncoder().encode(JSON.stringify(old));
    const r = await decodeScroll(`v3.j.${crc32(json)}.${toBase64Url(json)}`);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.version).toBe(3);
    expect(r.progress.levels['3.6']).toEqual({ stars: 3, bestLines: 5 });
    expect(r.progress.cardsUsed).toEqual(['conjunction']); // a card this game does not know is dropped
    expect(r.progress.library?.books.notebook).toContain('@open'); // v6: the Library arrives, its Notebook already holding what the save knew
    expect(r.progress.tutorial).toBeDefined();
  });
  it('damaged: garbage, cut short, one character changed, a wrong checksum, the wrong shape; a newer game’s scroll', async () => {
    const code = await encodeScroll(save(upTo('2.5')));
    const swap = (s: string, i: number) => s.slice(0, i) + (s[i] === 'A' ? 'B' : 'A') + s.slice(i + 1);
    const json = new TextEncoder().encode('{"levels":[]}');
    for (const bad of ['', 'hello', 'v7', `v7.d.${code.split('.')[2]}.`, code.slice(0, -12), swap(code, code.length - 20), code.replace(/\.([0-9a-f]{8})\./, '.00000000.'), `v7.j.${crc32(json)}.${toBase64Url(json)}`, 'v0.j.00000000.e30'])
      expect((await decodeScroll(bad)).ok, bad.slice(0, 30)).toBe(false);
    expect(await decodeScroll(swap(code, code.length - 20))).toEqual({ ok: false, why: 'damaged' });
    expect(await decodeScroll(`v${SAVE_VERSION + 1}.z.whatever`)).toEqual({ ok: false, why: 'newer' });
  });
  it('levels this game does not know are dropped; stars are kept in 0–3', async () => {
    const p = { ...save(['1.1']), levels: { '1.1': { stars: 9, bestLines: 1 }, '12.4': { stars: 3, bestLines: 2 } } } as Progress;
    const r = await decodeScroll(await encodeScroll(p));
    expect(r.ok && r.progress.levels).toEqual({ '1.1': { stars: 3, bestLines: 1 } });
  });
  it('the link: the fragment on the live base URL; reading it back', async () => {
    const code = await encodeScroll(save(['1.1']));
    const link = scrollLink(code, { origin: 'https://example.org', pathname: '/logic-alchemist/', search: '' });
    expect(link).toBe(`https://example.org/logic-alchemist/#scroll=${code}`);
    expect(scrollInHash(new URL(link).hash)).toBe(code);
    expect(scrollInHash('#other=1')).toBeNull();
    expect(scrollInHash('')).toBeNull();
  });
  it('size: a complete save (every level won, every sign, feats, the aura) is a link of a few kilobytes', async () => {
    const all = save(LEVELS.map((l) => l.id), { deciphered: ['sun1', 'moon0', 'sun3', 'mercury0', 'star2', 'moon1', 'sun4', 'sulphur0', 'moon2', 'star3', 'star1', 'salt1', 'sulphur1', 'moon3', 'star4', 'mercury1'] });
    const code = await encodeScroll(all);
    expect(code.length).toBeLessThan(4000);
  });
});

// ---------------------------------------------------------------- arriving
describe('a scroll arriving by link', () => {
  it('an open level remembered before v14 (Opus 8 renumbered around 8.2 Three Jars) is read under the new ids', () => {
    sessionStorage.setItem('logic-alchemist.open-level', '8.4');
    expect(openLevelToResume()).toBe('8.5');
    rememberOpenLevel('8.2');
    expect(openLevelToResume()).toBe('8.2');
    rememberOpenLevel(null);
  });

  it('the fragment is stripped at once (path kept; a reload reads nothing); while the prompt waits, the tab’s open level is kept', async () => {
    useStore.setState({ progress: save(upTo('1.3')) });
    rememberOpenLevel('2.1');
    const code = await encodeScroll(save(upTo('3.2')));
    await withHash(code);
    expect(location.hash).toBe('');
    expect(location.pathname).toBe('/logic-alchemist/');
    expect(sessionStorage.getItem('logic-alchemist.open-level')).toBe('2.1@14');
    S().setCourier(null);
    await act(async () => await arriveFromUrl());
    expect(S().courier).toBeNull();
  });
  it('an empty device takes the scroll in at once and says so: the welcome pop-up, with the comparison’s numbers', async () => {
    const p = save(upTo('4.5'));
    await withHash(await encodeScroll(p));
    expect(S().progress.levels).toEqual(p.levels); // no question first (lead, Dec 11)
    expect(S().courier).toEqual({ mode: 'welcome' });
    mount(<App />);
    const card = $('.courcard')!;
    expect(card.parentElement!.parentElement).toBe(document.body); // portalled above every layer of the game
    expect($('.courcard h2')!.textContent).toBe(COURIER_COPY.welcomeTitle);
    const dd = $$('.courcard .courside dd').map((d) => d.textContent);
    const sum = summarize(S().progress);
    expect(dd).toEqual([String(sum.levels), String(sum.stars), `${sum.signs}/16`]);
    expect($('.courcard .courfar')!.textContent).toBe('Furthest: 4.5');
    expect(document.activeElement?.textContent).toBe(WELCOME_BEGIN);
    click(button(WELCOME_BEGIN));
    expect($('.courcard')).toBeNull();
    expect(S().progress.levels).toEqual(p.levels);
  });
  it('the welcome pop-up also closes with Esc and with a tap outside it; the progress stays', async () => {
    const p = save(upTo('2.2'));
    await withHash(await encodeScroll(p));
    mount(<App />);
    act(() => void $('.courcard')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
    expect($('.courcard')).toBeNull();
    S().setCourier({ mode: 'welcome' });
    mount(<App />);
    click($('.courscrim'));
    expect($('.courcard')).toBeNull();
    expect(S().progress.levels).toEqual(p.levels);
  });
  it('REGRESSION (live, Dec 11: the scroll did nothing visible): a link pasted into a tab where the game is already open is a hash change, not a load', async () => {
    mount(<App />);
    await settle();
    expect(S().courier).toBeNull();
    const p = save(upTo('3.4'));
    const code = await encodeScroll(p);
    act(() => {
      location.hash = `#scroll=${code}`;
    });
    await settle();
    expect(S().progress.levels).toEqual(p.levels);
    expect($('.courcard h2')!.textContent).toBe(COURIER_COPY.welcomeTitle);
    expect(location.hash).toBe('');
  });
  it('REGRESSION: with a level open (the tab’s resume, or a level opened meanwhile) the pop-up still shows, over the level list', async () => {
    rememberOpenLevel('1.2');
    history.replaceState(null, '', `/logic-alchemist/#scroll=${await encodeScroll(save(upTo('4.5')))}`);
    mount(<App />);
    await settle();
    expect(S().screen).toBe('select');
    expect(S().session).toBeNull();
    expect(sessionStorage.getItem('logic-alchemist.open-level')).toBeNull();
    expect($('.courcard h2')!.textContent).toBe(COURIER_COPY.welcomeTitle);
    // opening a level afterwards does not lose it either: the pop-up belongs to the app, not to a screen
    act(() => S().openLevel('2.1'));
    expect($('.courcard')).not.toBeNull();
  });
  it('a device with progress, the scroll further along: overwrite prompt, Replace is the default; replacing closes the open level', async () => {
    useStore.setState({ progress: save(upTo('1.5')) });
    S().openLevel('1.6');
    const scroll = save(upTo('4.5'));
    await withHash(await encodeScroll(scroll));
    expect(S().courier?.mode).toBe('overwrite');
    mount(<App />);
    const card = $('.courcard')!;
    expect(card.getAttribute('role')).toBe('alertdialog');
    expect(card.querySelectorAll('.courside')).toHaveLength(2);
    expect(card.querySelectorAll('.courscroll dd.courmore')).toHaveLength(3); // levels, stars and signs
    expect(card.querySelectorAll('.courside:not(.courscroll) dd.courmore')).toHaveLength(0);
    expect($('.courverdict')!.textContent).toBe(COURIER_COPY.ahead('scroll'));
    expect(document.activeElement?.textContent).toBe(COURIER_COPY.replace);
    click(button(COURIER_COPY.replace));
    expect(S().progress.levels).toEqual(scroll.levels);
    expect(S().session).toBeNull();
    expect(S().screen).toBe('select');
    expect(sessionStorage.getItem('logic-alchemist.open-level')).toBeNull();
  });
  it('a device further along: Keep is the default, the warning shows, and replacing asks once more', async () => {
    const mine = save(upTo('5.3'));
    useStore.setState({ progress: mine });
    const scroll = save(upTo('2.1'));
    await withHash(await encodeScroll(scroll));
    mount(<App />);
    expect($('.courverdict.warn')!.textContent).toBe(COURIER_COPY.ahead('here'));
    expect(document.activeElement?.textContent).toBe(COURIER_COPY.keepHere);
    click(button(COURIER_COPY.replace));
    expect(S().progress.levels).toEqual(mine.levels); // not yet
    expect($('.courcard')!.textContent).toContain(COURIER_COPY.confirmReplace);
    click(button(COURIER_COPY.confirmReplaceYes));
    expect(S().progress.levels).toEqual(scroll.levels);
  });
  it('Keep: nothing changes, and the toast says the scroll was set aside', async () => {
    const mine = save(upTo('3.3'));
    useStore.setState({ progress: mine });
    await withHash(await encodeScroll(save(upTo('4.5'))));
    mount(<App />);
    click(button(COURIER_COPY.keepHere));
    expect(S().progress.levels).toEqual(mine.levels);
    expect($('.courtoast')!.textContent).toContain(COURIER_COPY.kept);
  });
  it('mixed and same: Keep is the default', async () => {
    useStore.setState({ progress: save(upTo('3.3'), { deciphered: ['sun1', 'moon0', 'star2'] }) });
    await withHash(await encodeScroll(save(upTo('4.5'))));
    mount(<App />);
    expect($('.courverdict')!.textContent).toBe(COURIER_COPY.ahead('mixed'));
    expect(document.activeElement?.textContent).toBe(COURIER_COPY.keepHere);
  });
  it('damaged or invalid: a gentle message, nothing touched; a newer game’s scroll says to reload', async () => {
    const mine = save(upTo('2.3'));
    useStore.setState({ progress: mine });
    const code = await encodeScroll(save(upTo('4.5')));
    await withHash(code.slice(0, -30));
    mount(<App />);
    expect($('.courcard')!.getAttribute('role')).toBe('alertdialog');
    expect($('.courcard h2')!.textContent).toBe(COURIER_COPY.damagedTitle);
    expect($('.courcard')!.textContent).toContain(COURIER_COPY.damagedLead);
    click(button(COURIER_COPY.damagedOk));
    expect(S().progress.levels).toEqual(mine.levels);
    await withHash(`v${SAVE_VERSION + 3}.d.00000000.AAAA`);
    expect($('.courcard')!.textContent).toContain(COURIER_COPY.damagedNewer);
  });
  it('a reload in the tab still reopens its level, with the prompt over it', async () => {
    useStore.setState({ progress: save(upTo('1.5')) });
    rememberOpenLevel('1.6');
    history.replaceState(null, '', `/logic-alchemist/#scroll=${await encodeScroll(save(upTo('4.5')))}`);
    mount(<App />);
    await settle();
    expect(S().session?.levelId).toBe('1.6');
    expect(S().courier?.mode).toBe('overwrite');
    expect(location.hash).toBe('');
  });
});

// ---------------------------------------------------------------- making one
describe('making a scroll: where it appears, copying, the reveal', () => {
  it('appears once Opus 1 is finished: the level list’s button (between Library and How to play) and the Library shelf', () => {
    useStore.setState({ progress: save(OPUS1.slice(0, -1)) });
    mount(<LevelSelect />);
    expect($('.courbtn')).toBeNull();
    S().openLibrary({ book: null });
    mount(<LibraryScreen />);
    expect($('.courshelf')).toBeNull();
    S().closeLibrary();
    useStore.setState({ progress: save(OPUS1, { seen: { [COURIER_REVEAL_SEEN]: true } }) });
    mount(<LevelSelect />);
    const nav = [...$('.libselectnav')!.children].map((b) => b.className);
    expect(nav.findIndex((c) => c.includes('courbtn'))).toBe(nav.findIndex((c) => c.includes('librarylink')) + 1);
    // (How to play, then the settings gear: ui/Settings.tsx)
    expect(nav[nav.length - 2]).toContain('howtoplay');
    expect(nav[nav.length - 1]).toContain('setwrap');
    expect($('.courbtn')!.classList.contains('courfresh')).toBe(true);
    S().openLibrary({ book: null });
    mount(<LibraryScreen />);
    expect($('.libdecor .courshelf')).not.toBeNull();
    expect($('.courshelf svg')).not.toBeNull();
  });
  it('the shelf: the rack stands beside the trophy stone, the trophy to its right', () => {
    useStore.setState({ progress: save(OPUS1, { auraProofs: { cit: ['1.1#a', '1.5#b', '2.1#c'] }, seen: { [COURIER_REVEAL_SEEN]: true } }) });
    S().openLibrary({ book: null });
    mount(<LibraryScreen />);
    const decor = [...$('.libdecor')!.children].map((c) => c.className);
    expect(decor).toEqual(['courshelf', 'libtrophy']);
  });
  it('copy: the link goes to the clipboard; “✓ Copied!”, the toast, and the glow stops', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    useStore.setState({ progress: save(OPUS1, { seen: { [COURIER_REVEAL_SEEN]: true } }) });
    mount(<App />);
    click($('.courbtn'));
    await settle();
    const link = $('.courlink')!.textContent!;
    expect(link).toMatch(/^http:\/\/localhost(:\d+)?\/logic-alchemist\/#scroll=v\d+\.d\./);
    expect($('.cournote')!.textContent).toBe(COURIER_COPY.panelSummary(OPUS1.length, OPUS1.length * 3, 0));
    click($('.courcopy'));
    await settle();
    expect(writeText).toHaveBeenCalledWith(link);
    expect($('.courcopy')!.textContent).toBe(`✓ ${COURIER_COPY.copiedShort}`);
    expect($('.courtoast')!.textContent).toContain(COURIER_COPY.copied);
    expect(S().progress.seen?.[COURIER_COPIED]).toBe(true);
    click($('.courhead button'));
    expect($('.courbtn')!.classList.contains('courfresh')).toBe(false);
    // and the link reads back as this progress
    const r = await decodeScroll(scrollInHash(new URL(link).hash)!);
    expect(r.ok && summarize(r.progress).levels).toBe(OPUS1.length);
  });
  it('copy refused: the message, and the link is selected to copy by hand', async () => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('denied')) }, configurable: true });
    useStore.setState({ progress: save(OPUS1, { seen: { [COURIER_REVEAL_SEEN]: true } }) });
    mount(<App />);
    click($('.courbtn'));
    await settle();
    click($('.courscrollbtn'));
    await settle();
    expect($('.courfailed')!.textContent).toBe(COURIER_COPY.copyFailed);
    expect(window.getSelection()!.toString()).toBe($('.courlink')!.textContent);
    expect(S().progress.seen?.[COURIER_COPIED]).toBeUndefined();
  });
  it('the reveal after Opus 1: the win card’s Next opens it, then 2.1; once only', () => {
    useStore.setState({ progress: save(OPUS1) });
    S().openLevel('1.7');
    useStore.setState({ session: { ...S().session!, won: true } });
    mount(<App />);
    const next = $$('.winbar button').find((b) => b.textContent?.startsWith('Next: 2.1'));
    click(next);
    expect(S().courier).toEqual({ mode: 'reveal', then: '2.1' });
    expect($('.courcard .w4kick')!.textContent).toBe(COURIER_COPY.revealKick);
    expect($$('.coursteps li')).toHaveLength(3);
    click(button(COURIER_COPY.revealLater));
    expect(S().progress.seen?.[COURIER_REVEAL_SEEN]).toBe(true);
    expect(S().session?.levelId).toBe('2.1');
    // once only: back on the list, no reveal
    S().toLevelSelect();
    mount(<App />);
    expect(S().courier).toBeNull();
  });
  it('a player already past Opus 1 sees the reveal once on the level list; not before Opus 1 is done', () => {
    useStore.setState({ progress: save(OPUS1.slice(0, 3)) });
    mount(<App />);
    expect(S().courier).toBeNull();
    useStore.setState({ progress: save(upTo('3.4')) });
    mount(<App />);
    expect(S().courier?.mode).toBe('reveal');
    click($('.courlater'));
    mount(<App />);
    expect(S().courier).toBeNull();
  });
});
