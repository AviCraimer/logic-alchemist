/**
 * ⊥, the Caput Mortuum ("dead head"): the residue an operation leaves behind, which the alchemists drew
 * as a stylised skull. Here it is a GLASS VESSEL IN THE SHAPE OF A SKULL, with hairline cracks in the glass
 * and its bottom blackened with residue. It is the product of Putrefaction (a fact meeting its own ¬ bell
 * jar), so it appears on proof lines alone, inside seals and recipe-card slots, and inside other vessels
 * (the receiver of an alembic "P → ⊥", a gold Twin Retorts seal at very small size).
 *
 * Six variants for the lead to choose from:
 *   a  clear-glass skull flask: cranium bulb, socket hollows, flared neck, teeth, soot in the jaw
 *   b  round, friendly skull: big round sockets with a catch-light, a little smile, a cork stopper
 *   c  gothic/anatomical: brow ridge, cheekbones, separate jaw, suture line, finial stopper, more cracks
 *   d  skull retort: a skull cucurbit whose crown draws out into a retort beak
 *   e  (the lead's choice, v2) caput-mortuum pigment glass, OPEN neck with a curl of dark smoke rising
 *      from the mouth (a hint of explosion / Multiplication); fine cracks, blackened residue base
 *   e0 the first E, kept for comparison: same glass with a cork stopper
 *   f  minimal icon: bold silhouette, two sockets, one crack, dark base (for ~20 px)
 *
 * House style: THEME.GLASS rim over a translucent fill, a white highlight arc, a faint ink under-stroke
 * so the rim also reads on the parchment cards (as sealJar.ts). Drawn on a local 100×100 grid.
 * Level of detail: below 34 px the fine marks (teeth, sutures, second cracks) are dropped and strokes
 * keep a minimum on-screen width, so every variant still reads at ~20 px.
 * No gradients, clip paths, ids, fonts or images: output is a pure, deterministic function of its inputs.
 */
import { THEME, blob, f1 } from './svg';

export type CaputVariant = 'a' | 'b' | 'c' | 'd' | 'e' | 'e0' | 'f';
export const CAPUT_VARIANTS: readonly CaputVariant[] = ['a', 'b', 'c', 'd', 'e', 'e0', 'f'];

export const CAPUT_DESCRIPTIONS: Record<CaputVariant, string> = {
  a: 'Clear glass skull flask: flared neck, socket hollows, teeth, soot pooled in the jaw',
  b: 'Round, friendly skull: big round sockets with catch-lights, a smile, cork stopper',
  c: 'Gothic/anatomical: brow ridge, cheekbones, hinged jaw, suture, finial, more cracks',
  d: 'Skull retort: the crown draws out into a retort beak',
  e: 'Caput-mortuum pigment glass, open neck with a curl of dark smoke; cracks, blackened base',
  e0: 'First E: flask A in dusky purple-brown glass with pigment residue and a cork',
  f: 'Minimal icon: bold silhouette, two sockets, one crack, dark base',
};

/** caput mortuum, the pigment (dusky purple-brown) */
export const CAPUT_PIGMENT = '#6B3A43';
export const CAPUT_PIGMENT_D = '#5E2C3B';
/** the burnt residue (near-black with a plum cast) */
export const CAPUT_SOOT = '#151018';

const INKU = '#2A2330'; // ink under-stroke: invisible on the dark panel, an ink line on parchment
const SOCKET = '#120E16';
const CORK = '#8A6A3A';
const CORK_D = '#4A3420';
const SHADOW = '#3B3342';

interface Palette {
  rim: string;
  fill: string;
  fillOp: number;
  socket: string;
  socketOp: number;
  residue: string;
  residueHi: string;
  haze: string;
}

