// @vitest-environment jsdom
/**
 * The innermost fact must never shrink: at a 412 px phone viewport, every stone in
 * every proof line, goal and premise of the curriculum (and every sign roundel) renders at ≥ 27.5 px
 * (the ~28 px stone + tag minimum), however deeply it is nested. Wide formulas
 * scroll inside their row instead of being scaled down. (docs/design-rules.md)
 * This reads each picture's own size and the floor CSS may shrink it to (--qmin); the sizes a real browser
 * renders are measured by tools/measure-sizes.py.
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
    // the same for the previews in the "Break the seal with" bar
    if (svg.closest('.w6band, .w6link, .w6cap, .w6headmini, .w6aim, .cl-m')) return;
    const vb = svg.getAttribute('viewBox')!.split(/\s+/).map(Number);
    // how much the whole formula is scaled, at the smallest its row may make it
    const qmin = parseFloat(svg.closest<HTMLElement>('.formula')?.style.getPropertyValue('--qmin') || 'NaN');
    const w = Number(svg.getAttribute('width'));
    const k = (Number.isFinite(qmin) ? Math.min(w, qmin) : w) / vb[2]!;
    // a law may hold only bottles or White Stones, which carry no size of their own: a full-size picture draws them at 28 px
    if (svg.closest('.row .formula')) out.push(28.1 * k);
    svg.querySelectorAll('g[data-leaf="stone"]').forEach((g) => {
      const m = /scale\(([\d.]+)\)/.exec(g.getAttribute('transform') ?? '');
      out.push(Number(m![1]) * 100 * k);
    });
    svg.querySelectorAll('g[data-leaf="sign"]').forEach((g) => out.push(Number(g.getAttribute('data-size')) * k));
  });
  return out;
}

describe('innermost facts keep their size at 412 px', () => {
  // (10.1, the workbook, has no goal and no model proof)
  it.each(ALL_LEVELS.filter((l) => l.solution.length > 0).map((l) => [l.id, l] as const))('%s', (_, L) => {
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
