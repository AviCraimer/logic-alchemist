/**
 * DESIGN (not wired): identity and Leibniz's Law, a proposed visual language (design/identity/IDENTITY-DESIGN.md).
 *
 *  - "=" is the SPECULUM: a small standing silver mirror in a bronze frame between the two terms. What stands on the
 *    left is mirrored on the right: two names, one stone. "≠" stays negation's bell jar over the mirror (one meaning
 *    for ¬ everywhere); a cracked mirror is offered only as a compact alternative.
 *  - A second NAME for a stone is a NAME MEDALLION: a struck brass coin with its own emblem (Lapis solaris → Bologna
 *    stone, Fool's gold → Pyrite, Mercury's stone → Quicksilver). The medallion never shows the stone it names, so
 *    the identity has to be learned from a book and carried by Transmutation, not read off the picture.
 *  - Speculum (=I): the stone looks into the mirror and meets itself (t = t).
 *  - Transmutation (=E, Leibniz's Law): from t = u and φ(t), the chosen places pass through the mirror's plane and
 *    come out as u; the property tags keep their cords.
 *
 *  - mirrorMarkup(x, y, size, state): rest · lit (hover) · cracked (the ≠ alternative).
 *  - medallionMarkup(alias, x, y, size), termMarkup(term, x, y, size), identityMarkup(a, b, x, y, h, o).
 *  - speculumFrameMarkup(k, term, …) / SPECULUM_FRAMES; transmuteFrameMarkup(k, from, to, …) / TRANSMUTE_FRAMES.
 *  - ALIASES, IDENTITY_COPY.
 * Deterministic SVG strings; no ids, gradients, <text> or images.
 */
import { f1 } from './svg';
import { species } from './materials';
import { type BottleKind, type BottleShape, bottleMarkup, hiddenStoneMarkup, pearlStoneMarkup } from './qTincture';

export type AliasKey = 'sol' | 'fool' | 'merc';
export const ALIASES: Record<AliasKey, { name: string; of: string; ofName: string; metal: string; metalD: string; metalHi: string }> = {
  sol: { name: 'Lapis solaris', of: 'bol', ofName: 'Bologna stone', metal: '#D9B45E', metalD: '#8A6A2A', metalHi: '#F6E3A6' },
  fool: { name: 'Fool’s gold', of: 'pyr', ofName: 'Pyrite', metal: '#C9A04A', metalD: '#6E5020', metalHi: '#EED9A0' },
  merc: { name: 'Mercury’s stone', of: 'mer', ofName: 'Quicksilver', metal: '#C3CDD8', metalD: '#5E6E7C', metalHi: '#F2F6FA' },
};

export type Term = { stone: string } | { alias: AliasKey } | { bottle: BottleShape; kind: BottleKind } | { pearl: BottleShape } | { hidden: number };

export const IDENTITY_COPY = {
  /** PROVISIONAL: may clash with Opus 6's title "Speculum Lunae" */
  speculum: { name: 'Speculum', tag: '=I', how: 'The mirror: every stone is itself. Hold any stone to the glass and write that it is the same as itself.', logic: 'In logic: =-introduction (reflexivity).' },
  transmute: { name: 'Transmutation', tag: '=E', how: 'Two names, one stone. If they are the same stone, what is true under one name is true under the other: choose the places to change.', logic: 'In logic: =-elimination (Leibniz’s Law).' },
  sayEq: '{a} is the same stone as {b}',
  sayNeq: '{a} is not the same stone as {b}',
  pick: 'Choose the places to transmute',
} as const;

const SILVER = { glass: '#CFD8E2', glassD: '#8E9CAC', hi: '#FFFFFF', frame: '#B08A55', frameD: '#5E4629', frameHi: '#E3C48E' } as const;