const CLEAR: Palette = {
  rim: THEME.GLASS,
  fill: THEME.GLASS,
  fillOp: 0.22,
  socket: SOCKET,
  socketOp: 0.82,
  residue: CAPUT_SOOT,
  residueHi: '#9A8EAE',
  haze: '#0E0B12',
};
const PIGMENT: Palette = {
  rim: '#EAD6DF',
  fill: CAPUT_PIGMENT,
  fillOp: 0.3,
  socket: '#1E0D14',
  socketOp: 0.85,
  residue: '#1A0A10',
  residueHi: '#B87A88',
  haze: CAPUT_PIGMENT_D,
};

/** a skull's drawing on the 100 grid */
interface Skull {
  body: string;
  sockets: string;
  nose: string;
  socketHi?: string;
  teeth?: string;
  detail?: string;
  /** soot clinging to the wall above the pool */
  haze: string;
  residue: string;
  /** the pool's surface (a lighter line) */
  surface: string;
  /** primary crack first: kept at every size */
  cracks: string[];
  /** primary glint first */
  glints: string[];
  shadow: [number, number, number, number];
  /** ash flecks in the pool: x, y, r */
  flecks?: [number, number, number][];
  stopper?: (lod: boolean, sw: (u: number, px: number) => number) => string;
  /** stroke weight of the rim, grid units */
  rimW: number;
}

const mirror = (d: string) =>
  // mirror a path of absolute M/L/C/Q/H/V/Z commands about x = 50 (used for the right eye socket)
  d.replace(/([MLCQHVZ])([^MLCQHVZ]*)/g, (_, cmd: string, args: string) => {
    if (cmd === 'Z' || cmd === 'V') return cmd + args;
    const n = args.trim().split(/[\s,]+/).filter(Boolean).map(Number);
    if (cmd === 'H') return 'H' + n.map((v) => f1(100 - v)).join(' ');
    const o: string[] = [];
    for (let i = 0; i < n.length; i += 2) o.push(`${f1(100 - n[i]!)} ${f1(n[i + 1]!)}`);
    return cmd + o.join(' ');
  });

const both = (d: string) => d + mirror(d);

// ---------------------------------------------------------------- A: clear glass skull flask
const SOCK_A = 'M27.5 47C27.5 41 33 39.5 38 40.5C43 41.5 46.5 45 46.5 50C46.5 55.5 42.5 58.5 37 58.5C31 58.5 27.5 53.5 27.5 47Z';
const A: Skull = {
  body:
    'M40.5 6.5H59.5V10.5H56V20C72 21 84 31 84 46C84 55 81 61 77 64L74 68C71 69 69 71 69 74V84C69 90 64 93 58 93H42C36 93 31 90 31 84V74C31 71 29 69 26 68L23 64C19 61 16 55 16 46C16 31 28 21 44 20V10.5H40.5Z',
  sockets: both(SOCK_A),
  nose: 'M50 60.5C48.5 63 46.5 66 46 68C48.5 69.5 51.5 69.5 54 68C53.5 66 51.5 63 50 60.5Z',
  socketHi: 'M31 46Q32 42.5 36 42.5M69 46Q68 42.5 64 42.5',
  teeth: 'M34 78.5H66M38.5 74.5V82.5M44 74.5V83M50 74.5V83M56 74.5V83M61.5 74.5V82.5',
  haze: 'M31.5 76Q50 73.5 68.5 76V84C68.5 89.5 64 92.5 58 92.5H42C36 92.5 31.5 89.5 31.5 84Z',
  residue: 'M31.5 81.5Q36 79.5 41 81.2T50 81T59 81.3T68.5 81V84C68.5 89.5 64 92.5 58 92.5H42C36 92.5 31.5 89.5 31.5 84Z',
  surface: 'M33 81.3Q36 79.8 41 81.2T50 81T59 81.3T67 81.2',
  cracks: ['M73 27.5L68 33L70.5 37L65 42.5M68 33L62.5 31.5', 'M17.3 39L23 41.5L22 45', 'M61 92.8L62.5 88L66 86.5'],
  glints: ['M22 42Q23.5 29 37 24.5', 'M21 51V57'],
  shadow: [50, 94, 27, 4],
  flecks: [[36, 87, 0.9], [47, 89.5, 0.7], [54, 86.5, 0.8], [64, 88, 0.7], [41, 84.5, 0.6]],
  rimW: 2.8,
};

