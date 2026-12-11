/**
 * Opus 8 "The Philosopher's Stone": recipe-box icons and the Purification card art (OPUS8-DESIGN.md §1, §3).
 *
 *  - W8_TOOL_PATHS / w8ToolIconSvg(k, size, color): rail icons in the ToolIcon style (48 grid, stroke 2.8,
 *    round caps and joins, no fill), as plain path strings like W5_TOOL_PATHS / W6_TOOL_PATHS:
 *        purify   DNE Purification (basic): two bell jars lifted off together, the bare fact shining below
 *        revive   IP  Revivification (Grimoire): a sprig rising out of the dead head (the thing comes back)
 *        rebis    LEM Rebis (Grimoire): the two-headed figure, one body, two crowned heads
 *        invert   De Morgan Inversion (Grimoire): a bell jar turned over, with the turning arrow
 *  - bellJarMarkup(cx, by, w, h, o): a bell jar in the sheet's idiom (knob, smoked glass, ¬ wax seal in the
 *    top band, wooden base optional), for the w8 pictures.
 *  - purifyHowSvg(size, o): the Purification card's "How it works" picture (160×96, card ink): a fact under
 *    a double jar → the two jars lifted off together, the pure fact shining, the gold ∴.
 *    Groups carry classes (w8lift, w8shine) so assets/w8.css can loop the lift on the card; still otherwise.
 *  - purificationEmblemSvg(size): the coloured emblem for the card head, the door reveal and the Notebook
 *    page: a clear drop distilled out of the double jar, in a gold ring (rubedo light, not a conclusion mark).
 *
 * Deterministic, THEME colours, no ids, gradients, <text> or images; aria-hidden unless a label is given.
 */
import { THEME, blob, circle, f1, glyphPath, sparkle } from './svg';
import { shapeMarkup } from './vessels';
import { SEAL_GOLD, SEAL_GOLD_D, SEAL_GOLD_HI } from './w4Retorts';

export type W8Tool = 'purify' | 'revive' | 'rebis' | 'invert';
export const W8_TOOLS: readonly W8Tool[] = ['purify', 'revive', 'rebis', 'invert'];

/** the Stone's red (rubedo): the Stone mark, the finale stone. Not wax red (assumption): warmer, with gold. */
export const STONE = '#C0392B';
export const STONE_D = '#6E1410';
export const STONE_HI = '#FF8A6B';
/** the clear light of a purified thing */
export const CLEAR = '#F4FBFF';

export const W8_TOOL_PATHS: Record<W8Tool, string> = {
  purify:
    // two jar domes lifted clear (outer, then inner), a gap, the bare gem on its base, two motes
    'M7 22V16Q7 4 24 4Q41 4 41 16V22 M13 26V22Q13 13 24 13Q35 13 35 22V26 ' +
    'M24 30L30 37L24 44L18 37Z M8 44H40 M10 35H10.1 M38 35H38.1',
  revive:
    // the dead head below, a sprig rising from its crown: two leaves and a bud
    'M14 36Q14 27 24 27Q34 27 34 36Q34 40 31 41.5V45H17V41.5Q14 40 14 36Z M20 36.5H20.1 M28 36.5H28.1 ' +
    'M24 27V8 M24 18Q16 18 13 11Q21 10 24 18 M24 13Q31 13 35 6Q27 5 24 13 M24 8V3.5',
  rebis:
    // two heads on one body (crowned left, crescent-capped right), the shared shoulders and robe
    'M17 15A5 5 0 1 0 17.01 15Z M31 15A5 5 0 1 0 31.01 15Z M13 7L14.5 4L17 6.5L19.5 4L21 7 M28 6Q31 2 34 6 ' +
    'M8 44Q8 26 17 22Q24 26 31 22Q40 26 40 44Z M24 26V44',
  invert:
    // a bell jar upright (left), the same jar turned over (right), an arrow over the top between them
    'M5 40V30Q5 22 13 22Q21 22 21 30V40 M3 40H23 M13 22V19 ' +
    'M27 20V30Q27 38 35 38Q43 38 43 30V20 M25 20H45 M35 38V41 ' +
    'M13 14Q24 2 35 12 M30 12.5L35 12L35.5 7',
};

