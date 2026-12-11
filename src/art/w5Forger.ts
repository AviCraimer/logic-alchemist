/**
 * Opus 5 speakers: the masked Forger of 5.4 "Unmask the Forger", drawn for the speech card that sits
 * beside the sheet (as the open book does), and a generic speaker medallion the Turba (Opus 7) reuses.
 *
 *  - speakerMedallionSvg(kind, size): a round portrait medallion on a 100 grid. Kinds:
 *        forger  hooded figure in a plum cowl, an ivory Venetian half-mask with gold trim, glinting eyes,
 *                a small smirk, a forger's quill tucked at the shoulder; tarnished bronze ring
 *        sage    an honest Turba sage: hood down, bald crown, white beard, kind eyes; gold ring
 *        hooded  an unknown speaker: an empty dark hood (placeholder for any later voice); iron ring
 *    Sinister but not frightening: no teeth, no blood, no beak; the menace is the mask and the smirk.
 *    Below 44 px the fine marks (filigree, folds, quill barbs, smirk) are dropped.
 *  - forgerPortraitSvg(size): the Forger's medallion (shorthand for speakerMedallionSvg('forger', size)).
 *  - forgerMaskIconSvg(size, color): a 48-grid line icon of the half-mask in the ToolIcon / InstrIcon
 *    stroke style, for the seal picker row "The Forger's words" and the topbar "Hear him again" chip.
 *  - FORGER_LINE: the 5.4 speech line (copy from the Opus 5 proposal).
 *
 * The portraits are drawn to fit the medallion's circle (the cloak's hem follows the ring), so no clip
 * paths are needed. No gradients, ids, fonts or images; deterministic; aria-hidden.
 */
import { THEME, blob, f1 } from './svg';

export type SpeakerKind = 'forger' | 'sage' | 'hooded';
export const SPEAKER_KINDS: readonly SpeakerKind[] = ['forger', 'sage', 'hooded'];

export const FORGER_LINE = 'I have read your notebook, apprentice. Amethyst is ruled by the Sun: your own page says so.';
/** the speech card's name line */
export const SPEAKER_NAME: Record<SpeakerKind, string> = { forger: 'The masked Forger', sage: 'A sage of the Turba', hooded: 'A voice' };

const INK = '#150F1C';
const HOOD = '#3B2A47';
const HOOD_HI = '#5A4468';
const VOID = '#0F0B14';
const SKIN = '#B3937C';
const SKIN_D = '#8C6E5C';
const MASK = '#EFE6D6';
const MASK_D = '#C9BBA4';
const TRIM = '#C9A04A';

const RING: Record<SpeakerKind, [string, string]> = {
  forger: ['#7A6340', '#B39556'], // tarnished bronze
  sage: ['#A8802E', THEME.GOLD],
  hooded: ['#4B4458', '#7D7390'], // iron
};
const BACK: Record<SpeakerKind, string> = { forger: '#221A2C', sage: '#1F2230', hooded: '#1B1722' };

const R = 46; // medallion radius on the 100 grid
/** y where the circle meets x (lower half) */
const hemY = (x: number) => 50 + Math.sqrt(R * R - (x - 50) * (x - 50));

/** a cloak across the shoulders whose hem follows the medallion's circle */
function cloak(fill: string, lod: boolean, sw: (u: number, px: number) => number): string {
  const xl = 9;
  const xr = 91;
  const d = `M${xl} ${f1(hemY(xl))}Q15 64 31 61L69 61Q85 64 ${xr} ${f1(hemY(xr))}A${R} ${R} 0 0 1 ${xl} ${f1(hemY(xl))}Z`;
  let out = `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${f1(sw(1.6, 0.7))}" stroke-linejoin="round"/>`;
  if (!lod) out += `<path d="M24 66Q27 78 26 92M76 66Q73 78 74 92" fill="none" stroke="${HOOD_HI}" stroke-width="${f1(sw(1.2, 0.5))}" stroke-linecap="round" opacity=".55"/>`;
  return out;
}