// ---------------------------------------------------------------- B: round, friendly
const B: Skull = {
  body: 'M45 13V16C27 18 17 30 17 46C17 58 23 66 31 70V83C31 88 35 91 40 91H60C65 91 69 88 69 83V70C77 66 83 58 83 46C83 30 73 18 55 16V13Z',
  sockets: 'M46 47A9.5 9.5 0 1 1 27 47A9.5 9.5 0 1 1 46 47ZM73 47A9.5 9.5 0 1 1 54 47A9.5 9.5 0 1 1 73 47Z',
  nose: 'M50 57.5C47.5 57.5 46 60.5 47 62.5L50 66L53 62.5C54 60.5 52.5 57.5 50 57.5Z',
  socketHi: 'M41.5 43.5A2.6 2.6 0 1 1 36.3 43.5A2.6 2.6 0 1 1 41.5 43.5ZM68.5 43.5A2.6 2.6 0 1 1 63.3 43.5A2.6 2.6 0 1 1 68.5 43.5Z',
  teeth: 'M36 74Q50 79.5 64 74M43 70.5V77.6M50 71V79M57 70.5V77.6',
  haze: 'M31.5 78Q50 76 68.5 78V83C68.5 87.5 65 90.5 60 90.5H40C35 90.5 31.5 87.5 31.5 83Z',
  residue: 'M31.5 82.5Q37 80.5 43 82T55 82T68.5 82V83C68.5 87.5 65 90.5 60 90.5H40C35 90.5 31.5 87.5 31.5 83Z',
  surface: 'M33 82.3Q37 80.6 43 82T55 82T67 82',
  cracks: ['M64 18.6L60.5 25L66 28L62 34.5'],
  glints: ['M24 40Q26 27 39 22', 'M22.5 50Q23 56 26 60'],
  shadow: [50, 92.5, 25, 4],
  flecks: [[38, 86, 0.9], [49, 88.5, 0.8], [60, 86, 0.9]],
  rimW: 3,
  stopper: (_lod, sw) =>
    `<path d="M42 4.5H58L57 13.5H43Z" fill="${CORK}" stroke="${CORK_D}" stroke-width="${f1(sw(1.4, 0.6))}" stroke-linejoin="round"/>` +
    `<path d="M44 7.5H55" stroke="${CORK_D}" stroke-width="${f1(sw(0.9, 0.4))}" opacity=".5" stroke-linecap="round"/>`,
};

