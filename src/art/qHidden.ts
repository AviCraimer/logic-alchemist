/**
 * DESIGN (not wired): the production Hidden Stone, ∃E Fixation (design/hidden/HIDDEN-DESIGN.md).
 *
 * Fixation writes the statement of an ∃ line for a Hidden Stone: a rose velvet pouch, numbered Ⅰ–Ⅹ in gold for
 * its ∃ line. No seal. The same ∃ line always gives the same pouch; a pouch never appears in the goal or the Tome,
 * cannot be distilled into a law, and cannot leave a seal it was found inside.
 *
 *  - hiddenPouchMarkup(n, x, y, size, o) / hiddenPouchSvg(n, size, o): the pouch in a state, on dark or card ground.
 *      size ≥ 40: the full velvet pouch (qTincture.velvetPouchMarkup): ruffle, twisted gold rope and bow, the stone's
 *      hexagonal face pressing through, the serifed numeral in deep antique gold with a dark edge (≥ 4.5:1 on the face).
 *      size < 40: a drawn-for-size pouch: plain silhouette, a three-lobe ruffle, the rope, and a hexagonal face that
 *      widens with the numeral; bold condensed numerals (no serifs) so Ⅶ and Ⅷ read at 28 and 20 px.
 *      states: rest · lit (hover: rose ring + dark separator, ink line on cards) · focus (keyboard) · new (just
 *      fixed: gold glints) · refused (dropped where a pouch may not go: tilted, rose ⊘ mark) · dim · ghost (dashed).
 *  - fixationFrameMarkup(k, n, x, y, size): the Fixation storyboard key frames 0–6 (bottle → pouch Ⅰ).
 *  - FIXATION_FRAMES: the frame captions and timings; FIXATION_COPY: player-facing words.
 * Deterministic SVG strings; no ids, gradients, <text> or images.
 */
import { f1 } from './svg';
import { pouchBox, HIDDEN_CAP, POUCH_FACE, POUCH_NUMERAL, boldNumeral, bottleMarkup, hiddenStoneMarkup, romanNumeral, smallVelvetPouchMarkup, velvetPouchSilhouette } from './qTincture';
export { boldNumeral, smallVelvetPouchMarkup };

export type PouchState = 'rest' | 'lit' | 'focus' | 'new' | 'refused' | 'dim' | 'ghost';
export const POUCH_STATES: readonly PouchState[] = ['rest', 'lit', 'focus', 'new', 'refused', 'dim', 'ghost'];
export interface PouchOpts {
  state?: PouchState;
  /** 'card' draws the ink outline used on parchment */
  ground?: 'dark' | 'card';
  /** ghost only: false draws an empty place (no numeral), e.g. the eleventh pouch at the cap */
  numeral?: boolean;
}

export const POUCH_COL = {
  velvet: '#BC6A7E', lit: '#CF8697', dark: '#8C4258', deep: '#6E2E43', inner: '#5A2236',
  face: POUCH_NUMERAL.face, faceHi: '#F6CFD7', gold: '#D9B45E', goldD: '#8A6A2A', thread: '#F3D88E',
  numeral: POUCH_NUMERAL.gold, numeralEdge: POUCH_NUMERAL.edge, shadow: '#4A1628',
  ring: '#F2A7C6', ink: '#2E2A3A', sep: '#1A1622', refuse: '#EE86B4',
} as const;

export const FIXATION_COPY = {
  name: 'Fixation',
  tag: '∃E',
  how: 'Some stone has it, but which? Fixation writes it of a Hidden Stone: a velvet pouch, numbered for its ∃ step. The same ∃ step always gives the same pouch.',
  rules: 'A pouch never stands in the goal or in your tome, and it cannot be distilled into a law. A pouch found inside a seal cannot leave it.',
  refuseGoal: 'A Hidden Stone cannot be part of the goal: you only know some stone is in the pouch.',
  refuseTome: 'Your tome keeps laws about every stone, never a Hidden Stone.',
  /** on the close bar, under a greyed strip: names the pouch */
  refuseSeal: (stone: string) => `${stone} was found inside this seal, so it can’t leave. End the seal on a step without it.`,
  same: (step: number, stone: string) => `Step ${step} already gave ${stone}. The same ∃ step gives the same pouch.`,
} as const;

