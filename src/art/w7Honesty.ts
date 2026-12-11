/**
 * Opus 7: the honesty fact, "the Lion speaks truly", drawn as a fact like the stone facts.
 *
 * A stone fact is the stone with its tag tied on (materials.fact). The honesty fact is the same build:
 * the mask's gilded emblem roundel (w7Masks.maskTokenMarkup) in place of the stone, the same pale cord,
 * and a gold **speech tag** (a little speech bubble with two lines of words) in place of the property tag.
 * It reads "the Lion · speaks", and the positive fact means "speaks truly".
 *
 * "The Lion speaks falsely" is NOT a separate picture: it is ¬(the Lion speaks truly), so vessels.ts puts
 * this same fact under the smoked bell jar, exactly as every other negation. The leaf keeps the stone facts'
 * box (1.2u × u), so it sits in flasks, dumbbells, alembics and twin alembics at every unit size with no
 * layout change.
 *
 * Wiring (one hook in vessels.ts `leaf()`, before `factParts`):
 *     const hp = honestyParts(f); if (hp) return honestyLeaf(hp.mask, st.unit);
 * and one in world.ts `readingOf` for the sentence: honestyReading(mask, negated).
 *
 * Also here: honestyFactSvg(mask, size, { negated }) for chips, the Roll and the ruling card, with its own
 * copy of the vessels.ts bell jar (same geometry) so it can stand alone.
 */
import { THEME, blob, circle, f1, glyphPath } from './svg';
import { type MaskKind, MASK_NAME, isMask, maskTokenMarkup } from './w7Masks';

