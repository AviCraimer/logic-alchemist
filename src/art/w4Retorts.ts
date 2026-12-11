/**
 * Twin Retorts (∨E) furniture.
 *
 *  - retortSvg:            the retort badge that names each sibling seal (Retort I / Retort II).
 *  - waxSealSvg / Markup:  a plain wax medallion with a connective glyph (same drawing as the seals on
 *                          the glassware in vessels.ts). Generic; NOT used for the conclusion seals.
 *  - conclusionSealMarkup: the GOLD seal of one retort (gold = conclusion; red wax = assumption). It shows
 *                          that retort's CURRENT CONCLUSION (its last line) struck into a gold medallion with
 *                          a milled edge, or is EMPTY (a hollow recess, dull gold dashed rim, the retort numeral)
 *                          while the retort holds only its starting line (the disjunct). Its width grows
 *                          with the formula so wide dumbbells stay readable.
 *  - conclusionSealSvg:    the same seal as a standalone <svg>.
 *  - twinLinkSvg:          stacked (phone) layout: Retort I's seal (bottom of the upper retort), a gold
 *                          link, Retort II's seal (top of the lower retort). The link is BROKEN unless the
 *                          two conclusions match; then it is WHOLE (and GLOWING by default).
 *
 * In context (the sheet around the pair):
 *  - dumbbellBulbs:        where the two bulbs of a ∨ line's dumbbell sit in its sheet art.
 *  - retortTagSvg/Markup:  the small I / II tag (a dark disc with the retort numeral).
 *  - taggedOrSvg:          the ∨ line's art with a tag pinned on each bulb while its retorts are open
 *                          (bulb I → Retort I, bulb II → Retort II).
 *  - twinSourceBracketSvg: a faint dashed connector in the sheet's left gutter, from the ∨ line down to
 *                          the pair it opened.
 *  - closedPairChainSvg:   the short dull chain between the two seals of a CLOSED pair (they matched).
 *  - retortSvg({closed}) / conclusionSealMarkup({locked}): the closed retort badge (corked) and the
 *                          locked seal, for a closed pair folded to one compact band per retort.
 *
 * The balance for the side-by-side layout is in w4Gauge.ts (twinBalanceSvg).
 * Deterministic, THEME colours only, no fonts (numerals are strokes).
 */
import { THEME, blob, circle, f1, glyphPath } from './svg';
import { type Node, type Style, layout } from './vessels';

/** formula art as returned by vessels.svgFor() */
export interface FormulaArt {
  markup: string;
  w: number;
  h: number;
}

/** the five states of a twin pair, from each retort's last line after its starting line */
export type TwinState = 'empty' | 'left' | 'right' | 'differ' | 'match';

export const BRASS = '#C9A04A';
export const BRASS_D = '#5A4220';
export const DIM = '#5E536B';
export const DIM_D = '#352E44';
/** a closed retort's glass and numeral: greyed, as the live game's closed seals (.seal.closedseal) */
export const DIM_GLASS = '#8C8698';
export const DIM_INK = '#7A7088';
/**
 * Colour language (World 4 on): RED = assumption (THEME.WAX, the Hermetic Seal's wax, the AS lines),
 * GOLD = conclusion (the Twin Retorts' seals, the reached goal, "∴ proved").
 * The conclusion seal is a struck gold medallion: richer and darker than the UI gold (THEME.GOLD #F2C46D),
 * with a near-black rim so it never merges with the gold chain or a gold frame.
 */
export const SEAL_GOLD = '#D2A03C'; // the medallion's face
export const SEAL_GOLD_HI = '#F6DC94'; // its highlight arc and milled-edge ticks
export const SEAL_GOLD_D = '#5C3F0E'; // its rim and stamped ring (dark gold-brown)
export const SEAL_FIELD = '#2B2112'; // the struck field the conclusion sits in (dark ink)
export const SEAL_RING = '#2A1C08'; // outline, separates the seal from the chain
/** empty seal: a hollow recess with a dull gold rim */
export const SEAL_EMPTY_RIM = '#8A7444';
export const SEAL_EMPTY_IN = '#4A3E26';
export const SEAL_EMPTY_INK = '#9A865A';
/** the cork stopper of a closed seal (styles.css .seal .stopper) */
export const CORK = '#8A6A3A';
export const CORK_D = '#4A3420';
/** a closed pair's chain: old brass, duller than the gold seals so the two read as separate parts */
export const OLD_BRASS = '#8F7A4C';
export const OLD_BRASS_D = '#3A2E16';

/** the live game's lock (ui/Art.tsx Lock, 24 grid) as a path at (x, y) with scale s */
export function lockPath(x: number, y: number, s: number): string {
  const p = (a: number, b: number) => `${f1(x + a * s)} ${f1(y + b * s)}`;
  return `M${p(6, 11)}H${f1(x + 18 * s)}V${f1(y + 20 * s)}H${f1(x + 6 * s)}ZM${p(9, 11)}V${f1(y + 8 * s)}A${f1(3 * s)} ${f1(3 * s)} 0 0 1 ${p(15, 8)}V${f1(y + 11 * s)}`;
}
/** a wax disc with a parchment lock (as .waxlock in styles.css), centred on cx, cy */
export function lockBadge(cx: number, cy: number, r: number): string {
  const s = (r * 1.5) / 24;
  return (
    circle(cx, cy, r, THEME.WAX, ` stroke="${THEME.WAXD}" stroke-width="${f1(Math.max(1, r * 0.16))}"`) +
    `<path d="${lockPath(cx - 12 * s, cy - 15 * s, s)}" fill="none" stroke="${THEME.WAXINK}" stroke-width="${f1(Math.max(1, r * 0.2))}" stroke-linejoin="round"/>`
  );
}

