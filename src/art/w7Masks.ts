/**
 * Opus 7 "Turba Lapidum": the emblem-animal masks of the Assembly of Stones.
 *
 * One hooded figure, eight swappable masks. Every speaker in the Turba is the same cowled figure from the
 * Opus 5 speaker medallions (w5Forger.ts: same cloak, hood and palette); only the mask changes, so the
 * Forger can wear any of them. The masks are the emblem animals of Lambspring and the Atalanta plates:
 * Lion, Eagle, Stag, Swan, Toad, Peacock, Unicorn, Dragon. They are festival masks (papier-mache and gilt),
 * friendly and round-eyed: no teeth, no claws, no snarls.
 *
 *  - maskMarkup(mask, opts): the bare mask on its own 100 grid (eye holes always at (38,50) and (62,50),
 *    so any mask fits any face). Used by both forms below.
 *  - maskTokenMarkup / maskTokenSvg(mask, size, {ring}): the gilded **emblem roundel**: the mask alone on its
 *    heraldic field, in a gold ring. This is the picture of the honesty fact (w7Honesty.ts) and the Roll slot.
 *  - maskedSpeakerSvg(mask, size, {state}): the **portrait medallion** for speech cards and session intros:
 *    the hooded figure wearing the mask. States:
 *        unknown  iron ring, the wearer's chin in shadow, two calm eye-glints behind the mask
 *        truly    gold ring and a warm lamp-glow; a Sage's white beard shows below the mask
 *        falsely  the mask has slipped (tilted up off one side), showing the Forger's ivory half-mask,
 *                 gold-glinting eyes and smirk beneath; his quill appears at the shoulder; bronze ring
 *  - turbaMedallionSvg(kind, size): one entry point for every speaker kind: the Opus 5 kinds
 *    ('forger' | 'sage' | 'hooded', delegated to speakerMedallionSvg) and the eight masks.
 *
 * Below 44 px (portrait) / 40 px (roundel) the fine marks are dropped. No gradients, ids, text, images or
 * clip paths; deterministic; aria-hidden unless given a label.
 */
import { THEME, blob, f1, mix } from './svg';
import { type SpeakerKind, SPEAKER_KINDS, speakerMedallionSvg } from './w5Forger';

export type MaskKind = 'lion' | 'eagle' | 'stag' | 'swan' | 'toad' | 'peacock' | 'unicorn' | 'dragon';
export const MASKS: readonly MaskKind[] = ['lion', 'eagle', 'stag', 'swan', 'toad', 'peacock', 'unicorn', 'dragon'];
/** "the Lion" (sentence-internal); capitalise the article at the start of a sentence */
export const MASK_NAME: Record<MaskKind, string> = {
  lion: 'the Lion',
  eagle: 'the Eagle',
  stag: 'the Stag',
  swan: 'the Swan',
  toad: 'the Toad',
  peacock: 'the Peacock',
  unicorn: 'the Unicorn',
  dragon: 'the Dragon',
};
export const maskTitle = (m: MaskKind) => MASK_NAME[m].replace(/^the /, 'The ');
export const isMask = (k: string): k is MaskKind => (MASKS as readonly string[]).includes(k);

export type HonestyState = 'unknown' | 'truly' | 'falsely';
export const HONESTY_STATES: readonly HonestyState[] = ['unknown', 'truly', 'falsely'];

/** the heraldic field behind each mask: every mask has its own, so the roundels differ at 24 px */
export const MASK_FIELD: Record<MaskKind, string> = {
  lion: '#2E4E8C', // azure
  eagle: '#7A2430', // gules
  stag: '#2F5B3A', // vert
  swan: '#1F5C6B', // teal
  toad: '#6A2C4E', // murrey
  peacock: '#4A2E6A', // purpure
  unicorn: '#24304F', // night blue
  dragon: '#2B2633', // sable
};
/** the mask's own main colour (for chips, the Roll, and the speech card's name line) */
export const MASK_HUE: Record<MaskKind, string> = {
  lion: '#E8AE48',
  eagle: '#F3EFE6',
  stag: '#B98A58',
  swan: '#FBFAF6',
  toad: '#79A548',
  peacock: '#3A78C8',
  unicorn: '#F4F0FA',
  dragon: '#4FA06C',
};

