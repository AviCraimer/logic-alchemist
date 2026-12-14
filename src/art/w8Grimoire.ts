/**
 * Opus 8 Grimoire: the three new shortcuts (OPUS8-DESIGN.md §3).
 *
 *  - shortcutEmblemSvg(k, size): the shortcut's emblem, a tooled-leather roundel (the Grimoire's own
 *    leather and gold, w5Grimoire) with a coloured picture. Used on the "earned" screen (96 px, in place of
 *    the Grimoire book), on the Grimoire page entry (40 px) and in the card head (28 px, lod).
 *        revive   Revivification (IP, earned 8.2): a green sprig rising out of the dead head, a gold bloom;
 *                 the broken ¬ seal lies beside it. "When the seal on a bell jar rots, the thing comes back."
 *        rebis    Rebis (LEM, earned 8.3): the two-headed figure, one robe, the Sun's red half and the Moon's
 *                 white half, crowned and crescent-capped, on gilt wings. "The double thing."
 *        invert   Inversion (De Morgan, earned 8.6): a bell jar over one flask, turned over (gold arrow) into
 *                 a dumbbell of two jars.
 *  - W8_GRIMOIRE: the data the earned screen and the Grimoire page need (name, law, rule, earned in, copy).
 *
 * The rail icons are in w8Tools.ts (W8_TOOL_PATHS: revive, rebis, invert). The card frame is the Opus 5 one.
 * Deterministic, no ids, gradients, <text> or images; aria-hidden unless labelled.
 */
import { THEME, circle, f1, glyphPath, sparkle } from './svg';
import { GRIMOIRE_LEATHER, GRIMOIRE_TOOLING } from './w5Grimoire';
import { bellJarMarkup, notSealMarkup } from './w8Tools';

export type W8Shortcut = 'revive' | 'rebis' | 'invert';
export const W8_SHORTCUTS: readonly W8Shortcut[] = ['revive', 'rebis', 'invert'];

export interface ShortcutInfo {
  key: W8Shortcut;
  /** recipe id in core/recipes.ts (philosophersStone already exists; rebis and inversion are new) */
  recipe: string;
  name: string;
  law: string;
  abbr: string;
  earnedIn: string;
  /** the card's one-line rule, in the card's △/□ words */
  rule: string;
  /** the earned screen's lead (the curriculum's win card) */
  earned: string;
  /** the motto under the emblem (Latin, English) */
  motto: readonly [string, string];
}
export const W8_GRIMOIRE: readonly ShortcutInfo[] = [
  {
    key: 'revive',
    recipe: 'philosophersStone',
    name: 'Revivification',
    law: 'Indirect proof',
    abbr: 'IP',
    earnedIn: '8.2',
    rule: 'seal ¬△ … ⊥  ⟹  △',
    earned: 'Steps 3–7 are a pattern you can now use in one step: when the seal on a bell jar rots, the thing itself comes back.',
    motto: ['EX MORTE VITA', 'Out of death, life'],
  },
  {
    key: 'rebis',
    recipe: 'rebis',
    name: 'Rebis',
    law: 'Excluded middle',
    abbr: 'LEM',
    earnedIn: '8.3',
    rule: 'seal △ … □  and  seal ¬△ … □  ⟹  □',
    earned: 'A thing or its bell jar: one of them always holds. So you may split any work on it, like Twin Retorts on a dumbbell you never had to find.',
    motto: ['RES BINA', 'The double thing'],
  },
  {
    key: 'invert',
    recipe: 'inversion',
    name: 'Inversion',
    law: "De Morgan's laws",
    abbr: 'DeM',
    earnedIn: '8.6',
    rule: '¬(△ ∧ □)  ⟺  ¬△ ∨ ¬□   ·   ¬(△ ∨ □)  ⟺  ¬△ ∧ ¬□',
    earned: 'Turn a bell jar inside out: over a conjunction it becomes a dumbbell of jars, over a dumbbell a conjunction of jars, and back again. You have now proved all four shapes (5.9, 5.10, 7.6 and here).',
    motto: ['VERTE ET INVENIES', 'Turn it, and you will find'],
  },
];
export const shortcutOf = (k: string) => W8_GRIMOIRE.find((g) => g.key === k || g.recipe === k) ?? null;

