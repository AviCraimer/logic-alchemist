/**
 * Opus 5 value tests (5.1, 5.5, 5.8; later 7.x): "hold up the blue glass". Only colour is value-tested in
 * the curriculum (curriculum.json: VTEST lines are all colour), so the instrument is a set of tinted
 * glasses used with the existing Prism & candle (InstrIcon 'colour').
 *
 *  - tintedGlassSvg(colour, size): a brass-rimmed quizzing glass (round lens on a handle) tinted with the
 *    colour tag's hue, carrying the tag's colour-blind pattern (stripes, dots, cross, bars, speck) faintly
 *    in the glass, so the seven glasses differ by more than hue.
 *  - VALUE_ICON_PATH / valueTestIconSvg(size, color): 48-grid line icon (InstrIcon style, stroke 2.6) for
 *    the "Test (value)" button and rule label: a quizzing glass with hatching, beside a candle.
 *  - valueSceneSvg(colour, result, size): the experiment picture: candle, the tinted glass held up, and
 *    the stone seen through it. yes: the stone blazes in the glass's colour. no: the stone stays dark in the
 *    glass and a little smoked bell jar settles over it (the ¬ is being born).
 *  - fanfareSvg(kind, size): the burst behind a result. 'yes' is gold, 'no' is violet and silver, with
 *    the SAME number of rays and sparkles at the same size: a "No" is a discovery and is celebrated as
 *    much as a "yes" (5.1's lesson). Place it behind the new fact (or the new bell jar).
 *  - discoveryRosetteSvg(kind, size): a prize rosette for the result banner: gold "yes" / violet "no".
 *
 * Deterministic, THEME colours, aria-hidden, no ids, no gradients, no text.
 */
import { COLOURS } from './materials';
import { THEME, blob, circle, f1, lt, dk, sparkle } from './svg';

export type Tint = 'yellow' | 'red' | 'blue' | 'green' | 'violet' | 'white' | 'black';
export const TINTS: readonly Tint[] = ['yellow', 'red', 'blue', 'green', 'violet', 'white', 'black'];

const BRASS = '#B08A3E';
const BRASS_D = '#6E5222';
const BRASS_HI = '#E7C77A';

const tintOf = (c: Tint) => (COLOURS[c] ?? ['#888888', null])[0];
const patOf = (c: Tint) => (COLOURS[c] ?? ['#888888', null])[1];

const wrap = (size: number, vb: string, inner: string) =>
  `<svg width="${f1(size)}" height="${f1(size)}" viewBox="${vb}" aria-hidden="true" focusable="false" style="display:block;overflow:visible">${inner}</svg>`;

/** a horizontal-ish chord of the circle (cx, cy, r) at offset t along a direction (ang, degrees) */
function chord(cx: number, cy: number, r: number, t: number, ang: number): string {
  const a = (ang * Math.PI) / 180;
  const ux = Math.cos(a);
  const uy = Math.sin(a);
  const half = Math.sqrt(Math.max(0, r * r - t * t));
  const mx = cx - uy * t;
  const my = cy + ux * t;
  return `M${f1(mx - ux * half)} ${f1(my - uy * half)}L${f1(mx + ux * half)} ${f1(my + uy * half)}`;
}

/** the colour tag's pattern drawn inside a round lens (no clip path: chords and points only) */
function lensPattern(c: Tint, cx: number, cy: number, r: number, sw: number): string {
  const p = patOf(c);
  const ink = c === 'white' ? '#8C8470' : '#FFFFFF';
  const st = `fill="none" stroke="${ink}" stroke-width="${f1(sw)}" stroke-linecap="round" opacity=".5"`;
  if (p === 'stripes') return `<path d="${[-0.5, 0, 0.5].map((t) => chord(cx, cy, r * 0.82, t * r, -45)).join('')}" ${st}/>`;
  if (p === 'bars') return `<path d="${[-0.45, 0, 0.45].map((t) => chord(cx, cy, r * 0.8, t * r, 0)).join('')}" ${st}/>`;
  if (p === 'cross') return `<path d="${chord(cx, cy, r * 0.6, 0, 0)}${chord(cx, cy, r * 0.6, 0, 90)}" ${st}/>`;
  if (p === 'dots')
    return [[-0.4, -0.3], [0.35, -0.35], [0, 0.35]].map(([dx, dy]) => circle(cx + dx! * r, cy + dy! * r, r * 0.11, ink, ' opacity=".6"')).join('');
  if (p === 'speck')
    return [[-0.35, -0.25], [0.3, 0.05], [-0.1, 0.4]].map(([dx, dy]) => circle(cx + dx! * r, cy + dy! * r, r * 0.08, '#C9C2D6', ' opacity=".8"')).join('');
  return '';
}

