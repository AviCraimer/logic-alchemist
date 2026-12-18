/**
 * Workbench v2 art (the designer's WORKBENCH-V2, revision 4; ported from design/workbench/v2/scripts/lib.mts): the
 * dry/wet coin and its frost, the two-way switch's sign (the turnstile inside two circling arrows), the tab icons,
 * the folded corner's star and the arrow of a close strip. Everything else on the Workbench reuses the game's art.
 */
import { f1 } from './svg';

export const WB2 = { gold: '#C9A04A', goldHi: '#F2C46D', ink: '#2A2333', cream: '#EBE1C8', wetInk: '#1B2F96' };

/** a small four-pointed star (the folded corner of a card that has a back; a secret recipe's kicker) */
export const starSvg = (size: number, col = WB2.goldHi) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" style="display:block;flex:none"><path d="M12 1.5L14.4 9.6L22.5 12L14.4 14.4L12 22.5L9.6 14.4L1.5 12L9.6 9.6Z" fill="${col}"/></svg>`;

/** the arrow between a close strip's rule and the step it makes */
export const arrowSvg = (size = 22) =>
  `<svg width="${size}" height="${Math.round(size * 0.7)}" viewBox="0 0 22 16" aria-hidden="true" style="display:block;flex:none"><path d="M1 8H18M12 2L19 8L12 14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/**
 * The two-way switch's sign (the lead's sketch): the turnstile ⊢ inside two curved arrows. The whole sign turns half a
 * circle (CSS) and comes to rest on ⊣.
 */
export const TURNSTILE_SVG = `<svg viewBox="0 0 40 40" aria-hidden="true"><path class="ar" d="M5.1 15.7A15.5 15.5 0 0 1 34.4 14.2M29.5 10.4L34.4 14.2L35.2 8.1M34.9 24.3A15.5 15.5 0 0 1 5.6 25.8M10.5 29.6L5.6 25.8L4.8 31.9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path class="ts" d="M15.5 13V27M15.5 20H26" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`;

