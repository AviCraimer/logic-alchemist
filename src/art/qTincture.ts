/**
 * PROTOTYPE (not wired): predicate logic after Opus 8 (design/quantifiers/QUANTIFIERS-DESIGN.md).
 *
 * A bound VARIABLE is a TINCTURE BOTTLE. The bottle's SHAPE names the variable (x, y, z, …); its LIQUID names
 * the quantifier that binds it:
 *   ∀  the WHITE tincture: a pearl-white liquid filling the bottle to the neck ("all of it");
 *   ∃  the ROSE tincture: a rose liquid filling only the lower part ("some of it"). Rose, never wax red;
 *   free / arbitrary: clear glass, empty, with a dashed outline: the nameless stone of ∀I and the witness of ∃E.
 * Two redundant cues (colour AND fill level), so the pair reads in greyscale and for red–green colour blindness.
 *
 * A bottle never stands alone: it takes the STONE's place in a fact (bottleFact) or a relation (bottleRelation),
 * tied to the property tag by the same cord. A quantifier's scope is a JAR (quantJarParts): straight-sided
 * apothecary glass, tinged with the tincture, white (∀) or rose (∃) rim, the binding bottle on the lid.
 *
 *  - VARIABLES / VAR_SHAPE: x diamond, y round, z tall, w cone, v hexagon.
 *  - bottleMarkup(shape, kind, x, y, w, h, o) → { markup, neck }: a bottle fitted in a box; neck = where a cord ties.
 *  - bottleSvg(shape, kind, size, o).
 *  - bottleFact(slot, family, value, x, y, w, h): fact() with the stone replaced by a bottle (same geometry).
 *  - bottleRelation(a, b, x, y, w, h): relation() where either side may be a bottle or a stone.
 *  - QUANT_GLYPH, quantBadge(q, cx, cy, r): the ∀ / ∃ badge on a jar's shoulder.
 *  - TINCTURE: the colours. Deterministic; no ids, gradients, <text> or images (species() of Quicksilver aside).
 */
import { type Pt, THEME, blob, circle, f1, pts } from './svg';
import { species, tag } from './materials';

export type Quant = 'all' | 'ex';
export type BottleKind = Quant | 'free';
export type BottleShape = 'diamond' | 'round' | 'tall' | 'cone' | 'hex';
export const BOTTLE_SHAPES: readonly BottleShape[] = ['diamond', 'round', 'tall', 'cone', 'hex'];
export const VAR_SHAPE: Record<string, BottleShape> = { x: 'diamond', y: 'round', z: 'tall', w: 'cone', v: 'hex' };
export const VARIABLES = Object.keys(VAR_SHAPE);

export const TINCTURE = {
  white: '#F4F6FB',
  whiteEdge: '#AEB8CC',
  whiteGlass: '#E8EEF8',
  rose: '#EE86B4',
  roseEdge: '#A8457A',
  roseGlass: '#F4A9C9',
  cork: '#9A6E44',
  corkD: '#5E4126',
} as const;

// ---------------------------------------------------------------- bottle outlines (100 grid, polygons)
const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n: number): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)] as Pt;
  });

/**
 * The body outline (without neck), clockwise from the left shoulder, and the y where the neck meets it.
 * Every body is POLYHEDRAL (straight facets), each with its own silhouette:
 *   x diamond (an octahedron on its point) · y globe (a ten-sided cut sphere) · z tall prism (hexagonal) ·
 *   w pyramid (a cone cut flat) · v squat hexagon.
 */
function body(shape: BottleShape): { p: Pt[]; top: number } {
  switch (shape) {
    case 'diamond':
      return { p: [[44, 36], [56, 36], [86, 64], [50, 97], [14, 64]], top: 36 };
    case 'round': {
      const ring = arc(50, 67, 30, 30, -66, 246, 12);
      return { p: [[44, 38], [56, 38], ...ring.slice(1, -1)], top: 38 };
    }
    case 'tall':
      return { p: [[44, 32], [56, 32], [66, 40], [66, 90], [60, 97], [40, 97], [34, 90], [34, 40]], top: 32 };
    case 'cone':
      return { p: [[44, 36], [56, 36], [87, 91], [83, 97], [17, 97], [13, 91]], top: 36 };
    case 'hex':
      return { p: [[44, 46], [56, 46], [85, 57], [85, 85], [56, 97], [44, 97], [15, 85], [15, 57]], top: 46 };
  }
}

/** clip a polygon to y ≥ level (Sutherland–Hodgman, one edge) */
function below(p: Pt[], level: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i]!;
    const b = p[(i + 1) % p.length]!;
    const ain = a[1] >= level;
    const bin = b[1] >= level;
    if (ain) out.push(a);
    if (ain !== bin) {
      const t = (level - a[1]) / (b[1] - a[1]);
      out.push([a[0] + (b[0] - a[0]) * t, level]);
    }
  }
  return out;
}
/** shrink a polygon toward its centroid (the liquid sits inside the glass wall) */
function inset(p: Pt[], k: number): Pt[] {
  const cx = p.reduce((s, q) => s + q[0], 0) / p.length;
  const cy = p.reduce((s, q) => s + q[1], 0) / p.length;
  return p.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k] as Pt);
}

export interface BottleOpts {
  /** glass outline: light on the dark sheet (default), ink on parchment cards */
  glass?: string;
  /** force the small, deliberately simplified drawing (default: automatic below a 40 px box) */
  small?: boolean;
}

const BRONZE = '#C29A6B';
const BRONZE_HI = '#E8C99A';
const BRONZE_D = '#6E4E2C';
const CRYSTAL = '#EEEAF8';
const CRYSTAL_D = '#8E82B4';
const CRYSTAL_HI = '#FFFFFF';

/** the tincture's liquid, from its lit surface down to its deep bottom */
const LIQUID: Record<Quant, readonly string[]> = {
  all: ['#FFFFFF', '#F1F4FA', '#DCE3EF', '#C3CDE0'],
  ex: ['#FBC6DE', '#F29AC2', '#E579AA', '#C4548C'],
};

/**
 * Each shape's cut-crystal stopper, on the neck top (centre 50, neck top nt). Distinct per variable:
 * diamond an octahedron, globe a faceted ball, prism an obelisk, pyramid a flame, hexagon a flat crown.
 */
function stopper(shape: BottleShape, nt: number, small: boolean, T: (p: Pt) => Pt, s: number): string {
  const P = (q: Pt[]) => pts(q.map(T));
  const y = nt - 3;
  let outline: Pt[];
  let facets: [Pt, Pt][] = [];
  let lit: Pt[] = [];
  switch (shape) {
    case 'diamond':
      outline = [[50, y - 17], [60, y - 8.5], [50, y], [40, y - 8.5]];
      facets = [[[40, y - 8.5], [60, y - 8.5]], [[50, y - 17], [50, y]]];
      lit = [[50, y - 17], [40, y - 8.5], [50, y - 8.5]];
      break;
    case 'round': {
      outline = arc(50, y - 8, 8.5, 8.5, 0, 360, 10).slice(0, 10);
      const inner = arc(50, y - 8, 4.2, 4.2, 18, 378, 5).slice(0, 5);
      facets = inner.map((q, i) => [q, inner[(i + 1) % 5]!] as [Pt, Pt]);
      lit = [outline[5]!, outline[6]!, outline[7]!, [50, y - 8]];
      break;
    }
    case 'tall':
      outline = [[50, y - 22], [55, y - 14], [55, y], [45, y], [45, y - 14]];
      facets = [[[45, y - 14], [55, y - 14]], [[50, y - 22], [50, y]]];
      lit = [[50, y - 22], [45, y - 14], [45, y], [50, y]];
      break;
    case 'cone':
      // a flame / teardrop, cut in facets
      outline = [[50, y - 21], [57, y - 9], [56, y - 3], [50, y], [44, y - 3], [43, y - 9]];
      facets = [[[50, y - 21], [50, y]], [[43, y - 9], [57, y - 9]]];
      lit = [[50, y - 21], [43, y - 9], [50, y - 9]];
      break;
    case 'hex':
      outline = [[40, y - 7], [44, y - 13], [56, y - 13], [60, y - 7], [56, y - 1], [44, y - 1]];
      facets = [[[40, y - 7], [60, y - 7]], [[44, y - 13], [47, y - 7]], [[56, y - 13], [53, y - 7]]];
      lit = [[40, y - 7], [44, y - 13], [50, y - 13], [50, y - 7]];
      break;
  }
  if (small) return `<polygon points="${P(outline)}" fill="${CRYSTAL}" stroke="${CRYSTAL_D}" stroke-width="${f1(Math.max(0.7, 2 * s))}" stroke-linejoin="round"/>`;
  let o = `<polygon points="${P(outline)}" fill="${CRYSTAL}" stroke="${CRYSTAL_D}" stroke-width="${f1(Math.max(0.6, 1.2 * s))}" stroke-linejoin="round"/>`;
  o += `<polygon points="${P(lit)}" fill="${CRYSTAL_HI}" opacity=".85"/>`;
  o += facets.map(([a, b]) => `<path d="M${f1(T(a)[0])} ${f1(T(a)[1])}L${f1(T(b)[0])} ${f1(T(b)[1])}" stroke="${CRYSTAL_D}" stroke-width="${f1(0.9 * s)}" opacity=".7"/>`).join('');
  // a tiny prismatic fire on the stopper: a rose and a sky fleck
  const c = T([outline[1]![0] - 1.5, outline[1]![1] + 1]);
  o += circle(c[0], c[1], 1.1 * s, '#F4B9CB', ' opacity=".9"') + circle(c[0] - 2.6 * s, c[1] + 2 * s, 0.9 * s, '#A9CBF2', ' opacity=".9"');
  return o;
}

/**
 * A cut-crystal potion bottle fitted into the box (x, y, w, h), standing on its bottom edge. Returns the markup
 * (the stopper in its own `qstopper` group, for the ∀E pop) and the neck point (where a cord ties on).
 *
 * Full (box ≥ 40 px): faceted glass lit from the upper left (facet shading, a table, specular edges), thick glass at
 * the base, a liquid in four bands (lit surface to deep bottom) with a meniscus, an inner glow and a refracted
 * highlight, a bronze collar with two filigree scrolls, a bronze lip, and the shape's own crystal stopper.
 * Small (< 40 px): drawn for its size, not reduced: a heavy outline that keeps the silhouette, the liquid in two
 * bands, one specular stroke, a bronze band and the stopper's silhouette.
 */