/** a gold disc with a dark lock: the lock of a closed pair's conclusion seal (gold = conclusion) */
export function goldLockBadge(cx: number, cy: number, r: number): string {
  const s = (r * 1.5) / 24;
  return (
    circle(cx, cy, r, SEAL_GOLD, ` stroke="${SEAL_RING}" stroke-width="${f1(Math.max(1, r * 0.16))}"`) +
    `<path d="${lockPath(cx - 12 * s, cy - 15 * s, s)}" fill="none" stroke="${SEAL_FIELD}" stroke-width="${f1(Math.max(1.1, r * 0.2))}" stroke-linejoin="round"/>`
  );
}

// ---------------------------------------------------------------- wax medallion (generic)
export function waxSealMarkup(kind: string, cx: number, cy: number, r: number): string {
  const d = blob(cx, cy, r, r * 0.96, Math.round(r * 7) + 3, 11, 0.07);
  const s = (r * 1.15) / 40;
  return (
    `<path d="${d}" fill="${THEME.WAX}" stroke="${THEME.WAXD}" stroke-width="${f1(Math.max(1, r * 0.08))}"/>` +
    circle(cx, cy, r * 0.78, 'none', ` stroke="${THEME.WAXD}" stroke-width="${f1(Math.max(0.8, r * 0.05))}" opacity=".7"`) +
    `<path d="${glyphPath(kind, cx - 20 * s, cy - 20 * s, s)}" fill="none" stroke="${THEME.WAXINK}" stroke-width="${f1(Math.max(1.6, r * 0.2))}" stroke-linecap="round" stroke-linejoin="round"/>`
  );
}

export function waxSealSvg(kind: 'and' | 'or' | 'imp' | 'iff' | 'not', size: number): string {
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 40 40" aria-hidden="true" focusable="false" style="display:block;overflow:visible">${waxSealMarkup(kind, 20, 20, 18)}</svg>`;
}

// ---------------------------------------------------------------- line markers: mini wax seals by the line number
/**
 * Two tiny wax seals drawn after a line number (local viewBox 0 0 24 24, for 12–16 px):
 *  - 'as'   RED wax (THEME.WAX / WAXD), a stamped star in WAXINK: the ASSUMPTION marker, on every assumption
 *           line (a Hermetic Seal's AS row, each retort's starting row). The game's red wax seal in miniature
 *           (vessels.ts seal(), sealJar.ts cap): lumpy blob, dark rim, pressed inner ring.
 *  - 'last' GOLD wax (SEAL_GOLD / SEAL_GOLD_D, brighter than the big seal's wax so it reads at 13 px), stamped "∴" in dark: the CONCLUSION marker, on each retort's
 *           current last line (the line its big gold seal shows). Only while the retort has a line after its start.
 * lineMarkSvg() is the inline <svg>; LINE_MARK_DOC() the same as a standalone document for a CSS data URI
 * (assets/w4.css .w4mark.as / .w4mark.last).
 */
