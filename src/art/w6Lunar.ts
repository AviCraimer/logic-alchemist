/**
 * Opus 6 "Speculum Lunae": the other new pictures (OPUS6-DESIGN.md §4–§7).
 *
 *  - darkChamberSvg(size, {result}):  the Dark chamber instrument (inner light, unlocked after 5.10, first
 *       used in 6.4). A small oak cabinet with its door ajar, a sun-charged stone inside (the lapis solaris is
 *       "sunned" first: a small sun outside the door). result 'glows' = the stone shines pale green (the
 *       w5Glow colours); 'dark' = it stays dull; null = idle. Matches touchstoneSvg / jewellersFileSvg
 *       (100 grid, aria-hidden unless labelled), for the "New test unlocked" banner and the test dialog.
 *  - qualitiesTokenSvg(size, {element, known}): the Qualities token for a stone's codex page (B8). The
 *       square of the elements as a diamond: the four Qualities on the corners (hot top, dry right, cold
 *       bottom, wet left; materials.ts quality tags), the four elements on the sides between their two
 *       Qualities (fire, earth, water, air; element tags). Known element: its side is lit. Known Qualities:
 *       their corners in full colour with a gold ring; unknown: ghosted. A quill in the centre says
 *       "deduce only": no instrument tests a Quality.
 *  - liarsCrystalSvg(size, state, label, stone='bol'):  6.8 The Liar's Crystal. The level's stone (the Bologna
 *       stone) on a cushion before a hand mirror: the stone gleams but its reflection is dark ("it gleams exactly when it does not"). 'cracked' (the
 *       level is won): the mirror is cracked across and the reflection gone.
 *  - greatWorkEmblemSvg(size):  6.9 The Great Work, Opus 6's boss. A gold ring (the work's circle) holding
 *       the Sun's flask and the Moon's flask joined by the twin alembic's arch and its red ↔ seal.
 * Deterministic, no ids, no gradients, no text.
 */
import { THEME, circle, f1, glyphPath, sparkle } from './svg';
import { species, tag } from './materials';
import { GLOW, GLOW_CORE } from './w5Glow';
import { MOON_LIT, SILVER, SILVER_D, moonPhaseMarkup } from './w6Mirror';
import { SEAL_GOLD, SEAL_GOLD_D } from './w4Retorts';

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const svg = (size: number, vb: string, body: string, label?: string, h = size) =>
  `<svg width="${f1(size)}" height="${f1(h)}" viewBox="${vb}" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'} focusable="false" style="display:block;overflow:visible">${body}</svg>`;

const OAK = '#6B4A2E';
const OAK_D = '#2E1F12';
const OAK_HI = '#8A6440';
const IRON = '#3A3346';

// ---------------------------------------------------------------- the Dark chamber
export type ChamberResult = 'glows' | 'dark' | null;
export const CHAMBER_RESULTS: readonly ChamberResult[] = [null, 'glows', 'dark'];

export function darkChamberSvg(size: number, opts: { result?: ChamberResult; stone?: string; label?: string } = {}): string {
  const res = opts.result ?? null;
  let o = '';
  // the sun that charged the stone (top left, outside)
  const sx = 16;
  const sy = 16;
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    o += `<path d="M${f1(sx + 8 * Math.cos(a))} ${f1(sy + 8 * Math.sin(a))}L${f1(sx + 12 * Math.cos(a))} ${f1(sy + 12 * Math.sin(a))}" stroke="${THEME.GOLD}" stroke-width="2" stroke-linecap="round"/>`;
  }
  o += circle(sx, sy, 5.5, THEME.GOLD);
  // the cabinet: a box with a gabled top, dark interior, door swung open to the right
  o += `<path d="M26 30L56 18L86 30V90H26Z" fill="${OAK}" stroke="${OAK_D}" stroke-width="2.2" stroke-linejoin="round"/>`;
  o += `<path d="M32 36H80V84H32Z" fill="#07060C" stroke="${OAK_D}" stroke-width="1.6"/>`;
  // the open door, foreshortened
  o += `<path d="M80 36L96 30V90L80 84Z" fill="${OAK_HI}" stroke="${OAK_D}" stroke-width="2" stroke-linejoin="round"/>`;
  o += `<path d="M84 44L92 41M84 74L92 75" stroke="${IRON}" stroke-width="2" stroke-linecap="round"/>` + circle(86, 60, 1.8, '#C9A04A');
  // shelf
  o += `<path d="M32 74H80" stroke="${OAK_D}" stroke-width="2"/>`;
  // the stone
  const st = opts.stone ?? 'bol';
  if (res === 'glows') o += circle(56, 62, 20, GLOW, ' opacity=".12"') + circle(56, 62, 14, GLOW, ' opacity=".22"');
  o += `<g${res === 'dark' ? ' opacity=".55"' : ''}>${species(st, 44, 50, 24, 24)}</g>`;
  if (res === 'glows') {
    o += circle(56, 62, 9, GLOW_CORE, ' opacity=".55"');
    o += sparkle(43, 46, 3.2, GLOW_CORE, 0.9) + sparkle(71, 52, 2.6, GLOW_CORE, 0.8);
  }
  if (res === 'dark') o += `<path d="M40 46l4 3M72 46l-4 3" stroke="#5E536B" stroke-width="1.6" stroke-linecap="round"/>`;
  // floor
  o += `<path d="M18 92H100" stroke="${OAK_D}" stroke-width="2.4" stroke-linecap="round"/>`;
  return svg(size, '0 0 110 100', o, opts.label, (size * 100) / 110);
}

