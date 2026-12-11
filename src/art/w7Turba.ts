/**
 * Opus 7: the Assembly's furniture: speech-card actions, the ruling, the Turba emblem, the Roll of the
 * Assembly, and the session data the screens need (titles, masks, speech, rulings).
 *
 *  - oathIconSvg / OATH_ICON_PATH          raised hand: "Take the oath" (adds the solid testimony line)
 *  - wetInkIconSvg (w7Ink)                 quill and drop: "Copy the words" (adds a wet-ink line)
 *  - rulingIconSvg / RULING_ICON_PATH      a decree with a pendant seal: the "ruling" justification
 *  - assemblySealSvg(size)                 the Assembly's green wax seal (the ruling card's seal)
 *  - assemblyEmblemSvg(size, masks?)       the round table seen from above: masks around a stone
 *                                          (Opus 7 title card, level-select node, session intro)
 *  - rollSlotSvg(mask, state, size)        one slot on the Roll: unknown / truly / falsely
 *  - SESSIONS, sessionOf(id), ROMAN        per-level data for the screens
 *
 * Colour language: rulings are givens, so neutral; the Assembly's wax is green (never red = assumption,
 * never gold = conclusion). Honest = the gold speech tag; Forger = the smoked bell jar.
 */
import { THEME, blob, circle, f1 } from './svg';
import { type HonestyState, type MaskKind, MASKS, maskTokenMarkup } from './w7Masks';
import { honestyFactSvg, speechTagMarkup } from './w7Honesty';

export const ASSEMBLY_WAX = '#2F5B4A';
export const ASSEMBLY_WAX_D = '#173327';
export const ASSEMBLY_INK = '#D7E8C8';

const icon = (d: string, size: number, color: string) =>
  `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 48 48" aria-hidden="true" focusable="false" style="display:block;flex:none"><path d="${d}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/** a raised open hand (48 grid, InstrIcon stroke style) */
export const OATH_ICON_PATH =
  'M16 26V12Q16 9 18.5 9Q21 9 21 12V24M21 22V8Q21 5 23.5 5Q26 5 26 8V22M26 22V9Q26 6 28.5 6Q31 6 31 9V24M31 24V13Q31 10 33.5 10Q36 10 36 13V30Q36 42 26 43Q18 43 15 36L10 27Q8.5 24 11 23Q13.5 22 16 26';
export function oathIconSvg(size = 22, color: string = THEME.GOLD): string {
  return icon(OATH_ICON_PATH, size, color);
}
/** a decree: a scroll with a seal hanging on a cord */
export const RULING_ICON_PATH = 'M10 8H34Q38 8 38 12V30H14V12Q14 8 10 8Q6 8 6 12V14H14M18 15H33M18 20H33M18 25H28M24 30V36M24 36A5.5 5.5 0 1 0 24.01 36Z';
export function rulingIconSvg(size = 22, color: string = THEME.MUTED): string {
  return icon(RULING_ICON_PATH, size, color);
}

/** the Assembly's green wax seal: eight small masks' marks around a stone */
export function assemblySealSvg(size = 64): string {
  let out = `<path d="${blob(50, 50, 44, 42, 77, 16, 0.07)}" fill="${ASSEMBLY_WAX}" stroke="${ASSEMBLY_WAX_D}" stroke-width="3"/>`;
  out += circle(50, 50, 33, 'none', ` stroke="${ASSEMBLY_WAX_D}" stroke-width="2" opacity=".8"`);
  for (let k = 0; k < 8; k++) {
    const t = (Math.PI * 2 * k) / 8 - Math.PI / 2;
    out += circle(50 + 25 * Math.cos(t), 50 + 25 * Math.sin(t), 4.2, 'none', ` stroke="${ASSEMBLY_INK}" stroke-width="2"`);
  }
  out += `<path d="M50 39L59 44.5V55.5L50 61L41 55.5V44.5Z" fill="none" stroke="${ASSEMBLY_INK}" stroke-width="2.6" stroke-linejoin="round"/>`;
  out += `<path d="M25 22Q33 15 43 13" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" opacity=".2"/>`;
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 100 100" aria-hidden="true" focusable="false" style="display:block;overflow:visible">${out}</svg>`;
}

/** the Turba: a round oak table from above, mask roundels in the seats, a stone in the middle */
export function assemblyEmblemSvg(size = 160, masks: readonly MaskKind[] = MASKS, o: { label?: string } = {}): string {
  let out = circle(50, 50, 47, '#1F1A28');
  out += circle(50, 50, 33, '#6B4630', ` stroke="#2A1F17" stroke-width="1.6"`);
  out += circle(50, 50, 29, 'none', ` stroke="#8C6448" stroke-width="1"`);
  if (size >= 80) out += `<path d="M30 38Q40 30 52 29M66 64Q58 70 46 71" fill="none" stroke="#8C6448" stroke-width=".8" opacity=".7"/>`;
  // the stone under the lamp
  out += circle(50, 50, 13, '#F2C46D', ' opacity=".14"');
  out += `<path d="M50 41L57.5 45.5V54.5L50 59L42.5 54.5V45.5Z" fill="#DCE8F5" stroke="#2A1F17" stroke-width="1.4" stroke-linejoin="round"/>`;
  out += `<path d="M50 41L57.5 45.5L50 50L42.5 45.5Z" fill="#FFFFFF" opacity=".55"/>`;
  const n = masks.length;
  masks.forEach((m, k) => {
    const t = (Math.PI * 2 * k) / n - Math.PI / 2;
    out += maskTokenMarkup(m, 50 + 37 * Math.cos(t), 50 + 37 * Math.sin(t), n > 6 ? 9.6 : 11);
  });
  out += circle(50, 50, 47, 'none', ` stroke="#C9A04A" stroke-width="1.6"`);
  const a = o.label ? `role="img" aria-label="${o.label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"';
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 100 100" ${a} focusable="false" style="display:block;overflow:visible">${out}</svg>`;
}