/** the honesty atom: hon.<session>.<mask>, e.g. hon.s4.lion */
export interface HonestyParts {
  session: string;
  mask: MaskKind;
}
/** parse the curriculum key "hon.s4.lion" (null if it is not an honesty atom) */
export function parseHonKey(k: string): HonestyParts | null {
  const m = /^hon\.(s\d+)\.([a-z]+)$/.exec(k);
  if (!m || !isMask(m[2]!)) return null;
  return { session: m[1]!, mask: m[2] as MaskKind };
}
/** recognise the honesty atom in a Formula-shaped object: { kind: 'atom', pred: 'hon', args: [session, mask] } */
export function honestyParts(f: { kind: string; pred?: string; args?: readonly string[] }): HonestyParts | null {
  if (f.kind !== 'atom' || f.pred !== 'hon' || !f.args || f.args.length !== 2) return null;
  const [session, mask] = f.args as [string, string];
  return isMask(mask) ? { session, mask } : null;
}
/** "the Lion speaks truly" / "the Lion speaks falsely" (sentence case with cap = true) */
export function honestyReading(mask: MaskKind, negated = false, cap = false): string {
  const s = `${MASK_NAME[mask]} speaks ${negated ? 'falsely' : 'truly'}`;
  return cap ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

const INK = '#2A1F17';
const CORD = '#D9CBA8';

/** the gold speech tag, centred at (cx, cy), size s; returns markup and the cord's eye */
export function speechTagMarkup(cx: number, cy: number, s: number): [string, [number, number]] {
  const w = s * 1.02;
  const h = s * 0.74;
  const x = cx - w / 2;
  const y = cy - h / 2 - s * 0.06;
  const r = h * 0.34;
  const sw = Math.max(0.8, s * 0.06);
  // a rounded bubble with its tail at the lower left (towards the speaker)
  const d =
    `M${f1(x + r)} ${f1(y)}H${f1(x + w - r)}Q${f1(x + w)} ${f1(y)} ${f1(x + w)} ${f1(y + r)}V${f1(y + h - r)}Q${f1(x + w)} ${f1(y + h)} ${f1(x + w - r)} ${f1(y + h)}` +
    `H${f1(x + w * 0.42)}L${f1(x + w * 0.16)} ${f1(y + h + s * 0.26)}L${f1(x + w * 0.24)} ${f1(y + h)}H${f1(x + r)}Q${f1(x)} ${f1(y + h)} ${f1(x)} ${f1(y + h - r)}V${f1(y + r)}Q${f1(x)} ${f1(y)} ${f1(x + r)} ${f1(y)}Z`;
  let out = `<path d="${d}" fill="${THEME.GOLD}" stroke="${INK}" stroke-width="${f1(sw)}" stroke-linejoin="round"/>`;
  // two lines of words
  const lw = Math.max(0.9, s * 0.085);
  out += `<path d="M${f1(x + w * 0.22)} ${f1(y + h * 0.38)}H${f1(x + w * 0.78)}M${f1(x + w * 0.22)} ${f1(y + h * 0.66)}H${f1(x + w * 0.6)}" stroke="#6B4A1A" stroke-width="${f1(lw)}" stroke-linecap="round"/>`;
  const eye: [number, number] = [x + w * 0.12, y + h * 0.22];
  out += circle(eye[0], eye[1], Math.max(0.8, s * 0.06), THEME.BG, ` stroke="${INK}" stroke-width="${f1(sw * 0.8)}"`);
  return [out, eye];
}

/** the honesty fact in a w × h box (aspect 1.2, as materials.fact) */
export function honestyFactMarkup(mask: MaskKind, x: number, y: number, w: number, h: number): string {
  const g = h * 0.84;
  const gx = x + w * 0.02;
  const gy = y + h - g;
  let out = maskTokenMarkup(mask, gx + g / 2, gy + g / 2, g / 2);
  const ts = h * 0.46;
  const [t, eye] = speechTagMarkup(x + w - ts * 0.5, y + ts * 0.52, ts);
  const ax = gx + g * 0.8;
  const ay = gy + g * 0.16;
  out += `<path d="M${f1(ax)} ${f1(ay)}Q${f1((ax + eye[0]) / 2)} ${f1(Math.min(ay, eye[1]) - h * 0.03)} ${f1(eye[0])} ${f1(eye[1])}" fill="none" stroke="${CORD}" stroke-width="${f1(Math.max(1, h * 0.018))}"/>`;
  out += circle(ax, ay, Math.max(1.5, h * 0.022), CORD);
  return `<g data-leaf="honesty" data-mask="${mask}">${out}${t}</g>`;
}

/** a vessels.ts-compatible leaf box: { w, h, draw(x, y) } at the given unit */
export function honestyLeaf(mask: MaskKind, unit: number): { w: number; h: number; draw: (x: number, y: number) => string } {
  return { w: unit * 1.2, h: unit, draw: (x, y) => honestyFactMarkup(mask, x, y, unit * 1.2, unit) };
}

/** the smoked bell jar, geometry as vessels.ts 'not' (u = unit), around a box of a.w × a.h */
function jarAround(aw: number, ah: number, u: number, inner: (x: number, y: number) => string, glassCol: string): { w: number; h: number; markup: string } {
  const pad = u * 0.28;
  const sw = Math.max(1.3, u * 0.05);
  const side = pad + u * 0.08;
  const knob = u * 0.3;
  const sealR = Math.min(u * 1.1, Math.max(u * 0.42, 0.16 * Math.min(aw, ah)));
  const band = sealR * 2 + pad * 0.6;
  const base = u * 0.22;
  const w = aw + 2 * side + 2 * sw;
  const h = knob + band + ah + pad * 0.6 + base;
  const jx0 = sw;
  const jx1 = w - sw;
  const jtop = knob;
  const jbot = h - base;
  const sh = jtop + Math.min(band * 0.8, (jx1 - jx0) * 0.3);
  const d = `M${f1(jx0)} ${f1(jbot)}V${f1(sh)}Q${f1(jx0)} ${f1(jtop)} ${f1(w / 2)} ${f1(jtop)}Q${f1(jx1)} ${f1(jtop)} ${f1(jx1)} ${f1(sh)}V${f1(jbot)}Z`;
  let out = `<path d="${d}" fill="#07060C" fill-opacity=".38"/>`;
  out += inner((w - aw) / 2, jbot - pad * 0.6 - ah);
  out += `<path d="${d}" fill="none" stroke="${glassCol}" stroke-width="${f1(sw * 1.3)}" stroke-linejoin="round"/>`;
  out += `<path d="M${f1(jx0 + side * 0.4)} ${f1(jbot - pad)}V${f1(sh + pad * 0.3)}" stroke="#FFFFFF" stroke-width="${f1(Math.max(1, u * 0.05))}" opacity=".25" stroke-linecap="round"/>`;
  out += `<rect x="${f1(w / 2 - knob * 0.5)}" y="${f1(sw)}" width="${f1(knob)}" height="${f1(knob)}" rx="${f1(knob * 0.3)}" fill="#3A3346" stroke="${glassCol}" stroke-width="${f1(sw)}"/>`;
  out += `<rect x="0" y="${f1(jbot)}" width="${f1(w)}" height="${f1(base)}" rx="${f1(base * 0.3)}" fill="#4A3A2A" stroke="#2A1F17" stroke-width="${f1(sw * 0.7)}"/>`;
  // the red ¬ wax seal in the top band
  const cx = jx0 + side + sealR;
  const cy = jtop + band * 0.55;
  const r = sealR;
  const s = (r * 1.15) / 40;
  out += `<path d="${blob(cx, cy, r, r * 0.96, Math.round(r * 7) + 3, 11, 0.07)}" fill="${THEME.WAX}" stroke="${THEME.WAXD}" stroke-width="${f1(Math.max(1, r * 0.08))}"/>`;
  out += circle(cx, cy, r * 0.78, 'none', ` stroke="${THEME.WAXD}" stroke-width="${f1(Math.max(0.8, r * 0.05))}" opacity=".7"`);
  out += `<path d="${glyphPath('not', cx - 20 * s, cy - 20 * s, s)}" fill="none" stroke="${THEME.WAXINK}" stroke-width="${f1(Math.max(1.6, r * 0.2))}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return { w, h, markup: out };
}

/**
 * the honesty fact on its own: `size` is the fact's unit (its height). With `negated`, the fact sits
 * under the smoked bell jar ("speaks falsely"), sized as vessels.ts would draw it on the sheet.
 */
export function honestyFactSvg(mask: MaskKind, size: number, o: { negated?: boolean; card?: boolean; label?: string } = {}): string {
  const m: MaskKind = isMask(mask) ? mask : 'lion';
  const u = size;
  const fw = u * 1.2;
  const a = o.label ? `role="img" aria-label="${o.label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"';
  if (!o.negated) {
    const W = Math.ceil(fw);
    const H = Math.ceil(u);
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" ${a} focusable="false" style="display:block;overflow:visible">${honestyFactMarkup(m, 0, 0, fw, u)}</svg>`;
  }
  const glassCol = o.card ? THEME.INK_GLASS : '#8C7FA8';
  const j = jarAround(fw, u, u, (x, y) => honestyFactMarkup(m, x, y, fw, u), glassCol);
  const W = Math.ceil(j.w);
  const H = Math.ceil(j.h);
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" ${a} focusable="false" style="display:block;overflow:visible">${j.markup}</svg>`;
}