// ---------------------------------------------------------------- C: gothic / anatomical
const SOCK_C = 'M26.5 45.5Q35 39.5 45.5 45L44.5 52Q38.5 58.5 30 55.5Z';
const C: Skull = {
  body:
    'M45 10V17C29 18 18 27 18 40C18 47 20 51 22 54L18 60L28 66L30 72L27.5 74L29.5 86L38 93H62L70.5 86L72.5 74L70 72L72 66L82 60L78 54C80 51 82 47 82 40C82 27 71 18 55 17V10Z',
  sockets: both(SOCK_C),
  nose: 'M50 56L45.5 66.5L50 64.5L54.5 66.5Z',
  socketHi: 'M30 47Q35 44 40 44.5M70 47Q65 44 60 44.5',
  teeth:
    'M31 72H69M35 69V75M39 68.8V75.5M43 68.6V76M47 68.5V76M50 68.5V76M53 68.5V76M57 68.6V76M61 68.8V75.5M65 69V75',
  detail:
    'M23.5 42Q35 36 48 42.5M52 42.5Q65 36 76.5 42M27 25.5Q30 23.5 32 26T37 25.5T42 26T47 25.5T52 26T57 25.5T62 26T67 25.5T72 25.5M28 66L33.5 63.5M72 66L66.5 63.5',
  haze: 'M28.6 78Q50 75.5 71.4 78L70.5 86L62 92.5H38L29.5 86Z',
  residue: 'M29.4 83Q34 81 40 82.6T50 82.4T60 82.7T70.8 82.6L70.5 86L62 92.5H38L29.5 86Z',
  surface: 'M30.5 82.6Q34 81 40 82.6T50 82.4T60 82.7T69.5 82.6',
  cracks: [
    'M58 17.5L55 26L59.5 31.5L56 39M59.5 31.5L65 32',
    'M81.5 45L75 48.5L77 53',
    'M19 37L25.5 34L24.5 29',
    'M33.5 84L39 86.5L38 90',
  ],
  glints: ['M23 38Q25 27 37 22', 'M26 47.5L24.5 52'],
  shadow: [50, 94, 25, 4],
  flecks: [[36, 86, 0.8], [45, 89, 0.7], [55, 87.5, 0.8], [64, 85.5, 0.7]],
  rimW: 2.6,
  stopper: (lod, sw) =>
    `<path d="M50 1C53.5 4.5 56 7 56 9.5C56 11.5 53.5 12.5 50 12.5C46.5 12.5 44 11.5 44 9.5C44 7 46.5 4.5 50 1Z" fill="#3A3346" stroke="#8C7FA8" stroke-width="${f1(sw(1.6, 0.6))}" stroke-linejoin="round"/>` +
    (lod ? '' : `<path d="M44.5 14H55.5M44.5 16H55.5" stroke="#8C7FA8" stroke-width="${f1(sw(1, 0.4))}" stroke-linecap="round"/>`),
};

// ---------------------------------------------------------------- D: skull retort (A's skull, scaled into the lower left, with a beak)
const D_K = 0.8;
const D_TX = 2;
const D_TY = 17;
/** the retort beak, rising from the crown and drawing out down to the right (100 grid) */
const D_BEAK = 'M36 37C35 22 45 11 61 12C75 13 87 23 96 36.5L92.5 39C84 28 74 21 62 20.5C52 20 46.5 27 46.5 37Z';

// ---------------------------------------------------------------- F: minimal icon
const F: Skull = {
  body: 'M42 9H58V18C74 21 84 32 84 47C84 58 78 66 70 69V84C70 89 66 92 61 92H39C34 92 30 89 30 84V69C22 66 16 58 16 47C16 32 26 21 42 18Z',
  sockets: 'M47 48A10 10.5 0 1 1 27 48A10 10.5 0 1 1 47 48ZM73 48A10 10.5 0 1 1 53 48A10 10.5 0 1 1 73 48Z',
  nose: 'M50 60L45.5 68H54.5Z',
  haze: 'M30 74H70V84C70 89 66 92 61 92H39C34 92 30 89 30 84Z',
  residue: 'M30 77Q40 74.5 50 77T70 77V84C70 89 66 92 61 92H39C34 92 30 89 30 84Z',
  surface: 'M32 76.6Q40 74.8 50 77T68 76.6',
  cracks: ['M70 24L62.5 32.5L67 37L61 43'],
  glints: ['M23.5 42Q25.5 30 36 26'],
  shadow: [50, 93.5, 26, 4],
  rimW: 5,
};

// ---------------------------------------------------------------- drawing
interface Opts {
  pal: Palette;
  /** on-screen pixels per grid unit, for minimum stroke widths */
  s: number;
  /** extra scale of a transformed group (strokes are divided by it) */
  k?: number;
  lod: boolean;
  /** heavier cracks (icon) */
  bold?: boolean;
}

