/**
 * Opus 5 recipe-box and Grimoire art.
 *
 *  - W5_TOOL_PATHS / w5ToolIconSvg(k, size, color): rail icons in the ui/Art.tsx ToolIcon style (48 grid,
 *    stroke 2.8, round caps and joins, no fill), for the five new cards:
 *        putrefy      ¬E Putrefaction: a bell jar with a little skull inside
 *        multiply     X  Multiplication: an open flask throwing out three sparks ("anything")
 *        calcine5     ¬I Calcination (alternative): crucible over a flame, a bell jar rising out of it.
 *                     The existing ToolIcon 'calcine' (crucible over flame) is fine too; this one says
 *                     "becomes a bell jar". Lead's choice.
 *        descend      MT Descension (Grimoire): steps going down, with an arrow down
 *        precipitate  DS Precipitation (Grimoire): a beaker with a precipitate settling to the bottom
 *    The paths are plain strings, so they can be pasted into TOOLS as-is (see OPUS5-ART.md).
 *  - grimoireFrameSvg(w, h): the Grimoire border drawn over a recipe card of w×h CSS px (a shortcut card):
 *    a deep violet leather band with gold tooling, corner clasps, and a small Grimoire tab on top.
 *    Ordinary recipe cards keep their plain parchment edge.
 *  - grimoireEmblemSvg(size): the Grimoire itself, a clasped black book with a gold star (rail section
 *    head, Grimoire page title, "earned" banner).
 *  - underParStampSvg(size, opts): a round violet ink stamp "UNDER PAR" with the line count, tilted.
 *  - sealedDoorSvg(width): the Sealed Door (B6) after 5.6: an arched oak door, iron bands, a heavy lock,
 *    and a red wax seal stamped ¬¬ across the keyhole. Caption (HTML): "¬¬A ⊢ A: beyond your art for now".
 *
 * Deterministic, THEME colours, aria-hidden, no ids, no gradients. The stamp uses one <text> run
 * (Georgia, as the sign numeral badges in materials.ts do); everything else is paths.
 */
import { THEME, blob, f1, glyphPath } from './svg';

export type W5Tool = 'putrefy' | 'multiply' | 'calcine5' | 'descend' | 'precipitate';
export const W5_TOOLS: readonly W5Tool[] = ['putrefy', 'multiply', 'calcine5', 'descend', 'precipitate'];

export const W5_TOOL_PATHS: Record<W5Tool, string> = {
  putrefy:
    'M9 41V21Q9 8 24 8Q39 8 39 21V41 M5 41H43 M21 8V4.5H27V8 ' +
    'M17 27Q17 20 24 20Q31 20 31 27Q31 31 28.5 32.5V36H19.5V32.5Q17 31 17 27Z M21.5 27.5H21.6 M26.5 27.5H26.6',
  multiply:
    'M20.5 23V29Q10 32 10 38Q10 44 24 44Q38 44 38 38Q38 32 27.5 29V23 M18.5 23H29.5 ' +
    'M24 18V11 M17.5 19L11.5 13 M30.5 19L36.5 13 M24 5.5V5.6 M8.5 9.5V9.6 M39.5 9.5V9.6',
  calcine5:
    'M9 25H39L35 37H13Z M16 45L19 40L22 45 M26 45L29 40L32 45 ' +
    'M17 21V12Q17 5 24 5Q31 5 31 12V21 M13.5 21H34.5',
  descend:
    'M5 10H15V20H25V30H35V40H43 M38 6V22 M33 17L38 22L43 17',
  precipitate:
    'M12 6V37Q12 43 18 43H30Q36 43 36 37V6 M8 6H16 M32 6H40 M12 17Q18 14 24 17T36 17 ' +
    'M18 38H30 M20.5 33.5H20.6 M27 34H27.1 M23.5 27.5H23.6',
};