/** the quizzing glass drawn with its lens centred at (cx, cy), radius r; handle runs down-left */
function glass(c: Tint, cx: number, cy: number, r: number, lod: boolean): string {
  const tint = tintOf(c);
  const k = r / 30;
  let out = '';
  // handle: brass rod with a turned knob
  const hx = cx - r * 0.62;
  const hy = cy + r * 0.62;
  out += `<path d="M${f1(hx)} ${f1(hy)}L${f1(cx - r * 1.55)} ${f1(cy + r * 1.55)}" stroke="${BRASS_D}" stroke-width="${f1(7.5 * k)}" stroke-linecap="round"/>`;
  out += `<path d="M${f1(hx)} ${f1(hy)}L${f1(cx - r * 1.55)} ${f1(cy + r * 1.55)}" stroke="${BRASS}" stroke-width="${f1(4.6 * k)}" stroke-linecap="round"/>`;
  out += circle(cx - r * 1.6, cy + r * 1.6, 4.6 * k, BRASS, ` stroke="${BRASS_D}" stroke-width="${f1(1.6 * k)}"`);
  // the glass
  out += circle(cx, cy, r, tint, ` fill-opacity="${c === 'black' ? 0.8 : 0.62}"`);
  if (!lod) out += lensPattern(c, cx, cy, r, 2.2 * k);
  // reflections
  out += `<path d="M${f1(cx - r * 0.62)} ${f1(cy - r * 0.2)}Q${f1(cx - r * 0.55)} ${f1(cy - r * 0.62)} ${f1(cx - r * 0.15)} ${f1(cy - r * 0.68)}" fill="none" stroke="#FFFFFF" stroke-width="${f1(3.4 * k)}" stroke-linecap="round" opacity=".6"/>`;
  if (!lod) out += circle(cx + r * 0.42, cy + r * 0.4, 2 * k, '#FFFFFF', ' opacity=".45"');
  // brass rim
  out += circle(cx, cy, r, 'none', ` stroke="${BRASS_D}" stroke-width="${f1(8 * k)}"`);
  out += circle(cx, cy, r, 'none', ` stroke="${BRASS}" stroke-width="${f1(5 * k)}"`);
  if (!lod) out += `<path d="M${f1(cx - r * 0.7)} ${f1(cy - r * 0.7)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(cx + r * 0.4)} ${f1(cy - r * 0.92)}" fill="none" stroke="${BRASS_HI}" stroke-width="${f1(1.8 * k)}" stroke-linecap="round"/>`;
  return out;
}

export function tintedGlassSvg(colour: Tint, size: number): string {
  const c: Tint = TINTS.includes(colour) ? colour : 'blue';
  const lod = size < 40;
  let out = `<path d="${blob(50, 92, 30, 4.5, 17)}" fill="#0B0910" opacity=".5"/>`;
  out += glass(c, 58, 40, 30, lod);
  return wrap(size, '0 0 100 100', out);
}

// ---------------------------------------------------------------- line icon
/** 48 grid, InstrIcon style: a quizzing glass with tint hatching, a candle on the left */
export const VALUE_ICON_PATH =
  'M42 17A10 10 0 1 1 22 17A10 10 0 1 1 42 17Z M24.9 24.1L17 36 M27 14.5Q28.5 11 32 10.5 ' +
  'M8 43V29 M5 43H12 M8 29C5 25 10 23 8 18C12 22 11 26 8 29';