function drawSkull(sk: Skull, o: Opts): string {
  const k = o.k ?? 1;
  // a stroke of u grid units, never thinner than px on screen
  const sw = (u: number, px: number) => Math.max(u, px / (o.s * k)) / k;
  const p = o.pal;
  const [sx, sy, srx, sry] = sk.shadow;
  let out = `<path d="${blob(sx, sy, srx, sry, 13)}" fill="${SHADOW}" opacity=".85"/>`;
  out += `<path d="${sk.body}" fill="${p.fill}" fill-opacity="${p.fillOp}"/>`;
  // soot: a haze up the wall, the pool, its brighter surface
  out += `<path d="${sk.haze}" fill="${p.haze}" opacity=".6"/>`;
  out += `<path d="${sk.residue}" fill="${p.residue}"/>`;
  out += `<path d="${sk.surface}" fill="none" stroke="${p.residueHi}" stroke-width="${f1(sw(1.4, o.lod ? 0.8 : 0.6))}" stroke-linecap="round" opacity=".85"/>`;
  // ash flecks in the soot
  if (!o.lod && sk.flecks)
    for (const [fx, fy, fr] of sk.flecks) out += `<circle cx="${f1(fx)}" cy="${f1(fy)}" r="${f1(fr)}" fill="${p.residueHi}" opacity=".55"/>`;
  // the face: darker glass hollows with a glass rim
  out += `<path d="${sk.sockets}" fill="${p.socket}" fill-opacity="${p.socketOp}" stroke="${p.rim}" stroke-opacity=".55" stroke-width="${f1(sw(1.1, 0.45))}" stroke-linejoin="round"/>`;
  out += `<path d="${sk.nose}" fill="${p.socket}" fill-opacity="${p.socketOp}" stroke="${p.rim}" stroke-opacity=".45" stroke-width="${f1(sw(0.9, 0.4))}" stroke-linejoin="round"/>`;
  if (!o.lod && sk.socketHi)
    out += sk.socketHi.includes('A')
      ? `<path d="${sk.socketHi}" fill="#FFFFFF" opacity=".85"/>`
      : `<path d="${sk.socketHi}" fill="none" stroke="#FFFFFF" stroke-width="${f1(sw(1.2, 0.4))}" stroke-linecap="round" opacity=".45"/>`;
  if (!o.lod && sk.teeth)
    out += `<path d="${sk.teeth}" fill="none" stroke="${p.rim}" stroke-width="${f1(sw(1.1, 0.4))}" stroke-linecap="round" opacity=".7"/>`;
  if (!o.lod && sk.detail)
    out += `<path d="${sk.detail}" fill="none" stroke="${p.rim}" stroke-width="${f1(sw(0.9, 0.4))}" stroke-linecap="round" stroke-linejoin="round" opacity=".45"/>`;
  // the vessel rim: ink under-stroke, then the glass
  const rw = sw(sk.rimW, 1.1);
  out += `<path d="${sk.body}" fill="none" stroke="${INKU}" stroke-width="${f1(rw + sw(1.6, 0.6))}" stroke-opacity=".55" stroke-linejoin="round"/>`;
  out += `<path d="${sk.body}" fill="none" stroke="${p.rim}" stroke-opacity=".92" stroke-width="${f1(rw)}" stroke-linejoin="round"/>`;
  // hairline cracks: a dark shadow line, a bright fracture line
  const cracks = o.lod ? sk.cracks.slice(0, 1) : sk.cracks;
  const cw = o.bold ? sw(1.8, 0.9) : sw(0.9, o.lod ? 0.8 : 0.5);
  for (const d of cracks) {
    out += `<path d="${d}" fill="none" stroke="#0E0B12" stroke-width="${f1(cw * 2)}" stroke-linecap="round" stroke-linejoin="round" opacity=".45"/>`;
    out += `<path d="${d}" fill="none" stroke="#FFFFFF" stroke-width="${f1(cw)}" stroke-linecap="round" stroke-linejoin="round" opacity=".92"/>`;
  }
  const glints = o.lod ? sk.glints.slice(0, 1) : sk.glints;
  for (const d of glints)
    out += `<path d="${d}" fill="none" stroke="#FFFFFF" stroke-width="${f1(sw(3, 0.9))}" stroke-linecap="round" opacity=".5"/>`;
  if (sk.stopper) out += sk.stopper(o.lod, sw);
  return out;
}

