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
import { ouroborosMarkup } from './w8Stone';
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
export type EggTop = 'seal' | 'knot' | 'crown' | 'mount';
export const EGG_TOPS: readonly EggTop[] = ['seal', 'knot', 'crown', 'mount'];
/** the chosen top (see WAYS-DESIGN §9) */
export const EGG_TOP: EggTop = 'crown';
const BR = '#C29A6B';
const BR_D = '#6E4E2C';
const BR_HI = '#E8C99A';
function eggTop(cap: EggTop, cx: number, top: number, rx: number, ry: number, lod: boolean): string {
  const g = ALKAHEST.glass;
  const sw = Math.max(1.1, rx * 0.045);
  let o = '';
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
    // (b) the neck drawn into a glassblower's loop and sealed into the shoulder
    const nw = rx * 0.14;
    const h = ry * 0.32;
    const lw = rx * 0.32;
    o += `<path d="M${f1(cx - nw)} ${f1(top + ry * 0.05)}V${f1(top - h * 0.35)}C${f1(cx - nw)} ${f1(top - h * 1.2)} ${f1(cx + lw * 1.4)} ${f1(top - h * 1.3)} ${f1(cx + lw)} ${f1(top - h * 0.5)}C${f1(cx + lw * 0.7)} ${f1(top - h * 0.1)} ${f1(cx - lw * 1.2)} ${f1(top - h * 0.4)} ${f1(cx - lw * 0.9)} ${f1(top - h * 1.0)}C${f1(cx - lw * 0.6)} ${f1(top - h * 1.5)} ${f1(cx + nw * 2)} ${f1(top - h * 1.4)} ${f1(cx + nw)} ${f1(top - h * 0.6)}V${f1(top + ry * 0.05)}" fill="none" stroke="${g}" stroke-width="${f1(sw * 1.6)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    o += `<path d="M${f1(cx - lw * 0.8)} ${f1(top - h * 1.05)}Q${f1(cx - lw * 0.5)} ${f1(top - h * 1.35)} ${f1(cx)} ${f1(top - h * 1.3)}" fill="none" stroke="#FFFFFF" stroke-width="${f1(sw * 0.6)}" opacity=".7"/>`;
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

export function alkahestSvg(size = 320, o: { label?: string; top?: EggTop } = {}): string {
  let s = '';
  s += `<g class="w8akrays">`;
  for (let i = 0; i < 36; i++) {
    const a = (Math.PI * 2 * i) / 36;
    const long = i % 3 === 0;
    s += `<path d="M${f1(100 + 60 * Math.cos(a))} ${f1(100 + 60 * Math.sin(a))}L${f1(100 + (long ? 98 : 86) * Math.cos(a))} ${f1(100 + (long ? 98 : 86) * Math.sin(a))}" stroke="${i % 2 ? ALKAHEST.edge : '#FFFFFF'}" stroke-width="${long ? 1.6 : 1}" opacity="${long ? 0.5 : 0.3}" stroke-linecap="round"/>`;
  }
  s += `</g>`;
  s += `<g class="w8serpent">${ouroborosMarkup(100, 100, 66, { w: 12 })}</g>`;
  s += circle(100, 100, 55, '#10141F', ` stroke="${SEAL_GOLD_D}" stroke-width="1.5"`);
  // the tripod
  s += `<path d="M84 149L78 160M116 149L122 160M100 150V160M80 147H120" stroke="${SEAL_GOLD}" stroke-width="2.6" stroke-linecap="round"/>`;
  s += `<path d="M86 146Q100 152 114 146" fill="none" stroke="${SEAL_GOLD_HI}" stroke-width="1.4"/>`;
  s += eggMarkup(100, 116, 27, 30, false, o.top ?? EGG_TOP);
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 200 200" ${aria(o.label)} focusable="false" class="w8akart" style="display:block;overflow:visible">${s}</svg>`;
}

/**
 * The Opus 8 "Via Sicca" emblem: the sealed egg of the Alkahest inside a ring of DRY EARTH (ochre clay, cracked
 * with the dry crack), the finale's Ouroboros reserved for the big picture. `ring: 'serpent'` gives the serpent ring.
 */
export function alkahestEmblemSvg(size = 40, o: { label?: string; dim?: boolean; ring?: 'dry' | 'serpent' } = {}): string {
  const lod = size < 48;
  let s = '';
  if ((o.ring ?? 'dry') === 'serpent') s += ouroborosMarkup(50, 50, 40, { w: lod ? 9 : 7, lod });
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
  s += eggMarkup(50, 56, 13, 17, true);
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 100 100" ${aria(o.label)} focusable="false" style="display:block;overflow:visible${o.dim ? ';opacity:.45;filter:grayscale(.6)' : ''}">${s}</svg>`;
}

// ---------------------------------------------------------------- the Alkahest on the bench (predicate logic)
/**
 * The bench tile (52 px, beside the Hermetic Seal tile): the sealed egg on its bronze tripod, glowing faintly.
 * Distinct at a glance from the Hermetic Seal's squat jar with red wax: tall, clear, luminous, no wax.
 */
export function alkahestTileSvg(size = 52, o: { disabled?: boolean; label?: string; top?: EggTop } = {}): string {
  let s = `<ellipse cx="50" cy="91" rx="26" ry="5" fill="#3B3342"/>`;
  s += `<path d="M36 82L30 92M64 82L70 92M50 84V92M32 80H68" stroke="#C9A04A" stroke-width="3.4" stroke-linecap="round"/>`;
  s += eggMarkup(50, 58, 21, 24, size < 48, o.top ?? EGG_TOP);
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
  kicker: 'Opus 8 · Via Sicca · the end of the dry way',
  title: 'The Alkahest',
  motto: 'The universal solvent: it dissolves every stone, and no vessel but the sealed egg can hold it.',
  body: 'Sixteen signs read. Every Sealed Door open. By the dry way and the wet, you have made the one thing that takes every stone apart. Keep it sealed: the next work begins with it.',
  tally: (signs: number, under: number, wet: number) => [`${signs}/16 signs`, `${under} under par`, `${wet} by the wet way`],
  next: 'Back to the hall',
  opusTitle: 'Via Sicca',
  level89: 'Alkahest the Universal Solvent',
  // the bench tile (predicate logic)
  tile: 'Alkahest',
  tileAria: 'Alkahest: open a seal around a white stone, a stone with no name',
  spotTitle: 'The Alkahest is on your bench',
  spotBody: 'Tap it to open a seal around a white stone: a stone with no name. Whatever you prove about it inside, you prove about every stone.',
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