export type LineMark = 'as' | 'last';
export function lineMarkMarkup(kind: LineMark): string {
  const red = kind === 'as';
  // the gold marker uses the brighter seal gold: at 13 px the deep wax gold reads as brown
  const fill = red ? THEME.WAX : SEAL_GOLD;
  const rim = red ? THEME.WAXD : SEAL_GOLD_D;
  const seed = red ? 23 : 31;
  const stamp = red
    ? `<path d="M12 7.6L13.1 10.9L16.4 11.1L13.8 13.1L14.7 16.3L12 14.4L9.3 16.3L10.2 13.1L7.6 11.1L10.9 10.9Z" fill="${THEME.WAXINK}" opacity=".92"/>`
    : circle(12, 9.2, 1.9, SEAL_RING) + circle(8.9, 14.6, 1.9, SEAL_RING) + circle(15.1, 14.6, 1.9, SEAL_RING);
  return (
    `<path d="${blob(12, 13.6, 10.2, 9.6, seed, 9, 0.09)}" fill="#000000" opacity=".35"/>` +
    `<path d="${blob(12, 12.2, 10.2, 9.6, seed, 9, 0.09)}" fill="${fill}" stroke="${rim}" stroke-width="1.8"/>` +
    circle(12, 12.2, 6.6, 'none', ` stroke="${rim}" stroke-width="1.3" opacity=".85"`) +
    stamp
  );
}
export function lineMarkSvg(kind: LineMark, size = 14): string {
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="w4mark ${kind}" style="display:block;flex:none;overflow:visible">${lineMarkMarkup(kind)}</svg>`;
}
/** the marker as a standalone svg document (xmlns), for a CSS background data URI */
export const LINE_MARK_DOC = (kind: LineMark): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${lineMarkMarkup(kind)}</svg>`;
/** the CSS url("data:…") of a marker, compactly escaped */
export function lineMarkDataUri(kind: LineMark): string {
  const e = LINE_MARK_DOC(kind).replace(/"/g, "'").replace(/</g, '%3C').replace(/>/g, '%3E').replace(/#/g, '%23');
  return `url("data:image/svg+xml,${e}")`;
}

// ---------------------------------------------------------------- numerals
/** strokes for I / II centred on cx, from top, height h */
export function numeralPath(n: 1 | 2, cx: number, top: number, h: number): string {
  const gap = h * 0.36;
  const xs = n === 1 ? [cx] : [cx - gap / 2, cx + gap / 2];
  const serif = h * 0.24;
  const x0 = Math.min(...xs) - serif;
  const x1 = Math.max(...xs) + serif;
  return xs.map((x) => `M${f1(x)} ${f1(top)}V${f1(top + h)}`).join('') + `M${f1(x0)} ${f1(top)}H${f1(x1)}M${f1(x0)} ${f1(top + h)}H${f1(x1)}`;
}

// ---------------------------------------------------------------- retort badge
/**
 * A glass retort (round bulb, long beak sloping down to the right) with the numeral in the bulb.
 * active: the retort new lines go into (gold numeral, warm fill); done: its conclusion matches (gold drip).
 * Local viewBox 0 0 64 48.
 */
export function retortSvg(n: 1 | 2, size: number, opts: { active?: boolean; done?: boolean; closed?: boolean; label?: string } = {}): string {
  const glass = opts.closed ? DIM_GLASS : THEME.GLASS;
  const ink = opts.active ? THEME.GOLD : opts.closed ? DIM_INK : THEME.MUTED;
  const body =
    'M27.5 15Q35 5.5 45 9.5Q50 12 61.5 37.6Q61.6 40 59.4 39.4L45.2 17.6Q40.5 13.5 34.1 22.9A15 15 0 1 1 27.5 15Z';
  let out = `<path d="${body}" fill="${opts.active ? THEME.GOLD : glass}" fill-opacity="${opts.active ? 0.12 : 0.08}" stroke="${glass}" stroke-opacity=".9" stroke-width="2.2" stroke-linejoin="round"/>`;
  out += `<path d="M10 22Q11.5 16.5 16.5 14.6" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity=".45"/>`;
  out += `<path d="${numeralPath(n, 20, 22.5, 11)}" fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/>`;
  if (opts.done) out += `<path d="M60.4 40.5Q58.6 44 60.4 45.6Q62.2 44 60.4 40.5Z" fill="${THEME.GOLD}"/>`;
  if (opts.closed) {
    // corked: a stopper in the beak's mouth, and a small wax lock on the bulb
    out += `<path d="M57.2 35.4L62.6 32.4L65.4 37.4L60 40.4Z" fill="${CORK}" stroke="${CORK_D}" stroke-width="1.4" stroke-linejoin="round"/>`;
    out += lockBadge(31, 33, 7.5);
  }
  const a = opts.label ? `role="img" aria-label="${opts.label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"';
  return `<svg width="${f1(size)}" height="${f1((size * 48) / 64)}" viewBox="0 0 64 48" ${a} focusable="false" style="display:block;overflow:visible">${out}</svg>`;
}

// ---------------------------------------------------------------- conclusion seal
/**
 * Two drawings of the same seal (lead's comparison, gold-seal-options.png):
 *  - 'wax'       (DEFAULT, recommended): a FLAT seal of gold wax, the twin of the game's red wax seals. A soft
 *                capsule blob of matte gold wax, a pressed inner ring, the formula sitting on the wax the way
 *                the red `.seal .wax` holds the sealed fact. No metal rim, no ticks, no specular highlight.
 *  - 'medallion': the struck gold medallion, fixed: a capsule (stadium) instead of an ellipse, so the dark
 *                field is a long rounded slot and the formula always sits inside it with clear padding.
 * Both share one fit (sealFit): the formula's box, plus SEAL_PAD on every side, lies inside the seal's inner
 * area (the wax's pressed ring / the medallion's dark field). The seal widens into a capsule up to maxRx;
 * past that the formula scales down. Nothing ever overlaps the rim.
 */
export type SealStyle = 'wax' | 'medallion';
export const SEAL_STYLE_DEFAULT: SealStyle = 'wax';
/** flat gold wax: a deep matte gold so the glass formula art still reads on it (as on the red wax) */
export const SEAL_WAX_GOLD = '#A9791F'; // the wax
export const SEAL_WAX_GOLD_D = '#4E3509'; // its outline and pressed ring (as THEME.WAXD for the red wax)
export const SEAL_WAX_GOLD_LO = '#956819'; // the pressed (slightly sunk) area inside the ring
/** clear space between the formula's box and the inner area's edge, px */
export const SEAL_PAD = 4;
/** how far the inner area sits inside the seal's outline, per style */
export const SEAL_INSET: Record<SealStyle, number> = { wax: 5, medallion: 7 };

export interface SealOpts {
  /** the retort's last line, or null/undefined while it holds only its starting line */
  content?: FormulaArt | null;
  /** which retort (the numeral engraved in the empty seal) */
  n: 1 | 2;
  /** vertical radius; the seal is at least a circle of this radius */
  ry?: number;
  /** cap on the horizontal radius (very wide formulas scale down to fit) */
  maxRx?: number;
  /** gold rim (the two conclusions match) */
  lit?: boolean;
  /** the pair is closed: a gold lock badge on the seal's lower right */
  locked?: boolean;
  /** 'wax' (flat gold wax, default) or 'medallion' (struck metal) */
  style?: SealStyle;
  /**
   * Make a FILLED seal a button that shows its retort's last line: its accessible name, e.g.
   * "Retort I ends in line 6: ∗II or Emerald is base-grade. Show line". Adds role="button", tabindex="0",
   * data-line and a focus ring (.w4seal-focus, shown on :focus-visible). Empty seals never are buttons.
   */
  button?: string;
  /** the last line's index (0-based, as ProofSheet data-line), written as data-line on a button seal */
  line?: number;
  /** the content's reading in words: written as data-reading on a filled seal (the reading overlay shows it) */
  reading?: string;
}

/** an accessible name for a seal button: "Retort I ends in line 6: <reading>. Show line" */
export function sealButtonLabel(n: 1 | 2, lineNo: number, reading: string): string {
  return `Retort ${n === 1 ? 'I' : 'II'} ends in line ${lineNo}: ${reading}. Show line`;
}

/** the geometry of one seal, centred on 0,0: outline and inner capsule (stadium, end radius = its ry), and the formula's box */
export interface SealFit {
  rx: number;
  ry: number;
  /** inner area: a stadium of half-width irx and half-height iry (end radius iry) */
  irx: number;
  iry: number;
  /** formula scale and its box (left, top, width, height), relative to the centre */
  k: number;
  box: { x: number; y: number; w: number; h: number } | null;
}

/** is the point (x, y) (relative to the centre) inside a stadium of half-width rx and end radius ry? */
export function inStadium(x: number, y: number, rx: number, ry: number): boolean {
  const dx = Math.max(0, Math.abs(x) - Math.max(0, rx - ry));
  return dx * dx + y * y <= ry * ry + 1e-6;
}

export function sealFit(o: SealOpts): SealFit {
  const ry = o.ry ?? 32;
  const c = o.content;
  if (!c) return { rx: ry, ry, irx: ry, iry: ry, k: 0, box: null };
  const inset = SEAL_INSET[o.style ?? SEAL_STYLE_DEFAULT];
  const maxRx = Math.max(ry, o.maxRx ?? 88);
  const iry = ry - inset;
  const maxIrx = maxRx - inset;
  const p = SEAL_PAD;
  // the inner half-width the padded box needs at scale k (its corners must clear the rounded ends)
  const need = (k: number) => {
    const bw = (c.w * k) / 2 + p;
    const bh = (c.h * k) / 2 + p;
    if (bh > iry) return Infinity;
    return Math.max(iry, bw + iry - Math.sqrt(iry * iry - bh * bh));
  };
  let k = Math.min(1, (2 * (iry - p) - 0.01) / c.h);
  if (need(k) > maxIrx) {
    let lo = 0;
    let hi = k;
    for (let i = 0; i < 40; i++) {
      const m = (lo + hi) / 2;
      if (need(m) <= maxIrx) lo = m;
      else hi = m;
    }
    k = lo;
  }
  const irx = Math.min(maxIrx, need(k));
  const w = c.w * k;
  const h = c.h * k;
  return { rx: irx + inset, ry, irx, iry, k, box: { x: -w / 2, y: -h / 2, w, h } };
}

/** the horizontal radius a seal will take, so callers can lay out around it */
export function sealRx(o: SealOpts): number {
  return sealFit(o).rx;
}
/** a capsule (stadium) centred on cx, cy: straight sides, round ends of radius ry; a circle when rx <= ry */
export function stadiumPath(cx: number, cy: number, rx: number, ry: number): string {
  const r = Math.min(ry, rx);
  const s = Math.max(0, rx - r);
  if (s < 0.05) return `M${f1(cx - r)} ${f1(cy)}A${f1(r)} ${f1(r)} 0 1 1 ${f1(cx + r)} ${f1(cy)}A${f1(r)} ${f1(r)} 0 1 1 ${f1(cx - r)} ${f1(cy)}Z`;
  return `M${f1(cx - s)} ${f1(cy - r)}H${f1(cx + s)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(cx + s)} ${f1(cy + r)}H${f1(cx - s)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(cx - s)} ${f1(cy - r)}Z`;
}
/**
 * A soft wax blob round a capsule: the outline only ever bulges OUTWARD (0..amp px), so the inner area
 * stays clear. Deterministic (seeded), smoothed like svg.ts blob().
 */
export function waxCapsulePath(cx: number, cy: number, rx: number, ry: number, seed: number, amp = 1.6): string {
  const s = Math.max(0, rx - ry);
  const L = 4 * s + 2 * Math.PI * ry;
  const n = Math.max(12, Math.round(L / 11));
  let a = (seed * 2654435761) >>> 0;
  const rnd = () => {
    a = (a * 1664525 + 1013904223) >>> 0;
    return a / 4294967296;
  };
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    let d = (i / n) * L;
    let x: number;
    let y: number;
    let nx: number;
    let ny: number;
    // walk the perimeter: top edge (left→right), right cap, bottom edge, left cap
    if (d < 2 * s) [x, y, nx, ny] = [cx - s + d, cy - ry, 0, -1];
    else if ((d -= 2 * s) < Math.PI * ry) {
      const t = -Math.PI / 2 + d / ry;
      [nx, ny] = [Math.cos(t), Math.sin(t)];
      [x, y] = [cx + s + ry * nx, cy + ry * ny];
    } else if ((d -= Math.PI * ry) < 2 * s) [x, y, nx, ny] = [cx + s - d, cy + ry, 0, 1];
    else {
      d -= 2 * s;
      const t = Math.PI / 2 + d / ry;
      [nx, ny] = [Math.cos(t), Math.sin(t)];
      [x, y] = [cx - s + ry * nx, cy + ry * ny];
    }
    const k = rnd() * amp;
    pts.push([x + nx * k, y + ny * k]);
  }
  const mid = (i: number) => {
    const p = pts[i % n]!;
    const q = pts[(i + 1) % n]!;
    return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] as const;
  };
  let dd = `M${f1(mid(0)[0])} ${f1(mid(0)[1])}`;
  for (let i = 1; i <= n; i++) {
    const c = pts[i % n]!;
    const m = mid(i);
    dd += `Q${f1(c[0])} ${f1(c[1])} ${f1(m[0])} ${f1(m[1])}`;
  }
  return dd + 'Z';
}

/** the inner drawing of an svgFor() result, ready to drop into a <g> */
function inner(c: FormulaArt): string {
  return c.markup.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
}

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function conclusionSealMarkup(cx: number, cy: number, o: SealOpts): { markup: string; rx: number; ry: number } {
  const style = o.style ?? SEAL_STYLE_DEFAULT;
  const g = sealFit(o);
  const { rx, ry } = g;
  const c = o.content;
  if (!c || !g.box) {
    // empty: a hollow recess in a dull gold rim, waiting to be filled (same for both styles)
    let out = `<path d="${stadiumPath(cx, cy + 3, rx, ry)}" fill="#000000" opacity=".4"/>`;
    out += `<path d="${stadiumPath(cx, cy, rx, ry)}" fill="#1A1622" stroke="${SEAL_EMPTY_RIM}" stroke-width="2.4" stroke-dasharray="5 4"/>`;
    out += `<path d="${stadiumPath(cx, cy, rx - 6, ry - 6)}" fill="none" stroke="${SEAL_EMPTY_IN}" stroke-width="1.4"/>`;
    out += `<path d="${numeralPath(o.n, cx, cy - ry * 0.24, ry * 0.48)}" fill="none" stroke="${SEAL_EMPTY_INK}" stroke-width="2" stroke-linecap="round"/>`;
    return { markup: `<g class="w4seal empty w4seal-${style}" data-retort="${o.n}">${out}</g>`, rx, ry };
  }
  const lit = !!o.lit;
  let out = '';
  if (style === 'wax') {
    // flat gold wax, as the red wax seals: soft blob, darker outline, a pressed inner ring; no shine
    const blobD = waxCapsulePath(cx, cy, rx - 1.2, ry - 1.2, 7 + o.n, 1.4);
    out += `<path d="${waxCapsulePath(cx, cy + 3, rx - 1.2, ry - 1.2, 7 + o.n, 1.4)}" fill="#000000" opacity=".4"/>`;
    if (lit) out += `<path d="${stadiumPath(cx, cy, rx + 3.4, ry + 3.4)}" fill="none" stroke="${THEME.GOLD}" stroke-width="2.4"/>`;
    out += `<path d="${blobD}" fill="${SEAL_WAX_GOLD}" stroke="${SEAL_WAX_GOLD_D}" stroke-width="2"/>`;
    out += `<path d="${stadiumPath(cx, cy, g.irx, g.iry)}" fill="${SEAL_WAX_GOLD_LO}" stroke="${SEAL_WAX_GOLD_D}" stroke-width="1.2" opacity=".85"/>`;
  } else {
    // struck gold medallion, as a capsule: dark outline, gold face with a milled edge, a dark slot for the formula
    out += `<path d="${stadiumPath(cx, cy + 3, rx, ry)}" fill="#000000" opacity=".4"/>`;
    if (lit) out += `<path d="${stadiumPath(cx, cy, rx + 3.2, ry + 3.2)}" fill="none" stroke="${THEME.GOLD}" stroke-width="2.4"/>`;
    out += `<path d="${stadiumPath(cx, cy, rx, ry)}" fill="${SEAL_GOLD}" stroke="${SEAL_RING}" stroke-width="2.4"/>`;
    out += `<path d="${stadiumPath(cx, cy, rx - 3, ry - 3)}" fill="none" stroke="${SEAL_GOLD_D}" stroke-width="2.6" stroke-dasharray="1.3 3.2" opacity=".75"/>`;
    out += `<path d="${stadiumPath(cx, cy, g.irx, g.iry)}" fill="${SEAL_FIELD}" stroke="${SEAL_GOLD_D}" stroke-width="1.6"/>`;
  }
  out += `<g class="w4seal-art" transform="translate(${f1(cx + g.box.x)} ${f1(cy + g.box.y)}) scale(${g.k.toFixed(4)})">${inner(c)}</g>`;
  if (o.locked) out += goldLockBadge(cx + Math.max(rx - ry * 0.45, rx * 0.78), cy + ry * 0.66, Math.max(8, ry * 0.32));
  let btn = '';
  if (o.button) {
    // focus ring (CSS shows it on :focus-visible) and a hit area as big as the seal
    out += `<path class="w4seal-focus" d="${stadiumPath(cx, cy, rx + 6, ry + 6)}" fill="none" stroke="${THEME.TXT}" stroke-width="2" stroke-dasharray="4 3"/>`;
    btn = ` role="button" tabindex="0" aria-label="${o.button.replace(/"/g, '&quot;')}"${o.line !== undefined ? ` data-line="${o.line}"` : ''}`;
  }
  const rd = o.reading ? ` data-reading="${esc(o.reading)}"` : '';
  return { markup: `<g class="w4seal full w4seal-${style}${lit ? ' lit' : ''}${o.locked ? ' locked' : ''}${o.button ? ' w4sealbtn' : ''}" data-retort="${o.n}"${btn}${rd}>${out}</g>`, rx, ry };
}