function drawRetort(o: Opts): string {
  const p = o.pal;
  const sw = (u: number, px: number) => Math.max(u, px / o.s);
  const rw = sw(2.6, 1.1);
  // a skull whose neck is replaced by the beak: A's body without its lip and neck
  const head: Skull = {
    ...A,
    body: 'M56 20C72 21 84 31 84 46C84 55 81 61 77 64L74 68C71 69 69 71 69 74V84C69 90 64 93 58 93H42C36 93 31 90 31 84V74C31 71 29 69 26 68L23 64C19 61 16 55 16 46C16 31 28 21 44 20Z',
    cracks: [A.cracks[0]!, A.cracks[2]!],
    glints: [A.glints[0]!],
    shadow: [50, 94, 30, 4],
  };
  // beak behind the skull; its mouth darkened with a little vapour of soot
  let out =
    `<path d="${D_BEAK}" fill="${p.fill}" fill-opacity="${p.fillOp}"/>` +
    `<path d="${D_BEAK}" fill="none" stroke="${INKU}" stroke-width="${f1(rw + sw(1.6, 0.6))}" stroke-opacity=".55" stroke-linejoin="round"/>` +
    `<path d="${D_BEAK}" fill="none" stroke="${p.rim}" stroke-opacity=".92" stroke-width="${f1(rw)}" stroke-linejoin="round"/>` +
    `<path d="M39.5 27Q44 16 58 15" fill="none" stroke="#FFFFFF" stroke-width="${f1(sw(2.2, 0.8))}" stroke-linecap="round" opacity=".45"/>`;
  // a curl of soot vapour from the beak's mouth
  if (!o.lod)
    out += `<path d="M94.5 41q2.5 3 0 6t0 6" fill="none" stroke="${p.residueHi}" stroke-width="${f1(sw(1.4, 0.5))}" stroke-linecap="round" opacity=".6"/>`;
  out += `<g transform="translate(${D_TX} ${D_TY}) scale(${D_K})">${drawSkull(head, { ...o, k: D_K })}</g>`;
  return out;
}

// ---------------------------------------------------------------- E (v2): open neck, a curl of dark smoke
/** smoke colours: a dusky soot body with a pale pigment edge so it reads on the dark panel too */
export const CAPUT_SMOKE = '#2E1C27';
const SMOKE_EDGE = '#C99AA6';

/** flask A with an open, flared lip in place of the lip band */
const E_OPEN: Skull = {
  ...A,
  body: A.body
    .replace('M40.5 6.5H59.5V10.5H56V20', 'M40.5 6.5Q50 11.6 59.5 6.5Q56 8.6 56 12.5V20')
    .replace('44 20V10.5H40.5Z', '44 20V12.5Q44 8.6 40.5 6.5Z'),
};
/** the skull is drawn smaller and lower so the smoke fits in the 100 grid */
const E_K = 0.84;
const E_TX = 50 * (1 - E_K);
const E_TY = 94 * (1 - E_K);
/** the mouth in grid coordinates (after the transform) */
const E_MOUTH: [number, number] = [50, E_TY + 6.5 * E_K];

