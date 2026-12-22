/**
 * DESIGN (not wired): ∃I Volatilisation (design/red/RED-DESIGN.md).
 *
 * The mirror of Decantation. Decantation pours the tincture DOWN onto a real stone; Volatilisation sends a real
 * stone UP: it gives off a rose vapour that rises, gathers and condenses into a red-tincture bottle (half full,
 * "some of it") in the stone's place, and the footed rose jar closes over the line. If the stone appears more than
 * once, the player picks which places volatilise; the others stay the real stone.
 *
 *  - volatiliseFrameMarkup(k, stone, x, y, size, shape) / volatiliseFrameSvg: key frames 0–6.
 *  - VOLATILISE_FRAMES: captions and times (about 1.2 s; reduced motion: a 0.25 s cross-fade stone → bottle).
 *  - VOLATILISE_COPY: player-facing words for the card and the place picker.
 *  - placePickMarkup(x, y, size, chosen): the dashed rose ring that marks a place chosen to volatilise.
 * Deterministic SVG strings; no ids, gradients, <text> or images.
 */
import { f1 } from './svg';
import { species } from './materials';
import { type BottleShape, bottleMarkup } from './qTincture';

export const VOLATILISE_COPY = {
  name: 'Volatilisation',
  tag: '∃I',
  how: 'If this stone has it, then some stone has it. The stone goes up as red vapour, which condenses into a bottle of red tincture, and the red jar closes over the step.',
  logic: 'In logic: ∃-introduction (existential generalisation).',
  pick: 'Choose the places to volatilise',
  pickNote: 'Tap each place that should become the bottle. Places you leave stay the real stone.',
  pickNone: 'Choose at least one place.',
} as const;

export const VOLATILISE_FRAMES = [
  { t: 0, cap: 'tap Volatilisation, then the stone (or its places)' },
  { t: 0.15, cap: 'the stone warms: a red glow' },
  { t: 0.35, cap: 'red vapour curls up, and the stone thins' },
  { t: 0.55, cap: 'the vapour gathers above its place' },
  { t: 0.75, cap: 'it condenses into a bottle of glass' },
  { t: 0.95, cap: 'red tincture settles to half: “some of it”' },
  { t: 1.2, cap: 'the footed red jar closes over the step' },
] as const;

const ROSE = { vapour: '#F7B9D3', mist: '#F29AC2', edge: '#C4548C', glow: '#FFD6E7', glass: '#EE86B4' } as const;