export function conclusionSealSvg(o: SealOpts & { label?: string }): string {
  const ry = o.ry ?? 32;
  const rx = sealRx(o);
  const W = 2 * rx + 6;
  const H = 2 * ry + 8;
  const m = conclusionSealMarkup(W / 2, ry + 3, o);
  const a = o.label ? `role="img" aria-label="${o.label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"';
  return `<svg width="${f1(W)}" height="${f1(H)}" viewBox="0 0 ${f1(W)} ${f1(H)}" ${a} focusable="false" style="display:block;overflow:visible">${m.markup}</svg>`;
}

// ---------------------------------------------------------------- seal buttons in the link / balance
/** a filled seal as a button: its retort's last line (0-based index) and that line's reading */
export interface SealButton {
  line: number;
  reading: string;
}
export function btnOpts(c: FormulaArt | null | undefined, b: SealButton | null | undefined, n: 1 | 2): Pick<SealOpts, 'button' | 'line' | 'reading'> {
  return c && b ? { line: b.line, button: sealButtonLabel(n, b.line + 1, b.reading), reading: b.reading } : {};
}
/**
 * The figure's role: role="img" as before, or role="group" (same aria-label) when a seal in it is a button,
 * so the buttons stay in the accessibility tree.
 */
export function figureRole(label: string | undefined, hasButtons: boolean): string {
  if (!label) return hasButtons ? 'role="group"' : 'aria-hidden="true"';
  return `role="${hasButtons ? 'group' : 'img'}" aria-label="${label.replace(/"/g, '&quot;')}"`;
}

