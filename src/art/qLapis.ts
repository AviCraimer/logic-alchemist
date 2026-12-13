/**
 * DESIGN (not wired): the Philosopher's Stone finale, Lapis Philosophorum (design/lapis/LAPIS-DESIGN.md).
 *
 * The red Stone returns at the very end with its full meaning: it is made of everything the player learned to do.
 * The final level's goal bar holds the STONE UNCUT, seen from above: a pentagonal cut with five facets round a
 * dark table. Each facet lights when the proof uses its kind of step:
 *   white  · the white stone (Distillation, inside an Alkahest seal)
 *   rose   · a Hidden Stone (Fixation)
 *   silver · two names for one stone (Transmutation)
 *   umber  · the dry way (a dry-way step, Reduction)
 *   green  · your Tome (a page of your own; the Tome's ribbon)
 * When the goal is proved with all five, the table turns red: the gauge IS the Stone. The win plays the four
 * colours of the Work in the philosophical egg (the Alkahest egg, knot and all): nigredo, the peacock's tail,
 * albedo, citrinitas, rubedo; the Stone rises and is projected onto the codex, the Canon and the Tome.
 *
 *  - LAPIS_FACETS, FacetKey; lapisGemMarkup / lapisGemSvg(lit, size, o): the cut, its facets and its table.
 *  - facetChipSvg(key, size): the small facet diamond in a row's gutter (which facet this line lit).
 *  - greatEggMarkup / greatEggSvg(stage, size): the egg in each colour of the Work.
 *  - lapisSealSvg(size): the completion seal (the Stone in a gold ring inside the Ouroboros).
 *  - finaleNodeSvg(state, size): the level-list node: locked (a dark egg) · open (the egg glowing) · done (the Stone).
 *  - LAPIS_FRAMES, LAPIS_COPY.
 * Deterministic SVG strings; no ids, gradients, <text> or images.
 */
import { f1, mix } from './svg';
import { ouroborosMarkup } from './w8Stone';

export type FacetKey = 'white' | 'rose' | 'silver' | 'dry' | 'tome';
export const LAPIS_FACETS: readonly { key: FacetKey; col: string; name: string; source: string }[] = [
  { key: 'white', col: '#F4F6FB', name: 'the white stone', source: 'Distillation, inside an Alkahest seal' },
  { key: 'rose', col: '#EE86B4', name: 'a Hidden Stone', source: 'Fixation' },
  { key: 'silver', col: '#B8C6D6', name: 'two names, one stone', source: 'Transmutation' },
  { key: 'dry', col: '#D9A05B', name: 'the dry way', source: 'a dry-way step (Reduction)' },
  { key: 'tome', col: '#5FB49C', name: 'your Tome', source: 'a page of your own Tome' },
];
const RED = '#C0392B';
const RED_D = '#7A1E16';
const RED_HI = '#F08070';
const DARK = '#2A2433';
const DARK_EDGE = '#4A3F5C';

const pent = (cx: number, cy: number, r: number, rot = -90) => [0, 1, 2, 3, 4].map((i) => [cx + r * Math.cos(((rot + i * 72) * Math.PI) / 180), cy + r * Math.sin(((rot + i * 72) * Math.PI) / 180)] as [number, number]);
const P = (p: [number, number]) => `${f1(p[0])},${f1(p[1])}`;