export function w5ToolIconSvg(k: W5Tool, size = 26, color: string = THEME.TXT): string {
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 48 48" aria-hidden="true" focusable="false" style="display:block;flex:none"><path d="${W5_TOOL_PATHS[k] ?? ''}" fill="none" stroke="${color}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

// ---------------------------------------------------------------- Grimoire card frame
export const GRIMOIRE_LEATHER = '#2B1838';
export const GRIMOIRE_TOOLING = '#C9A04A';

/** the Grimoire border for a shortcut recipe card of w×h px (drawn over the card, transparent middle) */
export function grimoireFrameSvg(w: number, h: number): string {
  const b = 7; // band width
  const r = 12;
  const outer = `M${r} 0H${f1(w - r)}Q${f1(w)} 0 ${f1(w)} ${r}V${f1(h - r)}Q${f1(w)} ${f1(h)} ${f1(w - r)} ${f1(h)}H${r}Q0 ${f1(h)} 0 ${f1(h - r)}V${r}Q0 0 ${r} 0Z`;
  const ir = 6;
  const inner = `M${b + ir} ${b}H${f1(w - b - ir)}Q${f1(w - b)} ${b} ${f1(w - b)} ${b + ir}V${f1(h - b - ir)}Q${f1(w - b)} ${f1(h - b)} ${f1(w - b - ir)} ${f1(h - b)}H${b + ir}Q${b} ${f1(h - b)} ${b} ${f1(h - b - ir)}V${b + ir}Q${b} ${b} ${b + ir} ${b}Z`;
  let out = `<path d="${outer}${inner}" fill="${GRIMOIRE_LEATHER}" fill-rule="evenodd"/>`;
  // gold tooling: a fine line inside the band, and a dotted line outside it
  const tl = b / 2;
  out += `<rect x="${f1(tl)}" y="${f1(tl)}" width="${f1(w - 2 * tl)}" height="${f1(h - 2 * tl)}" rx="9" fill="none" stroke="${GRIMOIRE_TOOLING}" stroke-width="1" opacity=".85"/>`;
  out += `<path d="${inner}" fill="none" stroke="${GRIMOIRE_TOOLING}" stroke-width="1.4"/>`;
  // corner clasps: a gold quarter-rosette in each corner
  for (const [cx, cy, sx, sy] of [[0, 0, 1, 1], [w, 0, -1, 1], [0, h, 1, -1], [w, h, -1, -1]] as const) {
    const X = (u: number) => f1(cx + sx * u);
    const Y = (u: number) => f1(cy + sy * u);
    out += `<path d="M${X(2)} ${Y(2)}H${X(20)}Q${X(14)} ${Y(5)} ${X(11)} ${Y(11)}Q${X(5)} ${Y(14)} ${X(2)} ${Y(20)}Z" fill="${GRIMOIRE_TOOLING}" stroke="#7A5A22" stroke-width="1" stroke-linejoin="round"/>`;
    out += `<circle cx="${X(7)}" cy="${Y(7)}" r="2" fill="${GRIMOIRE_LEATHER}"/>`;
  }
  // the tab: a small leather tongue on top, centred, with a gold star
  const tx = w / 2;
  out += `<path d="M${f1(tx - 15)} 1Q${f1(tx - 13)} -9 ${f1(tx)} -9Q${f1(tx + 13)} -9 ${f1(tx + 15)} 1Z" fill="${GRIMOIRE_LEATHER}" stroke="${GRIMOIRE_TOOLING}" stroke-width="1"/>`;
  out += star(tx, -3.4, 4.2, GRIMOIRE_TOOLING);
  return `<svg width="${f1(w)}" height="${f1(h)}" viewBox="0 0 ${f1(w)} ${f1(h)}" aria-hidden="true" focusable="false" style="display:block;overflow:visible;pointer-events:none">${out}</svg>`;
}

/**
 * Fluid alternative to grimoireFrameSvg for cards whose size is not known: draw the band with CSS
 * (border: 7px solid GRIMOIRE_LEATHER; box-shadow: inset 0 0 0 1.4px GRIMOIRE_TOOLING) and place four
 * of these clasps in the corners (top-left as drawn; mirror with transform: scaleX(-1) / scaleY(-1)),
 * plus grimoireTabSvg centred on the top edge. See OPUS5-ART.md for the CSS.
 */
export function grimoireClaspSvg(size = 22): string {
  const out =
    `<path d="M1 1H21Q14 4 11 11Q4 14 1 21Z" fill="${GRIMOIRE_TOOLING}" stroke="#7A5A22" stroke-width="1" stroke-linejoin="round"/>` +
    `<circle cx="6.5" cy="6.5" r="2" fill="${GRIMOIRE_LEATHER}"/>`;
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 22 22" aria-hidden="true" focusable="false" style="display:block;pointer-events:none">${out}</svg>`;
}

/** the leather tab with a gold star that sits on the top edge of a Grimoire card (32×12) */
export function grimoireTabSvg(width = 32): string {
  const out =
    `<path d="M1 12Q3 1 16 1Q29 1 31 12Z" fill="${GRIMOIRE_LEATHER}" stroke="${GRIMOIRE_TOOLING}" stroke-width="1"/>` + star(16, 6.8, 4.2, GRIMOIRE_TOOLING);
  return `<svg width="${f1(width)}" height="${f1((width * 12) / 32)}" viewBox="0 0 32 12" aria-hidden="true" focusable="false" style="display:block;pointer-events:none">${out}</svg>`;
}

/** a five-pointed star path */
function star(cx: number, cy: number, r: number, fill: string, extra = ''): string {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.42 : r;
    d += `${i ? 'L' : 'M'}${f1(cx + rr * Math.cos(a))} ${f1(cy + rr * Math.sin(a))}`;
  }
  return `<path d="${d}Z" fill="${fill}"${extra}/>`;
}

