// @vitest-environment jsdom
/**
 * Proof rows as a grid (hotfix 13 Dec, lead): gutter | picture | reading | justification as sibling cells,
 * the reading never inside the picture's cell; the arrangement (side / stack / tall) chosen by measurement.
 */
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { useStore } from '../src/state/store';
import { Play } from '../src/ui/Play';
import { FADE, SAY_MIN, edgeFade, rowLayout } from '../src/ui/rowGrid';

const S = () => useStore.getState();
beforeAll(() => {
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
    observe() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView = function () {};
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
});
beforeEach(() => {
  S().resetProgress();
  S().skipTutorial();
  Object.defineProperty(window, 'innerWidth', { value: 1280, configurable: true });
});
afterEach(() => cleanup());

describe('the row structure', () => {
  for (const lid of ['1.2', '3.4', '7.4', '9.1', '9.9']) {
    it(`${lid}: every row is gutter | .formula (the picture) | .say (the reading) | .just, siblings; the reading is not inside the picture's cell`, () => {
      S().openLevel(lid);
      const { container } = render(<Play />);
      act(() => S().setIntroCard('done'));
      const rows = [...container.querySelectorAll<HTMLElement>('.sheet .row')].filter((r) => r.querySelector('.formula'));
      expect(rows.length).toBeGreaterThan(0);
      expect(rows.some((r) => r.classList.contains('goalrow'))).toBe(true);
      for (const r of rows) {
        const grid = r.querySelector<HTMLElement>(':scope > .rowbtn') ?? r;
        const kids = [...grid.children].map((c) => c.className.split(' ')[0]);
        expect(kids.slice(0, 3)).toEqual(['num', 'formula', 'say']);
        const formula = grid.querySelector(':scope > .formula')!;
        const say = grid.querySelector(':scope > .say')!;
        expect(formula.contains(say)).toBe(false);
        expect(formula.querySelector('.say')).toBeNull();
        expect(formula.querySelector('.art')!.contains(say)).toBe(false);
        // the picture's cell holds the picture only: not the reading's words (a testimony's speaker numeral is part of the picture)
        const words = (say.textContent ?? '').trim();
        if (words.length > 3) expect(formula.textContent ?? '').not.toContain(words);
      }
    });
  }
});

describe('rowLayout: which arrangement a row takes', () => {
  const m = { num: 49, just: 90, gap: 14, say: true };
  it('side when the reading still gets SAY_MIN beside the natural-size picture', () => {
    expect(rowLayout({ ...m, width: 800, art: 164 })).toBe('side');
    expect(rowLayout({ ...m, width: 49 + 164 + 90 + SAY_MIN + 42, art: 164 })).toBe('side');
  });
  it('stack (reading under the picture) when it would not; tall (justification under too) when even that does not fit', () => {
    expect(rowLayout({ ...m, width: 600, art: 395 })).toBe('stack');
    expect(rowLayout({ ...m, width: 360, art: 284 })).toBe('tall');
  });
  it('a hidden reading needs no room of its own, but the row keeps its three gaps (6.9 at 390 px: "Separation" stuck out of its row)', () => {
    expect(rowLayout({ ...m, say: false, width: 49 + 395 + 90 + 42, art: 395 })).toBe('side');
    expect(rowLayout({ ...m, say: false, width: 49 + 395 + 90 + 41, art: 395 })).toBe('stack');
  });
  it('the 1.2 bug: an 800 px row keeps 1.2’s goal at its natural size beside its reading', () => {
    expect(rowLayout({ num: 49, art: 164, just: 0, gap: 14, say: true, width: 800 })).toBe('side');
  });
});

describe('edgeFade: a picture that continues sideways (what a browser draws: tools/check-fade.py)', () => {
  const m = { view: 300, full: 500 };
  it('fades only on a side with more to scroll to', () => {
    expect(edgeFade({ left: 0, view: 300, full: 300 })).toEqual({ l: 0, r: 0 });
    expect(edgeFade({ ...m, left: 0 })).toEqual({ l: 0, r: FADE });
    expect(edgeFade({ ...m, left: 100 })).toEqual({ l: FADE, r: FADE });
    expect(edgeFade({ ...m, left: 200 })).toEqual({ l: FADE, r: 0 });
  });
  it('narrows toward the end, and ignores a rounding pixel and a bounce past the ends', () => {
    expect(edgeFade({ ...m, left: 190 })).toEqual({ l: FADE, r: 10 });
    expect(edgeFade({ ...m, left: 199.4 }).r).toBe(0);
    expect(edgeFade({ left: 0, view: 300, full: 301 })).toEqual({ l: 0, r: 0 });
    expect(edgeFade({ ...m, left: -40 }).l).toBe(0);
    expect(edgeFade({ ...m, left: 240 }).r).toBe(0);
  });
});

describe('the CSS', () => {
  it('rows are grids with named areas; the picture column never shrinks below its content beside a reading; the old flex squeeze is gone', async () => {
    const fsName = 'node:fs';
    const fs = (await import(/* @vite-ignore */ fsName)) as { readFileSync(p: string, e: string): string };
    const css = fs.readFileSync('src/styles.css', 'utf8');
    expect(css).toMatch(/\.rowbtn, \.row\.ghost \{[^}]*display: grid;[^}]*grid-template-columns: auto minmax\(min-content, max-content\) minmax\(0, 1fr\) auto;[^}]*grid-template-areas: 'num art say just';/);
    expect(css).toMatch(/\.row\[data-grid='stack'\] > \.rowbtn[^{]*\{[^}]*'num art just' 'num say say'/);
    expect(css).toMatch(/\.row\[data-grid='tall'\] > \.rowbtn[^{]*\{[^}]*'num art' 'num say' 'num just'/);
    expect(css).not.toMatch(/\.row\.qfit \.say \{ flex/);
    expect(css).not.toMatch(/\.row\.goalrow \.say \{ padding-left: 64px/);
  });
});