/** a small standing oval mirror on a foot, about size × size */
export function mirrorMarkup(x: number, y: number, size: number, state: 'rest' | 'lit' | 'cracked' = 'rest'): string {
  const s = size / 40;
  const T = (px: number, py: number) => `${f1(x + px * s)} ${f1(y + py * s)}`;
  const sw = (k: number) => f1(Math.max(0.6, k * s));
  let m = '';
  if (state === 'lit') m += `<ellipse cx="${f1(x + 20 * s)}" cy="${f1(y + 16 * s)}" rx="${f1(14 * s)}" ry="${f1(18 * s)}" fill="none" stroke="#F4F6FB" stroke-width="${sw(2.6)}"/><ellipse cx="${f1(x + 20 * s)}" cy="${f1(y + 16 * s)}" rx="${f1(12 * s)}" ry="${f1(16 * s)}" fill="none" stroke="#1A1622" stroke-width="${sw(1.4)}"/>`;
  // foot and stem
  m += `<path d="M${T(13, 38)}Q${T(20, 34)} ${T(27, 38)}Z" fill="${SILVER.frame}" stroke="${SILVER.frameD}" stroke-width="${sw(1)}"/>`;
  m += `<path d="M${T(20, 29)}V${f1(y + 35 * s)}" stroke="${SILVER.frameD}" stroke-width="${sw(2.4)}" stroke-linecap="round"/><path d="M${T(20, 29)}V${f1(y + 35 * s)}" stroke="${SILVER.frame}" stroke-width="${sw(1.4)}" stroke-linecap="round"/>`;
  // frame and glass
  m += `<ellipse cx="${f1(x + 20 * s)}" cy="${f1(y + 16 * s)}" rx="${f1(10 * s)}" ry="${f1(14 * s)}" fill="${SILVER.frame}" stroke="${SILVER.frameD}" stroke-width="${sw(1.2)}"/>`;
  m += `<ellipse cx="${f1(x + 20 * s)}" cy="${f1(y + 16 * s)}" rx="${f1(7.6 * s)}" ry="${f1(11.4 * s)}" fill="${SILVER.glass}" stroke="${SILVER.glassD}" stroke-width="${sw(0.8)}"/>`;
  m += `<path d="M${T(16, 10)}Q${T(15, 16)} ${T(17, 22)}" fill="none" stroke="${SILVER.hi}" stroke-width="${sw(1.8)}" stroke-linecap="round" opacity=".85"/><path d="M${T(23, 8.5)}L${T(24.5, 11)}" stroke="${SILVER.hi}" stroke-width="${sw(1.2)}" stroke-linecap="round" opacity=".7"/>`;
  m += `<circle cx="${f1(x + 20 * s)}" cy="${f1(y + 1.6 * s)}" r="${f1(1.8 * s)}" fill="${SILVER.frameHi}" stroke="${SILVER.frameD}" stroke-width="${sw(0.6)}"/>`;
  if (state === 'cracked') m += `<path d="M${T(17, 6)}L${T(21, 13)}L${T(18, 17)}L${T(23, 24)}M${T(21, 13)}L${T(25, 12)}" fill="none" stroke="#4A5664" stroke-width="${sw(1.1)}" stroke-linejoin="round"/>`;
  return m;
}