/** the outline of the pouch (both forms share it closely enough for rings and ink lines) */
function pouchOutline(x: number, y: number, size: number, grow = 0): string {
  const s = size / 100;
  const g = grow;
  const T = (px: number, py: number) => `${f1(x + px * s)} ${f1(y + py * s)}`;
  return `M${T(28 - g, 11 - g)}C${T(34, 3 - g)} ${T(42, 2.5 - g)} ${T(50, 2.5 - g)}C${T(58, 2.5 - g)} ${T(66, 3 - g)} ${T(72 + g, 11 - g)}C${T(74 + g, 20)} ${T(66 + g, 26)} ${T(59 + g, 31)}C${T(75 + g, 39)} ${T(88 + g, 60)} ${T(88 + g, 80)}C${T(88 + g, 86)} ${T(90 + g, 92 + g)} ${T(86, 95 + g)}Q${T(68, 98 + g)} ${T(50, 97.6 + g)}Q${T(32, 98 + g)} ${T(14, 95 + g)}C${T(10 - g, 92 + g)} ${T(12 - g, 86)} ${T(12 - g, 80)}C${T(12 - g, 60)} ${T(25 - g, 39)} ${T(41 - g, 31)}C${T(34 - g, 26)} ${T(26 - g, 20)} ${T(28 - g, 11 - g)}Z`;
}

export function hiddenPouchMarkup(n: number, x: number, y: number, size: number, o: PouchOpts = {}): string {
  const st = o.state ?? 'rest';
  const card = o.ground === 'card';
  const nn = Math.max(1, Math.min(HIDDEN_CAP, Math.floor(n)));
  const s = size / 100;
  const C = POUCH_COL;
  const body = hiddenStoneMarkup(nn, x, y, size, 'roman', 'velvet');
  let pre = '';
  let post = '';
  if (st === 'ghost') {
    const d = pouchOutline(x, y, size);
    const { d: nd, w } = boldNumeral(nn);
    const kk = (size < 40 ? 30 : 24) / 16 * s;
    const outline = `<path d="${d}" fill="none" stroke="${card ? C.ink : C.ring}" stroke-width="${f1(Math.max(1, 2.4 * s))}" stroke-dasharray="${f1(Math.max(2, 6 * s))} ${f1(Math.max(1.6, 4 * s))}" opacity=".7" stroke-linejoin="round"/>`;
    if (o.numeral === false) return outline;
    return outline +
      `<path d="${nd}" transform="translate(${f1(x + 50 * s - (w * kk) / 2)} ${f1(y + POUCH_FACE.cy * s - 8 * kk)}) scale(${kk.toFixed(3)})" fill="none" stroke="${card ? C.ink : C.ring}" stroke-width="2.4" opacity=".55"/>`;
  }
  // ink lines and rings are the drawing's own outline, stroked wider behind it: they follow the pouch exactly
  const sil = velvetPouchSilhouette(x, y, size).join('');
  const own = size < 40 ? 1.6 : 0.8; // half of the pouch's own outline, in units
  const halo = (grow: number, w: number, minW: number, col: string) => `<path d="${sil}" fill="${col}" stroke="${col}" stroke-width="${f1(2 * (own + grow) * s + Math.max(minW, w * s))}" stroke-linejoin="round"/>`;
  if (st === 'lit') {
    // the hover language: a ring with a dark separator (on cards also the ink outer line)
    if (card) pre += halo(9, 2.4, 1.2, C.ink);
    pre += halo(5, 4.4, 2, C.ring) + halo(2.4, 2.4, 1.2, C.sep);
  }
  if (card) pre += halo(0, 3.2, 1.4, C.ink);
  if (st === 'focus') pre += `<path d="${pouchOutline(x, y, size, 7)}" fill="none" stroke="#F2C46D" stroke-width="${f1(Math.max(1.6, 3 * s))}" stroke-dasharray="${f1(Math.max(3, 7 * s))} ${f1(Math.max(2, 4 * s))}" stroke-linejoin="round"/>`;
  if (st === 'new') {
    const gl = (gx: number, gy: number, r: number) => `<path d="M${f1(x + gx * s)} ${f1(y + (gy - r) * s)}Q${f1(x + gx * s)} ${f1(y + gy * s)} ${f1(x + (gx + r) * s)} ${f1(y + gy * s)}Q${f1(x + gx * s)} ${f1(y + gy * s)} ${f1(x + gx * s)} ${f1(y + (gy + r) * s)}Q${f1(x + gx * s)} ${f1(y + gy * s)} ${f1(x + (gx - r) * s)} ${f1(y + gy * s)}Q${f1(x + gx * s)} ${f1(y + gy * s)} ${f1(x + gx * s)} ${f1(y + (gy - r) * s)}Z" fill="${C.thread}"/>`;
    pre += `<ellipse cx="${f1(x + 50 * s)}" cy="${f1(y + 66 * s)}" rx="${f1(46 * s)}" ry="${f1(40 * s)}" fill="${C.thread}" opacity=".16"/>`;
    post += gl(14, 30, 7) + gl(88, 48, 6) + gl(80, 18, 4.5) + gl(22, 86, 4);
  }
  if (st === 'refused') {
    const r = 15;
    const bx = 82;
    const by = 22;
    post += `<circle cx="${f1(x + bx * s)}" cy="${f1(y + by * s)}" r="${f1(r * s)}" fill="${C.sep}" stroke="${C.refuse}" stroke-width="${f1(Math.max(1.4, 3.4 * s))}"/>` +
      `<path d="M${f1(x + (bx - r * 0.62) * s)} ${f1(y + (by + r * 0.62) * s)}L${f1(x + (bx + r * 0.62) * s)} ${f1(y + (by - r * 0.62) * s)}" stroke="${C.refuse}" stroke-width="${f1(Math.max(1.4, 3.4 * s))}" stroke-linecap="round"/>`;
    return `<g transform="rotate(-8 ${f1(x + 50 * s)} ${f1(y + 95 * s)})">${pre}${body}</g>${post}`;
  }
  if (st === 'dim') return `<g opacity=".42">${pre}${body}</g>`;
  return pre + body + post;
}