/** the Stone seen from above, size × size: an outer girdle, five kite facets, a pentagonal table */
export function lapisGemMarkup(lit: readonly FacetKey[], x: number, y: number, size: number, o: { complete?: boolean; glow?: boolean } = {}): string {
  const cx = x + size / 2;
  const cy = y + size / 2 + size * 0.02;
  const R = size * 0.46;
  const done = !!o.complete;
  const sw = f1(Math.max(0.8, size * 0.014));
  const outer = pent(cx, cy, R);
  const mid = pent(cx, cy, R * 0.74, -54);
  const table = pent(cx, cy, R * 0.42);
  let m = '';
  if (o.glow || done) m += `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R * 1.18)}" fill="${done ? RED : '#F2C46D'}" opacity="${done ? 0.2 : 0.1}"/>`;
  m += `<polygon points="${outer.map(P).join(' ')}" fill="${done ? RED_D : '#1A1622'}" stroke="${done ? '#E9C77E' : DARK_EDGE}" stroke-width="${f1(Math.max(1, size * 0.02))}" stroke-linejoin="round"/>`;
  // the five facets: kite from table edge midpoint… each facet sits between two outer corners
  LAPIS_FACETS.forEach((f, i) => {
    const a = outer[i]!;
    const b = outer[(i + 1) % 5]!;
    const t0 = table[i]!;
    const t1 = table[(i + 1) % 5]!;
    const on = lit.includes(f.key);
    const col = done ? mix(RED, f.col, 0.35) : on ? f.col : DARK;
    m += `<polygon points="${[a, b, t1, t0].map(P).join(' ')}" fill="${col}" stroke="${done ? RED_D : on ? mix(f.col, '#000000', 0.35) : DARK_EDGE}" stroke-width="${sw}" stroke-linejoin="round"/>`;
    // a star facet line toward the girdle (cut detail)
    m += `<path d="M${P(mid[i]!).replace(',', ' ')}L${P(t0).replace(',', ' ')}M${P(mid[i]!).replace(',', ' ')}L${P(t1).replace(',', ' ')}" stroke="${done ? RED_HI : on ? '#FFFFFF' : DARK_EDGE}" stroke-width="${sw}" opacity="${done || on ? 0.45 : 0.6}"/>`;
  });
  m += `<polygon points="${table.map(P).join(' ')}" fill="${done ? RED : '#1A1622'}" stroke="${done ? RED_HI : DARK_EDGE}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  if (done) {
    m += `<path d="M${f1(cx - R * 0.22)} ${f1(cy - R * 0.2)}L${f1(cx + R * 0.05)} ${f1(cy - R * 0.3)}" stroke="#FFFFFF" stroke-width="${f1(Math.max(1, size * 0.03))}" stroke-linecap="round" opacity=".75"/>`;
    m += `<path d="M${f1(cx + R * 0.62)} ${f1(cy - R * 0.98)}l${f1(R * 0.06)} ${f1(R * 0.14)}l${f1(R * 0.14)} ${f1(R * 0.06)}l${f1(-R * 0.14)} ${f1(R * 0.06)}l${f1(-R * 0.06)} ${f1(R * 0.14)}l${f1(-R * 0.06)} ${f1(-R * 0.14)}l${f1(-R * 0.14)} ${f1(-R * 0.06)}l${f1(R * 0.14)} ${f1(-R * 0.06)}Z" fill="#FFF3C4"/>`;
  } else {
    // the empty table: a faint question of red
    m += `<polygon points="${pent(cx, cy, R * 0.18).map(P).join(' ')}" fill="${RED}" opacity=".18"/>`;
  }
  return m;
}
export function lapisGemSvg(lit: readonly FacetKey[], size = 64, o: { complete?: boolean; glow?: boolean; label?: string } = {}): string {
  const a = o.label ? `role="img" aria-label="${o.label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"';
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 ${f1(size)} ${f1(size)}" ${a} focusable="false" style="display:block;overflow:visible">${lapisGemMarkup(lit, 0, 0, size, o)}</svg>`;
}

/** the small facet diamond for a row's gutter */
export function facetChipSvg(key: FacetKey, size = 14): string {
  const f = LAPIS_FACETS.find((q) => q.key === key)!;
  const h = size / 2;
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 ${f1(size)} ${f1(size)}" aria-hidden="true" focusable="false" style="display:block;overflow:visible"><path d="M${f1(h)} ${f1(size * 0.06)}L${f1(size * 0.94)} ${f1(h)}L${f1(h)} ${f1(size * 0.94)}L${f1(size * 0.06)} ${f1(h)}Z" fill="${f.col}" stroke="${mix(f.col, '#000000', 0.45)}" stroke-width="${f1(Math.max(0.8, size * 0.08))}"/><path d="M${f1(h)} ${f1(size * 0.22)}L${f1(size * 0.72)} ${f1(h)}" stroke="#FFFFFF" stroke-width="${f1(Math.max(0.6, size * 0.06))}" opacity=".6"/></svg>`;
}

