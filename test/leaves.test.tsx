// @vitest-environment jsdom
/**
 * The missing leaves of Leges Lapidum (lead, 14 Dec): Opus 10's laws are a chapter torn out of the Opus 9 volume.
 *  - no Opus 9 level (first play or replay) may use an Opus 10 page; Opus 10 levels and the workbook read the whole book;
 *  - before 9.10 is won the reader shows torn stubs after the last leaf, the chapter is not rendered;
 *  - 9.10's win plays the reveal once (after-win key leaves:9.10), and the save remembers it;
 *  - on an Opus 9 replay the restored leaves read, with "Add as a premise" aria-disabled and the later-work note.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { equals } from '../src/core/formula';
import { ALL_LEVELS, levelById } from '../src/levels';
import { LEAVES_LEVEL, leavesRestored, setLeavesLive } from '../src/levels/opus10';
import { addBook } from '../src/core/game';
import { emptyTome, inscribeWhy } from '../src/levels/tome';
import { volumeBook } from '../src/levels/library';
import { ALL_VOLUMES, type RawVolumes, foldLaterWorks, load, premisePages, volumeOf } from '../src/levels/volumes';
import { VOLUME_OF_OPUS } from '../src/art/libShelf';
import { LEAVES_COPY } from '../src/art/q9Leaves';
import { afterWinKeys, owedScreen } from '../src/ui/Opus5Screens';
import { current, migrateProgress, useStore } from '../src/state/store';
import { Play } from '../src/ui/Play';

const S = () => useStore.getState();
const v9 = () => volumeOf(9)!;
const laterPages = () => v9().pages.filter((p) => p.fromOpus === 10);
/** the restored pages whose statement Leges Lapidum does not already state on a page of its own */
const onlyLater = () => laterPages().filter((p) => !v9().pages.some((q) => !q.fromOpus && equals(q.formula, p.formula)));