// ---------------------------------------------------------------- phone: the gold link
export type LinkState = 'broken' | 'whole' | 'glowing';

/** broken unless the conclusions match; glowing on match unless glow is off */
export function linkStateFor(state: TwinState, glow = true): LinkState {
  return state === 'match' ? (glow ? 'glowing' : 'whole') : 'broken';
}

/** the geometry of twinLinkSvg, so the CSS margins can pin each seal centre on its retort's border */
export const LINK = { ry: 30, len: 54, pad: 3 } as const;
export function linkHeight(): number {
  return 4 * LINK.ry + LINK.len + 2 * LINK.pad;
}

/**
 * Stacked layout: Retort I's seal on top (pinned to the bottom border of the upper retort), a gold
 * link, Retort II's seal below (pinned to the top border of the lower retort).
 *   broken  — the gold chain has snapped: its middle link is broken in two, the halves lean apart with a
 *             gap and spark ticks. A half is gold when its seal has a conclusion, dull when the seal is empty.
 *   whole   — a whole gold chain: ring, edge-on middle link, ring.
 *   glowing — whole plus a soft gold halo (class w4l-glow, pulses in CSS) and gold seal rims.
 * from: the previous link state; when it changes, the stubs snap apart (w4l-snap) or the chain heals
 * (w4l-heal + a flash). Without from, nothing animates.
 * Size: width = 2 × the wider seal + 8; height = linkHeight().
 */