// ---------------------------------------------------------------- the Qualities token (B8)
export type Quality = 'hot' | 'dry' | 'cold' | 'wet';
export type Element = 'fire' | 'earth' | 'water' | 'air';
export const QUALITIES_OF: Record<Element, [Quality, Quality]> = { fire: ['hot', 'dry'], earth: ['dry', 'cold'], water: ['cold', 'wet'], air: ['wet', 'hot'] };
const CORNER: Record<Quality, [number, number]> = { hot: [60, 14], dry: [106, 60], cold: [60, 106], wet: [14, 60] };

export function qualitiesTokenSvg(size: number, opts: { element?: Element | null; known?: readonly Quality[]; label?: string } = {}): string {
  const known = new Set(opts.known ?? []);
  const el = opts.element ?? null;
  let o = '';
  // the diamond
  const P = (q: Quality) => CORNER[q];
  const d = `M${P('hot').join(' ')}L${P('dry').join(' ')}L${P('cold').join(' ')}L${P('wet').join(' ')}Z`;
  o += `<path d="${d}" fill="#262131" stroke="#5E536B" stroke-width="2" stroke-linejoin="round"/>`;
  // sides: each element between its two qualities
  for (const e of ['fire', 'earth', 'water', 'air'] as Element[]) {
    const [a, b] = QUALITIES_OF[e].map(P) as [[number, number], [number, number]];
    const on = el === e;
    if (on) o += `<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}" stroke="${THEME.GOLD}" stroke-width="4" stroke-linecap="round" opacity=".85"/>`;
    // the element tag sits inside the diamond, near its side's midpoint
    const mx = (a[0] + b[0]) / 2;
    const my = (a[1] + b[1]) / 2;
    const ix = mx + (60 - mx) * 0.2;
    const iy = my + (60 - my) * 0.2;
    o += `<g opacity="${on ? 1 : 0.3}">${tag('element', e, ix, iy, on ? 24 : 20)[0]}</g>`;
  }
  // the quill in the centre: deduce only
  o += `<g opacity=".8"><path d="M57 64Q60 56 66 53Q64 59 58 63Z" fill="${THEME.PARCH}" stroke="${THEME.INKM}" stroke-width="1"/><path d="M57 64L55 67" stroke="${THEME.PARCH}" stroke-width="1.4" stroke-linecap="round"/></g>`;
  // corners: the quality tags
  for (const q of ['hot', 'dry', 'cold', 'wet'] as Quality[]) {
    const [x, y] = P(q);
    const k = known.has(q);
    o += circle(x, y, 13, '#15121C', ` stroke="${k ? THEME.GOLD : '#5E536B'}" stroke-width="${k ? 2.4 : 1.6}"`);
    o += `<g opacity="${k ? 1 : 0.32}">${tag('quality', q, x, y, 22)[0]}</g>`;
  }
  return svg(size, '0 0 120 120', o, opts.label);
}

// ---------------------------------------------------------------- 6.8 The Liar's Crystal
export type LiarState = 'offer' | 'cracked';
export const LIAR_STATES: readonly LiarState[] = ['offer', 'cracked'];