/** a struck brass (or silver) coin with the alias's own emblem; it never shows the stone it names */
export function medallionMarkup(alias: AliasKey, x: number, y: number, size: number): string {
  const a = ALIASES[alias];
  const s = size / 40;
  const cx = x + 20 * s;
  const cy = y + 21 * s;
  const T = (px: number, py: number) => `${f1(x + px * s)} ${f1(y + py * s)}`;
  const sw = (k: number) => f1(Math.max(0.6, k * s));
  let m = `<ellipse cx="${f1(cx)}" cy="${f1(y + 38 * s)}" rx="${f1(13 * s)}" ry="${f1(2 * s)}" fill="#000000" opacity=".35"/>`;
  m += `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(16 * s)}" fill="${a.metalD}"/>`;
  m += `<circle cx="${f1(cx)}" cy="${f1(cy - 0.8 * s)}" r="${f1(15.4 * s)}" fill="${a.metal}" stroke="${a.metalD}" stroke-width="${sw(1)}"/>`;
  // beaded rim
  for (let i = 0; i < 20; i++) {
    const t = (i / 20) * Math.PI * 2;
    m += `<circle cx="${f1(cx + Math.cos(t) * 13 * s)}" cy="${f1(cy - 0.8 * s + Math.sin(t) * 13 * s)}" r="${f1(0.8 * s)}" fill="${a.metalHi}" opacity=".8"/>`;
  }
  const ink = a.metalD;
  if (alias === 'sol') {
    // a rayed sun over a small stone: the stone that drinks the sun's light
    for (let i = 0; i < 8; i++) {
      const t = (i / 8) * Math.PI * 2;
      m += `<path d="M${f1(cx + Math.cos(t) * 5.6 * s)} ${f1(cy - 3 * s + Math.sin(t) * 5.6 * s)}L${f1(cx + Math.cos(t) * 9 * s)} ${f1(cy - 3 * s + Math.sin(t) * 9 * s)}" stroke="${ink}" stroke-width="${sw(1.4)}" stroke-linecap="round"/>`;
    }
    m += `<circle cx="${f1(cx)}" cy="${f1(cy - 3 * s)}" r="${f1(4 * s)}" fill="${a.metalHi}" stroke="${ink}" stroke-width="${sw(1.2)}"/>`;
    m += `<path d="M${T(14, 30)}L${T(17, 26)}H${T(23, 26).split(' ')[0]}L${T(26, 30)}Z" fill="${ink}" opacity=".85"/>`;
  } else if (alias === 'fool') {
    // a jester's cap with three bells: gold that fools the eye
    m += `<path d="M${T(11, 27)}Q${T(12, 16)} ${T(15, 12)}Q${T(17, 19)} ${T(20, 20)}Q${T(22, 10)} ${T(20, 8)}Q${T(25, 12)} ${T(24, 20)}Q${T(27, 18)} ${T(29, 13)}Q${T(29, 20)} ${T(29, 27)}Z" fill="${a.metalHi}" stroke="${ink}" stroke-width="${sw(1.2)}" stroke-linejoin="round"/>`;
    m += `<path d="M${T(11, 27)}H${T(29, 27).split(' ')[0]}" stroke="${ink}" stroke-width="${sw(2)}" stroke-linecap="round"/>`;
    for (const [bx, by] of [[15, 11.5], [20, 7.5], [29, 12.5]] as const) m += `<circle cx="${f1(x + bx * s)}" cy="${f1(y + by * s)}" r="${f1(1.6 * s)}" fill="${ink}"/>`;
  } else {
    // a winged droplet: Mercury's quick metal
    m += `<path d="M${T(20, 9)}C${T(24, 15)} ${T(26, 19)} ${T(26, 22)}A${f1(6 * s)} ${f1(6 * s)} 0 0 1 ${T(14, 22)}C${T(14, 19)} ${T(16, 15)} ${T(20, 9)}Z" fill="${a.metalHi}" stroke="${ink}" stroke-width="${sw(1.2)}"/>`;
    m += `<path d="M${T(13, 19)}Q${T(8, 16)} ${T(7, 12)}Q${T(10, 15)} ${T(13, 16)}M${T(27, 19)}Q${T(32, 16)} ${T(33, 12)}Q${T(30, 15)} ${T(27, 16)}" fill="${a.metalHi}" stroke="${ink}" stroke-width="${sw(1)}" stroke-linejoin="round"/>`;
  }
  m += `<path d="M${T(9, 15)}A${f1(12 * s)} ${f1(12 * s)} 0 0 1 ${T(16, 8)}" fill="none" stroke="#FFFFFF" stroke-width="${sw(1.4)}" opacity=".55" stroke-linecap="round"/>`;
  return m;
}

/** any term in a size × size box */
export function termMarkup(t: Term, x: number, y: number, size: number): string {
  if ('stone' in t) return species(t.stone, x, y, size, size);
  if ('alias' in t) return medallionMarkup(t.alias, x, y, size);
  if ('bottle' in t) return bottleMarkup(t.bottle, t.kind, x, y, size, size).markup;
  if ('pearl' in t) return pearlStoneMarkup(t.pearl, x, y, size);
  return hiddenStoneMarkup(t.hidden, x, y, size);
}