const aria = (label?: string) => (label ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"');

const SKIN = '#E9CBA7';
const SOL = '#B8382B';
const SOL_D = '#6E1A12';
const LUNA = '#E8EEF6';
const LUNA_D = '#8FA3BF';
const LEAF = '#7FB069';
const LEAF_D = '#3F6B32';
const BONE = '#E6DCC6';
const BONE_D = '#7A6C58';

function roundel(lod: boolean): string {
  let out = circle(50, 50, 47, GRIMOIRE_LEATHER, ` stroke="#120A18" stroke-width="2"`);
  out += circle(50, 50, 43, 'none', ` stroke="${GRIMOIRE_TOOLING}" stroke-width="${lod ? 3.4 : 2}"`);
  if (!lod) {
    out += circle(50, 50, 39.5, 'none', ` stroke="${GRIMOIRE_TOOLING}" stroke-width=".8" stroke-dasharray="1.5 2.5" opacity=".8"`);
    for (let k = 0; k < 4; k++) {
      const a = (Math.PI / 2) * k + Math.PI / 4;
      out += circle(50 + 45 * Math.cos(a), 50 + 45 * Math.sin(a), 2.2, GRIMOIRE_TOOLING);
    }
  }
  return out;
}

function revive(lod: boolean): string {
  let out = '';
  // ground
  out += `<path d="M16 80Q50 74 84 80" fill="none" stroke="#6B5440" stroke-width="${lod ? 4 : 3}" stroke-linecap="round"/>`;
  // the dead head
  out += `<path d="M36 70Q36 56 50 56Q64 56 64 70Q64 75 60 77V81H40V77Q36 75 36 70Z" fill="${BONE}" stroke="${BONE_D}" stroke-width="2" stroke-linejoin="round"/>`;
  out += `<path d="M42.5 69.5A3.6 3.6 0 1 0 42.51 69.5ZM57.5 69.5A3.6 3.6 0 1 0 57.51 69.5Z" fill="#2A2330"/>`;
  if (!lod) out += `<path d="M46 81V77.5M50 81V77.5M54 81V77.5" stroke="${BONE_D}" stroke-width="1.4"/>`;
  // the sprig out of the crown, two pairs of leaves, a gold bloom
  out += `<path d="M50 57Q48 44 50 28" fill="none" stroke="${LEAF_D}" stroke-width="${lod ? 4 : 2.8}" stroke-linecap="round"/>`;
  const leaf = (x: number, y: number, dir: number, s: number) => `<path d="M${x} ${y}Q${f1(x + dir * s * 0.5)} ${f1(y - s * 0.75)} ${f1(x + dir * s)} ${f1(y - s * 0.25)}Q${f1(x + dir * s * 0.5)} ${f1(y + s * 0.2)} ${x} ${y}Z" fill="${LEAF}" stroke="${LEAF_D}" stroke-width="1.4" stroke-linejoin="round"/>`;
  out += leaf(49.5, 48, -1, 14) + leaf(49.5, 42, 1, 13);
  if (!lod) out += leaf(49.8, 35, -1, 9);
  for (let k = 0; k < 5; k++) {
    const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5;
    out += `<ellipse cx="${f1(50 + 5.5 * Math.cos(a))}" cy="${f1(24 + 5.5 * Math.sin(a))}" rx="4.2" ry="4.2" fill="${THEME.GOLD}" stroke="#7A5A22" stroke-width="1.1"/>`;
  }
  out += circle(50, 24, 3.4, '#E0913A');
  if (!lod) {
    // the broken ¬ seal on the ground, two pieces
    out += `<g transform="rotate(-18 26 76)">${notSealMarkup(26, 74, 6.5)}</g>`;
    out += `<path d="M24 69L27.5 74L25 79" fill="none" stroke="${GRIMOIRE_LEATHER}" stroke-width="1.6"/>`;
    out += sparkle(66, 22, 3.6, '#FFF1B8', 0.95) + sparkle(35, 30, 2.6, '#FFF1B8', 0.8);
  }
  return out;
}

function rebis(lod: boolean): string {
  let out = '';
  // wings behind (gilt), from the shoulders up and out
  if (!lod) {
    out += `<path d="M34 50Q20 44 15 28Q24 31 28 36Q26 26 29 18Q35 30 38 44Z" fill="#5A3F7A" stroke="${GRIMOIRE_TOOLING}" stroke-width="1.4" stroke-linejoin="round"/>`;
    out += `<path d="M66 50Q80 44 85 28Q76 31 72 36Q74 26 71 18Q65 30 62 44Z" fill="#5A3F7A" stroke="${GRIMOIRE_TOOLING}" stroke-width="1.4" stroke-linejoin="round"/>`;
  }
  // the robe, split down the middle: Sol (red) left, Luna (white) right
  out += `<path d="M50 46Q40 46 34 50Q28 60 25 84H50Z" fill="${SOL}" stroke="${SOL_D}" stroke-width="1.8" stroke-linejoin="round"/>`;
  out += `<path d="M50 46Q60 46 66 50Q72 60 75 84H50Z" fill="${LUNA}" stroke="${LUNA_D}" stroke-width="1.8" stroke-linejoin="round"/>`;
  out += `<path d="M50 46V84" stroke="${GRIMOIRE_TOOLING}" stroke-width="1.6"/>`;
  // arms: the Sun's hand holds a gold disc, the Moon's a silver crescent
  out += `<path d="M35 52Q28 60 24 62" fill="none" stroke="${SOL_D}" stroke-width="3.4" stroke-linecap="round"/><path d="M65 52Q70 59 74 61" fill="none" stroke="${LUNA_D}" stroke-width="3.4" stroke-linecap="round"/>`;
  out += circle(21, 62, lod ? 6 : 5, THEME.GOLD, ` stroke="#7A5A22" stroke-width="1.2"`);
  out += `<path d="M78 56A6 6 0 1 0 78 68A4.4 6 0 0 1 78 56Z" fill="${LUNA}" stroke="${LUNA_D}" stroke-width="1.2"/>`;
  // two heads on the one neck
  out += circle(42, 37, 7.5, SKIN, ` stroke="#9A7656" stroke-width="1.4"`);
  out += circle(58, 37, 7.5, SKIN, ` stroke="#9A7656" stroke-width="1.4"`);
  if (!lod) out += `<path d="M39.5 37H39.6M44 37.5H44.1M56 37.5H56.1M60.5 37H60.6" stroke="#3B2416" stroke-width="1.8" stroke-linecap="round"/>`;
  // crown (Sol) and crescent (Luna)
  out += `<path d="M35.5 30L36.5 23L39.5 27L42 21.5L44.5 27L47.5 23L48.5 30Z" fill="${THEME.GOLD}" stroke="#7A5A22" stroke-width="1.1" stroke-linejoin="round"/>`;
  // Luna's silver diadem: a band over the brow with a small crescent jewel (kept small: never horns)
  out += `<path d="M51.5 32Q58 27 64.5 32" fill="none" stroke="${LUNA_D}" stroke-width="3.4" stroke-linecap="round"/><path d="M51.5 32Q58 27 64.5 32" fill="none" stroke="${LUNA}" stroke-width="1.8" stroke-linecap="round"/>`;
  out += `<path d="M54.6 23.6Q55.2 28.6 58 28.6Q60.8 28.6 61.4 23.6Q60 26.4 58 26.4Q56 26.4 54.6 23.6Z" fill="${LUNA}" stroke="${LUNA_D}" stroke-width="1" stroke-linejoin="round"/>`;
  // the ground
  out += `<path d="M20 85Q50 81 80 85" fill="none" stroke="#6B5440" stroke-width="${lod ? 4 : 3}" stroke-linecap="round"/>`;
  return out;
}

function invert(lod: boolean): string {
  let out = '';
  // top: one bell jar over a round flask (¬(△ ∧ □))
  out += bellJarMarkup(34, 48, 30, 32, { smoke: 0.25, sw: 1.8, seal: !lod });
  out += circle(34, 41, 6, 'none', ` stroke="${THEME.GLASS}" stroke-width="1.8"`);
  out += `<path d="${glyphPath('and', 29.5, 36.5, 0.22)}" fill="none" stroke="${THEME.GOLD}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  // bottom right: a dumbbell of two jars (¬△ ∨ ¬□)
  for (const x of [56, 76]) out += bellJarMarkup(x, 78, 15, 18, { smoke: 0.25, sw: 1.5, seal: false });
  out += `<path d="M63.5 72H68.5" stroke="${THEME.GLASS}" stroke-width="2.2" stroke-linecap="round"/>`;
  out += `<path d="${glyphPath('or', 61.8, 60, 0.21)}" fill="none" stroke="${THEME.GOLD}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  // the turning arrow, gold, from the top jar round to the pair, and a faint one back
  out += `<path d="M52 30Q74 26 76 54M71 49.5L76 55L80.5 49" fill="none" stroke="${THEME.GOLD}" stroke-width="${lod ? 4 : 2.8}" stroke-linecap="round" stroke-linejoin="round"/>`;
  if (!lod) out += `<path d="M48 80Q26 82 24 60M28.5 64L24 59L19.5 64.5" fill="none" stroke="${THEME.GOLD}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/>`;
  out += `<path d="M14 82H86" stroke="#6B5440" stroke-width="${lod ? 3 : 2}" stroke-linecap="round" opacity=".6"/>`;
  return out;
}

const PIC: Record<W8Shortcut, (lod: boolean) => string> = { revive, rebis, invert };

export function shortcutEmblemSvg(k: W8Shortcut, size = 96, opts: { label?: string } = {}): string {
  const key: W8Shortcut = W8_SHORTCUTS.includes(k) ? k : 'revive';
  const lod = size < 44;
  const out = roundel(lod) + PIC[key](lod);
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 100 100" ${aria(opts.label)} focusable="false" data-shortcut="${key}" style="display:block;overflow:visible">${out}</svg>`;
}
