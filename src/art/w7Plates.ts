/**
 * Opus 7: the emblem plates on the hall wall (the three recess levels, design request B11).
 * An emblem is three parts: a MOTTO (Latin, with its English), a PICTURE, and a VERSE. The picture is drawn
 * here as a copperplate engraving: old-ink lines and hatching on parchment, in an oval cartouche.
 *
 *  - platePictureSvg(key, width)   the engraving (120 × 96 grid), parchment ground included
 *  - PLATES, plateOf(id)           motto, English, verse, and which level it belongs to
 *
 * No text in the SVG (the motto is set in HTML, IM Fell); no ids, gradients or images.
 */
import { blob, circle, f1 } from './svg';
import { ALCH } from './materials';

export type PlateKey = 'solveBis' | 'materialShadow' | 'scratchTest';
export const PLATE_KEYS: readonly PlateKey[] = ['solveBis', 'materialShadow', 'scratchTest'];

export interface PlateInfo {
  key: PlateKey;
  id: string;
  title: string;
  motto: string;
  english: string;
  verse: readonly string[];
}
export const PLATES: readonly PlateInfo[] = [
  { key: 'solveBis', id: '7.5', title: 'Reverse Factoring', motto: 'SOLVE BIS', english: 'Dissolve it twice', verse: ['The Moon in this flask, or the white;', 'the Moon in that one, or the shine.', 'Pour twice: and either the Moon is in sight,', 'or white and shine together are mine.'] },
  { key: 'materialShadow', id: '7.8', title: 'Material Shadow', motto: 'UMBRA SEQUITUR', english: 'The shadow follows', verse: ['Either the stone is coarse, or the sign stands near;', 'so make the stone fine, and the sign must appear.'] },
  { key: 'scratchTest', id: '7.10', title: 'The Scratch Test', motto: 'DURIOR DOCET', english: 'The harder teaches', verse: ['Sapphire marks Citrine; Citrine marks Selenite clear;', 'so Sapphire marks Selenite: the harder hand is here.'] },
];
export const plateOf = (id: string) => PLATES.find((p) => p.id === id) ?? null;

const INK = '#3B2416';
const PARCH = '#EFE3C8';
const PARCH_D = '#D9C69C';
const st = (w: number, op = 1) => ` fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${op < 1 ? ` opacity="${op}"` : ''}`;
/** parallel hatching inside a rough region (x0..x1, y0..y1), clipped by eye: short strokes */
function hatch(x0: number, y0: number, x1: number, y1: number, gap = 2.6, slope = -0.6, op = 0.55): string {
  let d = '';
  for (let x = x0; x < x1; x += gap) d += `M${f1(x)} ${f1(y1)}L${f1(Math.min(x1, x - slope * (y1 - y0)))} ${f1(y0)}`;
  return `<path d="${d}"${st(0.6, op)}/>`;
}
function sign(glyph: string, cx: number, cy: number, s: number, w = 2.6): string {
  const k = s / 40;
  return `<path d="${ALCH[glyph] ?? ''}" transform="translate(${f1(cx - 20 * k)} ${f1(cy - 20 * k)}) scale(${k.toFixed(3)})"${st(w / k)}/>`;
}

function solveBis(): string {
  // the Moon above; two flasks tip and pour into one dumbbell standing on a little stand
  let out = `<path d="M66 8A8 8 0 1 0 66 24A5.8 8 0 0 1 66 8Z" fill="${INK}" opacity=".85"/>`;
  for (const [cx, rot] of [[44, 40], [90, -40]] as const) {
    out += `<g transform="rotate(${rot} ${cx} 34)"><path d="M${cx - 2.5} 22V30Q${cx - 9} 32 ${cx - 9} 38Q${cx - 9} 45 ${cx} 45Q${cx + 9} 45 ${cx + 9} 38Q${cx + 9} 32 ${cx + 2.5} 30V22"${st(1.2)}/>${hatch(cx - 7, 38, cx + 7, 44, 2.2)}</g>`;
  }
  out += `<path d="M50 44Q49 52 44 58M84 44Q86 52 86 58"${st(0.9, 0.9)} stroke-dasharray="2 2"/>`;
  // the dumbbell: two round flasks with necks, joined low by a long tube with its seal; Moon in one, white and shine in the other
  for (const cx of [40, 84]) out += `<path d="M${cx - 2.5} 58V63Q${cx - 10} 65 ${cx - 10} 72Q${cx - 10} 81 ${cx} 81Q${cx + 10} 81 ${cx + 10} 72Q${cx + 10} 65 ${cx + 2.5} 63V58"${st(1.2)}/>` + hatch(cx - 8, 74, cx + 8, 80, 2, -0.4, 0.5);
  out += `<path d="M50 74H74"${st(1.3)}/><path d="M62 70L65.5 74L62 78L58.5 74Z" fill="${INK}"/>`;
  out += `<path d="M41 67A3 3 0 1 0 41 73A2.2 3 0 0 1 41 67Z" fill="${INK}"/>`;
  out += `<circle cx="81" cy="70" r="1.6" fill="${INK}"/><path d="M87 67L88 69.5L90.5 70L88 70.5L87 73L86 70.5L83.5 70L86 69.5Z" fill="${INK}"/>`;
  out += `<path d="M14 89Q34 86 54 89T96 88T108 87"${st(0.6, 0.5)}/>`;
  return out;
}