export function valueTestIconSvg(size = 26, color: string = THEME.TXT): string {
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 48 48" aria-hidden="true" focusable="false" style="display:block;flex:none"><path d="${VALUE_ICON_PATH}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

// ---------------------------------------------------------------- the experiment scene
const AME = '#8E5BD0'; // a generic gemstone, drawn in the glass

/** a small faceted gem (the stone under test), centred at (cx, cy), width w */
function gem(cx: number, cy: number, w: number, fill: string, edge: string): string {
  const h = w * 0.9;
  const p = (u: number, v: number) => `${f1(cx + u * w)} ${f1(cy + v * h)}`;
  return (
    `<path d="M${p(-0.5, -0.1)}L${p(-0.25, -0.5)}L${p(0.25, -0.5)}L${p(0.5, -0.1)}L${p(0, 0.5)}Z" fill="${fill}" stroke="${edge}" stroke-width="${f1(w * 0.05)}" stroke-linejoin="round"/>` +
    `<path d="M${p(-0.5, -0.1)}L${p(0.5, -0.1)}M${p(-0.25, -0.5)}L${p(-0.12, -0.1)}L${p(0, 0.5)}L${p(0.12, -0.1)}L${p(0.25, -0.5)}" fill="none" stroke="${edge}" stroke-width="${f1(w * 0.035)}" stroke-linejoin="round" opacity=".7"/>`
  );
}

/** candle, tinted glass, and the stone seen through it; result null = not yet looked */
export function valueSceneSvg(colour: Tint, result: 'yes' | 'no' | null, size: number): string {
  const c: Tint = TINTS.includes(colour) ? colour : 'blue';
  const tint = tintOf(c);
  let out = `<path d="${blob(80, 92, 66, 5, 27)}" fill="#0B0910" opacity=".55"/>`;
  // candle on the left, its light falling through the glass
  out += `<path d="M18 88V58H30V88Z" fill="#EFE3C8" stroke="#8A7A5A" stroke-width="1.6"/>`;
  out += `<path d="M14 88H34" stroke="${BRASS}" stroke-width="4" stroke-linecap="round"/>`;
  out += `<path d="M24 58V53" stroke="#2A1F17" stroke-width="1.6"/>`;
  out += `<path d="M24 36C30 44 30 50 24 54C18 50 18 44 24 36Z" fill="#FFD36B"/><path d="M24 43C27 47 27 50 24 52C21 50 21 47 24 43Z" fill="#FFF6D0"/>`;
  // the beam: faint before the glass, tinted after it
  out += `<path d="M30 46L70 36V64Z" fill="#FFE9A8" opacity=".12"/>`;
  if (result === 'yes') out += `<path d="M94 42L120 40V66L94 58Z" fill="${tint}" opacity=".3"/>`;
  else out += `<path d="M94 44L118 44V58L94 56Z" fill="${tint}" opacity=".1"/>`;
  // the stone on its stand, right
  const sx = 134;
  const sy = 62;
  out += `<path d="M118 88H150L146 80H122Z" fill="#3A3346" stroke="#1E1A27" stroke-width="1.4"/>`;
  if (result === 'yes') {
    out += circle(sx, sy, 22, tint, ' opacity=".22"') + circle(sx, sy, 14, tint, ' opacity=".3"');
    out += gem(sx, sy, 26, lt(tint, 0.15), dk(tint, 0.45));
    out += sparkle(sx + 14, sy - 14, 5, '#FFFFFF') + sparkle(sx - 15, sy - 6, 3, '#FFFFFF', 0.85);
  } else if (result === 'no') {
    out += gem(sx, sy, 26, dk(AME, 0.55), '#120E16');
    // a little smoked bell jar settling over the stone
    out += `<path d="M118 82V58Q118 40 134 40Q150 40 150 58V82Z" fill="#07060C" fill-opacity=".38" stroke="#8C7FA8" stroke-width="2.2" stroke-linejoin="round"/>`;
    out += `<rect x="131" y="34.5" width="6" height="6" rx="1.8" fill="#3A3346" stroke="#8C7FA8" stroke-width="1.4"/>`;
    out += `<path d="M122.5 76V60" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity=".3"/>`;
  } else out += gem(sx, sy, 26, AME, '#3A2160');
  // the glass, held up in the beam
  out += glass(c, 80, 50, 18, false);
  return wrap(size, '0 0 160 100', out);
}

// ---------------------------------------------------------------- fanfare and rosette
const FAN = {
  yes: { ray: '#FFD98A', spark: '#FFF1B8', ring: '#E0A53A' },
  no: { ray: THEME.VIOLET, spark: '#E9E4F5', ring: '#8C7FA8' },
} as const;

/** a burst for behind a result; identical geometry for yes and no, only the palette differs */
export function fanfareSvg(kind: 'yes' | 'no', size: number): string {
  const p = FAN[kind];
  const n = 16;
  let d = '';
  for (let k = 0; k < n; k++) {
    const a0 = (2 * Math.PI * k) / n - Math.PI / 2;
    const a1 = a0 + Math.PI / n / 1.4;
    const r1 = k % 2 ? 40 : 48;
    d += `M${f1(50 + 14 * Math.cos(a0))} ${f1(50 + 14 * Math.sin(a0))}L${f1(50 + r1 * Math.cos(a0))} ${f1(50 + r1 * Math.sin(a0))}L${f1(50 + r1 * Math.cos(a1))} ${f1(50 + r1 * Math.sin(a1))}Z`;
  }
  let out = `<path d="${d}" fill="${p.ray}" opacity=".3"/>`;
  out += circle(50, 50, 30, 'none', ` stroke="${p.ring}" stroke-width="1.4" stroke-dasharray="2 4" opacity=".7"`);
  for (const [x, y, s, o] of [[17, 22, 4.5, 1], [84, 18, 3.5, 0.9], [88, 70, 5, 1], [12, 76, 3, 0.85], [50, 6, 3, 0.8], [62, 92, 2.6, 0.75]] as const)
    out += sparkle(x, y, s, p.spark, o);
  if (kind === 'no')
    // two tiny curls of smoke among the sparkles: the bell jar's family mark
    out += `<path d="M26 12q-2 3 0 5t0 5M76 86q2-3 0-5t0-5" fill="none" stroke="${p.ring}" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>`;
  return wrap(size, '0 0 100 100', out);
}

/** a prize rosette: gold for a yes, violet for a no (equal honour) */
export function discoveryRosetteSvg(kind: 'yes' | 'no', size: number): string {
  const main = kind === 'yes' ? THEME.GOLD : THEME.VIOLET;
  const deep = kind === 'yes' ? '#A8802E' : '#5E46A8';
  let out = '';
  // ribbons
  out += `<path d="M38 56L26 94L36 88L42 97L50 62ZM62 56L74 94L64 88L58 97L50 62Z" fill="${deep}" stroke="#15121C" stroke-width="1.4" stroke-linejoin="round"/>`;
  // pleated ring
  let d = '';
  for (let i = 0; i <= 24; i++) {
    const a = (2 * Math.PI * i) / 24;
    const r = i % 2 ? 30 : 34;
    d += `${i ? 'L' : 'M'}${f1(50 + r * Math.cos(a))} ${f1(42 + r * Math.sin(a))}`;
  }
  out += `<path d="${d}Z" fill="${main}" stroke="${deep}" stroke-width="1.6" stroke-linejoin="round"/>`;
  out += circle(50, 42, 21, deep) + circle(50, 42, 18, '#1E1A27');
  if (kind === 'yes') out += `<path d="M41 42L47.5 48.5L60 35" fill="none" stroke="${main}" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  else {
    // the bell jar in miniature: the "no" is a jar, not a cross
    out += `<path d="M40 52V40Q40 30 50 30Q60 30 60 40V52Z" fill="none" stroke="${main}" stroke-width="3.6" stroke-linejoin="round"/><path d="M37 52H63M48 27H52" stroke="${main}" stroke-width="3.6" stroke-linecap="round"/>`;
  }
  out += sparkle(70, 18, 4, '#FFFFFF', 0.9);
  return wrap(size, '0 0 100 100', out);
}