/** the identity atom a = b: term · mirror · term, h high (width = 2.9 h); `not` puts the mirror under the crack */
export function identityMarkup(a: Term, b: Term, x: number, y: number, h: number, o: { lit?: boolean; cracked?: boolean } = {}): string {
  const g = h * 0.86;
  return termMarkup(a, x, y + h - g, g) + mirrorMarkup(x + g + h * 0.05, y, h, o.cracked ? 'cracked' : o.lit ? 'lit' : 'rest') + termMarkup(b, x + g + h * 1.1, y + h - g, g);
}
export const identityWidth = (h: number) => h * 0.86 * 2 + h * 1.1;
export function identitySvg(a: Term, b: Term, h = 34, o: { lit?: boolean; cracked?: boolean; label?: string } = {}): string {
  const w = identityWidth(h);
  const lab = o.label ? `role="img" aria-label="${o.label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"';
  return `<svg width="${f1(w)}" height="${f1(h)}" viewBox="0 0 ${f1(w)} ${f1(h)}" ${lab} focusable="false" style="display:block;overflow:visible">${identityMarkup(a, b, 0, 0, h, o)}</svg>`;
}

// ---------------------------------------------------------------- storyboards (100 × 100 frames)
export const SPECULUM_FRAMES = [
  { t: 0, cap: 'tap Speculum, then any stone' },
  { t: 0.2, cap: 'the mirror rises beside it' },
  { t: 0.45, cap: 'its reflection forms in the glass' },
  { t: 0.7, cap: 'the reflection steps out: the same stone' },
  { t: 0.9, cap: 'the step: Citrine is the same stone as Citrine' },
] as const;

export function speculumFrameMarkup(k: number, t: Term, x: number, y: number, size: number): string {
  const s = size / 100;
  const g = 34 * s;
  const left = termMarkup(t, x + 6 * s, y + 52 * s, g);
  const mir = (op: number, dy = 0) => `<g opacity="${op}">${mirrorMarkup(x + 34 * s, y + (38 + dy) * s, 32 * s)}</g>`;
  switch (Math.max(0, Math.min(4, Math.round(k)))) {
    case 0: return termMarkup(t, x + 30 * s, y + 36 * s, 40 * s);
    case 1: return left + mir(0.8, 14);
    case 2: return left + mir(1) + `<g opacity=".55">${termMarkup(t, x + 43 * s, y + 46 * s, 14 * s)}</g>`;
    case 3: return left + mir(1) + `<g opacity=".8">${termMarkup(t, x + 62 * s, y + 54 * s, g * 0.9)}</g>`;
    default: return identityMarkup(t, t, x + 4 * s, y + 40 * s, 32 * s);
  }
}

export const TRANSMUTE_FRAMES = [
  { t: 0, cap: 'have: Fool’s gold is Pyrite, and Fool’s gold is lustrous' },
  { t: 0.2, cap: 'tap Transmutation: the mirror stands up in each chosen place' },
  { t: 0.45, cap: 'the name passes through the glass' },
  { t: 0.7, cap: 'it comes out as the other name; the tag keeps its cord' },
  { t: 0.9, cap: 'the step: Pyrite is lustrous' },
] as const;

/** a term with a tag-like dot on a cord (a stand-in for the fact's property tag in the storyboard) */
function withTag(t: Term, x: number, y: number, g: number, s: number): string {
  return termMarkup(t, x, y, g) + `<path d="M${f1(x + g * 0.8)} ${f1(y + g * 0.2)}Q${f1(x + g * 1.05)} ${f1(y - g * 0.15)} ${f1(x + g * 1.3)} ${f1(y - g * 0.05)}" fill="none" stroke="#C9B48A" stroke-width="${f1(Math.max(0.8, 1.2 * s))}"/>` +
    `<path d="M${f1(x + g * 1.3)} ${f1(y - g * 0.3)}l${f1(g * 0.22)} ${f1(g * 0.22)}l${f1(-g * 0.22)} ${f1(g * 0.22)}l${f1(-g * 0.22)} ${f1(-g * 0.22)}Z" fill="#EADFFF" stroke="#55298F" stroke-width="${f1(Math.max(0.8, 1.2 * s))}"/>`;
}

export function transmuteFrameMarkup(k: number, from: Term, to: Term, x: number, y: number, size: number): string {
  const s = size / 100;
  const g = 36 * s;
  const px = x + 18 * s;
  const py = y + 46 * s;
  const plane = (op: number) => `<rect x="${f1(x + 46 * s)}" y="${f1(y + 30 * s)}" width="${f1(4 * s)}" height="${f1(58 * s)}" rx="${f1(2 * s)}" fill="#E6EEF6" opacity="${op}"/>`;
  switch (Math.max(0, Math.min(4, Math.round(k)))) {
    case 0: return withTag(from, px, py, g, s);
    case 1: return withTag(from, px, py, g, s) + `<g opacity=".9">${mirrorMarkup(x + 60 * s, y + 40 * s, 36 * s, 'lit')}</g>`;
    case 2: return `<g opacity=".55">${termMarkup(from, px + 14 * s, py, g)}</g>` + plane(0.9) + `<g opacity=".55">${termMarkup(to, px + 26 * s, py, g)}</g>`;
    case 3: return plane(0.35) + withTag(to, px + 4 * s, py, g, s);
    default: return withTag(to, px, py, g, s);
  }
}

export const frameSvg = (inner: string, size = 100) => `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 ${f1(size)} ${f1(size)}" aria-hidden="true" focusable="false" style="display:block;overflow:visible">${inner}</svg>`;
