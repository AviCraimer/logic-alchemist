/**
 * Opus 8: the Stone itself, its mark, the Pure mark, the Liber Mutus, the finale and the secret door
 * (OPUS8-DESIGN.md §4, §5).
 *
 *  - stoneGemMarkup(cx, cy, r, o) / stoneGemSvg(size): the Philosopher's Stone as a cut red gem with a gold
 *    glint. It is the Stone mark's "drop" glyph, the finale's centre and the Opus 8 emblem's heart.
 *  - stoneSpeckSvg(size, { kind }): the gutter mark of a line TOUCHED BY THE STONE (B12). 'drop': the line is a
 *    classical step itself (Purification, Revivification, Rebis, classical Inversion): a tiny cut stone.
 *    'touched': the line rests on one, through its citations: a fleck of red powder. Automatic, never
 *    a player annotation; the proof stays valid. "The Constructors would not sign this line."
 *  - stoneLines(lines): the reference rule (as the checker's _stone): which lines are drops / touched.
 *    It is the wet-ink propagation of w7Ink.taintedLines, with the drop rules as the source.
 *  - pureMarkSvg(size, o) / PURE_ICON_PATH: the Pure mark, a white lily in a silver ring (the albedo: the
 *    white stone of the Constructors) for a finished proof, or a challenge line kept, that the Stone never
 *    touched. Silver-white, never red or gold, so it reads as neither assumption nor conclusion.
 *  - STONE_COPY: chips, legend, explainer and the Pure challenge copy.
 *  - MUTUS_ICON_PATH / mutusIconSvg: the justification icon of a book premise in Opus 8 ("Liber Mutus").
 *  - mutusPlateSvg(key, width): the Liber Mutus engravings (copperplate, as w7Plates; no words at all):
 *    'title' (the ladder to the stars over a sleeper: the book's frontispiece), 'doubleJar' (8.1's lock),
 *    'ouroboros' (8.8), 'blank' (8.4 and B.1: only the plate mark), 'crossed' (8.9: a recipe struck out).
 *  - ouroborosMarkup(cx, cy, r, o): the serpent eating its tail (for the plate, the emblem and the finale).
 *  - philosophersStoneSvg(size, o): the finale after 8.10 (200 grid): the red Stone on its gold stand
 *    inside the Ouroboros, with rays. Classed groups (w8rays, w8glow, w8serpent) for assets/w8.css.
 *  - opus8EmblemSvg(size): the Opus 8 node emblem for the level list (the Ouroboros round the Stone).
 *  - secretDoorSvg(width, state): B.1's entrance, a bookcase that is a door. 'hidden' (a stranger book on
 *    the shelf, nothing more), 'found' (the seam glows: every Opus 8 level at par), 'ajar' (it swings).
 *
 * Deterministic, no ids, gradients, <text> or images; aria-hidden unless labelled.
 */
import { blob, circle, f1, sparkle } from './svg';
import { ALCH } from './materials';
import { SEAL_GOLD, SEAL_GOLD_D, SEAL_GOLD_HI } from './w4Retorts';
import { STONE, STONE_D, STONE_HI } from './w8Tools';

