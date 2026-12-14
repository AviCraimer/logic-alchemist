/**
 * Opus 8 finale: the ALKAHEST, the universal solvent (design/ways/WAYS-DESIGN.md §6). The red Philosopher's Stone is
 * saved for the end of the whole Great Work.
 *
 *  - alkahestSvg(size, o): the finale picture (200 grid): a sealed PHILOSOPHICAL EGG (an ovoid flask whose neck is
 *    fused shut: no wax, no cork, since the alkahest would dissolve them) on a bronze tripod, holding a clear, faintly
 *    luminous liquid with a prismatic sheen; motes rise through it; a ring of fine rays behind (`w8akrays`, turns
 *    slowly), the glow breathes (`w8akglow`). The Ouroboros stays as the frame (the circle of the work).
 *  - alkahestEmblemSvg(size, { dim }): the level-list emblem for Opus 8: the egg inside the Ouroboros (40 px).
 *  - alkahestVialMarkup(cx, cy, h, o): the small sealed vial used in the Opus 9 cut scene (tilt-able group).
 *  - ALKAHEST_COPY: the finale copy, the tally and the cut scene's captions.
 *
 * Deterministic, no ids, gradients, <text> or images; aria-hidden unless labelled.
 */
import { circle, f1, sparkle } from './svg';
import { SEAL_GOLD, SEAL_GOLD_D, SEAL_GOLD_HI } from './w4Retorts';

const aria = (label?: string) => (label ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"');

/** the solvent: almost colourless, with a cool luminous core and a prismatic edge */
export const ALKAHEST = { core: '#F4FBFF', body: '#CFEFF7', edge: '#8FD3E6', glass: '#DCE8F5', prism: ['#F4B9CB', '#F6E3A6', '#B5E8C8', '#A9CBF2', '#C9B5F2'] } as const;

/** egg outline points (wider at the bottom), clockwise from the top; k scales it (k < 1: the liquid inside the wall) */
function eggPts(cx: number, cy: number, rx: number, ry: number, k = 1): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < 48; i++) {
    const t = (i / 48) * Math.PI * 2;
    const ct = Math.cos(t);
    out.push([cx + rx * k * Math.sin(t) * (1 - 0.14 * ct), cy - ry * k * ct]);
  }
  return out;
}
const P = (q: [number, number][]) => q.map(([x, y]) => `${f1(x)},${f1(y)}`).join(' ');
/** keep the part of a polygon at or below y = level */
function below(p: [number, number][], level: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i]!;
    const b = p[(i + 1) % p.length]!;
    if (a[1] >= level) out.push(a);
    if (a[1] >= level !== b[1] >= level) {
      const t = (level - a[1]) / (b[1] - a[1]);
      out.push([a[0] + (b[0] - a[0]) * t, level]);
    }
  }
  return out;
}