/** the tab icons: the Workbench (a flask on a bench) and the Recipe box */
export const TAB_ICON = {
  bench: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M4 31H44M9 31V42M39 31V42M9 37H39" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 8H26M20 8V16L13 27Q12 31 16 31H28Q32 31 31 27L24 16V8" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  box: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M5 24H43V42H5ZM19 31H29" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 24V11H26V24M22 17H38V24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};

// ------------------------------------------------------------------ the coin
const CRACK = 'M6 22L17 29L24 18L33 30L42 21';
const drop = (x: number, y: number, r: number) =>
  `M${f1(x)} ${f1(y - r * 1.55)}Q${f1(x + r * 1.05)} ${f1(y - r * 0.2)} ${f1(x + r)} ${f1(y + r * 0.25)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(x - r)} ${f1(y + r * 0.25)}Q${f1(x - r * 1.05)} ${f1(y - r * 0.2)} ${f1(x)} ${f1(y - r * 1.55)}Z`;

/**
 * The dry/wet coin: one token, two struck faces. Dry: copper, the dry quality's crack. Wet: silver-blue, the wet
 * quality's three drops. 100 grid; below 36 px the milling and the dotted ring are dropped and the sign is cut bolder.
 */
export function coinFaceSvg(face: 'dry' | 'wet', size: number): string {
  const P =
    face === 'dry'
      ? { rim: '#7A4A1E', rimHi: '#E9B777', field: '#C98A4B', fieldLo: '#B07538', cut: '#4A2A0E', lip: '#F6D9AE', key: '#1C1206' }
      : { rim: '#3A4FA8', rimHi: '#DCE6FF', field: '#AFC1EE', fieldLo: '#93A8E0', cut: '#1B2F96', lip: '#F2F6FF', key: '#0C1230' };
  const lod = size < 36;
  let s = `<circle cx="50" cy="50" r="48" fill="${P.key}"/><circle cx="50" cy="50" r="45.5" fill="${P.rim}"/>`;
  if (!lod)
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      s += `<path d="M${f1(50 + 41 * Math.cos(a))} ${f1(50 + 41 * Math.sin(a))}L${f1(50 + 45 * Math.cos(a))} ${f1(50 + 45 * Math.sin(a))}" stroke="${P.rimHi}" stroke-width="1.6" opacity=".55"/>`;
    }
  else s += `<circle cx="50" cy="50" r="43" fill="none" stroke="${P.rimHi}" stroke-width="3" opacity=".6"/>`;
  s += `<circle cx="50" cy="50" r="${lod ? 39 : 38.5}" fill="${P.field}"/><path d="M50 11.5A38.5 38.5 0 0 1 88.5 50A38.5 38.5 0 0 1 50 88.5A44 44 0 0 0 50 11.5Z" fill="${P.fieldLo}" opacity=".7"/>`;
  if (!lod)
    s += `<circle cx="50" cy="50" r="38.5" fill="none" stroke="${P.cut}" stroke-width="1.6" opacity=".55"/><circle cx="50" cy="50" r="33" fill="none" stroke="${P.cut}" stroke-width="1.2" stroke-dasharray="1.5 4" opacity=".55"/><path d="M22 30A34 34 0 0 1 44 17" fill="none" stroke="${P.lip}" stroke-width="3" stroke-linecap="round" opacity=".75"/>`;
  if (face === 'dry') {
    const tr = `transform="translate(50 50) scale(${lod ? 1.42 : 1.32}) translate(-24 -24)"`;
    s += `<g ${tr}><path d="${CRACK}" fill="none" stroke="${P.lip}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 1.7)"/><path d="${CRACK}" fill="none" stroke="${P.cut}" stroke-width="${lod ? 6 : 5.2}" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  } else {
    const d = lod ? drop(34, 44, 12) + drop(66, 42, 11) + drop(51, 72, 11.5) : drop(36, 44, 10.5) + drop(64, 42, 9.5) + drop(51, 68, 10);
    s += `<path d="${d}" fill="${P.lip}" transform="translate(0 2.2)"/><path d="${d}" fill="${P.cut}"/>`;
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true" style="display:block;overflow:visible">${s}</svg>`;
}

/**
 * Frost for a wet-only level: an ice-blue glaze over the coin and a rime of crystals on its rim, barely larger than the
 * coin (the coin's 100 grid, drawn on -5..105).
 */
export function frostSvg(size: number): string {
  const z = (size * 110) / 100;
  let s = `<circle cx="50" cy="50" r="49" fill="#D6F1FB" fill-opacity=".42"/><circle cx="50" cy="50" r="50.5" fill="none" stroke="#E9F9FF" stroke-width="3.4"/>`;
  s += `<path d="M17 36A36 36 0 0 1 45 15" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity=".85"/><path d="M60 88A38 38 0 0 0 86 62" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" opacity=".5"/>`;
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + 0.2;
    const l = i % 3 === 0 ? 5.5 : 3;
    s += `<path d="M${f1(50 + 50 * Math.cos(a))} ${f1(50 + 50 * Math.sin(a))}L${f1(50 + (50 + l) * Math.cos(a))} ${f1(50 + (50 + l) * Math.sin(a))}" stroke="#E9F9FF" stroke-width="2.4" stroke-linecap="round"/>`;
  }
  const flake = (x: number, y: number, r: number) =>
    [0, 60, 120]
      .map((d) => {
        const a = (d * Math.PI) / 180;
        return `<path d="M${f1(x - r * Math.cos(a))} ${f1(y - r * Math.sin(a))}L${f1(x + r * Math.cos(a))} ${f1(y + r * Math.sin(a))}" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"/>`;
      })
      .join('');
  s += flake(78, 24, 8) + flake(22, 76, 6);
  return `<svg width="${f1(z)}" height="${f1(z)}" viewBox="-5 -5 110 110" aria-hidden="true" style="display:block;overflow:visible">${s}</svg>`;
}

/** the twin retorts, beak to beak (the game's two numbered retorts; II mirrored), as one apparatus */
export { retortSvg } from './w4Retorts';