const INK = '#150F1C';
const VOID = '#0F0B14';
const GILT = '#C9A04A';

type SW = (u: number, px: number) => number;
const P = (d: string, fill: string, sw: number, extra = '') =>
  `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${f1(sw)}" stroke-linejoin="round"${extra}/>`;
const L = (d: string, col: string, sw: number, op = 1) =>
  `<path d="${d}" fill="none" stroke="${col}" stroke-width="${f1(sw)}" stroke-linecap="round" stroke-linejoin="round"${op < 1 ? ` opacity="${op}"` : ''}/>`;
const mirrorX = (d: string) => d.replace(/([MLQCTSA ,])(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_m, c: string, x: string, y: string) => `${c}${f1(100 - Number(x))} ${y}`);
/** a path and its mirror image about x = 50 (paths written with "x y" pairs after M/L/Q/C commands) */
const both = (d: string) => d + mirrorX(d);

const EYE_L = 'M31.5 50Q38 45 44.5 50Q38 54.5 31.5 50Z';
const EYES = both(EYE_L);

export interface MaskOpts {
  /** stroke scaler: (grid units, minimum px) → grid units */
  sw: SW;
  /** level of detail: drop fine marks */
  lod: boolean;
  /** what shows through the eye holes */
  eyes?: 'dark' | 'calm' | 'glint';
}

function eyeHoles(o: MaskOpts, rim = INK): string {
  let out = `<path d="${EYES}" fill="${VOID}" stroke="${rim}" stroke-width="${f1(o.sw(1.2, 0.5))}" stroke-linejoin="round"/>`;
  if (o.eyes === 'calm') out += `<circle cx="38.6" cy="49.6" r="${f1(o.sw(1.5, 0.8))}" fill="#E9E4EE"/><circle cx="62.6" cy="49.6" r="${f1(o.sw(1.5, 0.8))}" fill="#E9E4EE"/>`;
  if (o.eyes === 'glint') out += `<circle cx="38.6" cy="49.6" r="${f1(o.sw(1.5, 0.8))}" fill="${THEME.GOLD}"/><circle cx="62.6" cy="49.6" r="${f1(o.sw(1.5, 0.8))}" fill="${THEME.GOLD}"/>`;
  return out;
}