export function bottleMarkup(shape: BottleShape, kind: BottleKind, x: number, y: number, w: number, h: number, o: BottleOpts = {}): { markup: string; neck: Pt } {
  const s = Math.min(w, h) / 100;
  const ox = x + (w - 100 * s) / 2;
  const oy = y + (h - 100 * s);
  const T = ([px, py]: Pt): Pt => [ox + px * s, oy + py * s];
  const P = (q: Pt[]) => pts(q.map(T));
  const small = o.small ?? 100 * s < 40;
  const glass = o.glass ?? THEME.GLASS;
  const b = body(shape);
  const nl = 44;
  const nr = 56;
  const nt = 22;
  const outline: Pt[] = [[nl, b.top], [nl, nt], [nr, nt], [nr, b.top], ...b.p.slice(2)];
  const ys = b.p.map((q) => q[1]);
  const lo = Math.max(...ys);
  const cxB = b.p.reduce((a, q) => a + q[0], 0) / b.p.length;
  const cyB = b.p.reduce((a, q) => a + q[1], 0) / b.p.length;
  const tint = kind === 'all' ? '#E8EEF8' : kind === 'ex' ? '#F4A9C9' : glass;
  const L = kind === 'free' ? null : LIQUID[kind];
  const level = kind === 'all' ? b.top + 5 : b.top + (lo - b.top) * 0.48;
  const inner = inset(b.p, small ? 0.84 : 0.87);
  let m = '';

  if (small) {
    m += `<polygon points="${P(outline)}" fill="${tint}" fill-opacity="${kind === 'free' ? 0.08 : 0.22}"/>`;
    if (L) {
      m += `<polygon points="${P(below(inner, level))}" fill="${L[1]}"/>`;
      m += `<polygon points="${P(below(inner, level + (lo - level) * 0.55))}" fill="${L[3]}" opacity=".7"/>`;
    }
    m += `<polygon points="${P(outline)}" fill="none" stroke="${glass}" stroke-width="${f1(Math.max(1.1, 5 * s))}" stroke-linejoin="round"${kind === 'free' ? ` stroke-dasharray="${f1(9 * s)} ${f1(6 * s)}"` : ''}/>`;
    const g0 = T([cxB - 16, cyB - 10]);
    const g1 = T([cxB - 19, cyB + 6]);
    m += `<path d="M${f1(g0[0])} ${f1(g0[1])}L${f1(g1[0])} ${f1(g1[1])}" stroke="#FFFFFF" stroke-width="${f1(Math.max(0.9, 4 * s))}" stroke-linecap="round" opacity=".75"/>`;
    const c0 = T([nl - 3, b.top - 6]);
    m += `<rect x="${f1(c0[0])}" y="${f1(c0[1])}" width="${f1(18 * s)}" height="${f1(6 * s)}" rx="${f1(2 * s)}" fill="${BRONZE}"/>`;
    m += `<g class="qstopper">${stopper(shape, nt, true, T, s)}</g>`;
    return { markup: m, neck: T([nr, b.top - 3]) };
  }

  // back glass
  m += `<polygon points="${P(outline)}" fill="${tint}" fill-opacity="${kind === 'free' ? 0.06 : 0.16}"/>`;
  // the liquid: four bands from the lit surface to the deep bottom, an inner glow, a meniscus, a refracted glint
  if (L) {
    for (let i = 0; i < 4; i++) {
      const lv = level + ((lo - level) * i) / 4.4;
      m += `<polygon points="${P(below(inner, lv))}" fill="${L[i]}"/>`;
    }
    const gc = T([cxB - 3, level + (lo - level) * 0.42]);
    m += `<ellipse cx="${f1(gc[0])}" cy="${f1(gc[1])}" rx="${f1(13 * s)}" ry="${f1(Math.max(3, (lo - level) * 0.18) * s)}" fill="${kind === 'ex' ? '#FFD9EA' : '#FFFFFF'}" opacity="${kind === 'ex' ? 0.55 : 0.6}"/>`;
    const surf = below(inner, level).filter((q) => Math.abs(q[1] - level) < 0.01);
    if (surf.length >= 2) {
      const xs = surf.map((q) => q[0]);
      const x0 = Math.min(...xs);
      const x1 = Math.max(...xs);
      const a = T([x0 + 1, level]);
      const c = T([x1 - 1, level]);
      m += `<path d="M${f1(a[0])} ${f1(a[1])}Q${f1((a[0] + c[0]) / 2)} ${f1(a[1] + 3.2 * s)} ${f1(c[0])} ${f1(c[1])}" fill="none" stroke="#FFFFFF" stroke-width="${f1(1.8 * s)}" opacity=".95"/>`;
      m += `<path d="M${f1(a[0])} ${f1(a[1])}Q${f1((a[0] + c[0]) / 2)} ${f1(a[1] - 2 * s)} ${f1(c[0])} ${f1(c[1])}" fill="none" stroke="${L[2]}" stroke-width="${f1(1 * s)}" opacity=".8"/>`;
    }
    const r0 = T([cxB + 10, level + (lo - level) * 0.28]);
    const r1 = T([cxB + 15, level + (lo - level) * 0.62]);
    m += `<path d="M${f1(r0[0])} ${f1(r0[1])}Q${f1(r1[0] + 3 * s)} ${f1((r0[1] + r1[1]) / 2)} ${f1(r1[0])} ${f1(r1[1])}" stroke="#FFFFFF" stroke-width="${f1(2.6 * s)}" fill="none" stroke-linecap="round" opacity=".9"/>`;
  }
  // facets: each outline edge to the table, shaded by its outward normal against a light from the upper left
  const table = inset(b.p, 0.52);
  const n = b.p.length;
  for (let i = 1; i < n; i++) {
    const j = (i + 1) % n;
    const A = b.p[i]!;
    const B2 = b.p[j]!;
    const ex = B2[0] - A[0];
    const ey = B2[1] - A[1];
    const len = Math.hypot(ex, ey) || 1;
    // outward normal for a clockwise outline in screen coordinates
    const nx = ey / len;
    const ny = -ex / len;
    const d = nx * -0.6 + ny * -0.8;
    const quad = [A, B2, table[j]!, table[i]!];
    if (d > 0.15) m += `<polygon points="${P(quad)}" fill="#FFFFFF" opacity="${f1(0.06 + d * 0.16)}"/>`;
    else if (d < -0.15) m += `<polygon points="${P(quad)}" fill="#0A0812" opacity="${f1(0.05 + -d * 0.2)}"/>`;
    m += `<path d="M${f1(T(A)[0])} ${f1(T(A)[1])}L${f1(T(table[i]!)[0])} ${f1(T(table[i]!)[1])}" stroke="${glass}" stroke-opacity=".35" stroke-width="${f1(1 * s)}"/>`;
    // specular edges on the lit side
    if (d > 0.35) m += `<path d="M${f1(T(A)[0])} ${f1(T(A)[1])}L${f1(T(B2)[0])} ${f1(T(B2)[1])}" stroke="#FFFFFF" stroke-width="${f1(1.6 * s)}" stroke-linecap="round" opacity=".7"/>`;
  }
  m += `<polygon points="${P(table.slice(1))}" fill="#FFFFFF" fill-opacity=".05" stroke="${glass}" stroke-opacity=".4" stroke-width="${f1(1 * s)}" stroke-linejoin="round"/>`;
  // thick glass at the base: a heavier band with a light line along its top
  const baseTop = lo - 9;
  const base = below(inset(b.p, 0.97), baseTop);
  if (base.length >= 3) {
    m += `<polygon points="${P(base)}" fill="${glass}" opacity=".22"/>`;
    const bl = base.filter((q) => Math.abs(q[1] - baseTop) < 0.01).map(T);
    if (bl.length >= 2) m += `<path d="M${f1(Math.min(...bl.map((q) => q[0])))} ${f1(bl[0]![1])}H${f1(Math.max(...bl.map((q) => q[0])))}" stroke="#FFFFFF" stroke-width="${f1(1.2 * s)}" opacity=".55"/>`;
  }
  // the glass wall: outer edge and an inner line (its thickness); dashed for a free bottle
  m += `<polygon points="${P(outline)}" fill="none" stroke="${glass}" stroke-width="${f1(Math.max(1, 2.2 * s))}" stroke-linejoin="round"${kind === 'free' ? ` stroke-dasharray="${f1(7 * s)} ${f1(4.5 * s)}"` : ''}/>`;
  if (kind !== 'free') m += `<polygon points="${P(inset(b.p, 0.93))}" fill="none" stroke="#FFFFFF" stroke-width="${f1(0.8 * s)}" opacity=".25" stroke-linejoin="round"/>`;
  // the neck: two glass lines and a glint
  m += `<path d="M${f1(T([nl + 3, nt + 2])[0])} ${f1(T([nl + 3, nt + 2])[1])}V${f1(T([0, b.top - 2])[1])}" stroke="#FFFFFF" stroke-width="${f1(1.4 * s)}" opacity=".6" stroke-linecap="round"/>`;
  // bronze collar with filigree scrolls at the shoulder
  const c0 = T([nl - 4, b.top - 8]);
  m += `<rect x="${f1(c0[0])}" y="${f1(c0[1])}" width="${f1(20 * s)}" height="${f1(7 * s)}" rx="${f1(2 * s)}" fill="${BRONZE}" stroke="${BRONZE_D}" stroke-width="${f1(0.9 * s)}"/>`;
  m += `<path d="M${f1(c0[0] + 1.5 * s)} ${f1(c0[1] + 1.8 * s)}H${f1(c0[0] + 18.5 * s)}" stroke="${BRONZE_HI}" stroke-width="${f1(1 * s)}" opacity=".9"/>`;
  for (const dx of [4, 10, 16]) m += circle(c0[0] + dx * s, c0[1] + 4.6 * s, 0.9 * s, BRONZE_D);
  const scroll = (dir: number) => {
    const a = T([50 + dir * 10, b.top - 4]);
    return `<path d="M${f1(a[0])} ${f1(a[1])}q${f1(dir * 5 * s)} ${f1(-1 * s)} ${f1(dir * 6 * s)} ${f1(3 * s)}q${f1(dir * 0.5 * s)} ${f1(3 * s)} ${f1(-dir * 2.5 * s)} ${f1(2.5 * s)}q${f1(-dir * 2 * s)} ${f1(-1 * s)} ${f1(-dir * 0.5 * s)} ${f1(-2.4 * s)}" fill="none" stroke="${BRONZE}" stroke-width="${f1(1.2 * s)}" stroke-linecap="round"/>`;
  };
  m += scroll(-1) + scroll(1);
  // bronze lip, then the stopper
  const l0 = T([nl - 3, nt - 3]);
  m += `<rect x="${f1(l0[0])}" y="${f1(l0[1])}" width="${f1(18 * s)}" height="${f1(5 * s)}" rx="${f1(2 * s)}" fill="${BRONZE}" stroke="${BRONZE_D}" stroke-width="${f1(0.9 * s)}"/>`;
  m += `<g class="qstopper">${stopper(shape, nt, false, T, s)}</g>`;
  return { markup: m, neck: T([nr, b.top - 3]) };
}

export function bottleSvg(shape: BottleShape, kind: BottleKind, size = 48, o: BottleOpts & { label?: string } = {}): string {
  const a = o.label ? `role="img" aria-label="${o.label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"';
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 ${f1(size)} ${f1(size)}" ${a} focusable="false" style="display:block;overflow:visible">${bottleMarkup(shape, kind, 0, 0, size, size, o).markup}</svg>`;
}

// ---------------------------------------------------------------- facts and relations with bottles
/** a fact's subject: a stone (material key) or a bottle */
export type Slot = { hidden: number; mark?: HiddenMark; card?: boolean } | { stone: string } | { bottle: BottleShape; kind: BottleKind } | { white: number } | { rose: number } | { pearl: BottleShape; style?: 'cut' | 'engraved' } | { pouch: BottleShape };

// ---------------------------------------------------------------- the white stone (∀I) and the rose stone (∃E)
/**
 * The WHITE STONE: the nameless stone of ∀I (in alchemy, the white stone yields the white elixir). A rounded,
 * pearly cabochon (an egg-shaped tumbled stone, not a crystal: never Rock crystal's clear prism, Selenite's white
 * blades, or the Opus 8 red cut gem), with nacre bands, a soft pearl sheen and a small ENGRAVED SIGIL that tells
 * several white stones apart (1 ○, 2 △, 3 ✕, 4 ☐). The ROSE STONE is the ∃E witness: the same cabochon in rose
 * quartz (rose, never the assumption's wax red), engraved with the same sigils.
 */