type P2 = [number, number];
/** Catmull-Rom through pts, n samples per span */
function spline(p: P2[], n: number): P2[] {
  const out: P2[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[Math.max(0, i - 1)]!, p1 = p[i]!, p2 = p[i + 1]!, p3 = p[Math.min(p.length - 1, i + 2)]!;
    for (let j = 0; j < n; j++) {
      const t = j / n, t2 = t * t, t3 = t2 * t;
      const c = (a: number, b: number, cc: number, d: number) =>
        0.5 * (2 * b + (-a + cc) * t + (2 * a - 5 * b + 4 * cc - d) * t2 + (-a + 3 * b - 3 * cc + d) * t3);
      out.push([c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(p[p.length - 1]!);
  return out;
}
/** a tapered ribbon along a centreline: width w0 at the start, w1 at the end */
function ribbon(p: P2[], w0: number, w1: number, n = 6, billow = 0, swell = 0.25): string {
  const c = spline(p, n);
  const L: P2[] = [];
  const R: P2[] = [];
  c.forEach(([x, y], i) => {
    const [ax, ay] = c[Math.max(0, i - 1)]!;
    const [bx, by] = c[Math.min(c.length - 1, i + 1)]!;
    const dx = bx - ax, dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    const t = i / (c.length - 1);
    // swell a little in the middle, as smoke does, then thin out
    const w = ((w0 + (w1 - w0) * t) * (1 + swell * Math.sin(Math.PI * t))) / 2;
    // billow: soft lobes along each edge, out of phase, so the wisp reads as smoke and not as a tube
    const wl = w * (1 + billow * Math.sin(t * Math.PI * 7));
    const wr = w * (1 + billow * Math.sin(t * Math.PI * 7 + 2.2));
    L.push([x - (dy / len) * wl, y + (dx / len) * wl]);
    R.push([x + (dy / len) * wr, y - (dx / len) * wr]);
  });
  const all = [...L, ...R.reverse()];
  return 'M' + all.map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L') + 'Z';
}

/** the smoke curling out of the open mouth; three levels of detail */
function smoke(o: Opts, px: number): string {
  const sw = (u: number, q: number) => Math.max(u, q / o.s);
  const [mx, my] = E_MOUTH;
  const edge = (d: string, op: number) =>
    `<path d="${d}" fill="${CAPUT_SMOKE}" fill-opacity="${op}" stroke="${SMOKE_EDGE}" stroke-opacity=".55" stroke-width="${f1(sw(0.7, 0.5))}" stroke-linejoin="round"/>`;
  if (px < 34) {
    // ~20 px: one short, stubby wisp leaning right, no curl
    const d = ribbon([[mx, my + 1], [mx - 1.5, my - 5], [mx + 2.5, my - 10], [mx + 7, my - 12.5]], 6.5, 3, 5);
    return `<path d="${d}" fill="${CAPUT_SMOKE}" stroke="${SMOKE_EDGE}" stroke-opacity=".6" stroke-width="${f1(sw(0.8, 0.6))}" stroke-linejoin="round"/>`;
  }
  // the main wisp: rises, sways, and curls over to the right
  const main: P2[] = [[mx, my + 1.5], [mx - 2.4, my - 5], [mx + 1, my - 10.5], [mx + 8, my - 14], [mx + 15.5, my - 13.5], [mx + 18, my - 9.5], [mx + 15.5, my - 6.5], [mx + 12.5, my - 8.2]];
  let out = '';
  // large sizes: a faint wider haze behind the wisp
  if (px >= 80) out += `<path d="${ribbon(main.slice(0, 6), 8.5, 3.5, 7, 0.25)}" fill="${CAPUT_SMOKE}" fill-opacity=".22"/>`;
  out += edge(ribbon(main, 4.2, 1.4, 8, px >= 80 ? 0.2 : 0.12, 1.1), 0.9);
  // a paler inner line down the wisp: the curl's shading
  const inner = spline(main.slice(1, 6), 5)
    .map(([x, y], i) => `${i ? 'L' : 'M'}${f1(x - 0.6)} ${f1(y + 0.5)}`)
    .join('');
  out += `<path d="${inner}" fill="none" stroke="${SMOKE_EDGE}" stroke-width="${f1(sw(0.8, 0.45))}" stroke-linecap="round" opacity=".35"/>`;
  if (px >= 80) {
    // large sizes: a loose puff breaking away above the curl, and a thread of smoke trailing from the lip
    out += `<path d="${blob(mx + 21, my - 16.5, 2.6, 2, 61, 9, 0.15)}" fill="${CAPUT_SMOKE}" fill-opacity=".75" stroke="${SMOKE_EDGE}" stroke-opacity=".45" stroke-width="${f1(sw(0.6, 0.4))}"/>`;
    out += `<path d="M${f1(mx - 6.5)} ${f1(my - 0.5)}Q${f1(mx - 9.5)} ${f1(my - 5)} ${f1(mx - 7)} ${f1(my - 8)}T${f1(mx - 7.5)} ${f1(my - 13)}" fill="none" stroke="${SMOKE_EDGE}" stroke-width="${f1(sw(0.9, 0.5))}" stroke-linecap="round" opacity=".4"/>`;
  }
  return out;
}

function drawSmokingSkull(pal: Palette, s: number, lod: boolean, px: number): string {
  const o: Opts = { pal, s, lod };
  // the open mouth: the dark inside of the neck, then the lip's rim (drawn over the body)
  const mouth = (sw: (u: number, q: number) => number) =>
    `<ellipse cx="50" cy="6.6" rx="9.3" ry="2.5" fill="${pal.socket}" fill-opacity=".9" stroke="${INKU}" stroke-opacity=".55" stroke-width="${f1(sw(3.2, 1.4))}"/>` +
    `<ellipse cx="50" cy="6.6" rx="9.3" ry="2.5" fill="none" stroke="${pal.rim}" stroke-opacity=".92" stroke-width="${f1(sw(2, 0.9))}"/>`;
  const sk: Skull = { ...E_OPEN, stopper: (_l, sw) => mouth(sw), shadow: [50, 94, 27, 4] };
  // shadow at full width under the shrunken skull would float: scale it with the skull
  return `<g transform="translate(${f1(E_TX)} ${f1(E_TY)}) scale(${E_K})">${drawSkull(sk, { ...o, k: E_K })}</g>` + smoke(o, px);
}

const variantAt = (v: CaputVariant | undefined): CaputVariant => (v && CAPUT_VARIANTS.includes(v) ? v : 'e');

/** the drawing on the 100 grid for a variant at `px` pixels */
function grid(v: CaputVariant, px: number): string {
  const s = px / 100;
  const lod = px < 34;
  switch (v) {
    case 'a':
      return drawSkull(A, { pal: CLEAR, s, lod });
    case 'b':
      return drawSkull(B, { pal: CLEAR, s, lod });
    case 'c':
      return drawSkull(C, { pal: { ...CLEAR, fill: '#8C7FA8', fillOp: 0.14 }, s, lod });
    case 'd':
      return drawRetort({ pal: CLEAR, s, lod });
    case 'e':
      return drawSmokingSkull(PIGMENT, s, lod, px);
    case 'e0':
      return drawSkull(
        {
          ...A,
          stopper: (_l, sw) =>
            `<path d="M42.5 2.5H57.5L56.5 11H43.5Z" fill="${CORK}" stroke="${CORK_D}" stroke-width="${f1(sw(1.3, 0.5))}" stroke-linejoin="round"/>`,
        },
        { pal: PIGMENT, s, lod },
      );
    case 'f':
      return drawSkull(F, { pal: { ...PIGMENT, rim: THEME.GLASS, fill: THEME.GLASS, fillOp: 0.22, residue: CAPUT_SOOT, haze: '#2A1A22' }, s, lod: true, bold: true });
  }
}

/**
 * The caput mortuum fitted (centred, square) into the box x, y, w, h: inner markup for placing inside
 * other art (a vessel's leaf slot, a seal, a recipe-card slot).
 */
export function caputMortuumMarkup(x: number, y: number, w: number, h: number, variant?: CaputVariant): string {
  const px = Math.min(w, h);
  const s = px / 100;
  const ox = x + (w - px) / 2;
  const oy = y + (h - px) / 2;
  const v = variantAt(variant);
  return `<g data-leaf="bot" data-variant="${v}" transform="translate(${f1(ox)} ${f1(oy)}) scale(${s.toFixed(4)})">${grid(v, px)}</g>`;
}

/** a complete square <svg> of the caput mortuum */
export function caputMortuumSvg(size: number, opts: { variant?: CaputVariant } = {}): string {
  const v = variantAt(opts.variant);
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 100 100" aria-hidden="true" focusable="false" style="display:block;overflow:visible">${grid(v, size)}</svg>`;
}