export function w8ToolIconSvg(k: W8Tool, size = 26, color: string = THEME.TXT): string {
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 48 48" aria-hidden="true" focusable="false" style="display:block;flex:none"><path d="${W8_TOOL_PATHS[k] ?? ''}" fill="none" stroke="${color}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

const aria = (label?: string) => (label ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"');

/** the ¬ wax seal as vessels.ts draws it */
export function notSealMarkup(cx: number, cy: number, r: number): string {
  const d = blob(cx, cy, r, r * 0.96, Math.round(r * 7) + 3, 11, 0.07);
  const s = (r * 1.15) / 40;
  return (
    `<path d="${d}" fill="${THEME.WAX}" stroke="${THEME.WAXD}" stroke-width="${f1(Math.max(1, r * 0.08))}"/>` +
    `<path d="${glyphPath('not', cx - 20 * s, cy - 20 * s, s)}" fill="none" stroke="${THEME.WAXINK}" stroke-width="${f1(Math.max(1.4, r * 0.2))}" stroke-linecap="round" stroke-linejoin="round"/>`
  );
}

export interface JarOpts {
  /** outline colour (card ink, or the sheet's #8C7FA8) */
  ink?: string;
  /** smoke opacity inside the glass */
  smoke?: number;
  /** draw the ¬ seal in the top band */
  seal?: boolean;
  /** draw the wooden base */
  base?: boolean;
  sw?: number;
}
/** a bell jar standing on (cx, by): w wide, h tall from the base line to the top of the knob */
export function bellJarMarkup(cx: number, by: number, w: number, h: number, o: JarOpts = {}): string {
  const ink = o.ink ?? '#8C7FA8';
  const sw = o.sw ?? Math.max(1, w * 0.035);
  const knob = Math.max(3, w * 0.12);
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const top = by - h + knob;
  const sh = top + Math.min(h * 0.35, w * 0.32);
  const d = `M${f1(x0)} ${f1(by)}V${f1(sh)}Q${f1(x0)} ${f1(top)} ${f1(cx)} ${f1(top)}Q${f1(x1)} ${f1(top)} ${f1(x1)} ${f1(sh)}V${f1(by)}`;
  let out = `<path d="${d}Z" fill="#07060C" fill-opacity="${o.smoke ?? 0.3}"/>`;
  out += `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${f1(sw)}" stroke-linejoin="round" stroke-linecap="round"/>`;
  out += `<path d="M${f1(x0 + w * 0.1)} ${f1(by - h * 0.12)}V${f1(sh + h * 0.04)}" stroke="#FFFFFF" stroke-width="${f1(sw * 0.8)}" opacity=".28" stroke-linecap="round"/>`;
  out += `<rect x="${f1(cx - knob / 2)}" y="${f1(top - knob)}" width="${f1(knob)}" height="${f1(knob)}" rx="${f1(knob * 0.3)}" fill="#3A3346" stroke="${ink}" stroke-width="${f1(sw * 0.8)}"/>`;
  if (o.seal !== false) {
    const r = Math.max(3, Math.min(w * 0.13, h * 0.12));
    out += notSealMarkup(x0 + r + w * 0.08, sh - r * 0.1, r);
  }
  if (o.base) out += `<rect x="${f1(x0 - w * 0.06)}" y="${f1(by)}" width="${f1(w * 1.12)}" height="${f1(Math.max(2.5, w * 0.07))}" rx="1.2" fill="#4A3A2A" stroke="#2A1F17" stroke-width="${f1(sw * 0.6)}"/>`;
  return out;
}

const goldDots = (x: number, y: number, r = 2.6) =>
  [[0, -5], [-5, 4], [5, 4]].map(([a, b]) => `<circle cx="${f1(x + a!)}" cy="${f1(y + b!)}" r="${r}" fill="${SEAL_GOLD}" stroke="${SEAL_GOLD_D}" stroke-width="1"/>`).join('');

/**
 * The "How it works" picture (viewBox 0 0 160 96). Left: △ under a double jar on its base (have ¬¬△).
 * Right: the same two jars, lifted off together and hovering, the bare △ shining (make △), gold ∴ beside it.
 * The lifted pair is <g class="w8lift">, the shine <g class="w8shine"> (CSS may loop them; still by default).
 */
export function purifyHowSvg(size = 160, opts: { ink?: string; label?: string } = {}): string {
  const ink = opts.ink ?? THEME.INK_GLASS;
  let out = '';
  // ---- left: have ¬¬△
  const L = 38;
  out += bellJarMarkup(L, 84, 50, 66, { ink, smoke: 0.12, base: true, sw: 1.8 });
  out += bellJarMarkup(L, 84, 34, 44, { ink, smoke: 0.12, sw: 1.6 });
  out += shapeMarkup('tri', L - 10, 62, 20, 20, THEME.INKC);
  // ---- the arrow
  out += `<path d="M70 58H88M82 52L88 58L82 64" fill="none" stroke="${SEAL_GOLD}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  // ---- right: the pure fact, the jars lifted together
  const R = 122;
  out += `<g class="w8shine">`;
  out += circle(R, 72, 17, SEAL_GOLD_HI, ' opacity=".35"');
  out += circle(R, 72, 11, '#FFFFFF', ' opacity=".5"');
  for (let k = 0; k < 8; k++) {
    const a = (Math.PI * 2 * k) / 8 + Math.PI / 8;
    out += `<path d="M${f1(R + 14 * Math.cos(a))} ${f1(72 + 14 * Math.sin(a))}L${f1(R + 21 * Math.cos(a))} ${f1(72 + 21 * Math.sin(a))}" stroke="${SEAL_GOLD}" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>`;
  }
  out += `</g>`;
  out += `<rect x="${R - 28}" y="84" width="56" height="3.5" rx="1.2" fill="#4A3A2A" stroke="#2A1F17" stroke-width="1"/>`;
  out += shapeMarkup('tri', R - 10, 62, 20, 20, THEME.INKC);
  out += `<g class="w8lift">`;
  out += `<g opacity=".72">${bellJarMarkup(R, 46, 50, 44, { ink, smoke: 0.06, sw: 1.8 })}${bellJarMarkup(R, 46, 34, 30, { ink, smoke: 0.06, sw: 1.6 })}</g>`;
  // lift marks: short paired arrows rising at both sides
  for (const x of [R - 31, R + 31]) out += `<path d="M${x} 40V26M${x - 3.5} 29.5L${x} 26L${x + 3.5} 29.5" fill="none" stroke="${SEAL_GOLD}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
  out += `</g>`;
  out += goldDots(R + 30, 74, 2.4);
  return `<svg width="${f1(size)}" height="${f1((size * 96) / 160)}" viewBox="0 0 160 96" ${aria(opts.label)} focusable="false" class="w8how" style="display:block;overflow:visible">${out}</svg>`;
}

/**
 * The Purification emblem (100 grid, for dark ground): a gold ring; inside, the two jars lifting away and,
 * on the base, a clear drop of light (the pure thing) with a small sparkle. At < 40 px the jars become two arcs.
 */
export function purificationEmblemSvg(size = 64, opts: { label?: string } = {}): string {
  const lod = size < 40;
  let out = circle(50, 50, 46, '#1A1622', ` stroke="${SEAL_GOLD}" stroke-width="${lod ? 5 : 3}"`);
  if (!lod) out += circle(50, 50, 41, 'none', ` stroke="${SEAL_GOLD_D}" stroke-width="1.2"`);
  // the clear light below
  out += circle(50, 66, 21, SEAL_GOLD, ' opacity=".22"');
  out += circle(50, 66, 14, SEAL_GOLD_HI, ' opacity=".45"');
  if (!lod)
    for (let k = 0; k < 8; k++) {
      const a = Math.PI + (k * Math.PI) / 7;
      out += `<path d="M${f1(50 + 17 * Math.cos(a))} ${f1(66 + 17 * Math.sin(a))}L${f1(50 + 24 * Math.cos(a))} ${f1(66 + 24 * Math.sin(a))}" stroke="${SEAL_GOLD_HI}" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>`;
    }
  // a clear drop (tear shape), glassy
  out += `<path d="M50 50Q41 62 41 68A9 9 0 0 0 59 68Q59 62 50 50Z" fill="${CLEAR}" fill-opacity=".9" stroke="#9FC4E0" stroke-width="2"/>`;
  out += `<path d="M45.5 66Q45.5 62 48 59" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/>`;
  out += `<path d="M30 80H70" stroke="#6B5440" stroke-width="${lod ? 5 : 4}" stroke-linecap="round"/>`;
  if (lod) {
    out += `<path d="M24 40Q24 14 50 14Q76 14 76 40M33 44Q33 26 50 26Q67 26 67 44" fill="none" stroke="#B9AED0" stroke-width="5" stroke-linecap="round"/>`;
  } else {
    out += `<g opacity=".85">${bellJarMarkup(50, 42, 52, 34, { smoke: 0.2, seal: false, sw: 2 })}${bellJarMarkup(50, 44, 34, 24, { smoke: 0.2, seal: false, sw: 2 })}</g>`;
    out += `<path d="M20 40V30M17 33L20 30L23 33M80 40V30M77 33L80 30L83 33" fill="none" stroke="${SEAL_GOLD}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
    out += sparkle(62, 54, 4.5, '#FFFFFF', 0.95);
  }
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 100 100" ${aria(opts.label)} focusable="false" style="display:block;overflow:visible">${out}</svg>`;
}