export function twinLinkSvg(o: { state: TwinState; top?: FormulaArt | null; bottom?: FormulaArt | null; glow?: boolean; from?: LinkState; maxRx?: number; label?: string; sealStyle?: SealStyle; buttons?: [SealButton | null, SealButton | null] }): string {
  const ls = linkStateFor(o.state, o.glow ?? true);
  const lit = ls !== 'broken';
  const ry = LINK.ry;
  const maxRx = o.maxRx ?? 84;
  const s1: SealOpts = { content: o.top ?? null, n: 1, ry, maxRx, lit, style: o.sealStyle, ...btnOpts(o.top, o.buttons?.[0], 1) };
  const s2: SealOpts = { content: o.bottom ?? null, n: 2, ry, maxRx, lit, style: o.sealStyle, ...btnOpts(o.bottom, o.buttons?.[1], 2) };
  const rx = Math.max(sealRx(s1), sealRx(s2), 40);
  const W = 2 * rx + 8;
  const H = linkHeight();
  const cx = W / 2;
  const y1 = LINK.pad + ry;
  const y2 = H - LINK.pad - ry;
  const a = y1 + ry - 4; // the chain tucks under each seal
  const b = y2 - ry + 4;
  const mid = (a + b) / 2;
  // a short gold chain: ring (from seal I), an edge-on middle link, ring (from seal II)
  const r1y = a + 11;
  const r3y = b - 11;
  const ring = (y: number, col: string, colD: string) =>
    `<ellipse cx="${f1(cx)}" cy="${f1(y)}" rx="7.5" ry="11" fill="none" stroke="${colD}" stroke-width="6"/>` +
    `<ellipse cx="${f1(cx)}" cy="${f1(y)}" rx="7.5" ry="11" fill="none" stroke="${col}" stroke-width="3.6"/>` +
    `<path d="M${f1(cx - 5.5)} ${f1(y - 4)}Q${f1(cx - 5)} ${f1(y - 9)} ${f1(cx - 1)} ${f1(y - 10)}" fill="none" stroke="#FFFFFF" stroke-width="1.2" opacity=".55" stroke-linecap="round"/>`;
  const bar = (y0: number, y1_: number, col: string, colD: string) =>
    `<path d="M${f1(cx)} ${f1(y0)}V${f1(y1_)}" stroke="${colD}" stroke-width="8" stroke-linecap="round"/><path d="M${f1(cx)} ${f1(y0)}V${f1(y1_)}" stroke="${col}" stroke-width="5" stroke-linecap="round"/>`;
  let out = '';
  if (ls === 'broken') {
    const c1 = o.top ? THEME.GOLD : DIM;
    const c2 = o.bottom ? THEME.GOLD : DIM;
    const d1 = o.top ? BRASS_D : DIM_D;
    const d2 = o.bottom ? BRASS_D : DIM_D;
    const snap = o.from && o.from !== 'broken' ? ' w4l-snap' : '';
    // the middle link has snapped: two short jagged pieces hang from the rings, leaning apart, with a gap
    const jag = (x: number, y: number, dir: 1 | -1, col: string, colD: string) =>
      `<path d="M${f1(x - 3.2)} ${f1(y - dir * 9)}V${f1(y)}L${f1(x - 1)} ${f1(y + dir * 3.2)}L${f1(x + 0.8)} ${f1(y - dir * 0.6)}L${f1(x + 3.2)} ${f1(y + dir * 2.6)}V${f1(y - dir * 9)}Z" fill="${col}" stroke="${colD}" stroke-width="1.3" stroke-linejoin="round"/>`;
    out += `<g class="w4l-half${snap}" style="transform-origin:${f1(cx)}px ${f1(a)}px;transform:rotate(9deg)">${jag(cx, mid - 8, 1, c1, d1)}${ring(r1y, c1, d1)}</g>`;
    out += `<g class="w4l-half${snap}" style="transform-origin:${f1(cx)}px ${f1(b)}px;transform:rotate(9deg)">${jag(cx, mid + 8, -1, c2, d2)}${ring(r3y, c2, d2)}</g>`;
    // spark ticks at the break
    const sh = o.top || o.bottom ? THEME.GOLD : DIM;
    out += `<path d="M${f1(cx + 9)} ${f1(mid - 3)}l5 -2M${f1(cx + 9)} ${f1(mid + 2)}l5 2M${f1(cx - 9)} ${f1(mid - 2)}l-5 -2M${f1(cx - 9)} ${f1(mid + 3)}l-5 2" stroke="${sh}" stroke-width="1.5" stroke-linecap="round" opacity=".75"/>`;
  } else {
    if (ls === 'glowing')
      out += `<g class="w4l-glow">${[18, 11].map((w, i) => `<path d="M${f1(cx)} ${f1(a - 8)}V${f1(b + 8)}" stroke="${THEME.GOLD}" stroke-width="${w}" stroke-linecap="round" opacity="${[0.1, 0.16][i]}"/>`).join('')}${[12, 6].map((e, i) => `<path d="${stadiumPath(cx, y1, sealRx(s1) + e, ry + e)}" fill="${THEME.GOLD}" opacity="${[0.07, 0.09][i]}"/><path d="${stadiumPath(cx, y2, sealRx(s2) + e, ry + e)}" fill="${THEME.GOLD}" opacity="${[0.07, 0.09][i]}"/>`).join('')}</g>`;
    const heal = o.from === 'broken' ? ' w4l-heal' : '';
    out += `<g class="w4l-chain${heal}" style="transform-origin:${f1(cx)}px ${f1(mid)}px">${bar(r1y + 6, r3y - 6, THEME.GOLD, BRASS_D)}${ring(r1y, THEME.GOLD, BRASS_D)}${ring(r3y, THEME.GOLD, BRASS_D)}</g>`;
    if (heal) out += circle(cx, mid, 16, THEME.GOLD, ' class="w4l-flash" opacity="0"');
  }
  out += conclusionSealMarkup(cx, y1, s1).markup;
  out += conclusionSealMarkup(cx, y2, s2).markup;
  const lab = figureRole(o.label, !!(s1.button || s2.button));
  return `<svg width="${f1(W)}" height="${f1(H)}" viewBox="0 0 ${f1(W)} ${f1(H)}" ${lab} class="w4-link" data-state="${o.state}" data-link="${ls}" focusable="false" style="display:block;overflow:visible">${out}</svg>`;
}