const HOOD_PATH = 'M29 68C25 52 27 35 35 25C40 18 46 13.5 52 12C58 14 63.5 19.5 67.5 26.5C74 38 75.5 54 71 68Z';
const HOOD_OPEN = 'M36.5 62C34 48 38 33.5 50.5 31.5C62.5 33.5 66.5 48 64 62C60 67.5 55.5 70 50.5 70C45 70 40.5 67.5 36.5 62Z';

function forger(lod: boolean, sw: (u: number, px: number) => number): string {
  let out = cloak('#2E2238', lod, sw);
  out += `<path d="${HOOD_PATH}" fill="${HOOD}" stroke="${INK}" stroke-width="${f1(sw(1.8, 0.8))}" stroke-linejoin="round"/>`;
  if (!lod) out += `<path d="M51.5 14Q45 22 42 31M61 19Q66 27 68 38" fill="none" stroke="${HOOD_HI}" stroke-width="${f1(sw(1.3, 0.5))}" stroke-linecap="round" opacity=".7"/>`;
  out += `<path d="${HOOD_OPEN}" fill="${VOID}"/>`;
  // the face, lit from below; the hood's shadow lies across the brow
  out += `<path d="M39.5 47C39.5 38 44 35 50.5 35C57 35 61.5 38 61.5 47C61.5 58 57 66 50.5 66C44 66 39.5 58 39.5 47Z" fill="${SKIN}"/>`;
  out += `<path d="M39.5 47C39.5 38 44 35 50.5 35C57 35 61.5 38 61.5 47Q50.5 41 39.5 47Z" fill="${VOID}" opacity=".7"/>`;
  out += `<path d="M44 62Q50.5 67.5 57 62" fill="none" stroke="${SKIN_D}" stroke-width="${f1(sw(1.4, 0.5))}" stroke-linecap="round" opacity=".8"/>`;
  // the smirk: one corner lifted
  if (!lod) out += `<path d="M46.5 58.6Q50.5 60.4 55.6 57.2" fill="none" stroke="#4A2A2E" stroke-width="${f1(sw(1.3, 0.6))}" stroke-linecap="round"/>`;
  // the half-mask (colombina): flared, pointed outer tips, ivory with a gold edge
  const mask = 'M31 41.5Q34.5 43 38.5 42Q44.5 40.5 50.5 44.2Q56.5 40.5 62.5 42Q66.5 43 70 41.5Q69.5 50.5 63 54.5Q57 57.2 50.5 52.5Q44 57.2 38 54.5Q31.5 50.5 31 41.5Z';
  out += `<path d="${mask}" fill="${MASK}" stroke="${TRIM}" stroke-width="${f1(sw(1.4, 0.7))}" stroke-linejoin="round"/>`;
  out += `<path d="M38 54.5Q44 57.2 50.5 52.5Q57 57.2 63 54.5Q57 55 50.5 50.5Q44 55 38 54.5Z" fill="${MASK_D}" opacity=".8"/>`;
  // eye holes, narrowed (a knowing look), with a glint in each
  out += `<path d="M37.5 47.2Q41.5 44.6 46 47.6Q41.5 49.6 37.5 47.2ZM63.5 47.2Q59.5 44.6 55 47.6Q59.5 49.6 63.5 47.2Z" fill="${VOID}"/>`;
  out += `<circle cx="42.8" cy="47.1" r="${f1(sw(0.9, 0.7))}" fill="${THEME.GOLD}"/><circle cx="58.2" cy="47.1" r="${f1(sw(0.9, 0.7))}" fill="${THEME.GOLD}"/>`;
  if (!lod) {
    // filigree: brow curls and a small diamond at the bridge
    out += `<path d="M34.5 44.2Q39 41.8 44 43.4M66.5 44.2Q62 41.8 57 43.4M33.5 47.5Q35 51.5 38.5 52.8M67.5 47.5Q66 51.5 62.5 52.8" fill="none" stroke="${TRIM}" stroke-width="${f1(sw(0.8, 0.4))}" stroke-linecap="round" opacity=".85"/>`;
    out += `<path d="M50.5 45.2L52 47.4L50.5 49.6L49 47.4Z" fill="${TRIM}"/>`;
  }
  // collar clasp
  out += `<circle cx="50.5" cy="72" r="3.2" fill="${TRIM}" stroke="${INK}" stroke-width="${f1(sw(1, 0.5))}"/><circle cx="50.5" cy="72" r="1.2" fill="${INK}"/>`;
  // the forger's quill, tucked at the right shoulder
  const vane = 'M74 83C73 70 77 55 86.5 41C87 55 83 71 77 82Z';
  out += `<path d="${vane}" fill="#E6DDEF" stroke="${INK}" stroke-width="${f1(sw(1.2, 0.6))}" stroke-linejoin="round"/>`;
  out += `<path d="M75.5 86L85.5 43" fill="none" stroke="#8C7FA8" stroke-width="${f1(sw(1, 0.5))}" stroke-linecap="round"/>`;
  if (!lod) out += `<path d="M77 75L74.5 72M78.5 68L75.5 64.5M80.3 61L77.5 57M82 54L80 50.5M79 72.5L81.5 69M80.6 65L83 61.5M82.3 57.5L84.5 54" fill="none" stroke="#8C7FA8" stroke-width="${f1(sw(0.7, 0.4))}" stroke-linecap="round" opacity=".8"/>`;
  out += `<path d="M75.5 86L74.6 90" stroke="${INK}" stroke-width="${f1(sw(1.6, 0.7))}" stroke-linecap="round"/>`;
  return out;
}