// ---------------------------------------------------------------- Grimoire emblem
export function grimoireEmblemSvg(size: number): string {
  const lod = size < 34;
  let out = `<path d="${blob(50, 90, 34, 5, 71)}" fill="#0B0910" opacity=".55"/>`;
  // the book: page block, then the black cover tilted a touch
  out += `<path d="M20 22L76 18L80 80L24 86Z" fill="#E9D9B4" stroke="#6E5640" stroke-width="2"/>`;
  if (!lod) out += `<path d="M76 24L79 76M73 22L76 80" stroke="#B89A62" stroke-width="1" opacity=".8"/>`;
  out += `<path d="M14 18L70 13L74 77L18 83Z" fill="${GRIMOIRE_LEATHER}" stroke="#120A18" stroke-width="2.4" stroke-linejoin="round"/>`;
  out += `<path d="M20 22L65 18L68.5 72L23.5 77Z" fill="none" stroke="${GRIMOIRE_TOOLING}" stroke-width="${lod ? 2.6 : 1.6}" opacity=".9"/>`;
  out += star(44.5, 46, lod ? 15 : 13, THEME.GOLD);
  if (!lod) out += `<circle cx="44.5" cy="46" r="20" fill="none" stroke="${GRIMOIRE_TOOLING}" stroke-width="1.2" opacity=".7"/>`;
  // clasp across the fore-edge
  out += `<path d="M66 40H84V54H67" fill="none" stroke="${GRIMOIRE_TOOLING}" stroke-width="${lod ? 5 : 4}" stroke-linejoin="round"/>`;
  out += `<circle cx="84" cy="47" r="${lod ? 5 : 4}" fill="${THEME.GOLD}" stroke="#7A5A22" stroke-width="1.4"/>`;
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 100 100" aria-hidden="true" focusable="false" style="display:block;overflow:visible">${out}</svg>`;
}

// ---------------------------------------------------------------- under-par stamp
export const STAMP_INK = '#7B5CC9';

export function underParStampSvg(size: number, opts: { lines?: number; par?: number; tilt?: number } = {}): string {
  const tilt = opts.tilt ?? -12;
  const ink = STAMP_INK;
  let out = `<g transform="rotate(${tilt} 50 50)" opacity=".92">`;
  // a slightly uneven double ring, as a rubber/brass stamp prints
  out += `<path d="${blob(50, 50, 45, 45, 81, 20, 0.02)}" fill="none" stroke="${ink}" stroke-width="4.5"/>`;
  out += `<path d="${blob(50, 50, 38, 38, 82, 18, 0.02)}" fill="none" stroke="${ink}" stroke-width="1.6"/>`;
  // a band across the middle with the words
  out += `<path d="M4 39H96V61H4Z" fill="${ink}"/>`;
  out += `<text x="50" y="56.5" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-weight="700" font-size="12.5" letter-spacing=".5" fill="#F3EEF8">UNDER PAR</text>`;
  // a star above the band, the count (or a second star) below
  out += star(50, 26, 8, ink);
  if (opts.lines !== undefined && opts.par !== undefined)
    out += `<text x="50" y="80" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-weight="700" font-size="12.5" fill="${ink}">${opts.lines} / ${opts.par}</text>`;
  else out += star(50, 75, 7, ink);
  // ink speckle where the stamp printed unevenly
  out += `<path d="M14 30L17 28M83 70L86 68M30 86L33 85" stroke="#15121C" stroke-width="2" stroke-linecap="round" opacity=".35"/>`;
  out += `</g>`;
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 100 100" aria-hidden="true" focusable="false" style="display:block;overflow:visible">${out}</svg>`;
}

// ---------------------------------------------------------------- the Sealed Door
const OAK = '#5A3B24';
const OAK_D = '#3A2616';
const OAK_HI = '#7A5233';
const IRON = '#3E3A45';
const IRON_HI = '#6E6878';