export function liarsCrystalSvg(size: number, state: LiarState = 'offer', label?: string, stone = 'bol'): string {
  let o = '';
  // hand mirror (left/back), on a stand
  const mx = 70;
  const my = 48;
  o += `<path d="M${mx} ${my + 34}V${my + 52}M${mx - 14} ${my + 54}H${mx + 14}" stroke="${SILVER_D}" stroke-width="4" stroke-linecap="round"/>`;
  o += `<ellipse cx="${mx}" cy="${my}" rx="27" ry="35" fill="#C9A04A" stroke="#5A4220" stroke-width="2"/>`;
  o += `<ellipse cx="${mx}" cy="${my}" rx="22" ry="30" fill="#2A2F3C" stroke="${SILVER}" stroke-width="1.6"/>`;
  if (state === 'offer') {
    // the reflection: the same crystal, dull and dark (it does not gleam)
    o += `<g opacity=".4" transform="translate(${mx * 2} 0) scale(-1 1)">${species(stone, mx - 15, my - 8, 30, 30)}</g>` + `<path d="M${mx - 12} ${my + 18}Q${mx} ${my + 24} ${mx + 12} ${my + 18}" fill="none" stroke="#07060C" stroke-width="8" opacity=".35"/>`;
    o += `<path d="M${mx - 12} ${my - 20}Q${mx - 15} ${my - 6} ${mx - 12} ${my + 4}" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity=".35"/>`;
  } else {
    // cracked across, reflection gone
    o += `<path d="M${mx - 20} ${my - 12}L${mx - 6} ${my - 2}L${mx - 10} ${my + 10}L${mx + 4} ${my + 4}L${mx + 18} ${my + 16}M${mx - 6} ${my - 2}L${mx + 2} ${my - 22}M${mx + 4} ${my + 4}L${mx + 10} ${my - 10}M${mx - 10} ${my + 10}L${mx - 6} ${my + 26}" fill="none" stroke="${MOON_LIT}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  // cushion and the crystal in front (gleaming)
  o += `<path d="M14 96Q16 82 40 82Q64 82 66 96Q40 102 14 96Z" fill="#5A2A4A" stroke="#2A1022" stroke-width="2"/>`;
  o += `<path d="M18 94Q40 98 62 94" fill="none" stroke="#C9A04A" stroke-width="1.4" opacity=".8"/>`;
  o += species(stone, 21, 50, 38, 38);
  if (state === 'offer') o += sparkle(54, 54, 6, '#FFFFFF') + sparkle(22, 66, 3.5, '#FFFFFF', 0.85) + sparkle(46, 82, 2.5, '#FFFFFF', 0.7);
  return svg(size, '0 0 110 110', o, label);
}
// ---------------------------------------------------------------- 6.9 The Great Work
export function greatWorkEmblemSvg(size: number, label?: string): string {
  let o = '';
  // the circle of the work: a gold ring with a fine milled edge
  o += circle(60, 60, 54, '#1E1A27', ` stroke="${SEAL_GOLD}" stroke-width="4"`);
  o += circle(60, 60, 48, 'none', ` stroke="${SEAL_GOLD_D}" stroke-width="2.2" stroke-dasharray="1.4 3.4"`);
  // two flasks
  const fl = (cx: number) =>
    `<path d="M${cx - 5} 50V58A15 15 0 1 0 ${cx + 5} 58V50Z" fill="${THEME.GLASS}" fill-opacity=".1" stroke="${THEME.GLASS}" stroke-width="2" stroke-linejoin="round"/>` +
    `<path d="M${cx - 11} 51Q${cx - 11} 41 ${cx} 41Q${cx + 11} 41 ${cx + 11} 51Z" fill="${THEME.GLASS}" fill-opacity=".1" stroke="${THEME.GLASS}" stroke-width="2" stroke-linejoin="round"/>`;
  o += fl(36) + fl(84);
  // the arch
  o += `<path d="M44 44Q60 24 76 44" fill="none" stroke="${THEME.GLASS}" stroke-width="2.4" stroke-linecap="round"/>`;
  // Sun in the left flask, Moon in the right
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    o += `<path d="M${f1(36 + 8 * Math.cos(a))} ${f1(70 + 8 * Math.sin(a))}L${f1(36 + 10.5 * Math.cos(a))} ${f1(70 + 10.5 * Math.sin(a))}" stroke="${THEME.GOLD}" stroke-width="1.6" stroke-linecap="round"/>`;
  }
  o += circle(36, 70, 6, THEME.GOLD);
  o += moonPhaseMarkup(84, 70, 7, 2).replace(/class="w6moon-glow"/g, 'class="w6moon-glow still"');
  // the red ↔ wax seal on the arch
  o += circle(60, 33, 9, THEME.WAX, ` stroke="${THEME.WAXD}" stroke-width="1.4"`);
  o += `<path d="${glyphPath('iff', 52.2, 25.2, 0.39)}" fill="none" stroke="${THEME.WAXINK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  // flames
  for (const cx of [36, 84]) o += `<path d="M${cx} 92q5 5 0 10q-5 -5 0 -10Z" fill="#E0913A"/>`;
  return svg(size, '0 0 120 120', o, label);
}