function sage(lod: boolean, sw: (u: number, px: number) => number): string {
  let out = cloak('#2C3A4E', lod, sw);
  // hood down: a soft fold of cloth behind the neck
  out += `<path d="M30 66Q28 58 34 55H67Q73 58 71 66Z" fill="#3A4A62" stroke="${INK}" stroke-width="${f1(sw(1.4, 0.6))}"/>`;
  // head and beard, drawn a little smaller than the grid so the crown clears the ring
  out += `<g transform="translate(6.6 9) scale(.87)">`;
  // head: bald crown, a fringe of white hair
  out += `<path d="M36.5 40C36.5 27 42.5 21 50.5 21C58.5 21 64.5 27 64.5 40C64.5 47 62 52 58 55H43C39 52 36.5 47 36.5 40Z" fill="${SKIN}" stroke="${INK}" stroke-width="${f1(sw(1.4, 0.6))}"/>`;
  out += `<path d="M36.5 39Q34 44 37 48M64.5 39Q67 44 64 48" fill="none" stroke="#E9E4EE" stroke-width="${f1(sw(3, 1))}" stroke-linecap="round"/>`;
  // eyes: kind, half-closed arcs; brows
  out += `<path d="M42 39.5Q44.5 41.5 47 39.5M54 39.5Q56.5 41.5 59 39.5" fill="none" stroke="${INK}" stroke-width="${f1(sw(1.3, 0.6))}" stroke-linecap="round"/>`;
  if (!lod) out += `<path d="M41.5 35.5Q44.5 34 47.5 35.5M53.5 35.5Q56.5 34 59.5 35.5" fill="none" stroke="#E9E4EE" stroke-width="${f1(sw(1.6, 0.6))}" stroke-linecap="round"/>`;
  // the beard, long and white
  out += `<path d="M38 45Q40 52 45 53Q50.5 50 56 53Q61 52 63 45Q64 60 58 70Q54 76 50.5 79Q47 76 43 70Q37 60 38 45Z" fill="#E9E4EE" stroke="#9A93A8" stroke-width="${f1(sw(1.1, 0.5))}" stroke-linejoin="round"/>`;
  if (!lod) out += `<path d="M46 58Q47 66 49 72M55 58Q54 66 52 72M50.5 55V68" fill="none" stroke="#B9B2C6" stroke-width="${f1(sw(0.8, 0.4))}" stroke-linecap="round"/>`;
  // nose, over the moustache
  out += `<path d="M50.5 40.5Q49 46 48.5 47.5Q50.5 49 52.5 47.5" fill="none" stroke="${SKIN_D}" stroke-width="${f1(sw(1.2, 0.5))}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return out + '</g>';
}

function hooded(lod: boolean, sw: (u: number, px: number) => number): string {
  let out = cloak('#2A2533', lod, sw);
  out += `<path d="${HOOD_PATH}" fill="#36303F" stroke="${INK}" stroke-width="${f1(sw(1.8, 0.8))}" stroke-linejoin="round"/>`;
  out += `<path d="${HOOD_OPEN}" fill="${VOID}"/>`;
  if (!lod) out += `<path d="M51.5 14Q45 22 42 31" fill="none" stroke="#4E4659" stroke-width="${f1(sw(1.3, 0.5))}" stroke-linecap="round"/>`;
  return out;
}

/** a round speaker medallion: backdrop, portrait, ring */
export function speakerMedallionSvg(kind: SpeakerKind, size: number, opts: { label?: string } = {}): string {
  const k: SpeakerKind = SPEAKER_KINDS.includes(kind) ? kind : 'hooded';
  const s = size / 100;
  const lod = size < 44;
  const sw = (u: number, px: number) => Math.max(u, px / s);
  const [ringD, ringL] = RING[k];
  let out = `<circle cx="50" cy="50" r="${R}" fill="${BACK[k]}"/>`;
  // a soft lamp-glow behind the head (stacked discs, no gradient)
  out += `<path d="${blob(50, 42, 30, 28, k === 'forger' ? 51 : 52, 12, 0.06)}" fill="#3A2E4A" opacity=".45"/>`;
  out += `<path d="${blob(50, 40, 19, 18, 53, 10, 0.06)}" fill="#4A3C5C" opacity=".35"/>`;
  out += k === 'forger' ? forger(lod, sw) : k === 'sage' ? sage(lod, sw) : hooded(lod, sw);
  // the ring: dark outer band, a bright inner line
  out += `<circle cx="50" cy="50" r="${R}" fill="none" stroke="${ringD}" stroke-width="${f1(sw(4.5, 1.6))}"/>`;
  out += `<circle cx="50" cy="50" r="${f1(R - sw(2.6, 1))}" fill="none" stroke="${ringL}" stroke-width="${f1(sw(1, 0.5))}" opacity=".8"/>`;
  if (!lod) out += `<path d="M14 36A38 38 0 0 1 36 13" fill="none" stroke="#FFFFFF" stroke-width="1.4" stroke-linecap="round" opacity=".18"/>`;
  const a = opts.label ? `role="img" aria-label="${opts.label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"';
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 100 100" ${a} focusable="false" style="display:block;overflow:visible">${out}</svg>`;
}

/** the masked Forger's medallion */
export function forgerPortraitSvg(size: number, opts: { label?: string } = {}): string {
  return speakerMedallionSvg('forger', size, opts);
}

/** 48-grid line icon of the half-mask (InstrIcon stroke style) */
export const FORGER_MASK_ICON_PATH =
  'M5 17Q12 21 17 19Q21 17.5 24 21Q27 17.5 31 19Q36 21 43 17Q43 28 34 32Q28 34 24 29Q20 34 14 32Q5 28 5 17Z M11 24Q14.5 21.5 18.5 24.5Q14.5 26.5 11 24Z M37 24Q33.5 21.5 29.5 24.5Q33.5 26.5 37 24Z M38.5 30.5L42 45';

export function forgerMaskIconSvg(size = 26, color: string = THEME.TXT): string {
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 48 48" aria-hidden="true" focusable="false" style="display:block;flex:none"><path d="${FORGER_MASK_ICON_PATH}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
