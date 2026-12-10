/**
 * Art for the shared proposition picker (Hermetic Seal and Dissolution's free choice).
 *
 *  - pickerHeadSvg('seal'):     the Hermetic Seal jar, unsealed: wax lifted off the mouth,
 *                               a dashed gold "?" waiting inside. Heads "What do you seal in the flask?"
 *  - pickerHeadSvg('dissolve'): a small dumbbell, the bulb you have filled (a gold gem), the other
 *                               bulb dashed gold with "?". Heads "What goes in the other bulb?"
 *                               opts.free says which bulb is the free one (the side the player chose on the card).
 *  - pickTickSvg:               the round check shown on the selected option (radio, not checkbox).
 *
 * The options themselves are drawn with the normal glassware (FormulaArt / vessels.ts) on the
 * dark sheet style; nothing in an option tile is special art, so decoys and the answer look alike.
 * Deterministic, THEME colours, no fonts.
 */
import { THEME, blob, circle, dk, f1, lt } from './svg';
import { waxSealMarkup } from './w4Retorts';

const GOLD_D = '#B8861F';

/** a dashed gold slot with a stroked question mark, centred on (cx, cy), radius r */
function questionSlot(cx: number, cy: number, r: number): string {
  const s = r / 16;
  const q =
    `M${f1(cx - 5 * s)} ${f1(cy - 4.5 * s)}Q${f1(cx - 5 * s)} ${f1(cy - 11 * s)} ${f1(cx)} ${f1(cy - 11 * s)}` +
    `Q${f1(cx + 5.5 * s)} ${f1(cy - 11 * s)} ${f1(cx + 5.5 * s)} ${f1(cy - 5.5 * s)}` +
    `Q${f1(cx + 5.5 * s)} ${f1(cy - 1 * s)} ${f1(cx)} ${f1(cy + 0.5 * s)}V${f1(cy + 4 * s)}`;
  return (
    circle(cx, cy, r, THEME.GOLD, ` fill-opacity=".12" stroke="${THEME.GOLD}" stroke-width="${f1(Math.max(1.4, r * 0.09))}" stroke-dasharray="${f1(r * 0.32)} ${f1(r * 0.22)}"`) +
    `<path d="${q}" fill="none" stroke="${THEME.GOLD}" stroke-width="${f1(Math.max(1.8, r * 0.16))}" stroke-linecap="round" stroke-linejoin="round"/>` +
    circle(cx, cy + 9.5 * s, Math.max(1.2, 1.7 * s), THEME.GOLD)
  );
}

function sealHead(): string {
  const glass = THEME.GLASS;
  const body = 'M41 34V43Q20 47 20 62V84Q20 95 32 95H68Q80 95 80 84V62Q80 47 59 43V34Z';
  let out = `<path d="${blob(50, 96, 30, 4, 7)}" fill="#3B3342"/>`;
  out += `<path d="${body}" fill="${glass}" fill-opacity=".1" stroke="${glass}" stroke-opacity=".9" stroke-width="2.6" stroke-linejoin="round"/>`;
  out += `<path d="M27 64Q27 54 36 50" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity=".45"/>`;
  out += questionSlot(50, 70, 15);
  // the wax, lifted and tipped back: the jar is open and waiting
  out += `<g transform="rotate(-16 50 16)">`;
  out += `<path d="${blob(50, 17, 20, 11.5, 41, 9, 0.1)}" fill="${THEME.WAX}" stroke="${THEME.WAXD}" stroke-width="1.8"/>`;
  out += `<ellipse cx="50" cy="16.5" rx="10" ry="5.6" fill="${dk(THEME.WAX, 0.12)}" stroke="${THEME.WAXD}" stroke-width="1.3"/>`;
  out += `<path d="M35 15Q39 9 48 8.2" fill="none" stroke="${lt(THEME.WAX, 0.38)}" stroke-width="2.6" stroke-linecap="round" opacity=".9"/>`;
  out += `</g>`;
  // rim of the open mouth
  out += `<ellipse cx="50" cy="34" rx="10" ry="2.6" fill="none" stroke="${glass}" stroke-width="1.6" opacity=".8"/>`;
  return out;
}

function dissolveHead(free: 'left' | 'right'): string {
  const glass = THEME.GLASS;
  const cy = 50;
  const R = 26;
  const c1 = 34;
  const c2 = 106;
  const t = 4;
  const dx = Math.sqrt(R * R - t * t);
  const d =
    `M${f1(c1 + dx)} ${f1(cy - t)}H${f1(c2 - dx)}A${R} ${R} 0 1 1 ${f1(c2 - dx)} ${f1(cy + t)}` +
    `H${f1(c1 + dx)}A${R} ${R} 0 1 1 ${f1(c1 + dx)} ${f1(cy - t)}Z`;
  let out = `<path d="${d}" fill="${glass}" fill-opacity=".09" stroke="${glass}" stroke-opacity=".85" stroke-width="2.2" stroke-linejoin="round"/>`;
  const have = free === 'right' ? c1 : c2;
  const want = free === 'right' ? c2 : c1;
  // the side you have: a small cut gem standing for "the line you picked"
  out += `<path d="M${have - 9} ${cy - 3}L${have - 4} ${cy - 10}H${have + 4}L${have + 9} ${cy - 3}L${have} ${cy + 10}Z" fill="${THEME.GOLD}" stroke="${GOLD_D}" stroke-width="1.4" stroke-linejoin="round"/>`;
  out += `<path d="M${have - 9} ${cy - 3}H${have + 9}M${have - 4} ${cy - 10}L${have} ${cy + 10}L${have + 4} ${cy - 10}" fill="none" stroke="${GOLD_D}" stroke-width="1" opacity=".8"/>`;
  out += questionSlot(want, cy, 15);
  for (const c of [c1, c2])
    out += `<path d="M${f1(c - R * 0.72)} ${f1(cy - R * 0.32)}A${R * 0.8} ${R * 0.8} 0 0 1 ${f1(c - R * 0.3)} ${f1(cy - R * 0.74)}" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity=".4"/>`;
  out += waxSealMarkup('or', 70, cy, 11);
  return out;
}

export function pickerHeadSvg(use: 'seal' | 'dissolve', size: number, opts: { free?: 'left' | 'right' } = {}): string {
  const [vw, vh, inner] = use === 'seal' ? [100, 100, sealHead()] : [140, 100, dissolveHead(opts.free ?? 'right')];
  return `<svg width="${f1((size * vw) / vh)}" height="${f1(size)}" viewBox="0 0 ${vw} ${vh}" aria-hidden="true" focusable="false" style="display:block;overflow:visible">${inner}</svg>`;
}

/** the selected-option check: a gold disc with a dark tick; off = an empty ring */
export function pickTickSvg(on: boolean, size = 24): string {
  const inner = on
    ? circle(12, 12, 10.5, THEME.GOLD) + `<path d="M7 12.4L10.4 15.6L17 8.6" fill="none" stroke="#1A140A" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`
    : circle(12, 12, 10, 'none', ` stroke="#5E536B" stroke-width="1.8"`);
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" style="display:block">${inner}</svg>`;
}