/** a pouch with no numeral (Fixation's MAKE on the card: which pouch it is depends on the ∃ step) */
export function blankPouchMarkup(x: number, y: number, size: number, card = false): string {
  const body = hiddenStoneMarkup(1, x, y, size, 'roman', 'velvet').replace(/<path d="[^"]*" transform="translate[^"]*"[^>]*\/>/g, '');
  const sil = velvetPouchSilhouette(x, y, size).join('');
  const ink = card ? `<path d="${sil}" fill="${POUCH_COL.ink}" stroke="${POUCH_COL.ink}" stroke-width="${f1(Math.max(1.8, size * 0.07))}" stroke-linejoin="round"/>` : '';
  return `${ink}${body}`;
}

/**
 * The ring behind a pouch in a fact (x, y, g: its slot, as for a stone): the pouch's own outline, a dark separator and a
 * rose ring. Hidden until the proof lights its binder (`.qhalo.on`), like every other halo; never drawn on cards.
 */
export function pouchHalo(x: number, y: number, g: number, bind: string): string {
  const [px, py, ps] = pouchBox(x, y, g);
  const sil = velvetPouchSilhouette(px, py, ps).join('');
  const ring = (w: number, col: string) => `<path d="${sil}" fill="${col}" stroke="${col}" stroke-width="${f1(w)}" stroke-linejoin="round"/>`;
  return `<g class="qhalo" data-bind="${bind}">${ring(9, POUCH_COL.ring)}${ring(5.2, POUCH_COL.sep)}</g>`;
}

export function hiddenPouchSvg(n: number, size = 48, o: PouchOpts & { label?: string } = {}): string {
  const a = o.label ? `role="img" aria-label="${o.label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"';
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 ${f1(size)} ${f1(size)}" ${a} focusable="false" style="display:block;overflow:visible">${hiddenPouchMarkup(n, 0, 0, size, o)}</svg>`;
}

/** the player-facing name of pouch n ("Hidden Stone Ⅳ") */
export function hiddenStoneName(n: number): string {
  const map: Record<string, string> = { I: 'Ⅰ', II: 'Ⅱ', III: 'Ⅲ', IV: 'Ⅳ', V: 'Ⅴ', VI: 'Ⅵ', VII: 'Ⅶ', VIII: 'Ⅷ', IX: 'Ⅸ', X: 'Ⅹ' };
  return `Hidden Stone ${map[romanNumeral(n)]}`;
}

// ---------------------------------------------------------------- Fixation storyboard (about 1.1 s)
export const FIXATION_FRAMES = [
  { t: 0, cap: 'tap Fixation on the ∃ step: its red bottle lifts from the lid' },
  { t: 0.15, cap: 'the stopper pops' },
  { t: 0.3, cap: 'the bottle tips, and the red tincture pours out' },
  { t: 0.5, cap: 'a red pool where the stone will be' },
  { t: 0.65, cap: 'velvet rises out of the pool' },
  { t: 0.8, cap: 'the gold rope cinches it shut' },
  { t: 1.0, cap: 'the step’s numeral is stitched in gold: Hidden Stone Ⅰ' },
] as const;