// ---------------------------------------------------------------- in context: the ∨ line and the pair it opened
/** where the two bulbs of a dumbbell (a top-level ∨ node) sit in its svgFor() art */
export interface Bulbs {
  w: number;
  h: number;
  /** bulb centres (bulb I left, bulb II right) and their common centre line */
  c1: number;
  c2: number;
  cy: number;
  rx: number;
  ry: number;
}
/**
 * The dumbbell geometry of vessels.ts layout() case 'or', recomputed from the same constants
 * (test/w4Art.test.ts checks it against layout()'s own size, so a change there is caught).
 */
export function dumbbellBulbs(n: Node, st: Style): Bulbs {
  if (n.t !== 'or') throw new Error('dumbbellBulbs: not a dumbbell');
  const u = st.unit;
  const pad = u * 0.28;
  const sw = Math.max(1.3, u * 0.05);
  const a = layout(n.a, st);
  const b = layout(n.b, st);
  const mw = Math.max(a.w, b.w);
  const mh = Math.max(a.h, b.h);
  const rx = (mw / 2) * 1.35 + pad;
  const ry = (mh / 2) * 1.5 + pad;
  const sealR = Math.min(u * 1.1, Math.max(u * 0.42, 0.16 * Math.min(mw, mh)));
  const tube = sealR * 2 + u * 0.3;
  const w = 4 * rx + tube + 2 * sw;
  const h = 2 * ry + 2 * sw;
  const c1 = sw + rx;
  return { w, h, c1, c2: c1 + 2 * rx + tube, cy: h / 2, rx, ry };
}

/** tag colours: gold for the active retort's bulb, glass for the other; dim once its retort is closed */
export type TagTone = 'active' | 'idle' | 'closed';
export function retortTagMarkup(n: 1 | 2, cx: number, cy: number, r: number, tone: TagTone = 'idle'): string {
  const rim = tone === 'active' ? THEME.GOLD : tone === 'closed' ? DIM : THEME.GLASS;
  const ink = tone === 'active' ? THEME.GOLD : tone === 'closed' ? DIM_INK : THEME.TXT;
  const fill = tone === 'active' ? '#2C2416' : '#1A1622';
  return (
    circle(cx, cy + r * 0.12, r, '#000000', ' opacity=".35"') +
    circle(cx, cy, r, fill, ` stroke="${rim}" stroke-width="${f1(Math.max(1.2, r * 0.17))}"`) +
    `<path d="${numeralPath(n, cx, cy - r * 0.42, r * 0.84)}" fill="none" stroke="${ink}" stroke-width="${f1(Math.max(1.3, r * 0.17))}" stroke-linecap="round"/>`
  );
}
export function retortTagSvg(n: 1 | 2, size: number, tone: TagTone = 'idle', label?: string): string {
  const a = label ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"';
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 24 24" ${a} focusable="false" class="w4tag" style="display:block;overflow:visible">${retortTagMarkup(n, 12, 12, 10, tone)}</svg>`;
}

