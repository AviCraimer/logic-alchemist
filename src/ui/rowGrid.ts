/**
 * Proof rows as a grid (hotfix 13 Dec, lead): THREE columns and a margin, never nested:
 *   gutter (.num) | pictorial proposition (.formula) | reading (.say) | justification (.just)
 * The picture is never squeezed by its reading. Which of three arrangements a row takes is measured
 * here, on the row itself (its width, its gutter, its picture's natural width, its justification):
 *  - 'side'  : all four side by side, when the reading still gets SAY_MIN beside the picture;
 *  - 'stack' : the reading goes under the picture (gutter | picture | justification on top);
 *  - 'tall'  : the justification goes under the reading too (phones, wide jars).
 * The choice is written as data-grid on the .row (CSS does the rest; see "proof rows as a grid" in
 * styles.css). With no measurement (tests, no ResizeObserver) a row is 'side'.
 */
import { type ReactNode, createElement, useLayoutEffect, useRef } from 'react';

export type RowGrid = 'side' | 'stack' | 'tall';
/**
 * THE SIZE RULE (lead): the innermost stone, sign or bottle of a formula in a proof step or the goal is never drawn under
 * 28 px, however deep it is nested. That is its size at the sheet's full scale (a stone is 28 px of its 34 px fact), so a
 * proof picture never shrinks: a wide one scrolls sideways in its row. Exceptions are the small summaries: the "break the
 * seal with" previews, Twin Retorts summaries, and the arguments on a recipe card.
 * docs/design-rules.md; test/sizes.test.tsx; tools/measure-sizes.py measures what a browser really draws.
 */
export const PIC_FLOOR = 1;
/** the least room a reading needs beside its picture before it goes under it */
export const SAY_MIN = 180;

export function rowLayout(m: { width: number; num: number; art: number; just: number; gap: number; say: boolean }): RowGrid {
  const fixed = m.num + m.art + m.just;
  // (the row's three gaps stay when its reading is hidden)
  if (fixed + 3 * m.gap + (m.say ? SAY_MIN : 0) <= m.width) return 'side';
  if (fixed + 2 * m.gap <= m.width) return 'stack';
  return 'tall';
}

const px = (v: string | null | undefined) => {
  const n = parseFloat(v ?? '');
  return Number.isFinite(n) ? n : 0;
};

/** the picture's natural width (its svg's own width, not the width it may be shrunk to) plus the column's rule and padding */
function artWidth(formula: HTMLElement): number {
  const svg = formula.querySelector('svg');
  const cs = getComputedStyle(formula);
  const own = svg ? px(svg.getAttribute('width')) || svg.getBoundingClientRect().width : formula.scrollWidth;
  return own + px(cs.paddingLeft) + px(cs.paddingRight) + px(cs.borderLeftWidth) + px(cs.borderRightWidth);
}

export function measureRow(row: HTMLElement): RowGrid | null {
  const grid = row.querySelector<HTMLElement>(':scope > .rowbtn') ?? row;
  const formula = grid.querySelector<HTMLElement>(':scope > .formula');
  if (!formula) return null;
  const cs = getComputedStyle(grid);
  const width = grid.clientWidth - px(cs.paddingLeft) - px(cs.paddingRight);
  if (width <= 0) return null;
  const num = grid.querySelector<HTMLElement>(':scope > .num');
  const just = grid.querySelector<HTMLElement>(':scope > .just, :scope > .pill');
  const say = grid.querySelector<HTMLElement>(':scope > .say');
  return rowLayout({
    width,
    num: num ? num.getBoundingClientRect().width : 0,
    art: artWidth(formula),
    just: just ? just.getBoundingClientRect().width : 0,
    gap: px(cs.columnGap),
    say: !!say && getComputedStyle(say).display !== 'none' && !!say.textContent?.trim(),
  });
}

/** how wide the soft fade at a cut edge is, in px (styles.css "a picture that continues sideways") */
export const FADE = 24;
/**
 * The fade at each edge of a scrolling picture: on a side with nothing more to scroll to it is 0, and over the last FADE px
 * it narrows with what is left, so the picture's own end is never dimmed. (scrollLeft runs past its ends on a phone's bounce.)
 */
export function edgeFade(m: { left: number; view: number; full: number }): { l: number; r: number } {
  const end = m.full - m.view;
  const fade = (more: number) => (end <= 1 || more <= 1 ? 0 : Math.min(FADE, Math.round(more)));
  return { l: fade(m.left), r: fade(end - m.left) };
}

/** writes a picture cell's fade as data-more ("l", "r" or "l r") and the two widths; CSS draws it as a mask */
export function markFade(f: HTMLElement): void {
  const { l, r } = edgeFade({ left: f.scrollLeft, view: f.clientWidth, full: f.scrollWidth });
  const more = [l && 'l', r && 'r'].filter(Boolean).join(' ');
  if (!more) {
    if (f.dataset.more !== undefined) delete f.dataset.more;
    return;
  }
  f.style.setProperty('--fl', `${l}px`);
  f.style.setProperty('--fr', `${r}px`);
  if (f.dataset.more !== more) f.dataset.more = more;
}

/** a ref for a row's root (.row): keeps its data-grid and its picture's edge fade right as the row, its picture or the window change size */
export function useRowGrid<T extends HTMLElement>(dep: unknown) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const row = ref.current;
    if (!row) return;
    const apply = () => {
      // no picture is squeezed to its cell: its innermost stones stay 28 px and it scrolls (PIC_FLOOR)
      const f = row.querySelector<HTMLElement>('.formula');
      const svg = f?.querySelector('svg');
      const nat = svg ? px(svg.getAttribute('width')) : 0;
      if (f && nat && !f.style.getPropertyValue('--qmin')) f.style.setProperty('--qmin', `${Math.ceil(nat * PIC_FLOOR)}px`);
      // (the arrangement can change what is measured, e.g. how wide the rule is written: again, until it holds. The
      // observers below would do it before the next paint, but too late for what measures the rows now: RecipeAnim.tsx)
      for (let i = 0; i < 3; i++) {
        const g = measureRow(row);
        if (!g || row.dataset.grid === g) break;
        row.dataset.grid = g;
      }
      if (f) markFade(f);
    };
    apply();
    const cell = row.querySelector<HTMLElement>('.formula');
    const scrolled = () => cell && markFade(cell);
    cell?.addEventListener('scroll', scrolled, { passive: true });
    if (typeof ResizeObserver === 'undefined') return () => cell?.removeEventListener('scroll', scrolled);
    const ro = new ResizeObserver(apply);
    ro.observe(row);
    if (cell) ro.observe(cell);
    const art = row.querySelector('.formula svg');
    if (art) ro.observe(art);
    window.addEventListener('resize', apply);
    return () => {
      ro.disconnect();
      cell?.removeEventListener('scroll', scrolled);
      window.removeEventListener('resize', apply);
    };
  }, [dep]);
  return ref;
}

/** a plain .row div that keeps its own data-grid (rows drawn outside the proof sheet: the Forger's sheet) */
export function GridRowDiv({ className, dep, children }: { className: string; dep: unknown; children: ReactNode }) {
  const ref = useRowGrid<HTMLDivElement>(dep);
  return createElement('div', { ref, className }, children);
}