// ---------------------------------------------------------------- the philosophical egg in the colours of the Work
export type WorkStage = 'nigredo' | 'pavonis' | 'albedo' | 'citrinitas' | 'rubedo' | 'open';
export const WORK_STAGES: readonly WorkStage[] = ['nigredo', 'pavonis', 'albedo', 'citrinitas', 'rubedo', 'open'];
const STAGE_COL: Record<WorkStage, string> = { nigredo: '#1C1922', pavonis: '#2E5E6E', albedo: '#EEF1F6', citrinitas: '#F2C94C', rubedo: RED, open: RED };

export function greatEggMarkup(stage: WorkStage, x: number, y: number, size: number): string {
  const s = size / 100;
  const T = (px: number, py: number) => `${f1(x + px * s)} ${f1(y + py * s)}`;
  const sw = (k: number) => f1(Math.max(0.7, k * s));
  const c = STAGE_COL[stage];
  const egg = `M${T(50, 16)}C${T(70, 16)} ${T(80, 44)} ${T(80, 60)}C${T(80, 78)} ${T(67, 88)} ${T(50, 88)}C${T(33, 88)} ${T(20, 78)} ${T(20, 60)}C${T(20, 44)} ${T(30, 16)} ${T(50, 16)}Z`;
  let m = `<ellipse cx="${f1(x + 50 * s)}" cy="${f1(y + 56 * s)}" rx="${f1(44 * s)}" ry="${f1(44 * s)}" fill="${c}" opacity="${stage === 'nigredo' ? 0.12 : 0.18}"/>`;
  // the ring stand behind
  m += `<path d="M${T(30, 84)}L${T(24, 98)}M${T(70, 84)}L${T(76, 98)}M${T(50, 88)}V${f1(y + 99 * s)}" stroke="#8A6A2A" stroke-width="${sw(2.6)}" stroke-linecap="round"/>`;
  // contents
  m += `<path d="${egg}" fill="${stage === 'open' ? '#1A1622' : c}" opacity="${stage === 'albedo' ? 0.95 : 0.9}"/>`;
  if (stage === 'pavonis') {
    const arcs = ['#3FA796', '#4F7FD0', '#9B59B6', '#E0B040', '#3FA796'];
    arcs.forEach((col, i) => { m += `<path d="M${T(28 + i * 2, 70 - i * 4)}Q${T(50, 30 + i * 6)} ${T(72 - i * 2, 70 - i * 4)}" fill="none" stroke="${col}" stroke-width="${sw(3)}" opacity=".8" stroke-linecap="round"/>`; });
  }
  if (stage === 'nigredo') m += `<path d="M${T(40, 58)}q${f1(6 * s)} ${f1(-8 * s)} ${f1(14 * s)} ${f1(-2 * s)}q${f1(4 * s)} ${f1(-4 * s)} ${f1(8 * s)} ${f1(-1 * s)}l${f1(-6 * s)} ${f1(5 * s)}q${f1(-6 * s)} ${f1(8 * s)} ${f1(-16 * s)} ${f1(-2 * s)}Z" fill="#3A3442" opacity=".9"/>`;
  if (stage === 'open') m += lapisGemMarkup([], x + 32 * s, y + 4 * s, 36 * s, { complete: true });
  // glass, seam and highlights
  m += `<path d="${egg}" fill="none" stroke="#DCE8F5" stroke-width="${sw(2.4)}"/>`;
  m += `<path d="M${T(30, 34)}Q${T(50, 30)} ${T(70, 34)}" fill="none" stroke="#DCE8F5" stroke-width="${sw(0.9)}" opacity=".45"/>`;
  m += `<path d="M${T(30, 44)}C${T(26, 54)} ${T(27, 66)} ${T(32, 74)}" fill="none" stroke="#FFFFFF" stroke-width="${sw(2.4)}" opacity=".55" stroke-linecap="round"/>`;
  // the knot on top (untied and lifted when open)
  if (stage !== 'open') m += `<path d="M${T(46, 16)}C${T(40, 6)} ${T(54, 2)} ${T(52, 10)}C${T(50, 16)} ${T(60, 12)} ${T(58, 6)}C${T(56, 0)} ${T(46, 4)} ${T(50, 16)}" fill="none" stroke="#DCE8F5" stroke-width="${sw(2.4)}" stroke-linecap="round"/>`;
  else m += `<path d="M${T(60, 4)}C${T(66, -4)} ${T(76, 0)} ${T(72, 6)}" fill="none" stroke="#DCE8F5" stroke-width="${sw(2.2)}" opacity=".6" stroke-linecap="round"/>`;
  // the stand's ring in front
  m += `<path d="M${T(26, 80)}Q${T(50, 90)} ${T(74, 80)}" fill="none" stroke="#D9B45E" stroke-width="${sw(3.2)}" stroke-linecap="round"/>`;
  return m;
}
export function greatEggSvg(stage: WorkStage, size = 100): string {
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 ${f1(size)} ${f1(size)}" aria-hidden="true" focusable="false" style="display:block;overflow:visible">${greatEggMarkup(stage, 0, 0, size)}</svg>`;
}