export function volatiliseFrameMarkup(k: number, stone: string, x: number, y: number, size: number, shape: BottleShape = 'diamond'): string {
  const s = size / 100;
  const T = (px: number, py: number) => `${f1(x + px * s)} ${f1(y + py * s)}`;
  const curl = (dx: number, top: number, op: number, w = 3.2) =>
    `<path d="M${T(50 + dx, 78)}C${T(42 + dx, 66)} ${T(58 + dx, 58)} ${T(50 + dx, 48)}S${T(44 + dx, 34)} ${T(50 + dx, top)}" fill="none" stroke="${ROSE.vapour}" stroke-width="${f1(Math.max(1, w * s))}" stroke-linecap="round" opacity="${op}"/>`;
  const stoneAt = (op: number, sy = 1) =>
    `<g opacity="${op}"${sy !== 1 ? ` transform="translate(0 ${f1(y + 92 * s)}) scale(1 ${sy}) translate(0 ${f1(-(y + 92 * s))})"` : ''}>${species(stone, x + 22 * s, y + 36 * s, 56 * s, 56 * s)}</g>`;
  const cloud = (cy: number, r: number, op: number) =>
    [[-r * 0.7, 0.2, 0.62], [0, -0.25, 0.8], [r * 0.7, 0.15, 0.6]].map(([dx, dy, rr]) => `<circle cx="${f1(x + (50 + dx!) * s)}" cy="${f1(y + (cy + dy! * r) * s)}" r="${f1(rr! * r * s)}" fill="${ROSE.vapour}" opacity="${op}"/>`).join('');
  const bottle = (kind: 'free' | 'ex', op = 1) => `<g opacity="${op}">${bottleMarkup(shape, kind, x + 24 * s, y + 26 * s, 52 * s, 52 * s).markup}</g>`;
  switch (Math.max(0, Math.min(6, Math.round(k)))) {
    case 0:
      return stoneAt(1) + `<circle cx="${f1(x + 50 * s)}" cy="${f1(y + 64 * s)}" r="${f1(36 * s)}" fill="none" stroke="${ROSE.glass}" stroke-width="${f1(Math.max(1, 2 * s))}" stroke-dasharray="${f1(5 * s)} ${f1(4 * s)}"/>`;
    case 1:
      return `<ellipse cx="${f1(x + 50 * s)}" cy="${f1(y + 66 * s)}" rx="${f1(36 * s)}" ry="${f1(32 * s)}" fill="${ROSE.glow}" opacity=".35"/>` + stoneAt(1);
    case 2:
      return stoneAt(0.6, 0.86) + curl(-10, 30, 0.85) + curl(8, 24, 0.7, 2.6);
    case 3:
      return stoneAt(0.2, 0.6) + curl(-6, 40, 0.45, 2.4) + cloud(30, 14, 0.85);
    case 4:
      return cloud(40, 18, 0.35) + bottle('free', 0.95);
    case 5:
      return bottle('ex') + `<circle cx="${f1(x + 50 * s)}" cy="${f1(y + 22 * s)}" r="${f1(1.8 * s)}" fill="${ROSE.mist}"/>`;
    default: {
      // the bottle seated, and the footed jar's outline closing over it
      const jar = `M${T(26, 16)}H${T(74, 16).split(' ')[0]}M${T(30, 16)}C${T(30, 24)} ${T(18, 26)} ${T(17, 46)}C${T(16, 66)} ${T(30, 76)} ${T(44, 78)}V${T(44, 86).split(' ')[1]}H${T(30, 86).split(' ')[0]}V${T(30, 92).split(' ')[1]}H${T(70, 92).split(' ')[0]}V${T(70, 86).split(' ')[1]}H${T(56, 86).split(' ')[0]}V${T(56, 78).split(' ')[1]}C${T(70, 76)} ${T(84, 66)} ${T(83, 46)}C${T(82, 26)} ${T(70, 24)} ${T(70, 16)}`;
      return `<g transform="translate(${f1(x + 50 * s)} ${f1(y + 50 * s)}) scale(.7) translate(${f1(-(x + 50 * s))} ${f1(-(y + 50 * s))})">${bottle('ex')}</g>` +
        `<path d="${jar}" fill="${ROSE.glass}" fill-opacity=".08" stroke="${ROSE.glass}" stroke-width="${f1(Math.max(1.2, 2.6 * s))}" stroke-linejoin="round" stroke-linecap="round"/>`;
    }
  }
}

export function volatiliseFrameSvg(k: number, stone = 'cit', size = 100, shape: BottleShape = 'diamond'): string {
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 ${f1(size)} ${f1(size)}" aria-hidden="true" focusable="false" style="display:block;overflow:visible">${volatiliseFrameMarkup(k, stone, 0, 0, size, shape)}</svg>`;
}

/** the place picker: a dashed rose ring round a stone's place (solid and filled when chosen) */
export function placePickMarkup(x: number, y: number, size: number, chosen: boolean): string {
  const r = size / 2;
  const sw = Math.max(1.4, size * 0.05);
  return chosen
    ? `<circle cx="${f1(x + r)}" cy="${f1(y + r)}" r="${f1(r)}" fill="${ROSE.glass}" fill-opacity=".18" stroke="${ROSE.glass}" stroke-width="${f1(sw)}"/>`
    : `<circle cx="${f1(x + r)}" cy="${f1(y + r)}" r="${f1(r)}" fill="none" stroke="${ROSE.glass}" stroke-width="${f1(sw)}" stroke-dasharray="${f1(size * 0.12)} ${f1(size * 0.08)}" opacity=".8"/>`;
}