// ---------------------------------------------------------------- the egg's top (four options; lead feedback 12 Dec)
export type EggTop = 'seal' | 'knot' | 'crown' | 'mount' | 'ouro' | 'loop';
export const EGG_TOPS: readonly EggTop[] = ['seal', 'knot', 'crown', 'mount', 'ouro', 'loop'];
/** the two tops the lead is choosing between (both with the seam line) */
export const EGG_TOP_CHOICES: readonly EggTop[] = ['knot', 'ouro'];
/** the egg is only shown on the bench tile and in between-Opus scenes: never below this size */
export const EGG_MIN_SIZE = 52;
/** the chosen top (see WAYS-DESIGN §9) */
export const EGG_TOP: EggTop = 'knot';
const BR = '#C29A6B';
const BR_D = '#6E4E2C';
const BR_HI = '#E8C99A';
function eggTop(cap: EggTop, cx: number, top: number, rx: number, ry: number, lod: boolean): string {
  const g = ALKAHEST.glass;
  const sw = Math.max(1.1, rx * 0.045);
  // the SEAM: a faint horizontal line on the egg's own glass near the top, where its cap would lift off
  // (a front arc across the body: the egg is round, so the seam curves gently downward)
  const sy = top + ry * 0.15;
  const shw = rx * 0.5;
  let o = `<path d="M${f1(cx - shw)} ${f1(sy)}Q${f1(cx)} ${f1(sy + ry * 0.07)} ${f1(cx + shw)} ${f1(sy)}" fill="none" stroke="#FFFFFF" stroke-width="${f1(Math.max(0.7, rx * 0.025))}" opacity=".5"/>`;
  o += `<path d="M${f1(cx - shw)} ${f1(sy + rx * 0.03)}Q${f1(cx)} ${f1(sy + ry * 0.07 + rx * 0.03)} ${f1(cx + shw)} ${f1(sy + rx * 0.03)}" fill="none" stroke="#5E7684" stroke-width="${f1(Math.max(0.5, rx * 0.015))}" opacity=".5"/>`;
  if (cap === 'seal') {
    // (a) a short neck sealed with a flattened glass disc stamped with ☿
    const nw = rx * 0.26;
    const nh = ry * 0.14;
    o += `<path d="M${f1(cx - nw)} ${f1(top + ry * 0.05)}V${f1(top - nh)}H${f1(cx + nw)}V${f1(top + ry * 0.05)}" fill="${g}" fill-opacity=".14" stroke="${g}" stroke-width="${f1(sw)}"/>`;
    const dr = rx * 0.42;
    const dy = top - nh - dr * 0.32;
    o += `<ellipse cx="${f1(cx)}" cy="${f1(dy)}" rx="${f1(dr)}" ry="${f1(dr * 0.34)}" fill="#BFD7E3" stroke="${g}" stroke-width="${f1(sw)}"/>`;
    o += `<ellipse cx="${f1(cx)}" cy="${f1(dy - dr * 0.08)}" rx="${f1(dr * 0.82)}" ry="${f1(dr * 0.24)}" fill="#DCEFF6"/>`;
    if (!lod) {
      const k = (dr * 0.55) / 40;
      o += `<g transform="translate(${f1(cx - 20 * k * 0.9)} ${f1(dy - 20 * k * 0.34)}) scale(${(k * 0.9).toFixed(3)} ${(k * 0.34).toFixed(3)})"><path d="${MERC}" fill="none" stroke="#6E8FA6" stroke-width="4" stroke-linecap="round"/></g>`;
    }
    return o;
  }
  if (cap === 'knot') {
    // (b) the ORIGINAL glassblower's knot: the neck drawn up and twisted once round itself, ending in a curl
    const nw = rx * 0.14;
    const h = ry * 0.32;
    const lw = rx * 0.32;
    const d = `M${f1(cx - nw)} ${f1(top + ry * 0.05)}V${f1(top - h * 0.35)}C${f1(cx - nw)} ${f1(top - h * 1.2)} ${f1(cx + lw * 1.4)} ${f1(top - h * 1.3)} ${f1(cx + lw)} ${f1(top - h * 0.5)}C${f1(cx + lw * 0.7)} ${f1(top - h * 0.1)} ${f1(cx - lw * 1.2)} ${f1(top - h * 0.4)} ${f1(cx - lw * 0.9)} ${f1(top - h * 1.0)}C${f1(cx - lw * 0.6)} ${f1(top - h * 1.5)} ${f1(cx + nw * 2)} ${f1(top - h * 1.4)} ${f1(cx + nw)} ${f1(top - h * 0.6)}V${f1(top + ry * 0.05)}`;
    o += `<path d="${d}" fill="none" stroke="${g}" stroke-width="${f1(sw * 1.8)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    o += `<path d="${d}" fill="none" stroke="#9FBFCD" stroke-width="${f1(sw * 0.6)}" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/>`;
    o += `<path d="M${f1(cx - lw * 0.8)} ${f1(top - h * 1.05)}Q${f1(cx - lw * 0.5)} ${f1(top - h * 1.35)} ${f1(cx)} ${f1(top - h * 1.3)}" fill="none" stroke="#FFFFFF" stroke-width="${f1(sw * 0.6)}" opacity=".7"/>`;
    return o;
  }
  if (cap === 'ouro') {
    // (e) a substantial loop of glass shaped as the Ouroboros: the neck rises into a serpent ring as big as the knot,
    // with a distinct head, open jaws clamped on the tapering tail, an outward eye, and segment ridges in the glass
    const rr = rx * 0.3;
    const w = rx * 0.17;
    const ccy = top - ry * 0.1 - rr - w * 0.4;
    o += `<path d="M${f1(cx - rx * 0.14)} ${f1(top + ry * 0.05)}V${f1(ccy + rr)}H${f1(cx + rx * 0.14)}V${f1(top + ry * 0.05)}" fill="${g}" fill-opacity=".18" stroke="${g}" stroke-width="${f1(sw)}"/>`;
    // a dark glass edge under the whole serpent, then the pale glass serpent, then the segment ridges
    o += serpentMarkup(cx, ccy, rr, w * 1.32, true, GLASS_EDGE);
    o += serpentMarkup(cx, ccy, rr, w, lod, GLASS_SERPENT);
    if (!lod) {
      for (let i = 0; i < 22; i++) {
        const t = i / 22;
        const ang = ((-58 + 22 + t * 300) * Math.PI) / 180;
        const ww = w * (1 - 0.75 * t) * 0.45;
        o += `<path d="M${f1(cx + (rr - ww) * Math.cos(ang - 0.05))} ${f1(ccy + (rr - ww) * Math.sin(ang - 0.05))}Q${f1(cx + rr * Math.cos(ang + 0.04))} ${f1(ccy + rr * Math.sin(ang + 0.04))} ${f1(cx + (rr + ww) * Math.cos(ang - 0.05))} ${f1(ccy + (rr + ww) * Math.sin(ang - 0.05))}" fill="none" stroke="#7E98A6" stroke-width="${f1(Math.max(0.5, w * 0.08))}" opacity=".75"/>`;
      }
      // a highlight along the upper-left of the glass ring
      o += `<path d="M${f1(cx - rr * 0.95)} ${f1(ccy - rr * 0.1)}A${f1(rr)} ${f1(rr)} 0 0 1 ${f1(cx - rr * 0.2)} ${f1(ccy - rr * 0.98)}" fill="none" stroke="#FFFFFF" stroke-width="${f1(w * 0.18)}" stroke-linecap="round" opacity=".75"/>`;
    }
    return o;
  }
  if (cap === 'loop') {
    // (b′) the simplified teardrop loop (superseded): thick glass tubing curling once over itself and sealed back into
    // the neck. A faint horizontal line just under the knot marks where the egg is opened (scored glass).
    const nw = rx * (lod ? 0.22 : 0.18);
    const nh = ry * 0.16;
    const y0 = top - nh;
    const u = rx;
    const tube = Math.max(lod ? 2.2 : 1.6, u * (lod ? 0.2 : 0.15));
    o += `<path d="M${f1(cx - nw)} ${f1(top + ry * 0.05)}V${f1(y0)}H${f1(cx + nw)}V${f1(top + ry * 0.05)}" fill="${g}" fill-opacity=".16" stroke="${g}" stroke-width="${f1(sw)}"/>`;
    // a teardrop loop: up and round to the right, over the top, down the left, crossing the stem and fused into
    // its right side (a glassblower's loop knot); one shape at every size, only the tube thickens when small
    const L = lod ? 0.95 : 1;
    const d = `M${f1(cx)} ${f1(y0 + tube * 0.3)}C${f1(cx + 0.04 * u)} ${f1(y0 - 0.14 * u * L)} ${f1(cx + 0.46 * u)} ${f1(y0 - 0.36 * u * L)} ${f1(cx + 0.32 * u)} ${f1(y0 - 0.68 * u * L)}C${f1(cx + 0.2 * u)} ${f1(y0 - 0.94 * u * L)} ${f1(cx - 0.2 * u)} ${f1(y0 - 0.94 * u * L)} ${f1(cx - 0.32 * u)} ${f1(y0 - 0.68 * u * L)}C${f1(cx - 0.46 * u)} ${f1(y0 - 0.36 * u * L)} ${f1(cx - 0.06 * u)} ${f1(y0 - 0.16 * u * L)} ${f1(cx + 0.16 * u)} ${f1(y0 - 0.08 * u * L)}`;
    // the glass tube: a dark edge, the glass body, a light core and a highlight (thick glass)
    o += `<path d="${d}" fill="none" stroke="#5E7684" stroke-width="${f1(tube + sw * 1.4)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    o += `<path d="${d}" fill="none" stroke="${g}" stroke-width="${f1(tube)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    o += `<path d="${d}" fill="none" stroke="#9FBFCD" stroke-width="${f1(tube * 0.42)}" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/>`;
    if (!lod) o += `<path d="${d}" fill="none" stroke="#FFFFFF" stroke-width="${f1(tube * 0.16)}" stroke-linecap="round" opacity=".8" transform="translate(${f1(-tube * 0.18)} ${f1(-tube * 0.18)})"/>`;
    // the fused end where the loop joins the stem
    o += circle(cx + 0.16 * u, y0 - 0.08 * u, tube * 0.58, g, ` stroke="#5E7684" stroke-width="${f1(sw * 0.7)}"`);
    // the opening line, just under the knot
    o += `<path d="M${f1(cx - nw * 1.5)} ${f1(y0 + nh * 0.45)}H${f1(cx + nw * 1.5)}" stroke="#FFFFFF" stroke-width="${f1(Math.max(0.6, rx * 0.02))}" opacity="${lod ? 0.6 : 0.65}" stroke-dasharray="${lod ? 'none' : `${f1(rx * 0.06)} ${f1(rx * 0.03)}`}"/>`;
    return o;
  }
  if (cap === 'crown') {
    // (c) a squat neck under a bronze crown cap with a faceted crystal finial
    const nw = rx * 0.3;
    const nh = ry * 0.1;
    o += `<path d="M${f1(cx - nw)} ${f1(top + ry * 0.05)}V${f1(top - nh)}H${f1(cx + nw)}V${f1(top + ry * 0.05)}" fill="${g}" fill-opacity=".14" stroke="${g}" stroke-width="${f1(sw)}"/>`;
    const cw = rx * 0.56;
    const ch = ry * 0.3;
    const by = top - nh * 0.4;
    // band and crown points
    o += `<path d="M${f1(cx - cw)} ${f1(by)}H${f1(cx + cw)}L${f1(cx + cw * 1.05)} ${f1(by - ch * 0.55)}L${f1(cx + cw * 0.62)} ${f1(by - ch * 0.35)}L${f1(cx + cw * 0.5)} ${f1(by - ch)}L${f1(cx + cw * 0.2)} ${f1(by - ch * 0.4)}L${f1(cx)} ${f1(by - ch * 1.05)}L${f1(cx - cw * 0.2)} ${f1(by - ch * 0.4)}L${f1(cx - cw * 0.5)} ${f1(by - ch)}L${f1(cx - cw * 0.62)} ${f1(by - ch * 0.35)}L${f1(cx - cw * 1.05)} ${f1(by - ch * 0.55)}Z" fill="${BR}" stroke="${BR_D}" stroke-width="${f1(Math.max(0.8, rx * 0.03))}" stroke-linejoin="round"/>`;
    o += `<rect x="${f1(cx - cw)}" y="${f1(by - ch * 0.3)}" width="${f1(cw * 2)}" height="${f1(ch * 0.3)}" fill="${BR_D}" opacity=".45"/>`;
    if (!lod) {
      o += `<path d="M${f1(cx - cw * 0.9)} ${f1(by - ch * 0.15)}H${f1(cx + cw * 0.9)}" stroke="${BR_HI}" stroke-width="${f1(rx * 0.025)}"/>`;
      for (const dx of [-0.6, -0.2, 0.2, 0.6]) o += circle(cx + dx * cw, by - ch * 0.15, rx * 0.025, BR_D);
    }
    // the crystal finial: a small cut gem on the centre point
    const fy = by - ch * 0.75;
    const fr = rx * 0.2;
    o += `<path d="M${f1(cx)} ${f1(fy - fr * 2)}L${f1(cx + fr)} ${f1(fy - fr * 0.9)}L${f1(cx)} ${f1(fy)}L${f1(cx - fr)} ${f1(fy - fr * 0.9)}Z" fill="#EEF8FC" stroke="#8FB7C8" stroke-width="${f1(Math.max(0.6, rx * 0.025))}" stroke-linejoin="round"/>`;
    o += `<path d="M${f1(cx)} ${f1(fy - fr * 2)}L${f1(cx - fr)} ${f1(fy - fr * 0.9)}H${f1(cx)}Z" fill="#FFFFFF"/>`;
    if (!lod) o += sparkle(cx + fr * 1.3, fy - fr * 1.9, fr * 0.6, '#FFFFFF', 0.9);
    return o;
  }
  // (d) mount front: the bronze cradle's top band closing over a short sealed neck, and the two front claws
  const nw = rx * 0.22;
  o += `<path d="M${f1(cx - nw)} ${f1(top + ry * 0.05)}V${f1(top - ry * 0.08)}H${f1(cx + nw)}V${f1(top + ry * 0.05)}" fill="${g}" fill-opacity=".14" stroke="${g}" stroke-width="${f1(sw)}"/>`;
  const bw = rx * 0.4;
  o += `<rect x="${f1(cx - bw)}" y="${f1(top - ry * 0.13)}" width="${f1(bw * 2)}" height="${f1(ry * 0.08)}" rx="${f1(ry * 0.03)}" fill="${BR}" stroke="${BR_D}" stroke-width="${f1(Math.max(0.8, rx * 0.03))}"/>`;
  o += circle(cx, top - ry * 0.18, rx * 0.08, BR, ` stroke="${BR_D}" stroke-width="${f1(Math.max(0.6, rx * 0.025))}"`);
  for (const sgn of [-1, 1]) o += `<path d="M${f1(cx + sgn * bw)} ${f1(top - ry * 0.09)}Q${f1(cx + sgn * rx * 1.05)} ${f1(top + ry * 0.35)} ${f1(cx + sgn * rx * 0.95)} ${f1(top + ry * 1.55)}" fill="none" stroke="${BR}" stroke-width="${f1(Math.max(1.4, rx * 0.06))}" stroke-linecap="round"/>`;
  return o;
}
/** (d) the back arcs of the cradle, drawn behind the glass */
function mountBack(cx: number, cy: number, rx: number, ry: number, lod: boolean): string {
  const top = cy - ry;
  let o = `<ellipse cx="${f1(cx)}" cy="${f1(cy + ry * 0.05)}" rx="${f1(rx * 1.08)}" ry="${f1(ry * 0.18)}" fill="none" stroke="${BR_D}" stroke-width="${f1(Math.max(1.2, rx * 0.05))}"/>`;
  if (!lod) o += `<path d="M${f1(cx)} ${f1(top - ry * 0.1)}V${f1(cy + ry * 0.95)}" stroke="${BR_D}" stroke-width="${f1(rx * 0.04)}" opacity=".7"/>`;
  return o;
}
const MERC = 'M13 5Q20 13 27 5M26 18A6 6 0 1 1 14 18A6 6 0 1 1 26 18M20 24V36M14 30H26';

/** the philosophical egg with its solvent: the egg body, a short neck fused to a round tip; lod drops prism and motes */
function eggMarkup(cx: number, cy: number, rx: number, ry: number, lod = false, cap: EggTop = EGG_TOP): string {
  const outer = eggPts(cx, cy, rx, ry);
  const top = cy - ry;
  let o = '';
  // the glow behind (stacked discs, no gradient)
  o += `<g class="w8akglow">${circle(cx, cy + ry * 0.15, rx * 1.55, ALKAHEST.body, ' opacity=".07"')}${circle(cx, cy + ry * 0.15, rx * 1.2, ALKAHEST.body, ' opacity=".09"')}</g>`;
  const back = cap === 'mount' ? mountBack(cx, cy, rx, ry, lod) : '';
  o += back;
  o += `<polygon points="${P(outer)}" fill="${ALKAHEST.glass}" fill-opacity=".1"/>`;
  // the solvent: filled to the shoulder, a luminous core, a meniscus
  const lv = cy - ry * 0.4;
  const liq = below(eggPts(cx, cy, rx, ry, 0.9), lv);
  o += `<polygon points="${P(liq)}" fill="${ALKAHEST.body}" opacity=".5"/>`;
  o += `<polygon points="${P(below(eggPts(cx, cy, rx, ry, 0.84), cy + ry * 0.25))}" fill="${ALKAHEST.edge}" opacity=".25"/>`;
  o += `<ellipse cx="${f1(cx)}" cy="${f1(cy + ry * 0.25)}" rx="${f1(rx * 0.46)}" ry="${f1(ry * 0.36)}" fill="${ALKAHEST.core}" opacity=".55"/>`;
  o += `<ellipse cx="${f1(cx)}" cy="${f1(cy + ry * 0.27)}" rx="${f1(rx * 0.2)}" ry="${f1(ry * 0.17)}" fill="#FFFFFF" opacity=".9"/>`;
  const surf = liq.filter((q) => Math.abs(q[1] - lv) < 0.01).map((q) => q[0]);
  if (surf.length >= 2) o += `<path d="M${f1(Math.min(...surf))} ${f1(lv)}Q${f1(cx)} ${f1(lv + ry * 0.07)} ${f1(Math.max(...surf))} ${f1(lv)}" fill="none" stroke="#FFFFFF" stroke-width="${f1(Math.max(1, rx * 0.035))}" opacity=".9"/>`;
  if (!lod) {
    ALKAHEST.prism.forEach((c, i) => {
      const k = 0.8 - i * 0.04;
      o += `<path d="M${f1(cx + rx * k * 0.55)} ${f1(cy - ry * 0.3)}Q${f1(cx + rx * k * 1.08)} ${f1(cy + ry * 0.25)} ${f1(cx + rx * k * 0.5)} ${f1(cy + ry * 0.78)}" fill="none" stroke="${c}" stroke-width="${f1(rx * 0.035)}" opacity=".75"/>`;
    });
    for (const [dx, dy, r] of [[-0.3, 0.05, 0.05], [0.18, -0.15, 0.04], [-0.05, 0.55, 0.035], [0.36, 0.4, 0.03], [-0.45, 0.42, 0.03]] as const)
      o += `<g class="w8akmote">${circle(cx + dx * rx, cy + dy * ry, r * rx * 1.3, '#FFFFFF', ' opacity=".85"')}</g>`;
  }
  // the glass wall, a highlight down the left, a light line at the foot, the fused tip catching light
  o += `<polygon points="${P(outer)}" fill="none" stroke="${ALKAHEST.glass}" stroke-width="${f1(Math.max(1.2, rx * 0.05))}" stroke-linejoin="round"/>`;
  o += eggTop(cap, cx, top, rx, ry, lod);
  return o;
}

// ---------------------------------------------------------------- the stand (the egg SITS in it)
/** a bronze ring round the lower egg on three legs: the back half of the ring and the legs go behind the egg */
function standBack(cx: number, cy: number, rx: number, ry: number, lod: boolean): string {
  const ryy = cy + ry * 0.6;
  const rr = rx * 0.92;
  const ground = cy + ry * 1.36;
  const w = Math.max(1.4, rx * (lod ? 0.12 : 0.09));
  let o = `<ellipse cx="${f1(cx)}" cy="${f1(ground)}" rx="${f1(rx * 1.05)}" ry="${f1(ry * 0.09)}" fill="#000000" opacity=".4"/>`;
  o += `<path d="M${f1(cx - rr * 0.85)} ${f1(ryy + ry * 0.05)}L${f1(cx - rr * 1.05)} ${f1(ground)}M${f1(cx + rr * 0.85)} ${f1(ryy + ry * 0.05)}L${f1(cx + rr * 1.05)} ${f1(ground)}" stroke="${SEAL_GOLD_D}" stroke-width="${f1(w)}" stroke-linecap="round"/>`;
  o += `<path d="M${f1(cx - rr)} ${f1(ryy)}A${f1(rr)} ${f1(ry * 0.16)} 0 0 1 ${f1(cx + rr)} ${f1(ryy)}" fill="none" stroke="${SEAL_GOLD_D}" stroke-width="${f1(w)}"/>`;
  return o;
}
function standFront(cx: number, cy: number, rx: number, ry: number, lod: boolean): string {
  const ryy = cy + ry * 0.6;
  const rr = rx * 0.92;
  const ground = cy + ry * 1.36;
  const w = Math.max(1.4, rx * (lod ? 0.12 : 0.09));
  // contact shadow on the glass under the ring, then the front of the ring and the front leg
  let o = `<path d="M${f1(cx - rr * 0.9)} ${f1(ryy + ry * 0.06)}A${f1(rr * 0.9)} ${f1(ry * 0.2)} 0 0 0 ${f1(cx + rr * 0.9)} ${f1(ryy + ry * 0.06)}" fill="none" stroke="#000000" stroke-width="${f1(w * 1.6)}" opacity=".3"/>`;
  o += `<path d="M${f1(cx)} ${f1(ryy + ry * 0.16)}L${f1(cx)} ${f1(ground + ry * 0.02)}" stroke="${SEAL_GOLD}" stroke-width="${f1(w)}" stroke-linecap="round"/>`;
  o += `<path d="M${f1(cx - rr)} ${f1(ryy)}A${f1(rr)} ${f1(ry * 0.16)} 0 0 0 ${f1(cx + rr)} ${f1(ryy)}" fill="none" stroke="${SEAL_GOLD}" stroke-width="${f1(w)}"/>`;
  if (!lod) o += `<path d="M${f1(cx - rr * 0.7)} ${f1(ryy + ry * 0.11)}A${f1(rr)} ${f1(ry * 0.16)} 0 0 0 ${f1(cx)} ${f1(ryy + ry * 0.16)}" fill="none" stroke="${SEAL_GOLD_HI}" stroke-width="${f1(w * 0.35)}" opacity=".9"/>`;
  return o;
}
/** the egg seated in its stand */
function seatedEgg(cx: number, cy: number, rx: number, ry: number, lod: boolean, cap: EggTop): string {
  return standBack(cx, cy, rx, ry, lod) + eggMarkup(cx, cy, rx, ry, lod, cap) + standFront(cx, cy, rx, ry, lod);
}

// ---------------------------------------------------------------- the Ouroboros (tail in its mouth, eye outward)
/**
 * The serpent eating its tail, ring of radius r round (cx, cy), body width w. The head (top right) faces
 * anticlockwise; the body runs clockwise behind it, all the way round, tapering, and its tail tip enters the open
 * jaws and disappears inside. Dragon-like head: snout, brow ridge over the eye, nostril, fang, back spines. The eye
 * is on the head's OUTER side (away from the centre).
 */
interface SerpentPal { body: string; dark: string; belly: string; eye: string; tooth: string }
const GREEN_SERPENT: SerpentPal = { body: '#6E8B3D', dark: '#3F5A22', belly: '#C9B45A', eye: '#F2C46D', tooth: '#F3EEDC' };
/** the glass serpent of the 'ouro' top: pale glass with a blue-grey edge and a bright eye */
const GLASS_SERPENT: SerpentPal = { body: '#CFE3EB', dark: '#4F6876', belly: '#FFFFFF', eye: '#1E3442', tooth: '#FFFFFF' };
const GLASS_EDGE: SerpentPal = { body: '#4F6876', dark: '#4F6876', belly: '#4F6876', eye: '#4F6876', tooth: '#4F6876' };
function serpentMarkup(cx: number, cy: number, r: number, w: number, lod = false, pal: SerpentPal = GREEN_SERPENT): string {
  const h = -58; // head angle (deg)
  const rad = (d: number) => (d * Math.PI) / 180;
  const P = (deg: number, rr = r): [number, number] => [cx + rr * Math.cos(rad(deg)), cy + rr * Math.sin(rad(deg))];
  const body = pal.body;
  const dark = pal.dark;
  const belly = pal.belly;
  const hl = w * 2.0;
  const degPer = (len: number) => (len / r) * (180 / Math.PI);
  // the body: from behind the head, clockwise round, to the tail tip inside the mouth
  const a0 = h + degPer(hl * 0.45);
  const a1 = h + 360 - degPer(hl * 0.05);
  const n = lod ? 32 : 64;
  let o = '';
  for (let i = 0; i < n; i++) {
    const t0 = i / n;
    const t1 = (i + 1) / n;
    const [x0, y0] = P(a0 + (a1 - a0) * t0);
    const [x1, y1] = P(a0 + (a1 - a0) * t1);
    o += `<path d="M${f1(x0)} ${f1(y0)}L${f1(x1)} ${f1(y1)}" stroke="${body}" stroke-width="${f1(w * (1 - 0.75 * t0))}" stroke-linecap="round"/>`;
  }
  if (!lod) {
    for (let i = 2; i < n - 3; i += 3) {
      const t = i / n;
      const ww = w * (1 - 0.75 * t);
      const ang = a0 + (a1 - a0) * t;
      const [x, y] = P(ang, r - ww * 0.18);
      o += circle(x, y, ww * 0.15, belly, ' opacity=".9"');
      // dorsal spines on the outer edge
      if (i % 6 === 2) {
        const [bx, by] = P(ang - 1.2, r + ww * 0.45);
        const [tx, ty] = P(ang + 1.5, r + ww * 0.85);
        const [ex, ey] = P(ang + 3, r + ww * 0.45);
        o += `<path d="M${f1(bx)} ${f1(by)}L${f1(tx)} ${f1(ty)}L${f1(ex)} ${f1(ey)}Z" fill="${dark}"/>`;
      }
    }
  }
  // the head: local frame at the head centre H, t = heading (anticlockwise), nv = outward normal
  const [Hx, Hy] = P(h);
  const th = rad(h);
  const t: [number, number] = [Math.sin(th), -Math.cos(th)];
  const nv: [number, number] = [Math.cos(th), Math.sin(th)];
  const V = (a: number, b: number) => `${f1(Hx + a * t[0] + b * nv[0])} ${f1(Hy + a * t[1] + b * nv[1])}`;
  const hw = w * 0.85;
  const gap = w * 0.16;
  // upper jaw (outer side, b > 0) with the skull, and lower jaw (inner side), open round the tail at b ≈ 0
  const upper = `M${V(-hl * 0.55, hw * 0.55)}Q${V(-hl * 0.1, hw * 1.15)} ${V(hl * 0.3, hw * 0.95)}Q${V(hl * 0.62, hw * 0.75)} ${V(hl * 0.72, hw * 0.3)}L${V(hl * 0.66, gap)}L${V(hl * 0.1, gap * 0.8)}L${V(-hl * 0.1, 0)}L${V(-hl * 0.55, -hw * 0.3)}Z`;
  const lower = `M${V(-hl * 0.1, 0)}L${V(hl * 0.12, -gap * 0.8)}L${V(hl * 0.58, -gap)}L${V(hl * 0.56, -hw * 0.42)}Q${V(hl * 0.2, -hw * 0.8)} ${V(-hl * 0.3, -hw * 0.6)}L${V(-hl * 0.55, -hw * 0.3)}Z`;
  o += `<path d="${lower}" fill="${body}" stroke="${dark}" stroke-width="${f1(Math.max(0.8, w * 0.1))}" stroke-linejoin="round"/>`;
  o += `<path d="${upper}" fill="${body}" stroke="${dark}" stroke-width="${f1(Math.max(0.8, w * 0.1))}" stroke-linejoin="round"/>`;
  if (!lod) {
    // fang and teeth biting the tail, the nostril, the brow ridge, and a frill of spines behind the head
    o += `<path d="M${V(hl * 0.6, gap)}L${V(hl * 0.55, -gap * 0.4)}L${V(hl * 0.5, gap)}Z" fill="${pal.tooth}"/>`;
    o += `<path d="M${V(hl * 0.36, gap * 0.9)}L${V(hl * 0.33, gap * 0.1)}L${V(hl * 0.3, gap * 0.9)}ZM${V(hl * 0.4, -gap)}L${V(hl * 0.37, -gap * 0.2)}L${V(hl * 0.34, -gap)}Z" fill="${pal.tooth}"/>`;
    o += circle(...(V(hl * 0.6, hw * 0.55).split(' ').map(Number) as [number, number]), w * 0.06, dark);
    o += `<path d="M${V(-hl * 0.14, hw * 0.72)}Q${V(hl * 0.05, hw * 1.12)} ${V(hl * 0.24, hw * 0.8)}" fill="none" stroke="${dark}" stroke-width="${f1(w * 0.14)}" stroke-linecap="round"/>`;
    for (const k of [0, 1, 2]) o += `<path d="M${V(-hl * (0.3 + k * 0.14), hw * (0.72 - k * 0.12))}L${V(-hl * (0.42 + k * 0.14), hw * (1.25 - k * 0.12))}L${V(-hl * (0.44 + k * 0.14), hw * (0.62 - k * 0.12))}Z" fill="${dark}"/>`;
  }
  // the eye: on the OUTER side of the head, with a slit pupil
  const [ex, ey] = V(hl * 0.08, hw * 0.55).split(' ').map(Number) as [number, number];
  o += circle(ex, ey, Math.max(0.9, w * 0.17), pal.eye, ` stroke="${dark}" stroke-width="${f1(Math.max(0.5, w * 0.05))}"`);
  if (!lod) o += `<path d="M${V(hl * 0.08, hw * 0.55 + w * 0.12)}L${V(hl * 0.08, hw * 0.55 - w * 0.12)}" stroke="#1A1426" stroke-width="${f1(w * 0.06)}" stroke-linecap="round"/>`;
  return o;
}

export function alkahestSvg(size = 320, o: { label?: string; top?: EggTop } = {}): string {
  let s = '';
  s += `<g class="w8akrays">`;
  for (let i = 0; i < 36; i++) {
    const a = (Math.PI * 2 * i) / 36;
    const long = i % 3 === 0;
    s += `<path d="M${f1(100 + 60 * Math.cos(a))} ${f1(100 + 60 * Math.sin(a))}L${f1(100 + (long ? 98 : 86) * Math.cos(a))} ${f1(100 + (long ? 98 : 86) * Math.sin(a))}" stroke="${i % 2 ? ALKAHEST.edge : '#FFFFFF'}" stroke-width="${long ? 1.6 : 1}" opacity="${long ? 0.5 : 0.3}" stroke-linecap="round"/>`;
  }
  s += `</g>`;
  s += `<g class="w8serpent">${serpentMarkup(100, 100, 66, 12)}</g>`;
  s += circle(100, 100, 55, '#10141F', ` stroke="${SEAL_GOLD_D}" stroke-width="1.5"`);
  // the egg, seated in its bronze ring stand
  s += seatedEgg(100, 108, 31, 34, false, o.top ?? EGG_TOP);
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 200 200" ${aria(o.label)} focusable="false" class="w8akart" style="display:block;overflow:visible">${s}</svg>`;
}

/** the egg alone, seated in its stand, large (close-ups, scenes): 100 × 140 grid */
export function alkahestEggSvg(height = 360, o: { top?: EggTop; label?: string } = {}): string {
  return `<svg width="${f1((height * 100) / 140)}" height="${f1(height)}" viewBox="0 0 100 140" ${aria(o.label)} focusable="false" style="display:block;overflow:visible">${seatedEgg(50, 82, 33, 37, false, o.top ?? EGG_TOP)}</svg>`;
}

/**
 * The Opus 8 "Via Sicca" emblem: the sealed egg of the Alkahest inside a ring of DRY EARTH (ochre clay, cracked
 * with the dry crack), the finale's Ouroboros reserved for the big picture. `ring: 'serpent'` gives the serpent ring.
 */
export function alkahestEmblemSvg(size = 40, o: { label?: string; dim?: boolean; ring?: 'dry' | 'serpent' } = {}): string {
  const lod = size < 48;
  let s = '';
  if ((o.ring ?? 'dry') === 'serpent') s += serpentMarkup(50, 50, 40, lod ? 9 : 7, lod);
  else {
    s += circle(50, 50, 45, '#6B4A2C', ' stroke="#D9A05B" stroke-width="3"');
    // cracks across the clay ring (the dry crack, repeated round)
    for (let i = 0; i < 8; i++) {
      const a0 = (i / 8) * Math.PI * 2 + 0.2;
      const P = (r: number, da: number) => `${f1(50 + r * Math.cos(a0 + da))} ${f1(50 + r * Math.sin(a0 + da))}`;
      s += `<path d="M${P(44, 0)}L${P(40, 0.08)}L${P(37.5, -0.03)}L${P(34, 0.06)}" fill="none" stroke="#F3D3A0" stroke-width="${lod ? 3 : 2}" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>`;
    }
  }
  s += circle(50, 50, 32, '#10141F', ' stroke="#3A2A1A" stroke-width="1.5"');
  s += seatedEgg(50, 50, 12, 14, true, EGG_TOP);
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 100 100" ${aria(o.label)} focusable="false" style="display:block;overflow:visible${o.dim ? ';opacity:.45;filter:grayscale(.6)' : ''}">${s}</svg>`;
}

// ---------------------------------------------------------------- the Alkahest on the bench (predicate logic)
/**
 * The bench tile (52 px, beside the Hermetic Seal tile): the sealed egg on its bronze tripod, glowing faintly.
 * Distinct at a glance from the Hermetic Seal's squat jar with red wax: tall, clear, luminous, no wax.
 */
export function alkahestTileSvg(size = 52, o: { disabled?: boolean; label?: string; top?: EggTop } = {}): string {
  // the egg fills the tile: knot top near the upper edge, ground shadow near the lower edge
  const s = seatedEgg(50, 57, 29, 32, size < 48, o.top ?? EGG_TOP);
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 100 100" ${aria(o.label)} focusable="false" style="display:block;overflow:visible${o.disabled ? ';filter:grayscale(1);opacity:.5' : ''}">${s}</svg>`;
}

/**
 * The mark on the seal the Alkahest opens (in place of the Hermetic Seal's red wax): a clear glass roundel with a
 * prismatic rim and the tiny egg inside. The seal itself is clear glass with an alkahest sheen (CSS `.wyakseal`).
 */
export function alkahestSealMarkSvg(size = 40, o: { label?: string } = {}): string {
  let s = circle(50, 50, 44, '#1B2430', ` stroke="${ALKAHEST.glass}" stroke-width="4"`);
  ALKAHEST.prism.forEach((c, i) => {
    s += `<path d="M${f1(50 + 39 * Math.cos(-2.4 + i * 0.35))} ${f1(50 + 39 * Math.sin(-2.4 + i * 0.35))}A39 39 0 0 1 ${f1(50 + 39 * Math.cos(-2.1 + i * 0.35))} ${f1(50 + 39 * Math.sin(-2.1 + i * 0.35))}" fill="none" stroke="${c}" stroke-width="3.4"/>`;
  });
  s += eggMarkup(50, 58, 15, 18, true);
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 100 100" ${aria(o.label)} focusable="false" style="display:block;overflow:visible">${s}</svg>`;
}

/** a small sealed vial of the alkahest, standing at (cx, base y), h tall; class names for the cut scene */
export function alkahestVialMarkup(cx: number, by: number, h: number): string {
  const rx = h * 0.24;
  const ry = h * 0.3;
  return `<g class="akvial">${eggMarkup(cx, by - ry, rx, ry, h < 60)}</g>`;
}

export const ALKAHEST_COPY = {
  kicker: 'Opus 8 · The Scorching Way · the end of the dry way',
  title: 'The Alkahest',
  motto: 'The universal solvent: it dissolves every stone, and no vessel but the sealed egg can hold it.',
  body: 'Sixteen signs read. Every Sealed Door open. By the dry way and the wet, you have made the one thing that takes every stone apart. Keep it sealed: the next work begins with it.',
  tally: (signs: number, under: number, wet: number) => [`${signs}/16 signs`, `${under} under par`, `${wet} by the wet way`],
  next: 'Back to the hall',
  opusTitle: 'The Scorching Way',
  level89: 'Alkahest the Universal Solvent',
  // the bench tile (predicate logic)
  tile: 'Alkahest',
  tileAria: 'Alkahest: create a seal around a white stone, a stone with no name',
  spotTitle: 'The Alkahest is on your bench',
  spotBody: 'Tap it to create a seal around a white stone: a stone with no name. Whatever you prove about it inside, you prove about every stone.',
  sealLabel: 'Alkahest seal: a white stone',
  // the Opus 9 cut scene
  scene: {
    skip: 'Skip',
    captions: [
      'Ruby, emerald, gold, pyrite, selenite: every stone you have tested.',
      'One drop of the Alkahest.',
      'Every stone gives way. What was red, green, gold is one pool.',
      'And out of it: a stone with no name. Not ruby, not gold. Any stone at all.',
      'Whatever you prove about the white stone, you prove about every stone.',
    ],
    done: 'Begin Opus 9',
  },
} as const;