/** the completion seal: the Stone in a gold ring, the Ouroboros round it */
export function lapisSealSvg(size = 48, o: { label?: string } = {}): string {
  const c = size / 2;
  const a = o.label ? `role="img" aria-label="${o.label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"';
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 ${f1(size)} ${f1(size)}" ${a} focusable="false" style="display:block;overflow:visible"><circle cx="${f1(c)}" cy="${f1(c)}" r="${f1(c * 0.98)}" fill="#1A1622" stroke="#D9B45E" stroke-width="${f1(Math.max(1, size * 0.04))}"/>${ouroborosMarkup(c, c, c * 0.74, { lod: size < 40, w: c * 0.12 })}${lapisGemMarkup([], c - c * 0.5, c - c * 0.52, c, { complete: true })}</svg>`;
}

export type NodeState = 'locked' | 'open' | 'done';
export function finaleNodeSvg(state: NodeState, size = 64): string {
  const inner = state === 'done' ? `<g>${ouroborosMarkup(size / 2, size / 2, size * 0.42, { w: size * 0.05 })}</g>${lapisGemMarkup(LAPIS_FACETS.map((f) => f.key), size * 0.24, size * 0.22, size * 0.52, { complete: true })}`
    : `<g opacity="${state === 'locked' ? 0.45 : 1}">${greatEggMarkup(state === 'locked' ? 'nigredo' : 'rubedo', size * 0.14, size * 0.08, size * 0.72)}</g>`;
  const ring = `<circle cx="${f1(size / 2)}" cy="${f1(size / 2)}" r="${f1(size * 0.48)}" fill="#1A1622" stroke="${state === 'locked' ? '#4A3F5C' : '#D9B45E'}" stroke-width="${f1(Math.max(1, size * 0.03))}"/>`;
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 ${f1(size)} ${f1(size)}" aria-hidden="true" focusable="false" style="display:block;overflow:visible">${ring}${inner}</svg>`;
}

export const LAPIS_FRAMES = [
  { t: 0, cap: 'the goal is proved: all five facets lit' },
  { t: 0.8, cap: 'the facets lift from the goal bar and stream into the egg' },
  { t: 1.6, cap: 'nigredo: the blackening (the raven’s head)' },
  { t: 2.4, cap: 'the peacock’s tail: every colour at once' },
  { t: 3.2, cap: 'albedo: the whitening (the white stone)' },
  { t: 4.0, cap: 'citrinitas: the yellowing' },
  { t: 4.8, cap: 'rubedo: the reddening' },
  { t: 5.6, cap: 'the knot opens: the Stone rises' },
  { t: 6.6, cap: 'projection: the Stone touches your codex, Canon and Tome' },
] as const;

export const LAPIS_COPY = {
  levelTitle: 'Lapis Philosophorum',
  levelKick: 'The end of the Great Work',
  goalNote: 'Prove the goal, and use each of the five works once: the white stone, a Hidden Stone, two names, the dry way and your Tome.',
  facetLit: '{facet} · lit by line {n}',
  facetDark: '{facet} · not yet: {source}',
  winTitle: 'The Philosopher’s Stone',
  winMotto: 'Out of the black, the white; out of the white, the red. The Work is done.',
  winBody: 'Every stone you have met, every law you have proved and every page you have written went into it.',
  projection: 'Projected onto your Notebook, your Canon and your Tome.',
  next: 'Return to the workbook',
  credits: 'The Great Work',
} as const;