// ---------------------------------------------------------------- the eight masks (100 grid)
function lion(o: MaskOpts): string {
  const { sw, lod } = o;
  // the mane: an 18-point sunburst, then a softer inner ring
  const pts: string[] = [];
  for (let k = 0; k < 36; k++) {
    const r = k % 2 ? 33 : 45;
    const t = (Math.PI * 2 * k) / 36 - Math.PI / 2;
    pts.push(`${f1(50 + r * Math.cos(t))} ${f1(52 + r * 0.96 * Math.sin(t))}`);
  }
  let out = P(`M${pts.join('L')}Z`, '#C8702A', sw(1.4, 0.6));
  out += `<path d="${blob(50, 52, 36, 35, 71, 16, 0.06)}" fill="#DE8F38"/>`;
  out += [26, 74].map((x) => `<circle cx="${x}" cy="25" r="8" fill="#EDB94E" stroke="${INK}" stroke-width="${f1(sw(1.2, 0.5))}"/><circle cx="${x}" cy="25.5" r="4" fill="#C8702A"/>`).join('');
  out += P('M50 21C66 21 74 34 74 50C74 66 64 80 50 82C36 80 26 66 26 50C26 34 34 21 50 21Z', '#EDB94E', sw(1.5, 0.6));
  if (!lod) out += L(both('M33 41Q38.5 36.5 45 40.5'), '#A8661E', sw(1.8, 0.6));
  out += eyeHoles(o);
  // muzzle, nose and a calm mouth
  out += `<circle cx="43.5" cy="69" r="7" fill="#F7DC9A"/><circle cx="56.5" cy="69" r="7" fill="#F7DC9A"/>`;
  out += P('M43.5 59.5H56.5L50 66.5Z', '#7A3E22', sw(1, 0.4));
  out += L('M50 66.5V70M45 73Q50 75.5 55 73', '#7A3E22', sw(1.4, 0.5));
  if (!lod) out += [[41, 67.5], [39.5, 70.5], [59, 67.5], [60.5, 70.5]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".9" fill="#A8661E"/>`).join('');
  return out;
}

function eagle(o: MaskOpts): string {
  const { sw, lod } = o;
  let out = P(both('M27 36Q12 52 21 76Q27 70 34 72Q28 56 33 42Z'), '#7A5232', sw(1.3, 0.5));
  if (!lod) out += L(both('M22 52Q24 60 25 68M27 46Q27 56 29 64'), '#5A3A22', sw(1, 0.4), 0.8);
  out += P('M50 17C68 17 78 31 77 49C76 63 68 73 50 75C32 73 24 63 23 49C22 31 32 17 50 17Z', '#F3EFE6', sw(1.5, 0.6));
  if (!lod) out += L('M38 22Q42 26 41 30M50 19V25M62 22Q58 26 59 30M31 30Q35 32 36 36M69 30Q65 32 64 36', '#C9C2B4', sw(1.2, 0.4));
  // a golden brow: keen but not cross (it lifts at the outer ends)
  out += L(both('M30 45Q37 40.5 45.5 44'), '#B98A30', sw(2.6, 0.8));
  out += eyeHoles(o);
  // the beak: rounded, with a soft hook
  out += P('M42 55Q50 50.5 58 55Q58.5 65 54 73Q51 79 46.5 79.5Q49.5 75 49 71Q44.5 65 42 55Z', '#E9B23A', sw(1.3, 0.5));
  if (!lod) out += L('M43.5 57.5Q50 55 56.5 57.5', '#B98A30', sw(1, 0.4)) + `<circle cx="53" cy="60" r="1" fill="${INK}"/>`;
  return out;
}

function stag(o: MaskOpts): string {
  const { sw, lod } = o;
  // antlers: an ink stroke under a bone-cream stroke
  const ant = both('M40 25Q33 15 27 4M33 15Q24 15 17 9M29.5 9Q33 5 34 0M36 20Q31 22 26 21');
  let out = L(ant, INK, sw(5.2, 2)) + L(ant, '#E7D3A8', sw(3, 1.1));
  out += P(both('M30 36Q14 28 7 36Q15 46 31 44Z'), '#B98A58', sw(1.3, 0.5));
  if (!lod) out += `<path d="${both('M27 38Q17 34 12 37Q18 42 28 41Z')}" fill="#D9A887"/>`;
  out += P('M50 23C64 23 70 35 69 49C68 61 61 71 57 83Q50 88 43 83C39 71 32 61 31 49C30 35 36 23 50 23Z', '#B98A58', sw(1.5, 0.6));
  out += `<path d="M50 25Q57 38 50 58Q43 38 50 25Z" fill="#D7B07E"/>`;
  out += eyeHoles(o);
  out += `<ellipse cx="50" cy="81" rx="7" ry="4.6" fill="#4A3222"/>`;
  if (!lod) out += `<ellipse cx="48" cy="79.6" rx="1.6" ry="1" fill="#8C6E5C"/>` + L(both('M41 66Q44 70 46 75'), '#8C6440', sw(1, 0.4), 0.7);
  return out;
}

function swan(o: MaskOpts): string {
  const { sw, lod } = o;
  // a little crest of three curled feathers
  let out = P('M50 21Q42 10 47 3Q48 12 53 16ZM50 21Q55 9 63 7Q57 14 55 20Z', '#FBFAF6', sw(1.1, 0.5));
  out += P('M50 19C67 19 76 33 75 49C74 63 66 72 50 74C34 72 26 63 25 49C24 33 33 19 50 19Z', '#FBFAF6', sw(1.5, 0.6));
  if (!lod) out += L(both('M30 58Q34 62 38 61M28 50Q30 55 34 56M36 28Q40 31 44 30'), '#C9C6D4', sw(1.1, 0.4));
  // the black band of the lores, running from the eyes to the bill's knob
  out += `<path d="M27 47Q38 40.5 50 49Q62 40.5 73 47Q68 56 57 56L50 60L43 56Q32 56 27 47Z" fill="#2A2030"/>`;
  out += eyeHoles(o, '#8C7FA8');
  out += P('M44 56.5Q50 54.5 56 56.5L54.5 77Q50 81.5 45.5 77Z', '#E6862E', sw(1.3, 0.5));
  out += `<ellipse cx="50" cy="57.5" rx="5.2" ry="3.4" fill="#2A2030"/>`;
  if (!lod) out += L('M46.5 72Q50 74 53.5 72', '#B05A1C', sw(1, 0.4));
  return out;
}

function toad(o: MaskOpts): string {
  const { sw, lod } = o;
  let out = P('M50 36C71 36 87 43 87 57C87 71 71 81 50 81C29 81 13 71 13 57C13 43 29 36 50 36Z', '#79A548', sw(1.5, 0.6));
  out += `<ellipse cx="50" cy="73" rx="19" ry="5.5" fill="#C9D98A"/>`;
  // the eye domes with gold irises; the eye holes are the toad's own pupils
  out += `<circle cx="38" cy="48" r="12" fill="#79A548" stroke="${INK}" stroke-width="${f1(sw(1.4, 0.6))}"/><circle cx="62" cy="48" r="12" fill="#79A548" stroke="${INK}" stroke-width="${f1(sw(1.4, 0.6))}"/>`;
  out += `<circle cx="38" cy="49" r="8" fill="#E3C14A"/><circle cx="62" cy="49" r="8" fill="#E3C14A"/>`;
  out += eyeHoles(o);
  if (!lod) out += [[24, 60, 2.2], [30, 66, 1.6], [76, 60, 2.2], [70, 66, 1.6], [50, 40, 1.8], [44, 38.5, 1.2], [57, 38.5, 1.2]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#5C8636"/>`).join('');
  // a wide, pleased smile
  out += L('M27 63Q50 75 73 63', '#3E5A24', sw(2, 0.7));
  out += `<circle cx="46" cy="58.5" r="${f1(sw(1.1, 0.5))}" fill="#3E5A24"/><circle cx="54" cy="58.5" r="${f1(sw(1.1, 0.5))}" fill="#3E5A24"/>`;
  return out;
}

