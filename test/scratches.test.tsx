// @vitest-environment jsdom
/**
 * A known scratch is a fact about both its stones (lead, 21 Dec; docs/design-rules.md): from 7.10, which teaches the first ones, it is
 * listed under both, in the stone's panel (to recall, alone) in every later level and the workbook, and in the Notebook's Codex.
 */
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { key } from '../src/core/formula';
import { MATERIAL_NAME, scratchOf } from '../src/core/world';
import { LEVELS, levelById, parseC } from '../src/levels';
import { codexByMaterial } from '../src/levels/library';
import { current, useStore } from '../src/state/store';
import { App } from '../src/ui/App';

const S = () => useStore.getState();
const CIT = 'Sapphire scratches Citrine';
const SEL = 'Citrine scratches Selenite';
const FAR = 'Sapphire scratches Selenite';
const BY_STONE = { Sapphire: [CIT, SEL, FAR].filter((x) => x.includes('Sapphire')), Citrine: [CIT, SEL], Selenite: [SEL, FAR] };

beforeAll(() => {
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class { observe() {} disconnect() {} };
  Element.prototype.scrollIntoView = () => {};
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
});
beforeEach(() => {
  sessionStorage.clear();
  S().resetProgress();
  S().skipTutorial();
});
afterEach(() => cleanup());

/** the scratches a level's panel lists under a stone (on its bench, or among "Other stones you know") */
const listed = (level: string, stone: string): string[] | null => {
  act(() => S().openLevel(level));
  act(() => S().setIntroCard('done'));
  act(() => S().setPanel('test'));
  const { unmount } = render(<App />);
  const tab = [...document.querySelectorAll<HTMLElement>('.stonetabs .matbtn')].find((b) => b.textContent === stone);
  if (tab) fireEvent.click(tab);
  const on = document.querySelector('.modal h2')?.textContent === stone;
  const out = [...document.querySelectorAll('.q11scratch b')].map((b) => b.textContent!);
  unmount();
  return on ? out.sort() : null;
};

describe('in the stone’s panel', () => {
  it('after 7.10, in Opus 8 to 11 and the workbook, under both stones', () => {
    for (const level of ['8.4', '9.8', '10.1', '10.3', '11.1', '11.10'])
      for (const [stone, want] of Object.entries(BY_STONE)) {
        const got = listed(level, stone);
        expect(got, `${level} ${stone}: no such stone to open`).not.toBeNull();
        expect(got!.filter((x) => [CIT, SEL, FAR].includes(x)), `${level} ${stone}`).toEqual([...want].sort());
      }
    expect(listed('10.1', 'Gold')).toEqual(['Pyrite scratches Gold']);
    expect(listed('10.1', 'Pyrite')).toEqual(['Pyrite scratches Gold']);
  });
  it('none up to 7.10', () => {
    for (const L of LEVELS.slice(0, LEVELS.findIndex((l) => l.id === '7.10') + 1)) expect(L.knownAtStart.filter(scratchOf), L.id).toEqual([]);
    for (const stone of Object.keys(BY_STONE)) expect(listed('6.2', stone) ?? [], stone).toEqual([]);
  });
  it('one is added as a step of its own, never ticked into a conjunction', () => {
    act(() => S().openLevel('10.1'));
    act(() => S().setPanel('test'));
    render(<App />);
    fireEvent.click([...document.querySelectorAll<HTMLElement>('.stonetabs .matbtn')].find((b) => b.textContent === 'Sapphire')!);
    const li = [...document.querySelectorAll('.q11scratch')].find((x) => x.textContent!.includes(CIT))!;
    expect(li.querySelector('[role="checkbox"]')).toBeNull();
    fireEvent.click(li.querySelector('button')!);
    const ls = current(S().session!).lines;
    expect(ls.map((l) => key(l.formula))).toEqual([key(parseC('rel.sap.scr.cit'))]);
    expect(ls[0]!.source).toEqual({ kind: 'recall', prop: 'scratch' });
  });
});

describe('in the Notebook’s Codex', () => {
  /** wins a level with its model proof, as the store records it */
  const win = (id: string) => {
    act(() => S().openLevel(id));
    const L = levelById(id)!;
    const s = S().session!;
    act(() => useStore.setState({ session: { ...s, introCard: 'done', history: [{ ...current(s), lines: L.solution.slice(0, -1), depth: 0 }], index: 0 } }));
    // 7.10's last step is Projection
    act(() => S().selectCard('projection'));
    const src = L.solution.at(-1)!.source as { lines: readonly number[] };
    for (const r of src.lines) act(() => S().clickRow(r));
    expect(S().session!.won).toBe(true);
  };
  const page = (stone: string) => {
    act(() => S().openLibrary({ book: 'notebook', section: 'codex' } as never));
    const { unmount } = render(<App />);
    fireEvent.click([...document.querySelectorAll<HTMLElement>('button.libspec')].find((b) => b.textContent!.includes(stone))!);
    const out = [...document.querySelectorAll('.libscratch')].map((x) => x.textContent!);
    unmount();
    return out.sort();
  };
  it('7.10’s win puts its three scratches on both stones’ pages; before it there are none', () => {
    expect(codexByMaterial(S().progress.codex)).toEqual({});
    win('7.10');
    for (const [stone, want] of Object.entries(BY_STONE)) expect(page(stone), stone).toEqual([...want].sort());
  });
  it('a stone against itself is listed once, and nothing names Star-iron that the player has not met', () => {
    expect(codexByMaterial([key(parseC('~rel.sap.scr.sap'))]).sap).toHaveLength(1);
    const known = LEVELS.slice(0, LEVELS.findIndex((l) => l.id === '11.8') + 1).flatMap((l) => l.knownAtStart).filter((f) => scratchOf(f)?.includes('sti'));
    expect(known).toEqual([]);
    expect(MATERIAL_NAME.sti).toBe('Star-iron');
  });
});