const noNumeral = (n: number, x: number, y: number, size: number) =>
  hiddenPouchMarkup(n, x, y, size, {}).replace(/<path d="[^"]*" transform="translate[^"]*"[^>]*stroke="#(2B1904|5F4107|A07A22|452E05)"[^>]*\/>/g, '');
/** key frame k (0–6) of Fixation, drawn in a size × size box; n is the pouch's numeral */
export function fixationFrameMarkup(k: number, n: number, x: number, y: number, size: number): string {
  const s = size / 100;
  const C = POUCH_COL;
  const T = (px: number, py: number) => `${f1(x + px * s)} ${f1(y + py * s)}`;
  const pool = (rx: number, op = 1) => `<ellipse cx="${f1(x + 50 * s)}" cy="${f1(y + 92 * s)}" rx="${f1(rx * s)}" ry="${f1(rx * 0.2 * s)}" fill="#F29AC2" stroke="#C4548C" stroke-width="${f1(Math.max(0.8, 1.4 * s))}" opacity="${op}"/>`;
  const bottle = (bx: number, by: number, bs: number, rot = 0) => {
    const b = bottleMarkup('diamond', 'ex', x + bx * s, y + by * s, bs * s, bs * s).markup;
    return rot ? `<g transform="rotate(${rot} ${f1(x + (bx + bs / 2) * s)} ${f1(y + (by + bs / 2) * s)})">${b}</g>` : b;
  };
  const P = (n2: number, op = 1) => `<g opacity="${op}">${n2 < 0 ? noNumeral(n, x + 14 * s, y + 20 * s, size * 0.72) : hiddenPouchMarkup(n, x + 14 * s, y + 20 * s, size * 0.72, { state: n2 > 0 ? 'new' : 'rest' })}</g>`;
  switch (Math.max(0, Math.min(6, Math.round(k)))) {
    case 0:
      return bottle(25, 22, 50) + `<path d="M${T(50, 76)}V${T(50, 90).split(' ')[1]}" stroke="${C.ring}" stroke-width="${f1(Math.max(1, 2 * s))}" stroke-dasharray="${f1(3 * s)} ${f1(3 * s)}" opacity=".6"/>`;
    case 1:
      return bottle(25, 28, 50) + `<g transform="rotate(-28 ${f1(x + 58 * s)} ${f1(y + 12 * s)})"><path d="M${T(58, 6)}l${f1(-5 * s)} ${f1(7 * s)}l${f1(5 * s)} ${f1(7 * s)}l${f1(5 * s)} ${f1(-7 * s)}Z" fill="#E7DDF0" stroke="#8E7FA8" stroke-width="${f1(Math.max(0.6, s))}"/></g>` +
        `<path d="M${T(44, 20)}l${f1(-4 * s)} ${f1(-4 * s)}M${T(50, 17)}v${f1(-6 * s)}" stroke="#FFFFFF" stroke-width="${f1(Math.max(0.8, 1.4 * s))}" stroke-linecap="round" opacity=".8"/>`;
    case 2:
      return bottle(12, 6, 44, 135) + `<path d="M${T(50, 42)}C${T(54, 56)} ${T(49, 72)} ${T(50, 89)}" fill="none" stroke="#F29AC2" stroke-width="${f1(Math.max(1.2, 3.2 * s))}" stroke-linecap="round"/>` + pool(12, 0.95);
    case 3:
      return `<g opacity=".3">${bottle(12, 2, 40, 135)}</g>` + pool(30);
    case 4:
      return pool(28, 0.8) + `<g transform="translate(0 ${f1(y + 92 * s)}) scale(1 .55) translate(0 ${f1(-(y + 92 * s))})">${P(-1, 0.75)}</g>`;
    case 5:
      return P(-1) + `<path d="M${T(37, 42.5)}Q${T(50, 47)} ${T(63, 42.5)}" fill="none" stroke="${C.thread}" stroke-width="${f1(Math.max(1, 1.6 * s))}" opacity=".8" stroke-dasharray="${f1(2 * s)} ${f1(3 * s)}"/>`;
    default:
      return P(1);
  }
}
export function fixationFrameSvg(k: number, n = 1, size = 100): string {
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 ${f1(size)} ${f1(size)}" aria-hidden="true" focusable="false" style="display:block;overflow:visible">${fixationFrameMarkup(k, n, 0, 0, size)}</svg>`;
}
export { POUCH_FACE };
