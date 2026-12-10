/**
 * Hermetic Seal bench tile: a small glass jar closed with a red wax seal.
 * Same jar as the sealed flask on the Hermetic Seal card (recipes.py sealed(),
 * RecipeCard SealedFlask), simplified for a 52 px tile and drawn with the
 * bench's dark-ground glass treatment (light glass rim, as Quicksilver's flask).
 * Local 100×100 viewBox; output is deterministic (seeded blobs).
 */
import { THEME, blob, dk, f1, lt, mix } from './svg';

// wax colours as in geo.py (WAX, WAXD) — mirrored in THEME
const WAX = THEME.WAX; // '#8E2B22'
const WAXD = THEME.WAXD; // '#5A1712'
const WAXHI = lt(WAX, 0.38);
const SHADOW = '#3B3342';

/** greyscale, pulled a little toward the tile so the disabled jar recedes */
function grey(c: string): string {
  const n = parseInt(c.slice(1), 16);
  const y = Math.round(0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255));
  const g = '#' + y.toString(16).padStart(2, '0').repeat(3).toUpperCase();
  return mix(g, THEME.PANEL2, 0.35);
}

export function sealJarSvg(size: number, opts: { disabled?: boolean } = {}): string {
  const off = !!opts.disabled;
  const c = (x: string) => (off ? grey(x) : x);

  const glass = c(THEME.GLASS);
  // jar body: neck 41–59, shoulders curving out to a squat rounded body 20–80
  const body =
    'M41 24V33Q20 37 20 52V80Q20 92 32 92H68Q80 92 80 80V52Q80 37 59 33V24Z';
  const wax = blob(50, 19, 21, 12.5, 41, 9, 0.1);
  // wax run down the neck: two drips
  const drips =
    'M35 22Q34 33 37 37Q40.5 40 42 34L43.5 26Z' + 'M55.5 27L56 38Q57.5 43.5 61 39Q63 35 64 22Z';

  const out =
    `<path d="${blob(50, 93, 30, 4.5, 7)}" fill="${c(SHADOW)}"/>` +
    // glass: faint interior + light rim (house glass on the dark bench)
    `<path d="${body}" fill="${glass}" fill-opacity="${off ? 0.06 : 0.12}" stroke="${glass}" stroke-opacity=".9" stroke-width="2.8" stroke-linejoin="round"/>` +
    // inner ink line, the card's INK_GLASS, keeps the hand-drawn feel when scaled up
    `<path d="${body}" fill="none" stroke="${c(THEME.INK_GLASS)}" stroke-width="1" stroke-opacity=".55" stroke-linejoin="round" transform="translate(50 58) scale(.94) translate(-50 -58)"/>` +
    // empty interior: a faint floor line and wall highlights
    `<path d="M28 84Q50 88 72 84" fill="none" stroke="${glass}" stroke-width="1.4" stroke-linecap="round" opacity=".3"/>` +
    `<path d="M27 54Q27 44 36 40" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity="${off ? 0.15 : 0.5}"/>` +
    `<path d="M27 61V76" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity="${off ? 0.12 : 0.35}"/>` +
    // red wax seal over the mouth
    `<path d="${drips}" fill="${c(WAX)}" stroke="${c(WAXD)}" stroke-width="1.4" stroke-linejoin="round"/>` +
    `<path d="${wax}" fill="${c(WAX)}" stroke="${c(WAXD)}" stroke-width="1.8"/>` +
    `<ellipse cx="50" cy="18.5" rx="10.5" ry="6" fill="${c(dk(WAX, 0.12))}" stroke="${c(WAXD)}" stroke-width="1.3"/>` +
    `<path d="M34 17Q38 10.5 48 9.5" fill="none" stroke="${c(WAXHI)}" stroke-width="2.8" stroke-linecap="round" opacity=".9"/>`;

  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 100 100" role="img" aria-hidden="true" focusable="false" style="display:block;overflow:visible">${out}</svg>`;
}