const aria = (label?: string) => (label ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"');

// ---------------------------------------------------------------- the Stone (a cut red gem)
/** a brilliant-cut red stone seen from the front: crown facets above the girdle, pavilion below */
export function stoneGemMarkup(cx: number, cy: number, r: number, o: { lod?: boolean; rim?: boolean } = {}): string {
  const X = (u: number) => f1(cx + u * r);
  const Y = (u: number) => f1(cy + u * r);
  const sw = f1(Math.max(0.8, r * 0.07));
  // outline: table top, crown out to the girdle, pavilion to the culet
  const outline = `M${X(-0.45)} ${Y(-0.62)}H${X(0.45)}L${X(1)} ${Y(-0.12)}L${X(0)} ${Y(0.95)}L${X(-1)} ${Y(-0.12)}Z`;
  let out = `<path d="${outline}" fill="${STONE}" stroke="${o.rim === false ? STONE_D : SEAL_GOLD_D}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  // crown band (lighter), table (lightest), pavilion facets (darker)
  out += `<path d="M${X(-0.45)} ${Y(-0.62)}H${X(0.45)}L${X(1)} ${Y(-0.12)}H${X(-1)}Z" fill="${STONE_HI}" opacity=".55"/>`;
  out += `<path d="M${X(-0.25)} ${Y(-0.62)}H${X(0.25)}L${X(0.4)} ${Y(-0.12)}H${X(-0.4)}Z" fill="#FFD2C4" opacity=".7"/>`;
  if (!o.lod) {
    out += `<path d="M${X(-1)} ${Y(-0.12)}L${X(-0.4)} ${Y(-0.12)}L${X(0)} ${Y(0.95)}M${X(1)} ${Y(-0.12)}L${X(0.4)} ${Y(-0.12)}L${X(0)} ${Y(0.95)}M${X(-0.45)} ${Y(-0.62)}L${X(-0.25)} ${Y(-0.62)}L${X(-0.4)} ${Y(-0.12)}M${X(0.45)} ${Y(-0.62)}L${X(0.25)} ${Y(-0.62)}L${X(0.4)} ${Y(-0.12)}" fill="none" stroke="${STONE_D}" stroke-width="${f1(Math.max(0.5, r * 0.035))}" opacity=".7"/>`;
    out += `<path d="M${X(-0.4)} ${Y(-0.12)}L${X(0)} ${Y(0.95)}L${X(0.4)} ${Y(-0.12)}Z" fill="${STONE_D}" opacity=".25"/>`;
  }
  // gold glint on the table
  out += `<path d="M${X(-0.18)} ${Y(-0.5)}L${X(0.05)} ${Y(-0.5)}" stroke="#FFFFFF" stroke-width="${f1(Math.max(0.8, r * 0.1))}" stroke-linecap="round" opacity=".9"/>`;
  if (!o.lod && r > 10) out += sparkle(cx + r * 0.62, cy - r * 0.62, r * 0.28, '#FFF1B8', 0.95);
  return out;
}
export function stoneGemSvg(size = 24, opts: { label?: string } = {}): string {
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 48 48" ${aria(opts.label)} focusable="false" style="display:block;overflow:visible">${stoneGemMarkup(24, 23, 19, { lod: size < 24 })}</svg>`;
}

// ---------------------------------------------------------------- the Stone mark
export type SpeckKind = 'drop' | 'touched';
/** the gutter mark (48 grid): 'drop' a tiny cut stone, 'touched' a fleck of red powder with a gold grain */
export function stoneSpeckSvg(size = 14, opts: { kind?: SpeckKind; label?: string } = {}): string {
  const kind: SpeckKind = opts.kind === 'drop' ? 'drop' : 'touched';
  let out = '';
  if (kind === 'drop') out += stoneGemMarkup(24, 22, 19, { lod: true });
  else {
    out += `<path d="${blob(24, 25, 13, 12, 17, 10, 0.18)}" fill="${STONE}" stroke="${STONE_D}" stroke-width="2.4"/>`;
    out += circle(37, 12, 3.6, STONE) + circle(10, 36, 2.8, STONE, ' opacity=".8"');
    out += circle(20, 20, 3.2, SEAL_GOLD_HI, ' opacity=".9"');
  }
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 48 48" ${aria(opts.label)} focusable="false" class="w8speck ${kind}" style="display:block;flex:none;overflow:visible">${out}</svg>`;
}

export interface StoneLine {
  /** line number (1-based) */
  n: number;
  /** the rule id that made the line (DNE, IP, LEM, DEM, …) */
  rule?: string;
  /** for an Inversion line: true when it is the classical shape ¬(A ∧ B) ⊢ ¬A ∨ ¬B */
  classical?: boolean;
  cites?: readonly number[];
  /** seals cited, as [first, last]: a seal counts through its last line */
  seals?: readonly (readonly [number, number])[];
}
export const STONE_RULES: ReadonlySet<string> = new Set(['DNE', 'IP', 'LEM']);
/** the reference rule: drops (the classical steps themselves) and touched (drops and anything resting on one) */
export function stoneLines(lines: readonly StoneLine[]): { drops: Set<number>; touched: Set<number> } {
  const drops = new Set<number>();
  const touched = new Set<number>();
  for (const l of [...lines].sort((a, b) => a.n - b.n)) {
    const drop = (l.rule !== undefined && STONE_RULES.has(l.rule)) || (l.rule === 'DEM' && !!l.classical);
    if (drop) drops.add(l.n);
    if (drop || (l.cites ?? []).some((c) => touched.has(c)) || (l.seals ?? []).some(([, last]) => touched.has(last))) touched.add(l.n);
  }
  return { drops, touched };
}
/** a proof is Pure when its goal line (or every line, if no goal is given) is untouched */
export const isPure = (lines: readonly StoneLine[], goalLine?: number): boolean => {
  const { touched } = stoneLines(lines);
  return goalLine === undefined ? touched.size === 0 : !touched.has(goalLine);
};

export const STONE_COPY = {
  chipDrop: 'the Stone',
  chipTouched: (from: number) => `touched · rests on ${from}`,
  legend: 'A red speck: a step touched by the Stone.',
  firstTime: 'This step took a jar apart with the Stone. Anything that rests on it carries the Stone’s mark too. The proof is still good: the mark only says the Constructors would not sign it.',
  sealNote: (last: number) => `A seal carries the mark through its last step (${last}).`,
  pureChip: 'Pure',
  pureWin: 'Pure: the Stone never touched this proof. The Constructors would sign it.',
  pureLine: (n: number) => `Step ${n} is pure: the Stone never touched it.`,
  challenge82: 'Pure: finish with only one step touched by the Stone.',
  challenge88: 'Pure: keep “Lodestone is not ruled by the Moon” free of the Stone.',
  speckLabel: { drop: 'the Stone: a classical step', touched: 'touched by the Stone' },
} as const;

// ---------------------------------------------------------------- the Pure mark (albedo: the white stone)
export const PURE = '#E8EEF6';
export const PURE_INK = '#8FA3BF';
export const PURE_ICON_PATH = 'M24 42V24 M24 24Q15 22 13 10Q21 12 24 24 M24 24Q33 22 35 10Q27 12 24 24 M24 26Q24 12 24 5 M24 33Q16 33 12 28 M24 36Q32 36 36 31';
/** a white lily in a silver ring, tilted like a stamp; with `count` small for chips (lod under 30 px) */
export function pureMarkSvg(size = 48, opts: { tilt?: number; label?: string } = {}): string {
  const lod = size < 30;
  const tilt = opts.tilt ?? -10;
  let out = `<g transform="rotate(${tilt} 50 50)">`;
  out += circle(50, 50, 45, '#1C2230', ` stroke="${PURE}" stroke-width="${lod ? 6 : 4}"`);
  if (!lod) out += circle(50, 50, 38, 'none', ` stroke="${PURE_INK}" stroke-width="1.4" stroke-dasharray="2 3"`);
  // the lily: three petals and two leaves, white with silver ink
  out += `<path d="M50 72V50" stroke="#9CC7A8" stroke-width="${lod ? 5 : 3}" stroke-linecap="round"/>`;
  out += `<path d="M50 50Q38 48 34 30Q46 34 50 50Z M50 50Q62 48 66 30Q54 34 50 50Z" fill="${PURE}" stroke="${PURE_INK}" stroke-width="2" stroke-linejoin="round"/>`;
  out += `<path d="M50 52Q44 36 50 20Q56 36 50 52Z" fill="#FFFFFF" stroke="${PURE_INK}" stroke-width="2" stroke-linejoin="round"/>`;
  if (!lod) {
    out += `<path d="M50 64Q40 64 34 58Q42 55 50 64Z M50 68Q60 68 66 62Q58 59 50 68Z" fill="#9CC7A8" stroke="#4F7A5E" stroke-width="1.4" stroke-linejoin="round"/>`;
    out += `<path d="M48 44V36M52 44V36" stroke="${SEAL_GOLD}" stroke-width="1.4" stroke-linecap="round"/>`;
  }
  out += `</g>`;
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 100 100" ${aria(opts.label)} focusable="false" class="w8pure" style="display:block;overflow:visible">${out}</svg>`;
}
export function pureIconSvg(size = 16, color: string = PURE): string {
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 48 48" aria-hidden="true" focusable="false" style="display:block;flex:none"><path d="${PURE_ICON_PATH}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

// ---------------------------------------------------------------- the Liber Mutus
/** 48-grid line icon: an open book whose pages hold only pictures (a round sign, a little ladder) */
export const MUTUS_ICON_PATH =
  'M24 12Q16 7 5 9V38Q16 36 24 41Q32 36 43 38V9Q32 7 24 12Z M24 12V41 ' +
  'M14.5 20A4 4 0 1 0 14.51 20Z M31 31V15 M37 31V15 M31 19H37 M31 24H37 M31 29H37';
export function mutusIconSvg(size = 16, color: string = '#C9B078'): string {
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 48 48" aria-hidden="true" focusable="false" style="display:block;flex:none"><path d="${MUTUS_ICON_PATH}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

const INK = '#3B2416';
const PARCH = '#EFE3C8';
const PARCH_D = '#D9C69C';
const st = (w: number, op = 1) => ` fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${op < 1 ? ` opacity="${op}"` : ''}`;
function hatch(x0: number, y0: number, x1: number, y1: number, gap = 2.6, slope = -0.6, op = 0.55): string {
  let d = '';
  for (let x = x0; x < x1; x += gap) d += `M${f1(x)} ${f1(y1)}L${f1(Math.min(x1, x - slope * (y1 - y0)))} ${f1(y0)}`;
  return `<path d="${d}"${st(0.6, op)}/>`;
}
function sign(glyph: string, cx: number, cy: number, s: number, w = 1.4): string {
  const k = s / 40;
  return `<path d="${ALCH[glyph] ?? ''}" transform="translate(${f1(cx - 20 * k)} ${f1(cy - 20 * k)}) scale(${k.toFixed(3)})"${st(w / k)}/>`;
}

/**
 * The serpent eating its tail, a ring of radius r round (cx, cy). The body tapers from the head (top right)
 * clockwise to the tail, whose tip is in the mouth. o.ink draws it as an engraving (lines only); otherwise
 * it is painted (green-gold scales, a red eye).
 */
export function ouroborosMarkup(cx: number, cy: number, r: number, o: { ink?: string; w?: number; lod?: boolean } = {}): string {
  const w0 = o.w ?? r * 0.2;
  const head = -62; // degrees (SVG: clockwise from +x)
  const a0 = head + 12;
  const a1 = head + 360 - 16;
  const P = (deg: number, rr = r) => [cx + rr * Math.cos((deg * Math.PI) / 180), cy + rr * Math.sin((deg * Math.PI) / 180)] as const;
  const n = o.lod ? 24 : 48;
  const body = o.ink ?? '#6E8B3D';
  const belly = o.ink ? 'none' : '#C9B45A';
  let out = '';
  // the body: short overlapping strokes, tapering to the tail
  for (let i = 0; i < n; i++) {
    const t0 = i / n;
    const t1 = (i + 1) / n;
    const [x0, y0] = P(a0 + (a1 - a0) * t0);
    const [x1, y1] = P(a0 + (a1 - a0) * t1);
    const ww = w0 * (1 - 0.78 * t0);
    if (o.ink) out += `<path d="M${f1(x0)} ${f1(y0)}L${f1(x1)} ${f1(y1)}" stroke="${body}" stroke-width="${f1(Math.max(0.6, ww * 0.18))}" stroke-linecap="round"/>`;
    else out += `<path d="M${f1(x0)} ${f1(y0)}L${f1(x1)} ${f1(y1)}" stroke="${body}" stroke-width="${f1(ww)}" stroke-linecap="round"/>`;
  }
  if (o.ink) {
    // engraved: the two edges of the body as tapered rings of dots of line, plus scale ticks
    let d = '';
    for (const side of [-1, 1])
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const ww = w0 * (1 - 0.78 * t);
        const [x, y] = P(a0 + (a1 - a0) * t, r + (side * ww) / 2);
        d += `${i ? 'L' : 'M'}${f1(x)} ${f1(y)}`;
      }
    out = `<path d="${d}"${st(Math.max(0.7, r * 0.025))}/>`;
    if (!o.lod)
      for (let i = 1; i < n; i += 2) {
        const t = i / n;
        const ww = w0 * (1 - 0.78 * t) * 0.4;
        const ang = a0 + (a1 - a0) * t;
        const [x0, y0] = P(ang - 2, r - ww);
        const [x1, y1] = P(ang + 2, r + ww);
        out += `<path d="M${f1(x0)} ${f1(y0)}L${f1(x1)} ${f1(y1)}"${st(0.5, 0.7)}/>`;
      }
  } else if (!o.lod) {
    // belly stripe and scale ticks
    for (let i = 2; i < n - 2; i += 2) {
      const t = i / n;
      const ang = a0 + (a1 - a0) * t;
      const ww = w0 * (1 - 0.78 * t);
      const [x, y] = P(ang, r - ww * 0.15);
      out += circle(x, y, ww * 0.16, belly, ' opacity=".9"');
    }
  }
  // the head: a rounded wedge pointing anticlockwise (toward the tail tip), jaws round the tail
  const [hx, hy] = P(head);
  const rot = head - 90; // tangent, pointing anticlockwise (toward the tail tip)
  const hl = w0 * 1.5;
  const hw = w0 * 0.75;
  const headPath = `M${f1(-hl * 0.5)} ${f1(-hw)}Q${f1(hl * 0.55)} ${f1(-hw * 1.05)} ${f1(hl * 0.62)} ${f1(-hw * 0.15)}L${f1(hl * 0.2)} ${f1(0)}L${f1(hl * 0.62)} ${f1(hw * 0.35)}Q${f1(hl * 0.5)} ${f1(hw)} ${f1(-hl * 0.5)} ${f1(hw * 0.9)}Z`;
  out += `<g transform="translate(${f1(hx)} ${f1(hy)}) rotate(${f1(rot)})">`;
  out += o.ink ? `<path d="${headPath}" fill="${PARCH}"${st(Math.max(0.8, r * 0.03)).replace(' fill="none"', '')}/>` : `<path d="${headPath}" fill="${body}" stroke="#3F5A22" stroke-width="${f1(Math.max(0.8, w0 * 0.1))}" stroke-linejoin="round"/>`;
  out += circle(hl * 0.08, -hw * 0.45, Math.max(0.8, w0 * 0.13), o.ink ? INK : '#C0392B');
  out += `</g>`;
  return out;
}

export type MutusPlate = 'title' | 'doubleJar' | 'ouroboros' | 'blank' | 'crossed';
export const MUTUS_PLATES: readonly MutusPlate[] = ['title', 'doubleJar', 'ouroboros', 'blank', 'crossed'];
/** which plate heads which level's book (for the Book dialog and the intro card) */
export const MUTUS_PLATE_OF: Record<string, MutusPlate> = { '8.1': 'doubleJar', '8.2': 'doubleJar', '8.4': 'blank', '8.8': 'ouroboros', '8.9': 'crossed', 'B.1': 'blank' };

function jarInk(cx: number, by: number, w: number, h: number): string {
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const top = by - h;
  const sh = top + w * 0.35;
  return `<path d="M${f1(x0)} ${f1(by)}V${f1(sh)}Q${f1(x0)} ${f1(top)} ${f1(cx)} ${f1(top)}Q${f1(x1)} ${f1(top)} ${f1(x1)} ${f1(sh)}V${f1(by)}"${st(1.2)}/><path d="M${f1(cx - 2.5)} ${f1(top)}V${f1(top - 3)}H${f1(cx + 2.5)}V${f1(top)}"${st(1)}/>`;
}

const PLATE: Record<MutusPlate, () => string> = {
  title: () => {
    // a sleeper at the foot of a ladder that climbs to the stars and the crescent
    let out = `<path d="M14 80Q40 76 64 80T108 79"${st(0.7, 0.6)}/>`;
    out += `<path d="M58 78L74 14M68 80L84 16"${st(1.1)}/>`;
    for (let i = 0; i < 8; i++) {
      const t = 0.08 + i * 0.12;
      out += `<path d="M${f1(58 + 16 * t)} ${f1(78 - 64 * t)}L${f1(68 + 16 * t)} ${f1(80 - 64 * t)}"${st(0.9)}/>`;
    }
    out += `<path d="M90 10A7 7 0 1 0 90 24A5 7 0 0 1 90 10Z" fill="${INK}" opacity=".85"/>`;
    for (const [x, y, s] of [[44, 16, 2.4], [30, 26, 1.8], [100, 36, 2], [56, 8, 1.6], [104, 16, 1.4]] as const)
      out += `<path d="M${x} ${y - s * 2}L${x + s * 0.5} ${y - s * 0.5}L${x + s * 2} ${y}L${x + s * 0.5} ${y + s * 0.5}L${x} ${y + s * 2}L${x - s * 0.5} ${y + s * 0.5}L${x - s * 2} ${y}L${x - s * 0.5} ${y - s * 0.5}Z" fill="${INK}"/>`;
    // the sleeper, reclining on a stone, head on an arm
    out += `<path d="M18 74Q30 66 48 70Q54 72 54 76H16Z"${st(1.1)}/>` + hatch(20, 70, 52, 76, 2.2, -0.3, 0.5);
    out += `<circle cx="20" cy="66" r="4.5"${st(1.1)}/><path d="M22 70Q30 62 40 64"${st(0.9)}/>`;
    out += `<path d="M12 80H58"${st(1)}/>` + hatch(12, 80, 56, 84, 2.4, -0.4, 0.45);
    return out;
  },
  doubleJar: () => {
    // a double bell jar on its base over the salt sign
    let out = `<path d="M30 80H90"${st(1.2)}/>` + hatch(32, 80, 88, 84, 2.2, -0.4, 0.5);
    out += jarInk(60, 80, 46, 62) + jarInk(60, 80, 30, 40);
    out += hatch(39, 30, 47, 78, 2.4, -0.2, 0.35);
    out += sign('salt', 60, 66, 14, 1.3);
    return out;
  },
  ouroboros: () => {
    let out = ouroborosMarkup(60, 48, 28, { ink: INK, w: 8 });
    out += sign('stars', 60, 48, 18, 1.4);
    return out;
  },
  blank: () => {
    // only the plate mark and the paper's grain: nothing is given
    let out = `<path d="M34 30H86V66H34Z"${st(0.8, 0.5)}/><path d="M36 32H84V64H36Z"${st(0.5, 0.35)}/>`;
    out += `<path d="M40 70Q60 72 80 70"${st(0.5, 0.35)}/>`;
    return out;
  },
  crossed: () => {
    // an alembic (a recipe), struck through with two firm strokes
    let out = `<path d="M30 76Q30 58 44 58Q58 58 58 76Z"${st(1.2)}/>` + hatch(32, 68, 56, 76, 2.2, -0.3, 0.5);
    out += `<path d="M44 58V44Q44 36 54 36H80L88 48"${st(1.2)}/><path d="M86 48Q88 58 92 60H98V74H84V60"${st(1.1)}/>`;
    out += `<path d="M24 26L100 82M26 86L98 24"${st(2.2)}/>`;
    return out;
  },
};

/** a Liber Mutus engraving in its plate mark (120 × 96 grid, parchment), no words */
export function mutusPlateSvg(key: MutusPlate, width = 240, o: { label?: string } = {}): string {
  const k: MutusPlate = MUTUS_PLATES.includes(key) ? key : 'blank';
  let out = `<rect x="0" y="0" width="120" height="96" rx="2" fill="${PARCH}"/>`;
  out += `<path d="${blob(60, 48, 57, 45, 37, 20, 0.015)}" fill="${PARCH_D}" opacity=".3"/>`;
  // the copperplate's bevelled mark (a pressed rectangle, darker on two sides)
  out += `<rect x="6" y="6" width="108" height="84" fill="none" stroke="${PARCH_D}" stroke-width="2.4"/>`;
  out += `<path d="M6 90H114V6" fill="none" stroke="#C9B585" stroke-width="1.2"/>`;
  out += `<rect x="9" y="9" width="102" height="78" fill="none" stroke="${INK}" stroke-width=".8" opacity=".75"/>`;
  out += PLATE[k]();
  const a = aria(o.label);
  return `<svg width="${f1(width)}" height="${f1(width * 0.8)}" viewBox="0 0 120 96" ${a} focusable="false" data-plate="${k}" style="display:block">${out}</svg>`;
}

// ---------------------------------------------------------------- the finale
/** the Stone revealed (200 grid): rays, the Ouroboros, the red Stone on a gold stand */
export function philosophersStoneSvg(size = 320, o: { label?: string } = {}): string {
  let out = '';
  // rays (rotating slowly in CSS)
  out += `<g class="w8rays">`;
  for (let i = 0; i < 24; i++) {
    const a = (Math.PI * 2 * i) / 24;
    const long = i % 2 === 0;
    const r0 = 58;
    const r1 = long ? 98 : 84;
    const sp = long ? 0.05 : 0.035;
    out += `<path d="M${f1(100 + r0 * Math.cos(a - sp))} ${f1(100 + r0 * Math.sin(a - sp))}L${f1(100 + r1 * Math.cos(a))} ${f1(100 + r1 * Math.sin(a))}L${f1(100 + r0 * Math.cos(a + sp))} ${f1(100 + r0 * Math.sin(a + sp))}Z" fill="${long ? SEAL_GOLD : SEAL_GOLD_HI}" opacity="${long ? 0.55 : 0.35}"/>`;
  }
  out += `</g>`;
  // the serpent ring
  out += `<g class="w8serpent">${ouroborosMarkup(100, 100, 66, { w: 13 })}</g>`;
  // inner disc: night sky, a few stars
  out += circle(100, 100, 54, '#1A1426', ` stroke="${SEAL_GOLD_D}" stroke-width="1.5"`);
  for (const [x, y, s] of [[70, 76, 2.6], [128, 70, 2], [134, 118, 1.6], [66, 120, 1.8], [100, 58, 1.6]] as const) out += sparkle(x, y, s, '#F6E7C8', 0.8);
  // the glow and the Stone on its stand
  out += `<g class="w8glow">${circle(100, 102, 34, '#FF8A6B', ' opacity=".18"')}${circle(100, 102, 24, '#FFB199', ' opacity=".25"')}</g>`;
  out += `<path d="M84 136H116L111 128H89Z" fill="${SEAL_GOLD}" stroke="${SEAL_GOLD_D}" stroke-width="1.6" stroke-linejoin="round"/>`;
  out += `<path d="M90 128Q100 121 110 128" fill="none" stroke="${SEAL_GOLD_D}" stroke-width="1.6"/>`;
  out += `<path d="M78 140H122" stroke="${SEAL_GOLD_D}" stroke-width="3" stroke-linecap="round"/>`;
  out += stoneGemMarkup(100, 102, 24);
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 200 200" ${aria(o.label)} focusable="false" class="w8stoneart" style="display:block;overflow:visible">${out}</svg>`;
}

/** the Opus 8 node emblem (100 grid): the Ouroboros round the red Stone; lod under 40 px */
export function opus8EmblemSvg(size = 64, o: { label?: string; dim?: boolean } = {}): string {
  const lod = size < 40;
  let out = circle(50, 50, 47, '#1A1426', ` stroke="${SEAL_GOLD}" stroke-width="${lod ? 4 : 2.4}"`);
  out += ouroborosMarkup(50, 50, 33, { w: lod ? 11 : 9, lod });
  out += stoneGemMarkup(50, 51, lod ? 17 : 15, { lod });
  const g = o.dim ? `<g opacity=".45">${out}</g>` : out;
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 100 100" ${aria(o.label)} focusable="false" style="display:block;overflow:visible">${g}</svg>`;
}

// ---------------------------------------------------------------- B.1: the secret door
export type SecretState = 'hidden' | 'found' | 'ajar';
export const SECRET_STATES: readonly SecretState[] = ['hidden', 'found', 'ajar'];
export const SECRET_COPY = {
  hiddenHint: 'One book on the Opus 8 shelf has no title.',
  found: 'Every Opus 8 level at par: a seam of light runs down the bookcase.',
  ajarTitle: 'A door behind the books',
  ajar: 'A blank page, and two recipes about gold and silver.',
  button: 'Go through',
} as const;

/** a bookcase (100×130) that is a door. The odd book is the red one with the Stone on its spine. */
export function secretDoorSvg(width = 120, state: SecretState = 'hidden', o: { label?: string } = {}): string {
  const s: SecretState = SECRET_STATES.includes(state) ? state : 'hidden';
  const lod = width < 70;
  const WOOD = '#4A3020';
  const WOOD_D = '#2A1A10';
  const SPINES = ['#5B3F7A', '#2F5B4A', '#7A5A22', '#3E4A6E', '#6B3A43', '#4A4356', '#7A6C58'];
  let shelfArt = '';
  // case and four shelves of books
  shelfArt += `<path d="M8 6H92V126H8Z" fill="${WOOD}" stroke="${WOOD_D}" stroke-width="2"/>`;
  shelfArt += `<path d="M14 12H86V120H14Z" fill="#1E140C"/>`;
  let k = 0;
  for (const top of [12, 39, 66, 93]) {
    let x = 15;
    while (x < 84) {
      const bw = 5 + ((k * 7) % 5);
      const bh = 20 + ((k * 3) % 5);
      const col = SPINES[k % SPINES.length]!;
      const odd = top === 66 && k % 7 === 3;
      if (x + bw > 85) break;
      shelfArt += `<rect x="${f1(x)}" y="${f1(top + 27 - bh - 2)}" width="${f1(bw)}" height="${f1(bh)}" fill="${odd ? STONE : col}" stroke="${WOOD_D}" stroke-width=".8"/>`;
      if (!lod) shelfArt += `<path d="M${f1(x + 0.8)} ${f1(top + 27 - bh + 2)}H${f1(x + bw - 0.8)}M${f1(x + 0.8)} ${f1(top + 27 - 6)}H${f1(x + bw - 0.8)}" stroke="${SEAL_GOLD}" stroke-width=".7" opacity=".7"/>`;
      if (odd) shelfArt += stoneGemMarkup(x + bw / 2, top + 14, 2.6, { lod: true, rim: false });
      x += bw + 0.6;
      k++;
    }
    shelfArt += `<path d="M14 ${top + 27}H86V${top + 30}H14Z" fill="${WOOD}" stroke="${WOOD_D}" stroke-width="1"/>`;
  }
  let out = `<path d="${blob(50, 127, 46, 4, 51)}" fill="#0B0910" opacity=".6"/>`;
  if (s === 'ajar') {
    // the doorway behind, lit violet-gold, and the case swung out on its right hinge
    out += `<path d="M8 6H92V126H8Z" fill="#2A2018"/><path d="M12 10H88V126H12Z" fill="#FFE9B0" opacity=".85"/>`;
    out += `<ellipse cx="44" cy="70" rx="26" ry="46" fill="#FFFFFF" opacity=".45"/>`;
    out += `<path d="M30 126L30 40Q30 30 44 30Q58 30 58 40V126Z" fill="#B9A0FF" opacity=".35"/>`;
    if (!lod) for (const [x, y] of [[40, 50], [52, 76], [34, 92]] as const) out += sparkle(x, y, 3, '#FFFFFF', 0.9);
    out += `<g transform="translate(92 0) scale(.42 1) skewY(-6) translate(-92 0)">${shelfArt}</g>`;
  } else {
    out += shelfArt;
    if (s === 'found') {
      out += `<path class="w8seam" d="M50 7V125" stroke="#FFE9B0" stroke-width="2.2" opacity=".9"/>`;
      out += `<path class="w8seam" d="M50 7V125" stroke="#FFFFFF" stroke-width=".8"/>`;
      if (!lod) out += sparkle(50, 8, 4, '#FFF1B8', 1) + sparkle(50, 124, 3, '#FFF1B8', 0.9);
    }
  }
  out += `<path d="M4 126H96V130H4Z" fill="#3A3346"/>`;
  const h = (width * 130) / 100;
  return `<svg width="${f1(width)}" height="${f1(h)}" viewBox="0 0 100 130" ${aria(o.label)} focusable="false" class="w8secret ${s === 'ajar' ? 'w8ajar' : ''}" data-state="${s}" style="display:block;overflow:visible">${out}</svg>`;
}

export const FINALE_COPY = {
  kicker: 'Opus 8 · the end of the Great Work',
  title: 'The Philosopher’s Stone',
  motto: 'The red stone, out of the blackened head and the white: the Work is done.',
  body: 'Sixteen signs read. Every Sealed Door open. The Stone took apart what no seal could, and you know exactly where it touched your work.',
  tally: (signs: number, under: number, pure: number) => [`${signs}/16 signs`, `${under} under par`, `${pure} pure proofs`],
  next: 'Back to the hall',
} as const;