export const WHITE_SIGILS = ['M-4 0A4 4 0 1 0 4 0A4 4 0 1 0 -4 0', 'M0 -4.5L4.2 3L-4.2 3Z', 'M-3.6 -3.6L3.6 3.6M3.6 -3.6L-3.6 3.6', 'M-3.6 -3.6H3.6V3.6H-3.6Z'] as const;
const PEARL = { body: '#EEF0F6', band: '#DCE0EC', band2: '#C9CFE0', edge: '#8F98B4', sheen: '#FFFFFF', nacre: ['#F4D9E6', '#D9E6F6', '#E2F2EC'] };
const ROSEQ = { body: '#F6C9DA', band: '#EDB0C8', band2: '#DE93B2', edge: '#9C5076', sheen: '#FFF1F6', nacre: ['#FFE3EE', '#F3D3F4', '#FFE9DD'] };
export function whiteStoneMarkup(x: number, y: number, size: number, sigil = 1, rose = false): string {
  const c = rose ? ROSEQ : PEARL;
  const s = size / 100;
  // the egg fills the slot like a stone does (scaled 1.2 about its middle)
  const T = (px: number, py: number) => `${f1(x + (50 + (px - 50) * 1.2) * s)} ${f1(y + (58 + (py - 58) * 1.2) * s)}`;
  const small = size < 40;
  // a flat base shadow, then the egg-shaped cabochon
  let o = `<ellipse cx="${f1(x + 50 * s)}" cy="${f1(y + 96 * s)}" rx="${f1(36 * s)}" ry="${f1(6 * s)}" fill="#000000" opacity=".25"/>`;
  const egg = `M${T(50, 22)}C${T(76, 22)} ${T(86, 52)} ${T(84, 66)}C${T(82, 82)} ${T(68, 90)} ${T(50, 90)}C${T(32, 90)} ${T(18, 82)} ${T(16, 66)}C${T(14, 52)} ${T(24, 22)} ${T(50, 22)}Z`;
  o += `<path d="${egg}" fill="${c.body}" stroke="${c.edge}" stroke-width="${f1(Math.max(small ? 1 : 0.8, 2.2 * s))}"/>`;
  // nacre: soft bands following the curve, lower part darker
  o += `<path d="M${T(20, 70)}C${T(30, 84)} ${T(70, 84)} ${T(80, 70)}C${T(76, 86)} ${T(62, 90)} ${T(50, 90)}C${T(38, 90)} ${T(24, 86)} ${T(20, 70)}Z" fill="${c.band2}" opacity=".7"/>`;
  if (!small) {
    o += `<path d="M${T(22, 58)}C${T(36, 70)} ${T(64, 70)} ${T(78, 58)}" fill="none" stroke="${c.band}" stroke-width="${f1(5 * s)}" opacity=".8"/>`;
    o += `<path d="M${T(28, 44)}C${T(40, 52)} ${T(60, 52)} ${T(72, 44)}" fill="none" stroke="${c.nacre[0]}" stroke-width="${f1(4 * s)}" opacity=".9"/>`;
    o += `<path d="M${T(30, 50)}C${T(42, 58)} ${T(58, 58)} ${T(70, 50)}" fill="none" stroke="${c.nacre[1]}" stroke-width="${f1(3 * s)}" opacity=".9"/>`;
    o += `<path d="M${T(26, 64)}C${T(40, 74)} ${T(60, 74)} ${T(74, 64)}" fill="none" stroke="${c.nacre[2]}" stroke-width="${f1(3 * s)}" opacity=".8"/>`;
  }
  // the pearl sheen: a soft highlight and a crisp glint, upper left
  o += `<ellipse cx="${f1(x + 35.6 * s)}" cy="${f1(y + 34.4 * s)}" rx="${f1(14 * s)}" ry="${f1(9.5 * s)}" fill="${c.sheen}" opacity=".75" transform="rotate(-30 ${f1(x + 35.6 * s)} ${f1(y + 34.4 * s)})"/>`;
  o += `<circle cx="${f1(x + 30.8 * s)}" cy="${f1(y + 28.4 * s)}" r="${f1(3.8 * s)}" fill="#FFFFFF"/>`;
  // the engraved sigil, lower right of centre: a dark cut with a light lower lip
  const sg = WHITE_SIGILS[(Math.max(1, sigil) - 1) % WHITE_SIGILS.length];
  const k = (small ? 2.8 : 2.2) * s;
  const gx = x + 57 * s;
  const gy = y + 65 * s;
  const sw = small ? Math.max(1.1, 1.9 / k * s * 1.6) : 1.5;
  o += `<g transform="translate(${f1(gx)} ${f1(gy + 0.9 * s)}) scale(${k.toFixed(3)})"><path d="${sg}" fill="none" stroke="#FFFFFF" stroke-width="${f1(sw)}" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/></g>`;
  o += `<g transform="translate(${f1(gx)} ${f1(gy)}) scale(${k.toFixed(3)})"><path d="${sg}" fill="none" stroke="${c.edge}" stroke-width="${f1(sw)}" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  return o;
}
// ---------------------------------------------------------------- white stones v2: the stone names its bottle
/**
 * The white stone CUT in the silhouette of the bottle it will become (x diamond, y globe, z prism): a pearly gem
 * with the bottle body's outline (no neck, no stopper), nacre facets and a pearl sheen ('cut'), or the pearl egg
 * with the bottle's silhouette engraved on it ('engraved'). Either way, the stone and its bottle share one shape.
 */
function pearlStoneInner(shape: BottleShape, x: number, y: number, size: number, style: 'cut' | 'engraved' = 'cut'): string {
  if (style === 'engraved') {
    let o = whiteStoneMarkup(x, y, size, 1).replace(/<g transform="translate[^]*$/, '');
    // the bottle's body outline engraved on the egg (scaled into the lower middle)
    const b = body(shape);
    const k = 0.42;
    const ox = x + size * (0.5 - 0.5 * k);
    const oy = y + size * (0.66 - 0.64 * k);
    const P = (dy: number) => pts(b.p.map(([px, py]) => [ox + px * k * size / 100, oy + py * k * size / 100 + dy] as Pt));
    const sw = Math.max(1.1, size * 0.03);
    o += `<polygon points="${P(size * 0.012)}" fill="none" stroke="#FFFFFF" stroke-width="${f1(sw)}" stroke-linejoin="round" opacity=".85"/>`;
    o += `<polygon points="${P(0)}" fill="#C9CFE0" fill-opacity=".5" stroke="#6E7898" stroke-width="${f1(sw)}" stroke-linejoin="round"/>`;
    return o;
  }
  const s = size / 100;
  const b = body(shape);
  // the body alone, rescaled to fill the slot (its own bounding box → 10..90)
  const xs = b.p.map((q) => q[0]);
  const ys = b.p.map((q) => q[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  // the whole body outline (the neck edge becomes the gem's small flat table at the top)
  const poly = b.p;
  const sc = Math.min(78 / (x1 - x0), 80 / (y1 - y0));
  const T = ([px, py]: Pt): Pt => [x + (50 + (px - (x0 + x1) / 2) * sc) * s, y + (92 - (y1 - py) * sc) * s];
  const outline = poly.map(T);
  const cx = outline.reduce((a, q) => a + q[0], 0) / outline.length;
  const cy = outline.reduce((a, q) => a + q[1], 0) / outline.length;
  const table = outline.map(([px, py]) => [cx + (px - cx) * 0.5, cy + (py - cy) * 0.5] as Pt);
  let o = `<ellipse cx="${f1(x + 50 * s)}" cy="${f1(y + 95 * s)}" rx="${f1(34 * s)}" ry="${f1(5 * s)}" fill="#000000" opacity=".25"/>`;
  o += `<polygon points="${pts(outline)}" fill="${PEARL.body}" stroke="${PEARL.edge}" stroke-width="${f1(Math.max(1, 2.2 * s))}" stroke-linejoin="round"/>`;
  const n = outline.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const mx = (outline[i]![0] + outline[j]![0]) / 2 - cx;
    const my = (outline[i]![1] + outline[j]![1]) / 2 - cy;
    const d = (mx * -0.6 + my * -0.8) / (Math.hypot(mx, my) || 1);
    const col = d > 0.3 ? '#FFFFFF' : d < -0.3 ? PEARL.band2 : PEARL.nacre[i % 3]!;
    o += `<polygon points="${pts([outline[i]!, outline[j]!, table[j]!, table[i]!])}" fill="${col}" opacity="${d > 0.3 ? 0.7 : 0.85}"/>`;
  }
  o += `<polygon points="${pts(table)}" fill="${PEARL.body}" stroke="${PEARL.band2}" stroke-width="${f1(Math.max(0.5, 1 * s))}"/>`;
  o += `<ellipse cx="${f1(cx - 8 * s)}" cy="${f1(cy - 8 * s)}" rx="${f1(9 * s)}" ry="${f1(6 * s)}" fill="#FFFFFF" opacity=".75" transform="rotate(-30 ${f1(cx - 8 * s)} ${f1(cy - 8 * s)})"/>`;
  o += `<polygon points="${pts(outline)}" fill="none" stroke="${PEARL.edge}" stroke-width="${f1(Math.max(1, 2.2 * s))}" stroke-linejoin="round"/>`;
  return o;
}
/**
 * A White Stone cut like its bottle. Wrapped in `data-leaf="pearl"` so the stylesheet can give it the same dark
 * keyline as the stones on light grounds (cards, Library pages): see styles.css `[data-leaf="stone"], [data-leaf="pearl"]`.
 */
export function pearlStoneMarkup(shape: BottleShape, x: number, y: number, size: number, style: 'cut' | 'engraved' = 'cut'): string {
  return `<g data-leaf="pearl">${pearlStoneInner(shape, x, y, size, style)}</g>`;
}

// ---------------------------------------------------------------- the ∃E witness: a stone in a rose velvet pouch
/**
 * A rose-coloured velvet pouch, cinched with a drawstring: you know a stone is inside (its bulge shows) but not
 * which. A small bronze charm on the drawstring in the shape of the rose bottle it came from (diamond / globe / prism)
 * tells two pouches apart.
 */
const VELVET = { body: '#C2577F', light: '#E58AAE', dark: '#8A3358', deep: '#6A2443', cord: '#E9C77E', cordD: '#9A7A3E' };
export function pouchMarkup(shape: BottleShape | null, x: number, y: number, size: number): string {
  if (shape) {
    let v = velvetPouchMarkup(x, y, size);
    const b0 = body(shape);
    const xs = b0.p.map((q) => q[0]);
    const ys = b0.p.map((q) => q[1]);
    const k = ((POUCH_FACE.r * 1.3) / Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys))) * (size / 100);
    const mx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const my = (Math.min(...ys) + Math.max(...ys)) / 2;
    v += `<polygon points="${pts(b0.p.map(([px, py]) => [x + POUCH_FACE.cx * (size / 100) + (px - mx) * k, y + POUCH_FACE.cy * (size / 100) + (py - my) * k] as Pt))}" fill="none" stroke="#F3D88E" stroke-width="${f1(Math.max(1, size * 0.025))}" stroke-linejoin="round"/>`;
    return v;
  }
  return velvetPouchMarkup(x, y, size);
}
export function cottonPouchMarkup(shape: BottleShape | null, x: number, y: number, size: number): string {
  const s = size / 100;
  const T = (px: number, py: number) => `${f1(x + px * s)} ${f1(y + py * s)}`;
  const small = size < 40;
  let o = `<ellipse cx="${f1(x + 50 * s)}" cy="${f1(y + 95 * s)}" rx="${f1(34 * s)}" ry="${f1(5 * s)}" fill="#000000" opacity=".28"/>`;
  // the bag: a round bottom, gathered at the neck, a ruffled top above the cinch
  const bag = `M${T(38, 40)}C${T(22, 50)} ${T(12, 70)} ${T(18, 84)}C${T(24, 96)} ${T(76, 96)} ${T(82, 84)}C${T(88, 70)} ${T(78, 50)} ${T(62, 40)}Z`;
  o += `<path d="${bag}" fill="${VELVET.body}" stroke="${VELVET.deep}" stroke-width="${f1(Math.max(1, 2.2 * s))}" stroke-linejoin="round"/>`;
  // velvet light: a soft sheen on the left, darker on the right, and the stone's bulge (a rounded highlight)
  o += `<path d="M${T(30, 52)}C${T(20, 64)} ${T(20, 80)} ${T(30, 88)}C${T(28, 76)} ${T(30, 62)} ${T(38, 52)}Z" fill="${VELVET.light}" opacity=".75"/>`;
  o += `<path d="M${T(70, 50)}C${T(82, 62)} ${T(84, 80)} ${T(74, 90)}C${T(78, 76)} ${T(76, 62)} ${T(64, 50)}Z" fill="${VELVET.dark}" opacity=".7"/>`;
  o += `<ellipse cx="${f1(x + 50 * s)}" cy="${f1(y + 74 * s)}" rx="${f1(17 * s)}" ry="${f1(13 * s)}" fill="${VELVET.light}" opacity=".35"/>`;
  if (!small) {
    // soft folds from the cinch
    o += `<path d="M${T(44, 42)}Q${T(40, 60)} ${T(36, 74)}M${T(56, 42)}Q${T(60, 60)} ${T(64, 72)}M${T(50, 42)}Q${T(51, 56)} ${T(49, 62)}" fill="none" stroke="${VELVET.deep}" stroke-width="${f1(1.4 * s)}" opacity=".55" stroke-linecap="round"/>`;
  }
  // the ruffle above the cinch
  o += `<path d="M${T(36, 40)}Q${T(30, 30)} ${T(36, 24)}Q${T(42, 30)} ${T(46, 22)}Q${T(50, 30)} ${T(54, 22)}Q${T(58, 30)} ${T(64, 24)}Q${T(70, 30)} ${T(64, 40)}Z" fill="${VELVET.light}" stroke="${VELVET.deep}" stroke-width="${f1(Math.max(0.9, 1.8 * s))}" stroke-linejoin="round"/>`;
  // the drawstring: a band round the neck and two cord ends with a charm
  o += `<path d="M${T(36, 40)}Q${T(50, 45)} ${T(64, 40)}" fill="none" stroke="${VELVET.cord}" stroke-width="${f1(Math.max(1.4, 3.4 * s))}" stroke-linecap="round"/>`;
  o += `<path d="M${T(62, 41)}Q${T(70, 50)} ${T(72, 60)}M${T(62, 41)}Q${T(66, 52)} ${T(64, 62)}" fill="none" stroke="${VELVET.cord}" stroke-width="${f1(Math.max(1, 2 * s))}" stroke-linecap="round"/>`;
  if (!shape) return o;
  // the charm: the bottle's body silhouette in bronze
  const b = body(shape);
  const k = (small ? 0.36 : 0.24) * s;
  const cxC = x + (small ? 74 : 73) * s;
  const cyC = y + (small ? 70 : 68) * s;
  const xs = b.p.map((q) => q[0]);
  const ys = b.p.map((q) => q[1]);
  const mx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const my = (Math.min(...ys) + Math.max(...ys)) / 2;
  o += `<polygon points="${pts(b.p.slice(2).map(([px, py]) => [cxC + (px - mx) * k, cyC + (py - my) * k] as Pt))}" fill="#F3DDB0" stroke="#4A3018" stroke-width="${f1(Math.max(0.8, 1.6 * s))}" stroke-linejoin="round"/>`;
  return o;
}
// ---------------------------------------------------------------- the Hidden Stone, numbered (existential instantiation)
/**
 * The Hidden Stone of existential instantiation: a rose velvet pouch (no seal) with its number EMBROIDERED large on a
 * cream patch: Ⅰ, Ⅱ, Ⅲ … in the order the pouches were made on this sheet. Roman numerals are drawn as thread strokes
 * (I, V, X, L), never as text. Alternatives for the lead: 'planet' (an embroidered planet glyph ☉ ☽ ☿ ♀ ♂ ♃ ♄, in order)
 * and 'tag' (a bronze tag hanging from the drawstring with a stamped sigil).
 */
export type HiddenMark = 'roman' | 'planet' | 'tag';
/** at most ten hidden stones per proof: Ⅰ–Ⅹ */
export const HIDDEN_CAP = 10;
export const HIDDEN_COPY = { capTitle: 'The pouches are all used', capBody: 'This proof already holds ten hidden stones, Ⅰ to Ⅹ. Undo one, or reach the goal with the stones you have.', recipe: 'the Hidden Stone' } as const;
export function romanNumeral(n: number): string {
  const t: [number, string][] = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let s = '';
  let k = Math.max(1, Math.min(HIDDEN_CAP, Math.floor(n)));
  for (const [v, r] of t) while (k >= v) { s += r; k -= v; }
  return s;
}
/** stroke paths of a Roman numeral, each letter in a 10 × 16 cell (I is 4 wide), left to right; returns width */
function romanPaths(r: string, wide = false): { d: string; w: number } {
  // strokes with small serifs at their ends (an embroidered book-hand numeral)
  let d = '';
  let x = 0;
  const h = wide ? 1.5 : 2;
  const sf = (cx: number, y: number) => `M${cx - h} ${y}H${cx + h}`;
  for (const c of r) {
    if (c === 'I') { d += `M${x + 2.5} 0V16` + sf(x + 2.5, 0) + sf(x + 2.5, 16); x += wide ? 6.9 : 5.5; }
    else if (c === 'V') { d += `M${x + 1} 0L${x + 5.5} 16L${x + 10} 0` + sf(x + 1, 0) + sf(x + 10, 0); x += 11.5; }
    else if (c === 'X') { d += `M${x + 1} 0L${x + 10} 16M${x + 10} 0L${x + 1} 16` + sf(x + 1, 0) + sf(x + 10, 0) + sf(x + 1, 16) + sf(x + 10, 16); x += 11.5; }
  }
  return { d, w: x - (wide ? 1.9 : 0.5) };
}
const PLANETS = [
  'M32 20A12 12 0 1 1 8 20A12 12 0 1 1 32 20M22 20A2 2 0 1 1 18 20A2 2 0 1 1 22 20', // ☉
  'M26 6A14 14 0 1 0 26 34A10 14 0 0 1 26 6Z', // ☽
  'M13 5Q20 13 27 5M26 18A6 6 0 1 1 14 18A6 6 0 1 1 26 18M20 24V36M14 30H26', // ☿
  'M28 14A8 8 0 1 1 12 14A8 8 0 1 1 28 14M20 22V36M13 29H27', // ♀
  'M24 22A8 8 0 1 1 12 22A8 8 0 1 1 24 22M23 15L33 5M25 5H33V13', // ♂
  'M8 12Q16 4 18 14Q18 22 8 28H30M24 18V36', // ♃
  'M12 6H22M17 2V26Q17 18 24 18Q30 20 26 28Q22 34 28 36', // ♄
];
const SIGILS = ['M-4 0A4 4 0 1 0 4 0A4 4 0 1 0 -4 0', 'M0 -4.5L4.2 3L-4.2 3Z', 'M-3.6 -3.6L3.6 3.6M3.6 -3.6L-3.6 3.6', 'M-3.6 -3.6H3.6V3.6H-3.6Z', 'M0 -4.5L4.5 0L0 4.5L-4.5 0Z'];
const PATCH = '#F6E7C8';
const THREAD = '#5A1E3C';
/**
 * The rock in the pouch (v2): velvet stretched over an irregular faceted lump. An outline of straight taut edges
 * (varied per numeral: a different hidden rock each time), a flat front face (where the numeral patch sits), facet
 * planes lit from the upper left, light ridges where a stone edge presses through, slack cloth gathered up to a tight
 * drawstring with deep folds. 'wedge' is a taller, leaning rock (variant B); 'soft' rounds the edges (variant C).
 */
export type RockStyle = 'facet' | 'wedge' | 'soft';
function rockShape(n: number, style: RockStyle): { O: Pt[]; F: Pt[] } {
  // a deterministic jitter per numeral: each pouch holds a different, lopsided rock
  const j = (k: number, amp: number) => Math.sin(n * 12.9898 + k * 78.233) * amp;
  const lean = j(99, 6);
  if (style === 'wedge')
    return {
      O: [[40 + j(1, 3), 44], [18 + j(2, 5), 58 + j(3, 6)], [14 + j(4, 4), 82 + j(17, 4)], [40 + j(5, 6), 95], [82 + j(6, 4), 92 + j(7, 2)], [88 + j(8, 3), 66 + j(9, 6)], [64 + j(10, 3), 44]],
      F: [[32 + lean, 60 + j(18, 3)], [60 + lean, 54 + j(19, 3)], [72 + j(11, 3), 82 + j(20, 3)], [38 + j(21, 3), 88]],
    };
  return {
    O: [[37 + j(1, 3), 45], [15 + j(2, 5), 60 + j(3, 7)], [20 + j(4, 5), 87 + j(5, 4)], [48 + j(6, 8), 96], [82 + j(7, 4), 90 + j(8, 3)], [89 + j(9, 3), 64 + j(10, 7)], [65 + j(11, 3), 45]],
    F: [[33 + lean + j(12, 3), 58 + j(22, 3)], [64 + lean + j(13, 3), 54 + j(14, 4)], [69 + j(15, 4), 82 + j(23, 3)], [35 + j(16, 4), 86 + j(24, 2)]],
  };
}
const VEL = { base: '#B94F79', lit: '#D97AA0', hi: '#EDA0C0', mid: '#C0597F', dark: '#86305A', deep: '#57193A', cord: '#E9C77E' };
function rockPouchMarkup(x: number, y: number, size: number, n: number, style: RockStyle): string {
  const s = size / 100;
  const small = size < 40;
  const T = ([px, py]: Pt): Pt => [x + px * s, y + py * s];
  const P = (q: Pt[]) => pts(q.map(T));
  const { O, F } = rockShape(n, style);
  const neckL: Pt = [44, 36];
  const neckR: Pt = [56, 36];
  let o = `<ellipse cx="${f1(x + 52 * s)}" cy="${f1(y + 96 * s)}" rx="${f1(36 * s)}" ry="${f1(4.5 * s)}" fill="#000000" opacity=".35"/>`;
  // the slack cloth from the drawstring down to the rock's shoulders (behind the rock)
  const slack: Pt[] = [neckL, O[0]!, O[1]!, O[O.length - 2]!, O[O.length - 1]!, neckR];
  const soft = style === 'soft';
  const outline = (q: Pt[]) => (soft ? `M${q.map((p, i) => { const a = T(p); const b = T(q[(i + 1) % q.length]!); return `${i ? '' : `${f1((a[0] + b[0]) / 2)} ${f1((a[1] + b[1]) / 2)}`}`; }).join('')}` : '');
  void outline;
  o += `<polygon points="${P([neckL, O[0]!, O[O.length - 1]!, neckR])}" fill="${VEL.mid}" stroke="${VEL.deep}" stroke-width="${f1(Math.max(1, 2 * s))}" stroke-linejoin="round"/>`;
  void slack;
  // the rock in cloth: the outline, then each facet between an outline edge and the front face
  const body: Pt[] = O;
  o += `<polygon points="${P(body)}" fill="${VEL.base}" stroke="${VEL.deep}" stroke-width="${f1(Math.max(1.1, 2.2 * s))}" stroke-linejoin="${soft ? 'round' : 'miter'}"/>`;
  // map outline edges to front-face corners: shoulders → F0/F1, sides → F0-F3 / F1-F2, bottom → F3/F2
  const fFor = (i: number): Pt => {
    const p = O[i]!;
    const d = F.map((q) => Math.hypot(q[0] - p[0], q[1] - p[1]));
    return F[d.indexOf(Math.min(...d))]!;
  };
  const cx = O.reduce((a, q) => a + q[0], 0) / O.length;
  const cy = O.reduce((a, q) => a + q[1], 0) / O.length;
  for (let i = 0; i < O.length; i++) {
    const A = O[i]!;
    const B = O[(i + 1) % O.length]!;
    const fa = fFor(i);
    const fb = fFor((i + 1) % O.length);
    const quad: Pt[] = fa === fb ? [A, B, fa] : [A, B, fb, fa];
    const mx = (A[0] + B[0]) / 2 - cx;
    const my = (A[1] + B[1]) / 2 - cy;
    const d = (mx * -0.62 + my * -0.78) / (Math.hypot(mx, my) || 1);
    const col = d > 0.45 ? VEL.hi : d > 0.1 ? VEL.lit : d > -0.35 ? VEL.mid : VEL.dark;
    o += `<polygon points="${P(quad)}" fill="${col}"/>`;
  }
  // the front face: the flattest plane, mid-lit, where the patch goes
  o += `<polygon points="${P(F)}" fill="${VEL.base}"/>`;
  if (!small) {
    // ridges: light lines where the stone's edges press through (face corners to the outline), and soft creases
    o += F.map((q, i) => `<path d="M${f1(T(q)[0])} ${f1(T(q)[1])}L${f1(T(fFor(i))[0])} ${f1(T(fFor(i))[1])}" stroke="none"/>`).join('');
    for (let i = 0; i < F.length; i++) {
      const a = T(F[i]!);
      const b = T(F[(i + 1) % F.length]!);
      o += `<path d="M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}" stroke="${i === 0 || i === 3 ? VEL.hi : VEL.dark}" stroke-width="${f1(1.4 * s)}" opacity=".8"/>`;
    }
    for (const p of O) {
      const q = fFor(O.indexOf(p));
      const a = T(p);
      const b = T(q);
      o += `<path d="M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}" stroke="${p[0] < cx ? VEL.hi : VEL.deep}" stroke-width="${f1(1.2 * s)}" opacity=".7"/>`;
    }
  }
  // tension creases: the cloth pulled from the drawstring over each hard corner of the rock
  const nk: Pt = [50, 38];
  for (let i = 0; i < O.length; i++) {
    const p = O[i]!;
    if (p[1] < 50) continue;
    const a = T(p);
    const c1 = T([p[0] + (nk[0] - p[0]) * 0.3 + (p[0] < 50 ? 4 : -4), p[1] + (nk[1] - p[1]) * 0.3]);
    const e = T([p[0] + (nk[0] - p[0]) * 0.55, p[1] + (nk[1] - p[1]) * 0.55]);
    o += `<path d="M${f1(a[0])} ${f1(a[1])}Q${f1(c1[0])} ${f1(c1[1])} ${f1(e[0])} ${f1(e[1])}" fill="none" stroke="${p[0] < cx ? VEL.hi : VEL.deep}" stroke-width="${f1(Math.max(small ? 0.8 : 0.6, 1.3 * s))}" opacity="${small ? 0.55 : 0.6}" stroke-linecap="round"/>`;
  }
  // the slack hem at the bottom: a drooping fold between the two lowest corners
  const lows = [...O].sort((u, v) => v[1] - u[1]).slice(0, 2).sort((u, v) => u[0] - v[0]);
  const l0 = T(lows[0]!);
  const l1 = T(lows[1]!);
  o += `<path d="M${f1(l0[0])} ${f1(l0[1])}Q${f1((l0[0] + l1[0]) / 2)} ${f1(Math.max(l0[1], l1[1]) + 3 * s)} ${f1(l1[0])} ${f1(l1[1])}" fill="${VEL.dark}" stroke="${VEL.deep}" stroke-width="${f1(Math.max(0.8, 1.6 * s))}"/>`;
  // the gathered neck: the cloth pinched in tight folds up to the drawstring
  o += `<path d="M${f1(T(O[0]!)[0])} ${f1(T(O[0]!)[1])}Q${f1(x + 44 * s)} ${f1(y + 42 * s)} ${f1(x + 44 * s)} ${f1(y + 36 * s)}H${f1(x + 56 * s)}Q${f1(x + 56 * s)} ${f1(y + 42 * s)} ${f1(T(O[O.length - 1]!)[0])} ${f1(T(O[O.length - 1]!)[1])}Z" fill="${VEL.mid}" stroke="${VEL.deep}" stroke-width="${f1(Math.max(0.9, 1.8 * s))}" stroke-linejoin="round"/>`;
  if (!small) o += `<path d="M${f1(x + 46 * s)} ${f1(y + 37 * s)}L${f1(x + 40 * s)} ${f1(y + 45 * s)}M${f1(x + 50 * s)} ${f1(y + 37 * s)}L${f1(x + 50 * s)} ${f1(y + 46 * s)}M${f1(x + 54 * s)} ${f1(y + 37 * s)}L${f1(x + 60 * s)} ${f1(y + 45 * s)}" stroke="${VEL.deep}" stroke-width="${f1(1.4 * s)}" opacity=".8" stroke-linecap="round"/>`;
  // the ruffle above the cinch, and the tight drawstring with its two ends
  o += `<path d="M${f1(x + 42 * s)} ${f1(y + 36 * s)}Q${f1(x + 34 * s)} ${f1(y + 26 * s)} ${f1(x + 40 * s)} ${f1(y + 20 * s)}Q${f1(x + 45 * s)} ${f1(y + 27 * s)} ${f1(x + 48 * s)} ${f1(y + 18 * s)}Q${f1(x + 52 * s)} ${f1(y + 27 * s)} ${f1(x + 56 * s)} ${f1(y + 19 * s)}Q${f1(x + 62 * s)} ${f1(y + 26 * s)} ${f1(x + 58 * s)} ${f1(y + 36 * s)}Z" fill="${VEL.lit}" stroke="${VEL.deep}" stroke-width="${f1(Math.max(0.9, 1.6 * s))}" stroke-linejoin="round"/>`;
  o += `<path d="M${f1(x + 41 * s)} ${f1(y + 36 * s)}H${f1(x + 59 * s)}" stroke="${VEL.cord}" stroke-width="${f1(Math.max(1.4, 3.4 * s))}" stroke-linecap="round"/>`;
  o += `<path d="M${f1(x + 58 * s)} ${f1(y + 37 * s)}Q${f1(x + 66 * s)} ${f1(y + 44 * s)} ${f1(x + 70 * s)} ${f1(y + 50 * s)}M${f1(x + 58 * s)} ${f1(y + 37 * s)}Q${f1(x + 64 * s)} ${f1(y + 46 * s)} ${f1(x + 64 * s)} ${f1(y + 53 * s)}" fill="none" stroke="${VEL.cord}" stroke-width="${f1(Math.max(1, 2 * s))}" stroke-linecap="round"/>`;
  return o;
}

// ---------------------------------------------------------------- the velvet pouch (v3, after the lead's reference)
/**
 * A tall dusty-rose velvet pouch, in the game's vector style: the top gathered and RUFFLED, flaring open above a
 * twisted gold rope tied in a loose bow (two ends with gold beads and tassels); a LARGE HEXAGONAL FACET of the stone
 * inside pressing through the front (a lighter flat face, darker bevel planes round it), the cloth falling into soft
 * slack folds below; gold dashed stitching down both side seams; a soft velvet sheen. `face` returns the hexagon
 * (centre and radius) so a numeral or charm can sit on it. Small (< 44 px): silhouette, rope, hexagon only.
 */
const RV = {
  base: '#BC6A7E', lit: '#CF8697', hi: '#EBB0BD', mid: '#A7576D', dark: '#8C4258', deep: '#6E2E43', inner: '#5A2236', line: '#571F35',
  face: '#E6AEBB', faceHi: '#F6CFD7',
  gold: '#D9B45E', goldD: '#8A6A2A', goldHi: '#F6E3A6', goldLine: '#5A4012',
};
/** the numeral on the face: deep antique gold with a fine dark edge (≥ 4.5:1 against RV.face) */
export const POUCH_NUMERAL = { gold: '#5F4107', edge: '#2B1904', glint: '#A07A22', small: '#452E05', face: RV.face } as const;
/** the hexagonal face (point up): centre and corner radius, in the pouch's 100-unit box */
export const POUCH_FACE = { cx: 50, cy: 67, r: 18.5 } as const;
type P2 = [number, number];
const cubicPts = (a: P2, b: P2, c: P2, d: P2, n = 14): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const u = 1 - t;
    return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]] as P2;
  });
/** corners of the face (i = 0 top, clockwise) and of the bevel round it, where the stone's planes fall away */
function pouchHex(): { inner: P2[]; outer: P2[] } {
  const { cx, cy, r } = POUCH_FACE;
  const a = 0.866 * r;
  const inner: P2[] = [[cx, cy - r], [cx + a, cy - r / 2], [cx + a, cy + r / 2], [cx, cy + r], [cx - a, cy + r / 2], [cx - a, cy - r / 2]];
  const outer: P2[] = [[cx - 0.5, cy - r * 1.34], [cx + r * 1.3, cy - r * 0.74], [cx + r * 1.36, cy + r * 0.7], [cx + 0.5, cy + r * 1.3], [cx - r * 1.36, cy + r * 0.7], [cx - r * 1.3, cy - r * 0.74]];
  return { inner, outer };
}
export function velvetPouchMarkup(x: number, y: number, size: number, _o: { seed?: number; sil?: string[] } = {}): string {
  const s = size / 100;
  const small = size < 44;
  const fine = size >= 72;
  const T = (px: number, py: number) => `${f1(x + px * s)} ${f1(y + py * s)}`;
  const sw = (k: number, min = 0.6) => f1(Math.max(min, k * s));
  const fill = (d: string, c: string, op = 1) => `<path d="${d}" fill="${c}"${op < 1 ? ` opacity="${op}"` : ''}/>`;
  const line = (d: string, c: string, w: number, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${sw(w)}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
  // a fold: a tapered stroke from a to b, bowed through c, w wide at its middle
  const fold = (a: P2, c: P2, b: P2, w: number, col: string, op = 1) => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    const nx = (-dy / l) * w;
    const ny = (dx / l) * w;
    return fill(`M${T(a[0], a[1])}Q${T(c[0] + nx, c[1] + ny)} ${T(b[0], b[1])}Q${T(c[0] - nx, c[1] - ny)} ${T(a[0], a[1])}Z`, col, op);
  };
  const OUT = small ? 2.2 : 1.6;
  let m = `<ellipse cx="${f1(x + 50 * s)}" cy="${f1(y + 96.4 * s)}" rx="${f1(40 * s)}" ry="${f1(3.6 * s)}" fill="#000000" opacity=".38"/>`;

  // ---- the opening behind the front ruffle: the far rim and the dark inside
  const back = `M${T(29.4, 10)}C${T(30, 4.6)} ${T(34.6, 1.8)} ${T(38.6, 3)}C${T(41.6, 3.9)} ${T(42.4, 6.4)} ${T(45, 6)}C${T(47.6, 5.6)} ${T(48.6, 2.4)} ${T(52.4, 2.6)}C${T(55.6, 2.8)} ${T(56, 5.8)} ${T(58.6, 5.6)}C${T(61.2, 5.4)} ${T(62.6, 2.6)} ${T(65.6, 3.4)}C${T(69.2, 4.3)} ${T(71.4, 7)} ${T(71.4, 11)}L${T(69, 17)}H${f1(x + 32 * s)}Z`;
  m += `<path d="${back}" fill="${RV.dark}" stroke="${RV.line}" stroke-width="${sw(OUT)}" stroke-linejoin="round"/>`;
  if (_o.sil) _o.sil.push(back);
  m += fill(`M${T(30.6, 11.5)}C${T(37, 7.4)} ${T(45, 9)} ${T(51, 8.6)}C${T(57, 8.2)} ${T(64.6, 7.4)} ${T(70.4, 11)}L${T(68, 17)}H${f1(x + 33 * s)}Z`, RV.inner);
  if (!small) m += fill(`M${T(59.6, 6)}C${T(61.6, 5.6)} ${T(63, 3.6)} ${T(65.4, 4.3)}C${T(68.4, 5.1)} ${T(70.2, 7.4)} ${T(70.5, 10.4)}C${T(67, 8)} ${T(63, 7.4)} ${T(59.4, 7.7)}Z`, RV.mid) + fill(`M${T(46, 6.3)}C${T(48, 5.8)} ${T(49.2, 3.4)} ${T(52.2, 3.5)}C${T(54.6, 3.6)} ${T(55.4, 5.6)} ${T(57, 6.3)}C${T(53.6, 7.6)} ${T(49.6, 8)} ${T(46, 7.8)}Z`, RV.mid);

  // ---- the body: a narrow neck, sloping shoulders, a wide sack sitting on its flat bottom with two corner ears
  const L1 = `C${T(33.5, 34.5)} ${T(23.5, 41)} ${T(19.5, 51.5)}C${T(16, 60.5)} ${T(13, 70)} ${T(13, 80)}`;
  const L2 = `C${T(13, 86)} ${T(11, 90)} ${T(12.5, 93)}`;
  const BOT = `Q${T(17, 96.5)} ${T(25, 94.8)}C${T(33, 93.4)} ${T(40, 96.8)} ${T(50, 96.8)}C${T(60, 96.8)} ${T(67, 93.4)} ${T(75, 94.8)}Q${T(83, 96.5)} ${T(87.5, 93)}`;
  const R2 = `C${T(89, 90)} ${T(87, 86)} ${T(87, 80)}`;
  const R1 = `C${T(87, 70)} ${T(84, 60.5)} ${T(80.5, 51.5)}C${T(76.5, 41)} ${T(66.5, 34.5)} ${T(58, 30.5)}`;
  const body = `M${T(42, 30.5)}${L1}${L2}${BOT}${R2}${R1}Z`;
  m += fill(body, RV.base);
  // one light, upper left: the left flank lit, the right flank and the underside in shade
  m += fill(`M${T(42, 30.5)}${L1}C${T(13, 84)} ${T(12.6, 87)} ${T(12.2, 90)}C${T(17, 80)} ${T(20, 67)} ${T(27, 55)}C${T(32, 46)} ${T(38, 38)} ${T(45, 31)}Z`, RV.lit);
  m += fill(`M${T(58, 30.5)}C${T(66.5, 34.5)} ${T(76.5, 41)} ${T(80.5, 51.5)}C${T(84, 60.5)} ${T(87, 70)} ${T(87, 80)}C${T(87, 86)} ${T(89, 90)} ${T(87.5, 93)}C${T(82, 84)} ${T(80, 68)} ${T(73, 55)}C${T(68.5, 46)} ${T(62, 38)} ${T(55, 31)}Z`, RV.mid);
  m += fill(`M${T(12.5, 93)}${BOT}C${T(80, 89.6)} ${T(70, 88.4)} ${T(61, 90.8)}C${T(53, 92.8)} ${T(43, 92.6)} ${T(35, 90.4)}C${T(27, 88.2)} ${T(18, 89.4)} ${T(12.5, 93)}Z`, RV.dark);

  // ---- the stone: a hexagonal face pressing the cloth flat, six planes falling away from it
  const { cx, cy, r } = POUCH_FACE;
  const { inner, outer } = pouchHex();
  const a = 0.866 * r;
  // planes facing: up-right, right, down-right, down-left, left, up-left
  const plane = ['#C87D90', '#A7576D', '#843951', '#9A4A61', '#C67A8D', '#DA9AA9'];
  for (let i = 0; i < 6; i++) {
    const k = (i + 1) % 6;
    m += `<polygon points="${[outer[i]!, outer[k]!, inner[k]!, inner[i]!].map(([px, py]) => `${f1(x + px * s)},${f1(y + py * s)}`).join(' ')}" fill="${plane[i]}"/>`;
  }
  m += `<polygon points="${inner.map(([px, py]) => `${f1(x + px * s)},${f1(y + py * s)}`).join(' ')}" fill="${RV.face}"/>`;
  const P = (p: P2) => T(p[0], p[1]);
  if (!small) {
    // the worn sheen on the flat face
    m += fill(`M${T(cx - a + 1.2, cy - r * 0.5 + 0.9)}L${T(cx - 0.4, cy - r + 1.5)}L${T(cx + a * 0.42, cy - r * 0.76 + 1.2)}L${T(cx - a + 1.2, cy - r * 0.08)}Z`, RV.faceHi, 0.6);
    // ridges: lit where a ridge faces the light, dark where it turns away
    m += line(`M${P(inner[4]!)}L${P(inner[5]!)}L${P(inner[0]!)}L${P(inner[1]!)}`, RV.faceHi, 0.8);
    m += line(`M${P(inner[1]!)}L${P(inner[2]!)}L${P(inner[3]!)}L${P(inner[4]!)}`, RV.deep, 0.8);
    m += line(`M${P(inner[5]!)}L${P(outer[5]!)}M${P(inner[0]!)}L${P(outer[0]!)}`, RV.hi, 0.8, ' opacity=".8"');
    m += line(`M${P(inner[1]!)}L${P(outer[1]!)}M${P(inner[2]!)}L${P(outer[2]!)}M${P(inner[3]!)}L${P(outer[3]!)}M${P(inner[4]!)}L${P(outer[4]!)}`, RV.deep, 0.8, ' opacity=".75"');
    // cloth pulled taut from the gathered neck down to the stone's upper corners
    m += fold([44.4, 35.2], [36.5, 39.5], [outer[5]![0] + 0.5, outer[5]![1] - 1], 2.1, RV.deep, 0.85);
    m += fold([46.6, 36], [43.4, 40.5], [40.6, 46.6], 1.5, RV.deep, 0.8);
    m += fold([50, 36.4], [50.3, 39.5], [outer[0]![0], outer[0]![1]], 1.5, RV.deep, 0.85);
    m += fold([53.4, 36], [56.6, 40.5], [59.4, 46.6], 1.5, RV.deep, 0.8);
    m += fold([55.6, 35.2], [63.5, 39.5], [outer[1]![0] - 0.5, outer[1]![1] - 1], 2.1, RV.deep, 0.85);
    m += fold([45.4, 36.4], [40.5, 40], [34, 47.5], 1.2, RV.hi, 0.8);
    m += fold([48.3, 36.6], [47.2, 40], [45.6, 44.6], 1, RV.hi, 0.75);
    m += fold([51.8, 36.6], [53.6, 40], [55.4, 44.6], 0.8, RV.hi, 0.55);
    // slack cloth below the stone: it sags from the lower corners to the sack's ears and bunches on the ground
    m += fold([outer[4]![0], outer[4]![1]], [17.4, 84.5], [15.6, 91.8], 1.9, RV.deep, 0.85);
    m += fold([outer[2]![0], outer[2]![1]], [82.6, 84.5], [84.4, 91.8], 1.9, RV.deep, 0.9);
    m += fold([outer[5]![0], outer[5]![1]], [20.4, 55.6], [17.4, 60], 1.1, RV.deep, 0.6);
    m += fold([outer[1]![0], outer[1]![1]], [79.6, 55.6], [82.6, 60], 1.1, RV.deep, 0.7);
    m += fold([29, 95], [31.4, 91.4], [37.4, 89.4], 1.3, RV.deep, 0.85);
    m += fold([72.6, 95], [69.4, 91.6], [64, 90], 1.3, RV.deep, 0.85);
    m += fold([47.4, 96.4], [49, 93.6], [outer[3]![0], outer[3]![1]], 1.1, RV.deep, 0.8);
    m += fold([57, 96.2], [58, 94.2], [60.6, 92.6], 0.8, RV.deep, 0.7);
    // gold dashed stitching down both side seams
    const dash = ` stroke-dasharray="${f1(2 * s)} ${f1(1.7 * s)}"`;
    m += `<path d="M${T(40.6, 34.6)}C${T(34.5, 38.6)} ${T(27.6, 45)} ${T(24, 53.6)}C${T(20.2, 62)} ${T(16.7, 71)} ${T(16.6, 80)}C${T(16.6, 85)} ${T(15.6, 88.6)} ${T(16.2, 92)}M${T(59.4, 34.6)}C${T(65.5, 38.6)} ${T(72.4, 45)} ${T(76, 53.6)}C${T(79.8, 62)} ${T(83.3, 71)} ${T(83.4, 80)}C${T(83.4, 85)} ${T(84.4, 88.6)} ${T(83.8, 92)}" fill="none" stroke="${RV.gold}" stroke-width="${sw(0.9)}"${dash}/>`;
  }
  m += `<path d="${body}" fill="none" stroke="${RV.line}" stroke-width="${sw(OUT)}" stroke-linejoin="round"/>`;
  if (_o.sil) _o.sil.push(body);

  // ---- the ruffle: the front of the mouth, flaring above the tie into four soft lobes
  const RIM = `C${T(27.2, 8.6)} ${T(30, 5.6)} ${T(33.6, 6.4)}C${T(37.4, 7.2)} ${T(38.4, 13.2)} ${T(42, 13.6)}C${T(45, 13.9)} ${T(45, 9.4)} ${T(48, 9.4)}C${T(50.6, 9.4)} ${T(50.4, 14.2)} ${T(53.4, 14.2)}C${T(56.8, 14.2)} ${T(57.4, 7.6)} ${T(61.4, 7.6)}C${T(64.6, 7.6)} ${T(64, 12.6)} ${T(66.4, 12.4)}C${T(68.4, 12.2)} ${T(68.6, 7.4)} ${T(71.2, 7.6)}C${T(73.8, 7.8)} ${T(73, 11.4)} ${T(72.6, 13.4)}`;
  const ruff = `M${T(42, 30.5)}C${T(38, 27)} ${T(28.6, 21)} ${T(27.6, 12.5)}${RIM}C${T(71, 21.4)} ${T(62, 27)} ${T(58, 30.5)}Z`;
  m += fill(ruff, RV.base);
  // the lit side of each lobe, the last lobe turning into shade
  m += fill(`M${T(42, 30.5)}C${T(38, 27)} ${T(28.6, 21)} ${T(27.6, 12.5)}C${T(27.4, 9.6)} ${T(29, 7.2)} ${T(31.4, 6.5)}C${T(31.4, 15)} ${T(37.6, 24)} ${T(44.6, 30.5)}Z`, RV.lit);
  m += fill(`M${T(58, 30.5)}C${T(62, 27)} ${T(71, 21.4)} ${T(72.6, 13.4)}C${T(72.9, 11.8)} ${T(73.4, 9.6)} ${T(72.4, 8.2)}C${T(69.6, 8.8)} ${T(69.6, 12)} ${T(67.6, 12.6)}C${T(66, 20)} ${T(59.8, 26.4)} ${T(55.4, 30.5)}Z`, RV.mid);
  if (!small) {
    m += fill(`M${T(44.6, 12.6)}C${T(45.4, 10.6)} ${T(46.2, 9.6)} ${T(47.6, 9.4)}C${T(47, 17)} ${T(47.6, 24)} ${T(48.6, 30.5)}H${f1(x + 46.8 * s)}C${T(45.2, 24)} ${T(44.4, 18)} ${T(44.6, 12.6)}Z`, RV.lit);
    m += fill(`M${T(56.4, 11.6)}C${T(57.6, 9)} ${T(59, 7.8)} ${T(61, 7.6)}C${T(60, 16)} ${T(56.4, 24)} ${T(53.4, 30.5)}H${f1(x + 51.8 * s)}C${T(54.2, 24)} ${T(56.2, 17.6)} ${T(56.4, 11.6)}Z`, RV.lit);
    // pleats: from each dip of the rim down into the tie
    m += fold([42, 13.9], [42.2, 22.5], [45.8, 29.8], 1.5, RV.deep, 0.9);
    m += fold([53.4, 14.5], [52.6, 22.5], [50.6, 29.8], 1.5, RV.deep, 0.9);
    m += fold([66.4, 12.7], [62.4, 22], [55.6, 29.8], 1.5, RV.deep, 0.9);
    m += fold([34, 15.6], [37.4, 23.4], [43.4, 29.8], 0.8, RV.deep, 0.55);
    m += fold([48.4, 17.6], [48, 24], [48.4, 29.8], 0.7, RV.deep, 0.55);
    m += fold([60.6, 16.4], [57.4, 24], [53.2, 29.8], 0.7, RV.deep, 0.55);
    // the rolled lip of the rim catching the light
    m += line(`M${T(29.6, 10.6)}C${T(29.8, 8.6)} ${T(31.6, 7.6)} ${T(33.4, 8)}M${T(45.6, 12)}C${T(46.2, 11)} ${T(47.2, 10.8)} ${T(48.2, 10.9)}M${T(57.6, 11.4)}C${T(58.4, 9.8)} ${T(59.8, 9.2)} ${T(61.4, 9.2)}`, RV.faceHi, 0.9, ' opacity=".9"');
    if (fine) m += `<path d="M${T(30.8, 13.8)}C${T(32, 20)} ${T(37.4, 25)} ${T(42.4, 29)}" fill="none" stroke="${RV.gold}" stroke-width="${sw(0.9)}" stroke-dasharray="${f1(2 * s)} ${f1(1.7 * s)}"/>`;
  }
  m += `<path d="${ruff}" fill="none" stroke="${RV.line}" stroke-width="${sw(OUT)}" stroke-linejoin="round"/>`;
  if (_o.sil) _o.sil.push(ruff);

  // ---- the twisted gold rope: two turns round the neck, a knot, a loose bow, two ends with a bead and a tassel
  const rope = (p: P2[], w: number): string => {
    const d = `M${p.map(([a, b]) => T(a, b)).join('L')}`;
    let o = line(d, RV.goldLine, w + (small ? 1.6 : 1.1)) + line(d, RV.gold, w);
    if (small) return o;
    o += line(`M${p.map(([a, b]) => T(a - w * 0.14, b - w * 0.2)).join('L')}`, RV.goldHi, w * 0.3, ' opacity=".8"');
    // the twist: slanted strand marks at even steps along the rope
    let acc = 0;
    let next = w * 0.55;
    let td = '';
    for (let i = 1; i < p.length; i++) {
      const [ax, ay] = p[i - 1]!;
      const [bx, by] = p[i]!;
      const l = Math.hypot(bx - ax, by - ay);
      if (l === 0) continue;
      const tx = (bx - ax) / l;
      const ty = (by - ay) / l;
      while (next <= acc + l) {
        const f = next - acc;
        const px = ax + tx * f;
        const py = ay + ty * f;
        const hw = w * 0.5;
        const sl = w * 0.32;
        td += `M${T(px - ty * hw - tx * sl, py + tx * hw - ty * sl)}L${T(px + ty * hw + tx * sl, py - tx * hw + ty * sl)}`;
        next += w * 0.85;
      }
      acc += l;
    }
    return o + `<path d="${td}" fill="none" stroke="${RV.goldD}" stroke-width="${sw(0.6, 0.5)}"/>`;
  };
  const RW = small ? 3.4 : 2.5;
  const K: P2 = [60.4, 32.4];
  if (small) m += rope(cubicPts([40.6, 31], [46, 33.8], [54, 33.8], [59.4, 31], 8), 4.4);
  else {
    m += rope(cubicPts([40.4, 32.6], [46, 35.6], [54, 35.6], [60, 33], 16), RW);
    m += rope(cubicPts([40.8, 29.8], [46, 32.8], [54, 32.8], [60, 30.6], 16), RW);
  }
  const tassel = (tx: number, ty: number, tilt: number) => {
    const g = (d: string) => `<g transform="rotate(${tilt} ${f1(x + tx * s)} ${f1(y + ty * s)})">${d}</g>`;
    if (small) return `<circle cx="${f1(x + tx * s)}" cy="${f1(y + ty * s)}" r="${f1(2.6 * s)}" fill="${RV.gold}" stroke="${RV.goldLine}" stroke-width="${sw(1.2)}"/>`;
    let t = `<path d="M${T(tx - 1.3, ty + 1.4)}L${T(tx - 2.5, ty + 7)}Q${T(tx, ty + 8.2)} ${T(tx + 2.5, ty + 7)}L${T(tx + 1.3, ty + 1.4)}Z" fill="${RV.gold}" stroke="${RV.goldLine}" stroke-width="${sw(0.7)}" stroke-linejoin="round"/>`;
    t += `<path d="M${T(tx - 0.7, ty + 3)}L${T(tx - 1.1, ty + 7)}M${T(tx + 0.6, ty + 3)}L${T(tx + 0.9, ty + 7)}" fill="none" stroke="${RV.goldD}" stroke-width="${sw(0.6, 0.5)}"/>`;
    t += `<circle cx="${f1(x + tx * s)}" cy="${f1(y + ty * s)}" r="${f1(2.1 * s)}" fill="${RV.gold}" stroke="${RV.goldLine}" stroke-width="${sw(0.7)}"/>`;
    t += `<circle cx="${f1(x + (tx - 0.7) * s)}" cy="${f1(y + (ty - 0.7) * s)}" r="${f1(0.75 * s)}" fill="${RV.goldHi}"/>`;
    return g(t);
  };
  // the bow: a round loop to the right, a smaller one hanging, then the two ends
  m += rope([...cubicPts(K, [65, 24.6], [76.4, 23.6], [76.6, 30.4], 16), ...cubicPts([76.6, 30.4], [76.8, 36.6], [67, 36], [61, 33], 16).slice(1)], small ? 3 : 2.2);
  if (!small) m += rope([...cubicPts(K, [56.4, 35.6], [52.6, 42.4], [55.4, 45], 12), ...cubicPts([55.4, 45], [58.4, 47.4], [60.4, 39], [60.6, 33.4], 12).slice(1)], 2.2);
  m += rope(cubicPts(K, [63.6, 36.6], [65.6, 41], [65.4, 46.6], 12), small ? 3 : 2.2);
  if (!small) m += rope(cubicPts(K, [66, 34], [71, 36.6], [72.4, 40.6], 12), 2.2);
  m += tassel(65.4, small ? 48 : 47.8, 2);
  if (!small) m += tassel(72.7, 41.8, -12);
  // the knot
  m += `<ellipse cx="${f1(x + K[0] * s)}" cy="${f1(y + K[1] * s)}" rx="${f1((small ? 3 : 2.5) * s)}" ry="${f1((small ? 3.2 : 2.9) * s)}" fill="${RV.gold}" stroke="${RV.goldLine}" stroke-width="${sw(small ? 1.2 : 0.8)}"/>`;
  if (!small) m += line(`M${T(K[0] - 1.4, K[1] - 0.6)}L${T(K[0] + 0.6, K[1] - 2)}M${T(K[0] - 1, K[1] + 1.4)}L${T(K[0] + 1.4, K[1] - 0.4)}`, RV.goldD, 0.6) + `<circle cx="${f1(x + (K[0] - 0.9) * s)}" cy="${f1(y + (K[1] - 1.3) * s)}" r="${f1(0.6 * s)}" fill="${RV.goldHi}"/>`;
  return m;
}

const SMALL_POUCH = { velvet: RV.base, lit: RV.lit, mid: RV.mid, deep: RV.line, inner: RV.inner, face: RV.face, faceHi: RV.faceHi, gold: RV.gold, goldD: RV.goldLine, thread: POUCH_NUMERAL.small } as const;
// ---------------------------------------------------------------- bold condensed numerals (16 units high)
const GLYPH: Record<string, { w: number; d: (x: number) => string }> = {
  I: { w: 2.6, d: (x) => `M${f1(x + 1.3)} 0V16` },
  V: { w: 8, d: (x) => `M${f1(x)} 0L${f1(x + 4)} 16L${f1(x + 8)} 0` },
  X: { w: 8, d: (x) => `M${f1(x)} 0L${f1(x + 8)} 16M${f1(x + 8)} 0L${f1(x)} 16` },
};
/** numeral strokes, 16 units high, condensed; returns path and width in units */
export function boldNumeral(n: number): { d: string; w: number } {
  const r = romanNumeral(n);
  let d = '';
  let x = 0;
  for (const ch of r) {
    const g = GLYPH[ch]!;
    d += g.d(x);
    x += g.w + 1.7;
  }
  return { d, w: x - 1.7 };
}

/** the Hidden Stone below 40 px, drawn for its size: the sack's silhouette, a three-lobe ruffle with its dark
 * mouth, the gold rope with one beaded end, and a hexagonal face that widens with the numeral; bold condensed
 * numerals in deep antique gold so Ⅶ and Ⅷ read at 28 and 20 px */
export function smallVelvetPouchMarkup(n: number, x: number, y: number, size: number, sil?: string[]): string {
  const s = size / 100;
  const T = (px: number, py: number) => `${f1(x + px * s)} ${f1(y + py * s)}`;
  const sw = (k: number) => f1(Math.max(0.7, k * s));
  const C = SMALL_POUCH;
  let m = `<ellipse cx="${f1(x + 50 * s)}" cy="${f1(y + 96.4 * s)}" rx="${f1(38 * s)}" ry="${f1(3.6 * s)}" fill="#000000" opacity=".35"/>`;
  // the mouth behind the ruffle
  const back = `M${T(31, 12)}Q${T(40, 2)} ${T(50, 6)}Q${T(60, 2)} ${T(69, 12)}L${T(66, 18)}H${f1(x + 34 * s)}Z`;
  m += `<path d="${back}" fill="${C.inner}" stroke="${C.deep}" stroke-width="${sw(3)}" stroke-linejoin="round"/>`;
  const body = `M${T(42, 31)}C${T(26, 40)} ${T(13, 60)} ${T(13, 80)}C${T(13, 87)} ${T(10.5, 91)} ${T(13, 94)}Q${T(18, 96.6)} ${T(26, 95.4)}H${f1(x + 74 * s)}Q${T(82, 96.6)} ${T(87, 94)}C${T(89.5, 91)} ${T(87, 87)} ${T(87, 80)}C${T(87, 60)} ${T(74, 40)} ${T(58, 31)}Z`;
  m += `<path d="${body}" fill="${C.velvet}"/>`;
  m += `<path d="M${T(42, 31)}C${T(26, 40)} ${T(13, 60)} ${T(13, 80)}C${T(13, 84)} ${T(12.4, 87)} ${T(12.4, 89)}C${T(18, 70)} ${T(26, 50)} ${T(46, 31.4)}Z" fill="${C.lit}"/>`;
  m += `<path d="M${T(58, 31)}C${T(74, 40)} ${T(87, 60)} ${T(87, 80)}C${T(87, 87)} ${T(89.5, 91)} ${T(87, 94)}Q${T(82, 96.6)} ${T(74, 95.4)}H${f1(x + 26 * s)}Q${T(18, 96.6)} ${T(13, 94)}C${T(30, 88)} ${T(66, 90)} ${T(76, 86)}C${T(82, 74)} ${T(74, 50)} ${T(54, 31.4)}Z" fill="${C.mid}"/>`;
  m += `<path d="${body}" fill="none" stroke="${C.deep}" stroke-width="${sw(3.2)}" stroke-linejoin="round"/>`;
  // ruffle: three lobes
  const ruff = `M${T(42, 31)}C${T(36, 26)} ${T(27, 21)} ${T(28, 12)}Q${T(36, 3.5)} ${T(42.5, 13)}Q${T(50, 5)} ${T(57.5, 13)}Q${T(64, 3.5)} ${T(72, 12)}C${T(73, 21)} ${T(64, 26)} ${T(58, 31)}Z`;
  m += `<path d="${ruff}" fill="${C.velvet}"/>`;
  m += `<path d="M${T(42, 31)}C${T(36, 26)} ${T(27, 21)} ${T(28, 12)}Q${T(31, 8.6)} ${T(34.4, 8)}C${T(34, 18)} ${T(40, 26)} ${T(46, 31)}Z" fill="${C.lit}"/>`;
  m += `<path d="${ruff}" fill="none" stroke="${C.deep}" stroke-width="${sw(3)}" stroke-linejoin="round"/>`;
  if (sil) sil.push(body, ruff, back);
  // rope, and one end with its bead
  const band = `M${T(39.6, 31.4)}Q${T(50, 35.6)} ${T(60.4, 31.4)}`;
  const end = `M${T(60.4, 32)}Q${T(68, 36)} ${T(68, 44)}`;
  m += `<path d="${band}${end}" fill="none" stroke="${C.goldD}" stroke-width="${sw(8.4)}" stroke-linecap="round"/>`;
  m += `<path d="${band}" fill="none" stroke="${C.gold}" stroke-width="${sw(5.6)}" stroke-linecap="round"/>`;
  m += `<path d="${end}" fill="none" stroke="${C.gold}" stroke-width="${sw(4.6)}" stroke-linecap="round"/>`;
  // the face: a point-up hexagon that stretches sideways for wide numerals
  const { d, w } = boldNumeral(n);
  // Opus 11: 37 (was 30): in a fact on a phone the numeral stands about 12 px tall
  const gh = 37; // numeral height in pouch units
  const k = Math.min(gh / 16, 58 / w); // the widest (Ⅷ) keeps inside the face
  const half = Math.min(34, Math.max(19.5, (w * k) / 2 + 5.5));
  const cx = 50;
  const cy = POUCH_FACE.cy - 1.5;
  const hh = 26.5;
  const hex = [
    [cx, cy - hh], [cx + half, cy - hh / 2], [cx + half, cy + hh / 2], [cx, cy + hh], [cx - half, cy + hh / 2], [cx - half, cy - hh / 2],
  ].map(([px, py]) => `${f1(x + px! * s)},${f1(y + py! * s)}`).join(' ');
  m += `<polygon points="${hex}" fill="${C.face}" stroke="${C.deep}" stroke-width="${sw(1.4)}" stroke-linejoin="round"/>`;
  m += `<path d="M${T(cx - half, cy + hh / 2)}V${f1(y + (cy - hh / 2) * s)}L${T(cx, cy - hh)}L${T(cx + half, cy - hh / 2)}" fill="none" stroke="${C.faceHi}" stroke-width="${sw(1.6)}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const kk = k * s;
  const tx = x + (cx - (w * k) / 2) * s;
  const ty = y + cy * s - 8 * kk;
  // one dark antique-gold stroke, no edge: at this size an edge would close the gaps between the strokes
  m += `<path d="${d}" transform="translate(${f1(tx)} ${f1(ty)}) scale(${kk.toFixed(3)})" fill="none" stroke="${C.thread}" stroke-width="2.5" stroke-linejoin="miter" stroke-linecap="butt"/>`;
  return m;
}