/** one slot on the Roll of the Assembly: the roundel; truly = with the gold speech tag; falsely = under the jar */
export function rollSlotSvg(mask: MaskKind, state: HonestyState, size = 40): string {
  if (state === 'falsely') return honestyFactSvg(mask, size * 0.72, { negated: true });
  if (state === 'truly') return honestyFactSvg(mask, size);
  const W = Math.ceil(size * 1.2);
  const H = Math.ceil(size);
  const g = size * 0.84;
  let out = maskTokenMarkup(mask, size * 0.02 + g / 2, size - g / 2, g / 2, { ring: 'iron', dim: true });
  // a ghosted, dashed tag: not yet known
  const [t] = speechTagMarkup(W - size * 0.23, size * 0.24, size * 0.46);
  out += `<g opacity=".28">${t}</g>`;
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false" style="display:block;overflow:visible">${out}</svg>`;
}

// ---------------------------------------------------------------- session data for the screens
export const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'] as const;

export interface SessionInfo {
  id: string;
  n: number;
  title: string;
  /** speakers in card order, with their words */
  speech: readonly (readonly [MaskKind, string])[];
  /** the Assembly's ruling, if any, in plain words (the card) */
  ruling?: string;
  /** the chair's line for the intro screen */
  chair: string;
  /** the truth of each mask, for the Roll once deduced (world.py HON); null = never settled in play */
  honest: Partial<Record<MaskKind, boolean | null>>;
}

export const SESSIONS: readonly SessionInfo[] = [
  { id: '7.1', n: 1, title: 'The Assembly Convenes', speech: [['lion', 'Ruby is red.'], ['eagle', 'Ruby is blue.']], chair: 'A Sage speaks only truth; the Forger, only lies. So each mask is true exactly when its words are.', honest: { lion: true, eagle: false } },
  { id: '7.2', n: 2, title: 'The Mask Slips', speech: [['lion', 'Ruby is fire-aligned.'], ['eagle', 'Ruby is blue, as blue as the sea.']], chair: 'One glass will tell you whether the Eagle is a Sage.', honest: { lion: true, eagle: false } },
  { id: '7.3', n: 3, title: 'Wet Ink', speech: [['lion', 'Gold yields to the nail.'], ['stag', 'Gold is yellow. And I vouch for the Lion.']], ruling: 'If the Stag speaks truly, the Lion speaks truly.', chair: 'Wet ink smears whatever it touches. Let it dry first.', honest: { lion: true, stag: true } },
  { id: '7.4', n: 4, title: "The Lion's Recipe", speech: [['lion', 'If Ruby is fire-aligned and red, then ✶Ⅱ.'], ['peacock', 'Ruby yields to the nail.']], ruling: 'One mask hides the Forger: if the Peacock speaks falsely, the Lion speaks truly.', chair: 'The Assembly rules that one of these two masks hides the Forger.', honest: { lion: true, peacock: false } },
  { id: '7.6', n: 5, title: "The Swan's Boast", speech: [['swan', 'Selenite is lustrous, or it shines in the dark: one or the other!'], ['toad', 'Selenite is white.']], chair: 'One or the other, says the Swan. Your two bell jars may answer both.', honest: { swan: false, toad: true } },
  { id: '7.7', n: 6, title: 'The Starry Sapphire', speech: [['swan', 'Either ✶Ⅲ, or Sapphire is red.'], ['toad', 'Sapphire is red.'], ['stag', 'Sapphire is blue.']], ruling: 'If the Toad speaks falsely, the Swan speaks truly.', chair: 'Three masks speak of one sapphire. One glass may be enough.', honest: { swan: true, toad: false, stag: true } },
  { id: '7.9', n: 7, title: 'Stand or Fall Together', speech: [['swan', 'Either Sapphire is red, or the Stag speaks truly.'], ['stag', '☽Ⅳ.']], chair: 'I cannot tell you what they are. I can tell you they are the same.', honest: { swan: null, stag: null } },
  { id: '7.11', n: 8, title: 'Denying the Middle', speech: [['peacock', 'Neither ☿Ⅱ, nor its bell jar!'], ['eagle', 'The Peacock will say anything.']], chair: 'The Peacock denies a sign and its jar at once. Can anyone?', honest: { peacock: false, eagle: null } },
  { id: '7.12', n: 9, title: 'The Great Assembly', speech: [['dragon', 'Emerald is red.'], ['unicorn', 'The Dragon speaks truly.'], ['stag', 'Gold is ruled by the Sun.'], ['lion', 'The Unicorn speaks falsely.']], ruling: 'Those two are not both Forgers: the Unicorn speaks truly, or the Stag does.', chair: 'Four masks, and the Forger has brought an apprentice.', honest: { dragon: false, unicorn: false, stag: true, lion: true } },
];
export const sessionOf = (id: string) => SESSIONS.find((s) => s.id === id) ?? null;
/** "Session IV · The Lion's Recipe" */
export const sessionHeading = (s: SessionInfo) => `Session ${ROMAN[s.n]} · ${s.title}`;
