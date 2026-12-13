// @vitest-environment jsdom
/**
 * The innermost fact must never shrink: at a 412 px phone viewport, every stone in
 * every proof line, goal and premise of the curriculum (and every sign roundel) renders at ≥ 27.5 px
 * (the ~28 px stone + tag minimum), however deeply it is nested. Wide formulas
 * scroll inside their row instead of being scaled down.
 */
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { beforeAll, describe, expect, it } from 'vitest';
import { ALL_LEVELS } from '../src/levels';
import { useStore } from '../src/state/store';
import { Play } from '../src/ui/Play';

const MIN = 27.5;

beforeAll(() => {
  Object.defineProperty(window, 'innerWidth', { value: 412, configurable: true });
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
    observe() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView = () => {};
  (globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});

function stoneSizes(root: HTMLElement): number[] {
  const out: number[] = [];
  root.querySelectorAll('.sheet svg[viewBox]').forEach((svg) => {
    if (svg.parentElement?.closest('svg')) return; // only outermost svgs
    // Twin Retorts summaries (the gold seals, minis in a header or a folded band): the leaf minimum is waived there (lead's decision)
    if (svg.closest('.w4fseal, .w4from, .w4headmini, .w4close, .w4bal, .w4link, .w4srcnote, .w4srcchip')) return;
    // the same for the mirror pair's summaries (Sublimation), and for 6.9's goal, scaled to the sheet (decision 3)
    if (svg.closest('.w6band, .w6link, .w6cap, .w6headmini, .w6aim, .widegoal .formula')) return;
    const vb = svg.getAttribute('viewBox')!.split(/\s+/).map(Number);
    const k = Number(svg.getAttribute('width')) / vb[2]!; // how much the whole formula is scaled
    svg.querySelectorAll('g[data-leaf="stone"]').forEach((g) => {
      const m = /scale\(([\d.]+)\)/.exec(g.getAttribute('transform') ?? '');
      out.push(Number(m![1]) * 100 * k);
    });
    svg.querySelectorAll('g[data-leaf="sign"]').forEach((g) => out.push(Number(g.getAttribute('data-size')) * k));
  });
  return out;
}

describe('innermost facts keep their size at 412 px', () => {
  // Opus 9 joins when its lines get their art (M2: bottles, the apothecary jar, White Stones)
  it.each(ALL_LEVELS.filter((l) => l.world <= 8).map((l) => [l.id, l] as const))('%s', (_, L) => {
    useStore.getState().openLevel(L.id);
    const s = useStore.getState().session!;
    useStore.setState({ session: { ...s, forgery: null, history: [{ lines: L.solution, depth: 0, supplyUsed: 0, locked: 0 }], index: 0 } });
    const div = document.createElement('div');
    document.body.appendChild(div);
    const root = createRoot(div);
    act(() => root.render(<Play />));
    const sizes = stoneSizes(div);
    act(() => root.unmount());
    div.remove();
    // every material fact and sign in the model proof and the goal row was measured
    expect(sizes.length).toBeGreaterThan(0);
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(MIN);
  });
});