/**
 * The ∨ line's art while its Twin Retorts are open: the same dumbbell, with a tag pinned on the
 * upper-left of each bulb's wall (I on the left bulb, II on the right), so the player can see which
 * bulb each retort started from. active: the retort new lines go into (its tag is gold).
 */
export function taggedOrSvg(art: FormulaArt, g: Bulbs, o: { active?: 1 | 2; closed?: boolean; label?: string; scale?: number } = {}): string {
  // scale: draw the art at this size (a mini copy, e.g. in the pair's header); the tags keep a legible size
  const k = o.scale ?? 1;
  const r = Math.max(9, Math.min(13, g.ry * 0.26)) / Math.max(0.2, Math.min(1, k)) * (k < 1 ? 0.7 : 1);
  const at = (c: number) => [c - g.rx * 0.7, g.cy - g.ry * 0.7] as const;
  const tone = (i: 1 | 2): TagTone => (o.closed ? 'closed' : o.active === i ? 'active' : 'idle');
  const [x1, y1] = at(g.c1);
  const [x2, y2] = at(g.c2);
  const tags = `<g class="w4bulbtags">${retortTagMarkup(1, x1, y1, r, tone(1))}${retortTagMarkup(2, x2, y2, r, tone(2))}</g>`;
  const a = o.label ? `role="img" aria-label="${o.label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"';
  return `<svg width="${f1(art.w * k)}" height="${f1(art.h * k)}" viewBox="0 0 ${art.w} ${art.h}" ${a} focusable="false" style="display:block;overflow:visible">${inner(art)}${tags}</svg>`;
}

/**
 * A faint connector in the sheet's left gutter: it leaves the ∨ line (y0: that row's centre), runs down
 * the gutter dashed and turns into the pair's header (y1), ending in a small arrowhead.
 * w: the gutter width; h: the total height (y1 + a little room). Decorative.
 */
export function twinSourceBracketSvg(h: number, o: { y0: number; y1: number; w?: number; closed?: boolean }): string {
  const w = o.w ?? 18;
  const x = Math.max(3, w * 0.35);
  const col = o.closed ? DIM : THEME.GOLD;
  const op = o.closed ? 0.6 : 0.55;
  const y0 = o.y0;
  const y1 = o.y1;
  let out = circle(x, y0, 2.6, col, ` opacity="${op + 0.2}"`);
  out += `<path d="M${f1(x)} ${f1(y0)}H${f1(w + 2)}" stroke="${col}" stroke-width="1.6" stroke-linecap="round" opacity="${op}"/>`;
  out += `<path d="M${f1(x)} ${f1(y0 + 5)}V${f1(y1 - 6)}" stroke="${col}" stroke-width="1.6" stroke-dasharray="3 4" stroke-linecap="round" opacity="${op}"/>`;
  // the turn into the pair's header: a rounded corner and a small arrowhead pointing in
  const r = Math.min(6, (w + 2 - x) * 0.8);
  out += `<path d="M${f1(x)} ${f1(y1 - 6)}V${f1(y1 - r)}Q${f1(x)} ${f1(y1)} ${f1(x + r)} ${f1(y1)}H${f1(w + 2)}M${f1(w - 2.5)} ${f1(y1 - 3.6)}L${f1(w + 2.5)} ${f1(y1)}L${f1(w - 2.5)} ${f1(y1 + 3.6)}" fill="none" stroke="${col}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" opacity="${op + 0.2}"/>`;
  return `<svg width="${f1(w)}" height="${f1(h)}" viewBox="0 0 ${f1(w)} ${f1(h)}" aria-hidden="true" class="w4srcbracket" focusable="false" style="display:block;overflow:visible">${out}</svg>`;
}

/**
 * Closed pair: the short chain that joins the two (locked) seals, whole and dulled to brass.
 * orient 'h' (side by side, wide) or 'v' (stacked, phone); len: its length along that axis.
 */
export function closedPairChainSvg(orient: 'h' | 'v', len: number): string {
  const L = Math.max(30, len);
  const T = 24;
  const col = OLD_BRASS;
  const colD = OLD_BRASS_D;
  // drawn vertically, rotated for 'h'
  const cx = T / 2;
  const ry = Math.min(10, L * 0.2);
  const r1 = ry + 3;
  const r2 = L - ry - 3;
  const ring = (y: number) =>
    `<ellipse cx="${f1(cx)}" cy="${f1(y)}" rx="6.5" ry="${f1(ry)}" fill="none" stroke="${colD}" stroke-width="5.4"/>` +
    `<ellipse cx="${f1(cx)}" cy="${f1(y)}" rx="6.5" ry="${f1(ry)}" fill="none" stroke="${col}" stroke-width="3.2"/>`;
  const bar = `<path d="M${f1(cx)} ${f1(r1 + ry * 0.5)}V${f1(r2 - ry * 0.5)}" stroke="${colD}" stroke-width="7" stroke-linecap="round"/><path d="M${f1(cx)} ${f1(r1 + ry * 0.5)}V${f1(r2 - ry * 0.5)}" stroke="${col}" stroke-width="4.2" stroke-linecap="round"/>`;
  const g = `${bar}${ring(r1)}${ring(r2)}`;
  const [W, H] = orient === 'v' ? [T, L] : [L, T];
  const body = orient === 'v' ? g : `<g transform="translate(${f1(L)} 0) rotate(90)">${g}</g>`;
  return `<svg width="${f1(W)}" height="${f1(H)}" viewBox="0 0 ${f1(W)} ${f1(H)}" aria-hidden="true" class="w4-closedchain" focusable="false" style="display:block;overflow:visible">${body}</svg>`;
}