/** the Sealed Door (B6), on a 100×130 grid; width in px, height follows */
export function sealedDoorSvg(width: number): string {
  const lod = width < 70;
  // stone arch around the door
  let out = `<path d="${blob(50, 125, 46, 4, 91)}" fill="#0B0910" opacity=".6"/>`;
  out += `<path d="M4 126V50Q4 6 50 6Q96 6 96 50V126H84V52Q84 18 50 18Q16 18 16 52V126Z" fill="#4A4356" stroke="#1E1A27" stroke-width="2" stroke-linejoin="round"/>`;
  if (!lod) {
    // voussoirs
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI + (i * Math.PI) / 8;
      out += `<path d="M${f1(50 + 34 * Math.cos(a))} ${f1(52 + 34 * Math.sin(a))}L${f1(50 + 46 * Math.cos(a))} ${f1(52 + 46 * Math.sin(a))}" stroke="#2E2838" stroke-width="1.4"/>`;
    }
    out += `<path d="M4 76H16M84 76H96M4 102H16M84 102H96" stroke="#2E2838" stroke-width="1.4"/>`;
  }
  // the door leaf: planks
  const leaf = 'M16 126V52Q16 18 50 18Q84 18 84 52V126Z';
  out += `<path d="${leaf}" fill="${OAK}" stroke="${OAK_D}" stroke-width="2"/>`;
  if (!lod) out += `<path d="M27.5 26V126M39 20V126M50 18V126M61 20V126M72.5 26V126" stroke="${OAK_D}" stroke-width="1.4" opacity=".8"/>`;
  if (!lod) out += `<path d="M21 46Q22 34 30 27M33 70V112M57 40V64M68 78V118" stroke="${OAK_HI}" stroke-width="1.1" stroke-linecap="round" opacity=".55"/>`;
  // iron bands with rivets
  for (const y of [40, 104]) {
    out += `<path d="M16 ${y}H84V${y + 8}H16Z" fill="${IRON}" stroke="#1E1A27" stroke-width="1.2"/>`;
    out += `<path d="M17 ${y + 2}H83" stroke="${IRON_HI}" stroke-width="1" opacity=".7"/>`;
    if (!lod) for (const x of [22, 36, 64, 78]) out += `<circle cx="${x}" cy="${y + 4}" r="1.6" fill="${IRON_HI}"/>`;
  }
  // the lock plate and a heavy padlock-like box lock
  out += `<path d="M38 62H62V92H38Z" fill="${IRON}" stroke="#1E1A27" stroke-width="1.6"/>`;
  out += `<path d="M39 63.5H61" stroke="${IRON_HI}" stroke-width="1" opacity=".8"/>`;
  // the red wax seal over the keyhole, ribbons hanging, stamped ¬¬
  if (!lod) out += `<path d="M44 84L39 100L44 97L46 102L49 86ZM56 84L61 100L56 97L54 102L51 86Z" fill="#6E1E18" stroke="${THEME.WAXD}" stroke-width="1"/>`;
  out += `<path d="${blob(50, 77, 14, 13.5, 93, 11, 0.08)}" fill="${THEME.WAX}" stroke="${THEME.WAXD}" stroke-width="1.6"/>`;
  out += `<circle cx="50" cy="77" r="10" fill="none" stroke="${THEME.WAXD}" stroke-width="1.1" opacity=".7"/>`;
  // ¬¬ side by side
  out += `<path d="${glyphPath('not', 38.2, 70.5, 0.3)}${glyphPath('not', 50.6, 70.5, 0.3)}" fill="none" stroke="${THEME.WAXINK}" stroke-width="${lod ? 2.6 : 2.1}" stroke-linecap="round" stroke-linejoin="round"/>`;
  if (!lod) out += `<path d="M41 72Q43 67.5 48 66.5" fill="none" stroke="#C25A4E" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>`;
  // ring pull
  out += `<path d="M70 70A5 5 0 1 1 70 80" fill="none" stroke="${IRON_HI}" stroke-width="2.2" stroke-linecap="round"/>`;
  out += `<circle cx="70" cy="70" r="1.8" fill="${IRON}"/>`;
  // threshold
  out += `<path d="M10 126H90V130H10Z" fill="#3A3346"/>`;
  const h = (width * 130) / 100;
  return `<svg width="${f1(width)}" height="${f1(h)}" viewBox="0 0 100 130" aria-hidden="true" focusable="false" style="display:block;overflow:visible">${out}</svg>`;
}