/** the outline paths of the velvet pouch as drawn at this size (sack, ruffle, far rim): stroke them wide behind the
 * pouch for an ink line or a ring that follows the drawing exactly */
export function velvetPouchSilhouette(x: number, y: number, size: number): string[] {
  const sil: string[] = [];
  if (size < 40) smallVelvetPouchMarkup(1, x, y, size, sil);
  else velvetPouchMarkup(x, y, size, { sil });
  return sil;
}

export function hiddenStoneMarkup(n: number, x: number, y: number, size: number, mark: HiddenMark = 'roman', rock: RockStyle | 'cotton' | 'velvet' = 'velvet'): string {
  const s = size / 100;
  const small = size < 40;
  if (rock === 'velvet' && mark === 'roman' && size < 40) return smallVelvetPouchMarkup(n, x, y, size);
  if (rock === 'velvet') {
    let v = velvetPouchMarkup(x, y, size, { seed: n });
    const { cx, cy, r } = POUCH_FACE;
    if (mark === 'roman') {
      // the numeral on the hexagonal face, large and serifed
      const { d, w } = romanPaths(romanNumeral(n), true);
      const hgt = r * (size < 52 ? 1.08 : 0.98);
      const kk = Math.min(hgt / 16, (r * (size < 52 ? 1.56 : 1.45)) / w) * s;
      const tx = x + cx * s - (w * kk) / 2;
      const ty = y + cy * s - 8 * kk;
      // deep antique gold with a fine dark edge, so it stands clear of the light face; a thin glint when large
      const swn = (size < 52 ? 2.5 : 1.8) * Math.sqrt(((hgt / 16) * s) / kk);
      const tf = `transform="translate(${f1(tx)} ${f1(ty)}) scale(${kk.toFixed(3)})" fill="none" stroke-linecap="square" stroke-linejoin="miter"`;
      v += `<path d="${d}" ${tf} stroke="${POUCH_NUMERAL.edge}" stroke-width="${(swn + (size < 52 ? 0.7 : 0.9)).toFixed(2)}"/>`;
      v += `<path d="${d}" ${tf} stroke="${POUCH_NUMERAL.gold}" stroke-width="${swn.toFixed(2)}"/>`;
      if (size >= 72) v += `<path d="${d}" transform="translate(${f1(tx - 0.28 * kk)} ${f1(ty - 0.28 * kk)}) scale(${kk.toFixed(3)})" fill="none" stroke="${POUCH_NUMERAL.glint}" stroke-width=".42" stroke-linecap="butt"/>`;
      return v;
    }
    if (mark === 'planet') {
      const k = (r * 1.3 * s) / 40;
      v += `<path d="${PLANETS[(n - 1) % PLANETS.length]}" transform="translate(${f1(x + cx * s - 20 * k)} ${f1(y + cy * s - 20 * k)}) scale(${k.toFixed(3)})" fill="none" stroke="#F3D88E" stroke-width="${f1(small ? 5 : 3.8)}" stroke-linecap="round" stroke-linejoin="round"/>`;
      return v;
    }
    const k = (r * 0.12 * s);
    v += `<path d="${SIGILS[(n - 1) % SIGILS.length]}" transform="translate(${f1(x + cx * s)} ${f1(y + cy * s)}) scale(${k.toFixed(3)})" fill="none" stroke="#F3D88E" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
    return v;
  }
  let o = rock === 'cotton' ? cottonPouchMarkup(null, x, y, size) : rockPouchMarkup(x, y, size, n, rock);
  const face = rock === 'cotton' ? null : rockShape(n, rock).F;
  const fc: Pt = face ? [face.reduce((a, q) => a + q[0], 0) / 4, face.reduce((a, q) => a + q[1], 0) / 4] : [50, 70];
  if (mark === 'tag') {
    // a bronze tag hanging from the cord, stamped with a sigil
    const tx = x + 74 * s;
    const ty = y + 66 * s;
    const r = (small ? 14 : 11) * s;
    o += `<path d="M${f1(x + 62 * s)} ${f1(y + 41 * s)}Q${f1(x + 72 * s)} ${f1(y + 50 * s)} ${f1(tx)} ${f1(ty - r)}" fill="none" stroke="#E9C77E" stroke-width="${f1(Math.max(1, 2 * s))}"/>`;
    o += `<circle cx="${f1(tx)}" cy="${f1(ty)}" r="${f1(r)}" fill="#C29A6B" stroke="#4A3018" stroke-width="${f1(Math.max(0.8, 1.6 * s))}"/>`;
    o += `<path d="${SIGILS[(n - 1) % SIGILS.length]}" transform="translate(${f1(tx)} ${f1(ty)}) scale(${(r / 5.5).toFixed(3)})" fill="none" stroke="#3A2414" stroke-width="${f1(1.6)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    return o;
  }
  // the cream patch, stitched on the front of the pouch, sized to its mark
  const glyphW = mark === 'planet' ? 16 : Math.max(8, romanPaths(romanNumeral(n)).w);
  const ph = rock === 'cotton' ? (small ? 34 : 30) : small ? 28 : 22;
  const pw = Math.min(rock === 'cotton' ? 62 : 40, Math.max(small ? 28 : 20, (glyphW / 16) * ph * 0.78 + 10));
  const cx = x + fc[0] * s;
  const cy = y + fc[1] * s;
  o += `<rect x="${f1(cx - (pw / 2) * s)}" y="${f1(cy - (ph / 2) * s)}" width="${f1(pw * s)}" height="${f1(ph * s)}" rx="${f1(6 * s)}" fill="${PATCH}" stroke="${THREAD}" stroke-width="${f1(Math.max(0.6, 1.2 * s))}"${small ? '' : ` stroke-dasharray="${f1(2.5 * s)} ${f1(1.8 * s)}"`}/>`;
  if (mark === 'planet') {
    const k = ((ph - 8) * s) / 40;
    o += `<path d="${PLANETS[(n - 1) % PLANETS.length]}" transform="translate(${f1(cx - 20 * k)} ${f1(cy - 20 * k)}) scale(${k.toFixed(3)})" fill="none" stroke="${THREAD}" stroke-width="${f1(small ? 5 : 3.6)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    return o;
  }
  const { d, w } = romanPaths(romanNumeral(n));
  const k = ((ph - 10) * s) / 16;
  const kk = Math.min(k, ((pw - 8) * s) / w);
  const bars = '';
  const sw = (small ? 2.4 : 1.8) / Math.max(0.6, kk / s / 1.6);
  o += `<path d="${d}${bars}" transform="translate(${f1(cx - (w * kk) / 2)} ${f1(cy - 8 * kk)}) scale(${kk.toFixed(3)})" fill="none" stroke="${THREAD}" stroke-width="${f1(sw)}" stroke-linecap="butt" stroke-linejoin="miter"/>`;
  return o;
}
export function hiddenStoneSvg(n: number, size = 48, mark: HiddenMark = 'roman', o: { label?: string; rock?: RockStyle | 'cotton' | 'velvet' } = {}): string {
  const a = o.label ? `role="img" aria-label="${o.label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"';
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 ${f1(size)} ${f1(size)}" ${a} focusable="false" style="display:block;overflow:visible">${hiddenStoneMarkup(n, 0, 0, size, mark, o.rock)}</svg>`;
}

export function pouchSvg(shape: BottleShape, size = 48): string {
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 ${f1(size)} ${f1(size)}" aria-hidden="true" focusable="false" style="display:block;overflow:visible">${pouchMarkup(shape, 0, 0, size)}</svg>`;
}
export function pearlStoneSvg(shape: BottleShape, size = 48, style: 'cut' | 'engraved' = 'cut'): string {
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 ${f1(size)} ${f1(size)}" aria-hidden="true" focusable="false" style="display:block;overflow:visible">${pearlStoneMarkup(shape, 0, 0, size, style)}</svg>`;
}

export function whiteStoneSvg(size = 48, sigil = 1, o: { rose?: boolean; label?: string } = {}): string {
  const a = o.label ? `role="img" aria-label="${o.label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"';
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 ${f1(size)} ${f1(size)}" ${a} focusable="false" style="display:block;overflow:visible">${whiteStoneMarkup(0, 0, size, sigil, o.rose)}</svg>`;
}
const CORD = '#D9CBA8';

/** how much larger than a stone's slot a pouch is drawn in a fact, and the box it then takes */
export const POUCH_GROW = 1.22;
export const pouchBox = (x: number, y: number, g: number): [number, number, number] => [x - (g * (POUCH_GROW - 1)) / 2, y - g * (POUCH_GROW - 1), g * POUCH_GROW];

function slotMarkup(sl: Slot, x: number, y: number, g: number, o: BottleOpts): { markup: string; tie: Pt } {
  if ('stone' in sl) return { markup: species(sl.stone, x, y, g, g), tie: [x + g * 0.62, y + g * 0.22] };
  if ('white' in sl) return { markup: whiteStoneMarkup(x, y, g, sl.white), tie: [x + g * 0.62, y + g * 0.26] };
  if ('rose' in sl) return { markup: whiteStoneMarkup(x, y, g, sl.rose, true), tie: [x + g * 0.62, y + g * 0.26] };
  if ('pearl' in sl) return { markup: pearlStoneMarkup(sl.pearl, x, y, g, sl.style ?? 'cut'), tie: [x + g * 0.6, y + g * 0.28] };
  if ('hidden' in sl) {
    // Opus 11: a pouch fills only three quarters of its box, so it is drawn POUCH_GROW larger, standing on the same line
    const [px, py, ps] = pouchBox(x, y, g);
    const sil = o.glass ? velvetPouchSilhouette(px, py, ps).join('') : '';
    const ink = sil ? `<path d="${sil}" fill="${o.glass}" stroke="${o.glass}" stroke-width="${f1(Math.max(1.8, ps * 0.07))}" stroke-linejoin="round"/>` : '';
    return { markup: `<g data-leaf="pouch">${ink}${hiddenStoneMarkup(sl.hidden, px, py, ps, sl.mark)}</g>`, tie: [px + ps * 0.6, py + ps * 0.33] };
  }
  if ('pouch' in sl) return { markup: pouchMarkup(sl.pouch, x, y, g), tie: [x + g * 0.56, y + g * 0.36] };
  const b = bottleMarkup(sl.bottle, sl.kind, x, y, g, g, o);
  return { markup: b.markup, tie: b.neck };
}

/** fact() with the subject in a slot (same geometry as materials.fact, aspect 1.2) */
export function bottleFact(sl: Slot, family: string, value: string, x: number, y: number, w: number, h: number, o: BottleOpts = {}): string {
  const g = h * 0.82;
  const gx = x + w * 0.02;
  const gy = y + h - g;
  const s = slotMarkup(sl, gx, gy, g, o);
  const ts = h * 0.44;
  const [t, eye] = tag(family, value, x + w - ts * 0.45, y + ts * 0.55, ts);
  const [ax, ay] = s.tie;
  let out = s.markup;
  out += `<path d="M${f1(ax)} ${f1(ay)}Q${f1((ax + eye[0]) / 2)} ${f1(Math.min(ay, eye[1]) - h * 0.02)} ${f1(eye[0])} ${f1(eye[1])}" fill="none" stroke="${CORD}" stroke-width="${f1(Math.max(1, h * 0.018))}"/>`;
  out += circle(ax, ay, Math.max(1.5, h * 0.022), CORD);
  return out + t;
}

/** relation(): a scratches b, either side a stone or a bottle (aspect 2) */
export function bottleRelation(a: Slot, b: Slot, x: number, y: number, w: number, h: number, o: BottleOpts = {}): string {
  const g = h * 0.84;
  const A = slotMarkup(a, x, y + h - g, g, o);
  const B = slotMarkup(b, x + w - g, y + h - g, g, o);
  const a0: Pt = 'stone' in a ? [x + g * 0.6, y + h * 0.35] : A.tie;
  const b0: Pt = 'stone' in b ? [x + w - g * 0.6, y + h * 0.35] : B.tie;
  let out = A.markup + B.markup;
  out += `<path d="M${f1(a0[0])} ${f1(a0[1])}Q${f1(x + w / 2)} ${f1(y)} ${f1(b0[0])} ${f1(b0[1])}" fill="none" stroke="${CORD}" stroke-width="${f1(Math.max(1, h * 0.03))}"/>`;
  // a small file-mark at the cord's middle points from the scratcher to the scratched (left to right)
  const mx = x + w / 2;
  const my = (a0[1] + b0[1]) / 4 + y / 2 + h * 0.02;
  out += `<path d="M${f1(mx - h * 0.06)} ${f1(my - h * 0.07)}L${f1(mx + h * 0.05)} ${f1(my)}L${f1(mx - h * 0.06)} ${f1(my + h * 0.07)}" fill="none" stroke="${CORD}" stroke-width="${f1(Math.max(1, h * 0.03))}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return out;
}

// ---------------------------------------------------------------- the jar's badge
/** ∀ and ∃ on a 40 grid (stroked) */
/**
 * The ∀ / ∃ glyphs on the 40 grid of the connective seals (svg.glyphPath: ∧ spans 8–32). ∀ follows the lead's chosen
 * forall.svg proportions: legs 8.3–31.7 meeting at the point (y 33), crossbar at y 18.3 ending exactly on the legs
 * (no stubs); ∃ has three bars 12 units apart and a closed spine.
 */
export const QUANT_GLYPH: Record<Quant, string> = {
  all: 'M8.3 7L20 33L31.7 7M13.4 18.3H26.6',
  ex: 'M9 8H31V32H9M14 20H31',
};
/**
 * The badge on a quantifier jar's shoulder: the SAME red wax seal as the connective seals (vessels.ts seal(): a wax
 * blob in THEME.WAX, a darker rim and inner ring, a cream glyph), with ∀ or ∃ on it (lead, 13 Dec). The glyph stroke is
 * r × 0.086 (at least 1 px; ≈ forall.svg), lighter than the connective seals' single-stroke glyphs, so ∀'s crossbar and ∃'s three
 * bars stay open down to the smallest badge; below r 7 the inner ring is left out to give the glyph room.
 */
export function quantBadge(q: Quant, cx: number, cy: number, r: number): string {
  const d = blob(cx, cy, r, r * 0.96, Math.round(r * 7) + 3, 11, 0.07);
  const k = (r * 1.15) / 40;
  const sw = Math.max(1, r * 0.086); // ≈ 11.5% of the glyph's height, as in forall.svg (lead, 13 Dec)
  return (
    `<path d="${d}" fill="${THEME.WAX}" stroke="${THEME.WAXD}" stroke-width="${f1(Math.max(1, r * 0.08))}"/>` +
    (r >= 7 ? circle(cx, cy, r * 0.78, 'none', ` stroke="${THEME.WAXD}" stroke-width="${f1(Math.max(0.8, r * 0.05))}" opacity=".7"`) : '') +
    `<path d="${QUANT_GLYPH[q]}" transform="translate(${f1(cx - 20 * k)} ${f1(cy - 20 * k)}) scale(${k.toFixed(4)})" fill="none" stroke="${THEME.WAXINK}" stroke-width="${f1(sw / k)}" stroke-linecap="round" stroke-linejoin="round"/>`
  );
}

// ---------------------------------------------------------------- the four recipe cards' rail icons (48 grid, stroked)
/** ∀E pour: a bottle tipped over a stone · ∀I whiten: a clear bottle filling under a seal arc · ∃I tinge: a stone
 *  becoming a half-filled bottle · ∃E witness: a clear bottle inside a seal with a question hook */
export const Q_TOOL_PATHS = {
  pour: 'M8 8L20 4L26 14L16 22L8 16Z M17 22Q22 30 24 32 M14 42L24 32L34 42Z M30 30L34 26 M36 36L41 34',
  whiten: 'M24 6V12 M20 12H28 M18 16L30 16L36 34L24 44L12 34Z M14 30H34 M6 10Q24 -2 42 10',
  tinge: 'M6 40L14 30L22 40Z M26 30H34 M30 26L34 30L30 34 M36 16H44L46 44H34Z M35 32H45',
  witness: 'M8 24A16 16 0 1 1 40 24A16 16 0 1 1 8 24 M20 16L28 16L32 28L24 36L16 28Z M21 25H27 M24 4V8',
} as const;
export function qToolIconSvg(k: keyof typeof Q_TOOL_PATHS, size = 26, color: string = THEME.TXT): string {
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 48 48" aria-hidden="true" focusable="false" style="display:block;flex:none"><path d="${Q_TOOL_PATHS[k]}" fill="none" stroke="${color}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