function peacock(o: MaskOpts): string {
  const { sw, lod } = o;
  // the tail fan behind the head: seven eye-feathers on a half wheel
  let out = '';
  for (let k = 0; k < 7; k++) {
    const t = Math.PI + (Math.PI * (k + 0.5)) / 7;
    const cx = 50 + 36 * Math.cos(t);
    const cy = 52 + 36 * Math.sin(t);
    const rot = (t * 180) / Math.PI + 90;
    out += `<g transform="translate(${f1(cx)} ${f1(cy)}) rotate(${f1(rot)})">`;
    out += `<ellipse cx="0" cy="0" rx="8" ry="12" fill="#2F8F6A" stroke="${INK}" stroke-width="${f1(sw(1.1, 0.5))}"/>`;
    out += `<ellipse cx="0" cy="-1" rx="4.6" ry="6.4" fill="#E2B84A"/><ellipse cx="0" cy="-1.5" rx="2.6" ry="3.8" fill="#1E3E8C"/>`;
    out += '</g>';
  }
  // a crest of three stalks
  out += L('M50 26L41 10M50 26V7M50 26L59 10', '#2A4E6E', sw(1.6, 0.6));
  out += [[41, 9], [50, 6], [59, 9]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="3.2" ry="4.2" fill="#2F8F6A" stroke="${INK}" stroke-width="${f1(sw(0.9, 0.4))}"/>`).join('');
  out += P('M50 24C64 24 72 36 71 50C70 62 62 70 50 72C38 70 30 62 29 50C28 36 36 24 50 24Z', '#3A78C8', sw(1.5, 0.6));
  out += `<path d="${both('M29.5 47Q38 40 46.5 47Q38 43.5 29.5 47Z')}" fill="#F3F0E6"/>`;
  out += `<path d="${both('M30.5 53.5Q38 57 45.5 53Q38 60 30.5 53.5Z')}" fill="#F3F0E6"/>`;
  out += eyeHoles(o);
  out += P('M45.5 58H54.5L50 68Z', '#D9CFB6', sw(1.1, 0.5));
  if (!lod) out += L('M36 31Q42 28 50 28Q58 28 64 31', '#5C98DE', sw(1, 0.4), 0.8);
  return out;
}

function unicorn(o: MaskOpts): string {
  const { sw, lod } = o;
  // the mane falls on the left side
  let out = P('M37 24Q20 30 21 46Q13 54 19 68Q24 60 29 58Q27 46 33 36Z', '#B9A0FF', sw(1.2, 0.5));
  out += P(both('M36 30L31 14L43 25Z'), '#F4F0FA', sw(1.2, 0.5));
  out += P('M50 22C64 22 70 34 69 48C68 60 62 70 60 79Q50 87 40 79C38 70 32 60 31 48C30 34 36 22 50 22Z', '#F4F0FA', sw(1.5, 0.6));
  // the horn: gilt, with its spiral
  out += P('M44.5 26L50 0L55.5 26Z', '#E9C46A', sw(1.3, 0.5));
  if (!lod) out += L('M45.5 21L54 18M46.5 15.5L53 12.5M47.5 10L52 7.5M48.5 5L51 3.5', '#B08A30', sw(1.1, 0.4));
  if (!lod) out += L('M29 40Q30 48 32 52', '#D9CFF0', sw(1.4, 0.5));
  out += eyeHoles(o);
  out += `<circle cx="45.5" cy="77" r="${f1(sw(1.6, 0.6))}" fill="#D98FAE"/><circle cx="54.5" cy="77" r="${f1(sw(1.6, 0.6))}" fill="#D98FAE"/>`;
  if (!lod) out += `<ellipse cx="36" cy="60" rx="4" ry="2.4" fill="#F2C9DA" opacity=".8"/><ellipse cx="64" cy="60" rx="4" ry="2.4" fill="#F2C9DA" opacity=".8"/>`;
  return out;
}

function dragon(o: MaskOpts): string {
  const { sw, lod } = o;
  // ear-fins like little sails, in ember red
  let out = P(both('M29 40L9 30L15 44L5 51L17 56L10 66L30 59Z'), '#D2553A', sw(1.2, 0.5));
  if (!lod) out += L(both('M27 44L14 38M27 50L11 51M28 56L15 62'), '#9A3424', sw(0.9, 0.4), 0.8);
  // two short cream horns, curling back
  out += P(both('M38.5 28Q33 15 40 5Q42.5 17 45 26Z'), '#EFE3C8', sw(1.2, 0.5));
  out += P('M50 22C66 22 72 34 71 48C70 60 64 69 62 77Q50 85 38 77C36 69 30 60 29 48C28 34 34 22 50 22Z', '#4FA06C', sw(1.5, 0.6));
  out += L(both('M32 44Q38 39.5 45.5 43'), '#2E6E46', sw(2.2, 0.7));
  if (!lod) out += L('M44 30Q50 27 56 30M42 35Q50 32 58 35', '#3C8456', sw(1.1, 0.4));
  out += eyeHoles(o);
  out += `<ellipse cx="50" cy="71" rx="11" ry="7" fill="#8FCB8F"/>`;
  out += `<ellipse cx="45.5" cy="69" rx="1.8" ry="1.2" fill="#2E6E46"/><ellipse cx="54.5" cy="69" rx="1.8" ry="1.2" fill="#2E6E46"/>`;
  if (!lod) out += L('M44 74.5Q50 77 56 74.5', '#2E6E46', sw(1.1, 0.4));
  return out;
}

const DRAW: Record<MaskKind, (o: MaskOpts) => string> = { lion, eagle, stag, swan, toad, peacock, unicorn, dragon };

/** the bare mask on its 100 grid (eye holes at (38,50) and (62,50)) */
export function maskMarkup(mask: MaskKind, o: MaskOpts): string {
  return (DRAW[mask] ?? DRAW.lion)(o);
}

// ---------------------------------------------------------------- the emblem roundel (the honesty fact's picture)
export type RingKind = 'gilt' | 'iron' | 'gold' | 'bronze';
const RINGS: Record<RingKind, [string, string]> = {
  gilt: ['#8A6A2A', GILT],
  iron: ['#4B4458', '#7D7390'],
  gold: ['#A8802E', THEME.GOLD],
  bronze: ['#7A6340', '#B39556'],
};

/**
 * the gilded roundel: the mask on its field, in a ring, drawn at (cx, cy) with radius r (screen px).
 * Used inside the honesty fact (w7Honesty.ts) and on the Roll of the Assembly.
 */
export function maskTokenMarkup(mask: MaskKind, cx: number, cy: number, r: number, o: { ring?: RingKind; dim?: boolean } = {}): string {
  const k = r / 46; // the roundel's 100 grid has radius 46
  const lod = r * 2 < 40;
  const sw: SW = (u, px) => Math.max(u, px / k);
  const [rd, rl] = RINGS[o.ring ?? 'gilt'];
  const field = MASK_FIELD[mask] ?? MASK_FIELD.lion;
  let g = `<circle cx="50" cy="50" r="46" fill="${field}"/>`;
  if (!lod) g += `<circle cx="50" cy="50" r="38" fill="none" stroke="${mix(field, '#FFFFFF', 0.12)}" stroke-width="1" stroke-dasharray="2 3"/>`;
  // the mask, scaled to sit inside the ring (antlers, horn and mane stay within it)
  g += `<g transform="translate(50 50.5) scale(.8) translate(-50 -51)">${maskMarkup(mask, { sw: (u, px) => sw(u, px) / 0.8, lod, eyes: 'calm' })}</g>`;
  g += `<circle cx="50" cy="50" r="46" fill="none" stroke="${rd}" stroke-width="${f1(sw(6, 1.6))}"/>`;
  g += `<circle cx="50" cy="50" r="${f1(46 - sw(3, 0.9))}" fill="none" stroke="${rl}" stroke-width="${f1(sw(1.4, 0.6))}"/>`;
  if (!lod) g += `<path d="M16 34A38 38 0 0 1 34 15" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity=".22"/>`;
  return `<g transform="translate(${f1(cx - r)} ${f1(cy - r)}) scale(${(k).toFixed(4)})"${o.dim ? ' opacity=".55"' : ''}>${g}</g>`;
}

export function maskTokenSvg(mask: MaskKind, size: number, o: { ring?: RingKind; dim?: boolean; label?: string } = {}): string {
  const a = o.label ? `role="img" aria-label="${o.label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"';
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 ${f1(size)} ${f1(size)}" ${a} focusable="false" style="display:block;overflow:visible">${maskTokenMarkup(mask, size / 2, size / 2, size / 2 - Math.max(0.5, size * 0.01), o)}</svg>`;
}

// ---------------------------------------------------------------- the portrait medallion (speech cards)
// The figure matches w5Forger.ts (same 100 grid, hood, opening, cloak hem and palette).
const R = 46;
const hemY = (x: number) => 50 + Math.sqrt(R * R - (x - 50) * (x - 50));
const HOOD = '#3B2A47';
const HOOD_HI = '#5A4468';
const SKIN = '#B3937C';
const SKIN_D = '#8C6E5C';
const HOOD_PATH = 'M29 68C25 52 27 35 35 25C40 18 46 13.5 52 12C58 14 63.5 19.5 67.5 26.5C74 38 75.5 54 71 68Z';
const HOOD_OPEN = 'M36.5 62C34 48 38 33.5 50.5 31.5C62.5 33.5 66.5 48 64 62C60 67.5 55.5 70 50.5 70C45 70 40.5 67.5 36.5 62Z';
const FACE = 'M39.5 47C39.5 38 44 35 50.5 35C57 35 61.5 38 61.5 47C61.5 58 57 66 50.5 66C44 66 39.5 58 39.5 47Z';
const COLOMBINA = 'M31 41.5Q34.5 43 38.5 42Q44.5 40.5 50.5 44.2Q56.5 40.5 62.5 42Q66.5 43 70 41.5Q69.5 50.5 63 54.5Q57 57.2 50.5 52.5Q44 57.2 38 54.5Q31.5 50.5 31 41.5Z';

const RING_OF: Record<HonestyState, RingKind> = { unknown: 'iron', truly: 'gold', falsely: 'bronze' };

/** where the mask sits on the face: mask grid (50,50) → portrait (50.5, 47), scale .62 */
const WEAR = 'translate(50.5 47) scale(.62) translate(-50 -50)';
/** the slipped mask: pushed up onto the crown of the hood and tilted, so the face beneath shows */
const SLIP = 'translate(43 26) rotate(-22) scale(.5) translate(-50 -50)';

function figure(lod: boolean, sw: SW, state: HonestyState, mask: MaskKind): string {
  const cloakFill = state === 'falsely' ? '#2E2238' : state === 'truly' ? '#2C3A4E' : '#2A2533';
  const xl = 9;
  const xr = 91;
  let out = `<path d="M${xl} ${f1(hemY(xl))}Q15 64 31 61L69 61Q85 64 ${xr} ${f1(hemY(xr))}A${R} ${R} 0 0 1 ${xl} ${f1(hemY(xl))}Z" fill="${cloakFill}" stroke="${INK}" stroke-width="${f1(sw(1.6, 0.7))}" stroke-linejoin="round"/>`;
  if (!lod) out += `<path d="M24 66Q27 78 26 92M76 66Q73 78 74 92" fill="none" stroke="${HOOD_HI}" stroke-width="${f1(sw(1.2, 0.5))}" stroke-linecap="round" opacity=".55"/>`;
  out += `<path d="${HOOD_PATH}" fill="${HOOD}" stroke="${INK}" stroke-width="${f1(sw(1.8, 0.8))}" stroke-linejoin="round"/>`;
  if (!lod) out += `<path d="M51.5 14Q45 22 42 31M61 19Q66 27 68 38" fill="none" stroke="${HOOD_HI}" stroke-width="${f1(sw(1.3, 0.5))}" stroke-linecap="round" opacity=".7"/>`;
  out += `<path d="${HOOD_OPEN}" fill="${VOID}"/>`;
  // the face, lit from below, the brow in the hood's shadow
  out += `<path d="${FACE}" fill="${SKIN}"/>`;
  out += `<path d="M39.5 47C39.5 38 44 35 50.5 35C57 35 61.5 38 61.5 47Q50.5 41 39.5 47Z" fill="${VOID}" opacity=".7"/>`;
  out += `<path d="M44 62Q50.5 67.5 57 62" fill="none" stroke="${SKIN_D}" stroke-width="${f1(sw(1.4, 0.5))}" stroke-linecap="round" opacity=".8"/>`;
  if (state === 'truly') {
    // a Sage's white beard below the mask
    out += `<path d="M40 58Q43 64 47 64Q50.5 62.5 54 64Q58 64 61 58Q62 70 57 77Q54 81 50.5 83Q47 81 44 77Q39 70 40 58Z" fill="#E9E4EE" stroke="#9A93A8" stroke-width="${f1(sw(1.1, 0.5))}" stroke-linejoin="round"/>`;
    if (!lod) out += `<path d="M46 67Q47 73 49 78M55 67Q54 73 52 78" fill="none" stroke="#B9B2C6" stroke-width="${f1(sw(0.8, 0.4))}" stroke-linecap="round"/>`;
  }
  if (state === 'falsely') {
    // the Forger beneath: his ivory colombina, gold-glinting eyes and the smirk
    out += `<path d="M46.5 58.6Q50.5 60.4 55.6 57.2" fill="none" stroke="#4A2A2E" stroke-width="${f1(sw(1.3, 0.6))}" stroke-linecap="round"/>`;
    out += `<path d="${COLOMBINA}" fill="#EFE6D6" stroke="${GILT}" stroke-width="${f1(sw(1.4, 0.7))}" stroke-linejoin="round"/>`;
    out += `<path d="M37.5 47.2Q41.5 44.6 46 47.6Q41.5 49.6 37.5 47.2ZM63.5 47.2Q59.5 44.6 55 47.6Q59.5 49.6 63.5 47.2Z" fill="${VOID}"/>`;
    out += `<circle cx="42.8" cy="47.1" r="${f1(sw(0.9, 0.7))}" fill="${THEME.GOLD}"/><circle cx="58.2" cy="47.1" r="${f1(sw(0.9, 0.7))}" fill="${THEME.GOLD}"/>`;
  }
  // collar clasp
  out += `<circle cx="50.5" cy="${state === 'truly' ? 86 : 72}" r="3.2" fill="${GILT}" stroke="${INK}" stroke-width="${f1(sw(1, 0.5))}"/>`;
  if (state === 'falsely') {
    // the forger's quill at the right shoulder (as w5Forger)
    out += `<path d="M74 83C73 70 77 55 86.5 41C87 55 83 71 77 82Z" fill="#E6DDEF" stroke="${INK}" stroke-width="${f1(sw(1.2, 0.6))}" stroke-linejoin="round"/>`;
    out += `<path d="M75.5 86L85.5 43" fill="none" stroke="#8C7FA8" stroke-width="${f1(sw(1, 0.5))}" stroke-linecap="round"/>`;
  }
  // the mask: worn, or slipped
  const mo: MaskOpts = { sw: (u, px) => sw(u, px) / 0.62, lod, eyes: state === 'falsely' ? 'dark' : 'calm' };
  out += `<g transform="${state === 'falsely' ? SLIP : WEAR}">${maskMarkup(mask, mo)}</g>`;
  return out;
}

/** the portrait medallion of a masked speaker (speech cards, session intros, the ruling card) */
export function maskedSpeakerSvg(mask: MaskKind, size: number, opts: { state?: HonestyState; label?: string } = {}): string {
  const m: MaskKind = isMask(mask) ? mask : 'lion';
  const state: HonestyState = opts.state && HONESTY_STATES.includes(opts.state) ? opts.state : 'unknown';
  const s = size / 100;
  const lod = size < 44;
  const sw: SW = (u, px) => Math.max(u, px / s);
  const [rd, rl] = RINGS[RING_OF[state]];
  const back = mix(MASK_FIELD[m], '#120E18', state === 'unknown' ? 0.62 : 0.5);
  let out = `<circle cx="50" cy="50" r="${R}" fill="${back}"/>`;
  out += `<path d="${blob(50, 42, 30, 28, 54, 12, 0.06)}" fill="${state === 'truly' ? '#8A6A2A' : '#3A2E4A'}" opacity="${state === 'truly' ? '.5' : '.45'}"/>`;
  out += `<path d="${blob(50, 40, 19, 18, 55, 10, 0.06)}" fill="${state === 'truly' ? '#C9A04A' : '#4A3C5C'}" opacity="${state === 'truly' ? '.35' : '.35'}"/>`;
  out += figure(lod, sw, state, m);
  out += `<circle cx="50" cy="50" r="${R}" fill="none" stroke="${rd}" stroke-width="${f1(sw(4.5, 1.6))}"/>`;
  out += `<circle cx="50" cy="50" r="${f1(R - sw(2.6, 1))}" fill="none" stroke="${rl}" stroke-width="${f1(sw(1, 0.5))}" opacity=".8"/>`;
  if (!lod) out += `<path d="M14 36A38 38 0 0 1 36 13" fill="none" stroke="#FFFFFF" stroke-width="1.4" stroke-linecap="round" opacity=".18"/>`;
  const a = opts.label ? `role="img" aria-label="${opts.label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"';
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 100 100" ${a} focusable="false" style="display:block;overflow:visible" data-mask="${m}" data-state="${state}">${out}</svg>`;
}

/** every Turba speaker kind: the Opus 5 kinds and the eight masks */
export type TurbaSpeaker = SpeakerKind | MaskKind;
export function turbaMedallionSvg(kind: TurbaSpeaker, size: number, opts: { state?: HonestyState; label?: string } = {}): string {
  if ((SPEAKER_KINDS as readonly string[]).includes(kind)) return speakerMedallionSvg(kind as SpeakerKind, size, { label: opts.label });
  return maskedSpeakerSvg(kind as MaskKind, size, opts);
}

/** accessible names */
export function maskedSpeakerLabel(mask: MaskKind, state: HonestyState): string {
  const n = maskTitle(mask);
  return state === 'truly' ? `${n}: speaks truly (a Sage)` : state === 'falsely' ? `${n}: speaks falsely (the Forger, unmasked)` : `${n}: not yet known`;
}