function materialShadow(): string {
  // the Sun high on the left; a pyrite cube on the ground; its long shadow ends in the sulphur sign
  let out = circle(22, 18, 6, 'none', st(1.2).replace(' fill="none"', ''));
  for (let k = 0; k < 12; k++) {
    const t = (Math.PI * 2 * k) / 12;
    out += `<path d="M${f1(22 + 8.5 * Math.cos(t))} ${f1(18 + 8.5 * Math.sin(t))}L${f1(22 + 12 * Math.cos(t))} ${f1(18 + 12 * Math.sin(t))}"${st(0.9)}/>`;
  }
  out += `<path d="M8 70H112"${st(1)}/>`;
  // the shadow: a hatched wedge running right
  out += `<path d="M52 70L96 70L98 62L60 58Z" fill="${INK}" opacity=".16"/>` + hatch(56, 59, 96, 70, 2.2, -0.2, 0.5);
  // the cube
  out += `<path d="M40 70V52L50 46L60 52V70ZM40 52L50 58L60 52M50 58V70"${st(1.3)}/>`;
  out += hatch(51, 55, 59, 69, 2, -0.3, 0.6);
  out += `<path d="M43 55L47 57M45 62L48 64M53 50L56 51"${st(0.7, 0.7)}/>`;
  out += `<circle cx="102" cy="54" r="10" fill="#E9D9B4"${st(1.1).replace(' fill="none"', '')}/>` + sign('sulfur', 102, 54, 14, 1.3);
  out += `<path d="M14 80Q40 76 60 80T106 80"${st(0.6, 0.5)}/>`;
  return out;
}

function scratchTest(): string {
  // three stones on a bench; a stylus scores the second; a long arc joins the first to the third
  let out = `<path d="M10 74H110V80H10Z"${st(1.1)}/>` + hatch(12, 75, 108, 79, 3, -0.4, 0.5);
  const gem = (cx: number, h: number) => `<path d="M${cx - 9} ${74 - h * 0.45}L${cx - 5} ${74 - h}H${cx + 5}L${cx + 9} ${74 - h * 0.45}L${cx} 74Z M${cx - 9} ${74 - h * 0.45}H${cx + 9}M${cx - 5} ${74 - h}L${cx - 2} ${74 - h * 0.45}L${cx} 74M${cx + 5} ${74 - h}L${cx + 2} ${74 - h * 0.45}"${st(1.1)}/>`;
  out += gem(26, 20) + gem(60, 18) + gem(94, 16);
  out += hatch(18, 54, 34, 66, 2, -0.3, 0.6);
  // scratch marks
  out += `<path d="M55 62L64 60M56 65L63 63"${st(0.9)}/><path d="M89 66L98 64"${st(0.9)}/>`;
  // the stylus held by a hand (a cuff and a point)
  out += `<path d="M78 30L64 58M76 28Q82 22 90 26L84 36Q78 36 76 28Z"${st(1.2)}/>`;
  out += hatch(78, 26, 88, 34, 2, -0.4, 0.6);
  out += `<path d="M26 48Q60 14 94 52"${st(0.9, 0.8)} stroke-dasharray="3 2.5"/><path d="M90 47L94 52L88 52"${st(0.9)}/>`;
  return out;
}

const PIC: Record<PlateKey, () => string> = { solveBis, materialShadow, scratchTest };

/** the engraving in its oval cartouche (120 × 96 grid) */
export function platePictureSvg(key: PlateKey, width = 240, o: { label?: string } = {}): string {
  const k: PlateKey = PLATE_KEYS.includes(key) ? key : 'solveBis';
  let out = `<rect x="0" y="0" width="120" height="96" rx="4" fill="${PARCH}"/>`;
  out += `<path d="${blob(60, 48, 57, 45, 31, 20, 0.015)}" fill="${PARCH_D}" opacity=".35"/>`;
  out += `<ellipse cx="60" cy="48" rx="56" ry="44" fill="${PARCH}"${st(1.6).replace(' fill="none"', '')}/>`;
  out += `<ellipse cx="60" cy="48" rx="52.5" ry="40.5" fill="none" stroke="${INK}" stroke-width=".6" opacity=".7"/>`;
  // corner flourishes
  out += `<path d="M3 14Q3 3 14 3M117 14Q117 3 106 3M3 82Q3 93 14 93M117 82Q117 93 106 93"${st(0.9, 0.8)}/>`;
  out += `<g transform="translate(0 0)">${PIC[k]()}</g>`;
  const a = o.label ? `role="img" aria-label="${o.label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"';
  return `<svg width="${f1(width)}" height="${f1(width * 0.8)}" viewBox="0 0 120 96" ${a} focusable="false" style="display:block">${out}</svg>`;
}