let div: HTMLDivElement | null = null;
let root: Root | null = null;
beforeEach(() => {
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView ??= () => {};
  Object.defineProperty(window, 'innerWidth', { value: 1280, configurable: true });
  (globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  S().resetProgress();
  localStorage.clear();
  setLeavesLive(true);
});
afterEach(() => {
  setLeavesLive(null);
  if (root) act(() => root!.unmount());
  div?.remove();
  div = root = null;
});
function mount() {
  div = document.createElement('div');
  document.body.appendChild(div);
  root = createRoot(div);
  act(() => root!.render(<Play />));
}
const winLevels = (ids: string[]) =>
  useStore.setState({ progress: { ...S().progress, levels: { ...S().progress.levels, ...Object.fromEntries(ids.map((id) => [id, { stars: 1, bestLines: 20 }])) } } });

describe('the data: one book, a chapter from a later work', () => {
  it('there is no Opus 10 volume: Opus 10 reads Leges Lapidum, whose restored chapter is marked fromOpus 10 and bound last', () => {
    expect(ALL_VOLUMES.map((v) => v.id)).not.toContain('v10');
    expect(VOLUME_OF_OPUS[10]).toBe('v9');
    expect(volumeBook(10)).toBe('v9');
    expect(laterPages().length).toBeGreaterThan(0);
    const ls = v9().leaves;
    const firstLater = ls.findIndex((l) => l.fromOpus);
    expect(firstLater).toBeGreaterThan(0);
    expect(ls.slice(firstLater).every((l) => l.fromOpus === 10)).toBe(true);
  });
  it('an export that still lists Opus 10 as a volume of its own is folded into Leges Lapidum', () => {
    const raw: RawVolumes = {
      hints: {},
      volumes: [
        { opus: 9, title: 'Leges Lapidum', pages: [{ id: '9.a', formula: 'A x (x.fire > x.hot)', text: 'a' }] },
        { opus: 10, title: 'Opus 10 law volume (title TBD)', pages: [{ id: '10.c', formula: 'A x ~(x.hot & x.cold)', text: 'c' }] },
      ],
    };
    const folded = foldLaterWorks(raw);
    expect(folded.volumes.map((v) => v.opus)).toEqual([9]);
    const v = load(folded).volumes[0]!;
    expect(v.pages.map((p) => [p.id, p.fromOpus])).toEqual([['9.a', undefined], ['10.c', 10]]);
    expect(v.leaves.map((l) => l.fromOpus)).toEqual([undefined, 10]);
    // already marked in place (the curriculum's form): unchanged
    const inPlace: RawVolumes = { hints: {}, volumes: [{ opus: 9, title: 'L', pages: [{ id: '9.a', formula: 'A x (x.fire > x.hot)' }, { id: '10.c', formula: 'A x ~(x.hot & x.cold)', fromOpus: 10 }] }] };
    expect(foldLaterWorks(inPlace)).toEqual(inPlace);
  });
  it('no Opus 9 level can use an Opus 10 page (first play or replay: premises are fixed by the level)', () => {
    const o9 = ALL_LEVELS.filter((L) => L.world === 9);
    expect(o9.length).toBeGreaterThan(5);
    expect(onlyLater().length).toBeGreaterThan(0);
    for (const L of o9) {
      const pages = premisePages(L);
      for (const p of onlyLater()) expect(pages.some((f) => equals(f, p.formula)), `${L.id} offers ${p.id}`).toBe(false);
      // and no model proof cites one
      for (const l of L.solution) if (l.source.kind === 'book') expect(onlyLater().some((p) => equals(p.formula, l.formula))).toBe(false);
    }
  });
  it('an Opus 10 level reads the whole book; the workbook reads every found volume, the restored chapter included', () => {
    const L10 = { world: 10, volume: 10, book: [] };
    const pages = premisePages(L10);
    for (const p of v9().pages) expect(pages.some((f) => equals(f, p.formula))).toBe(true);
    const wb = levelById('10.1');
    if (wb) {
      const all = premisePages(wb, [3, 4, 5, 6, 7, 8, 9]);
      for (const p of laterPages()) expect(all.some((f) => equals(f, p.formula))).toBe(true);
    }
  });
});

describe('in play', () => {
  it('Opus 9 before 9.10: the chapter is not rendered; torn stubs follow the last leaf', () => {
    S().openLevel('9.3');
    mount();
    act(() => S().openLibrary({ book: 'v9', page: 99 }));
    for (const p of laterPages()) expect(document.querySelector(`.libpassage[data-page="${p.id}"]`)).toBeNull();
    const stubs = document.querySelector('.libpage.lvstubs');
    expect(stubs).not.toBeNull();
    expect(stubs!.querySelector('.lvstubart svg')).not.toBeNull();
    expect(stubs!.textContent).toContain(LEAVES_COPY.stubsNote);
    // adding a restored page by hand is refused too
    const n = current(S().session!).lines.length;
    act(() => S().addBookPage(onlyLater()[0]!.formula, 'v9'));
    expect(current(S().session!).lines.length).toBe(n);
  });
  it('an Opus 9 replay after 9.10: the restored leaves read, Add is aria-disabled with the later-work note', () => {
    winLevels(['9.1', '9.2', '9.3', LEAVES_LEVEL]);
    expect(leavesRestored(S().progress.levels)).toBe(true);
    S().openLevel('9.3');
    mount();
    const v = v9();
    const at = v.leaves.findIndex((l) => l.fromOpus);
    act(() => S().openLibrary({ book: 'v9', page: at }));
    expect(document.querySelector('.libpage.lvstubs')).toBeNull();
    // (the chapter's title leaf, if any, comes first: the first restored leaf with a statement)
    act(() => S().openLibrary({ book: 'v9', page: v.leaves.findIndex((l) => l.fromOpus && l.items.some((p) => onlyLater().includes(p))) }));
    const page = [...document.querySelectorAll('.libpage.lvrestored')].find((e) => e.querySelector('.libaddbtn')) ?? null;
    expect(page).not.toBeNull();
    const btn = page!.querySelector('.libaddbtn')!;
    expect(btn.getAttribute('aria-disabled')).toBe('true');
    expect(page!.querySelector('.lvlater')?.textContent).toBe(LEAVES_COPY.laterWork);
    const n = current(S().session!).lines.length;
    act(() => (btn as HTMLElement).click());
    expect(current(S().session!).lines.length).toBe(n);
  });
  it('the reveal: owed once after 9.10, remembered by the save', () => {
    const L = levelById(LEAVES_LEVEL)!;
    expect(afterWinKeys(L)).toContain(`leaves:${LEAVES_LEVEL}`);
    expect(afterWinKeys(levelById('9.9')!).some((k) => k.startsWith('leaves:'))).toBe(false);
    winLevels([LEAVES_LEVEL]);
    // other one-offs after 9.10 (if any) come first; mark them seen until the reveal is owed
    for (let i = 0; i < 5 && owedScreen(L, S().progress) && owedScreen(L, S().progress) !== `leaves:${LEAVES_LEVEL}`; i++) S().markSeenKey(owedScreen(L, S().progress)!);
    expect(owedScreen(L, S().progress)).toBe(`leaves:${LEAVES_LEVEL}`);
    S().markSeenKey(`leaves:${LEAVES_LEVEL}`);
    expect(owedScreen(L, S().progress)).toBeNull();
    // the save round trip keeps it
    const saved = JSON.parse(JSON.stringify({ progress: S().progress }));
    const back = migrateProgress(saved, 11).progress;
    expect(owedScreen(L, back)).toBeNull();
    expect(leavesRestored(back.levels)).toBe(true);
  });
});

describe('the gate: until Opus 10 is playable, Leges Lapidum reads as before', () => {
  it('off: no stubs, no restored leaves, no reveal, even after 9.10', () => {
    setLeavesLive(false);
    winLevels(['9.1', '9.2', '9.3', LEAVES_LEVEL]);
    expect(leavesRestored(S().progress.levels)).toBe(false);
    expect(afterWinKeys(levelById(LEAVES_LEVEL)!).some((k) => k.startsWith('leaves:'))).toBe(false);
    S().openLevel('9.3');
    mount();
    act(() => S().openLibrary({ book: 'v9', page: 99 }));
    expect(document.querySelector('.libpage.lvstubs, .libpage.lvrestored')).toBeNull();
    for (const p of laterPages()) expect(document.querySelector(`.libpassage[data-page="${p.id}"]`)).toBeNull();
    const own = v9().leaves.filter((l) => !l.fromOpus).length;
    expect(document.querySelector('.libpager')?.textContent).toContain(`of ${own}`);
  });
  it('the tome: a restored page does not count as "an old book already states it" before 9.10', () => {
    const f = onlyLater()[0]!.formula;
    const r = addBook({ lines: [] } as never, f, 'old book');
    if (!r.ok) throw new Error('addBook');
    // a statement equal to a restored law, proved (not added from the book): stand-in with a recall-sourced line
    const ls = [{ ...r.state.lines[0]!, source: { kind: 'recall', family: 'x' } }] as never;
    expect(inscribeWhy(ls, 0, emptyTome(), new Set([0]), true)).toBe('onPage');
    expect(inscribeWhy(ls, 0, emptyTome(), new Set([0]), false)).toBeNull();
  });
});

describe('the 9 → 10 hand-over', () => {
  it('Opus 10 is playable: 10.1 follows 9.10, under "Opus 10 · Every Stone Unturned"; the gate is live; the reveal is owed after 9.10', async () => {
    const { LEVELS, worldHeading, PLAYABLE_WORLDS } = await import('../src/levels');
    const { leavesLive } = await import('../src/levels/opus10');
    setLeavesLive(null);
    expect(PLAYABLE_WORLDS.has(10)).toBe(true);
    expect(leavesLive()).toBe(true);
    const ids = LEVELS.map((l) => l.id);
    expect(ids[ids.indexOf(LEAVES_LEVEL) + 1]).toBe('10.1');
    expect(ids.filter((i) => i.startsWith('10.'))).toEqual(['10.1', '10.2', '10.3', '10.4', '10.5', '10.6', '10.7', '10.8']);
    expect(worldHeading(10)).toBe('Opus 10 · Every Stone Unturned');
    expect(afterWinKeys(levelById(LEAVES_LEVEL)!)).toContain(`leaves:${LEAVES_LEVEL}`);
    // the restored chapter opens with its heading leaf
    const ch = v9().leaves.find((l) => l.fromOpus && !l.items.length);
    expect(ch?.chap).toBe('Folia Restituta: the Leaves Restored');
    expect(laterPages().map((p) => p.id)).toEqual(['9.m', '9.n', '9.o']);
  });
});
