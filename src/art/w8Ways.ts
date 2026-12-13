/**
 * Opus 8 rework: THE TWO WAYS of alchemy (WAYS-DESIGN.md). Both reach the Philosopher's Stone.
 *   the DRY WAY (via sicca): classical reasoning: Reduction (DNE), Revivification (IP), Rebis (LEM),
 *     classical Inversion;
 *   the WET WAY (via humida): constructive reasoning: everything else.
 * The red Stone is no longer a line mark: it stays only as the goal and the finale (w8Stone.philosophersStoneSvg).
 * The marks reuse the DRY and WET quality symbols of the property tags (materials.tag('quality', …)): the brown
 * crack and the indigo droplets.
 *
 *  - dryMarkSvg(size, { kind, field }): the gutter mark, stacked under the line number (replaces stoneSpeckSvg).
 *      kind 'step': the line IS a dry step: a bold ochre crack (the dry symbol) splitting a small clod of dry earth;
 *      kind 'dust': the line rests on one: two crack fragments and dust grains, lighter and smaller.
 *      field: 'bare' (default; recommended: no diamond, so it never reads as a quality tag) or 'tile' (a tiny
 *      light diamond like the tag, for comparison only).
 *  - wetMarkSvg(size, { tilt }): the Wet-way mark (replaces pureMarkSvg): three indigo droplets in a pale-blue
 *      round stamp with a dashed ring. wetIconSvg(size, color): the droplets alone, for chips and lists.
 *  - twoWaysEmblemSvg(size): the 8.3 card / Opus 8 intro emblem: a roundel split dry (ochre, crack) and wet
 *      (indigo, drops), the two paths meeting at the Alkahest's egg (with its knot) at the foot.
 *  - REDUCTION_ICON_PATH / reductionIconSvg: an optional rail icon for Reduction (two jars lifted, an arrow down
 *      to the thing). The existing Purification picture (w8Tools.purifyHowSvg) is kept for the card.
 *  - DRY_RULES, dryLines (= the old stone propagation), isWet (= the old isPure): renamed entry points.
 *  - WAYS_COPY: legend, chips, notes, win lines, challenges, the 8.3 and 8.4 cards reframed.
 *
 * Deterministic, no ids, gradients, <text> or images; aria-hidden unless labelled.
 */
import { circle, f1 } from './svg';
import { STONE_RULES, isPure, stoneLines, type StoneLine } from './w8Stone';

const aria = (label?: string) => (label ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"');

/** the dry quality's brown (#8A5424) is too dark for the night sheet: the gutter uses a lighter ochre of the same hue */
export const DRY = '#D9A05B';
export const DRY_D = '#8A5424';
export const DRY_CLOD = '#6B4A2C';
/** the wet quality's indigo (#2340C8) on a pale-blue stamp; a lighter indigo for icons on the dark sheet */
export const WET = '#2340C8';
export const WET_LIGHT = '#8FB0FF';
export const WET_FIELD = '#E4ECFA';
export const WET_RING = '#5A78D8';

// ---------------------------------------------------------------- the dry mark (gutter)
export type DryKind = 'step' | 'dust';
export const DRY_KINDS: readonly DryKind[] = ['step', 'dust'];
/** the crack polyline of the dry quality tag, on a 48 grid */
const CRACK = 'M6 22L17 29L24 18L33 30L42 21';
export function dryMarkSvg(size = 14, o: { kind?: DryKind; field?: 'bare' | 'tile'; label?: string } = {}): string {
  const kind = o.kind ?? 'step';
  const tile = o.field === 'tile';
  let s = '';
  if (tile) s += `<path d="M24 3L45 24L24 45L3 24Z" fill="#E6D8BC" stroke="#2A2333" stroke-width="2.4" stroke-linejoin="round"/>`;
  const col = tile ? DRY_D : DRY;
  if (kind === 'step') {
    // a clod of dry earth, split by the crack
    if (!tile) s += `<path d="M5 30Q6 16 18 13Q30 9 40 15Q46 22 43 31Q36 39 23 38Q9 38 5 30Z" fill="${DRY_CLOD}" stroke="${DRY}" stroke-width="2.6" stroke-linejoin="round"/>`;
    s += `<path d="${CRACK}" fill="none" stroke="${tile ? DRY_D : '#F3D3A0'}" stroke-width="${tile ? 4.4 : 4.2}" stroke-linecap="round" stroke-linejoin="round"/>`;
  } else {
    // dust: one crack fragment over a little heap of dry grains (bold enough for 13 px)
    s += `<path d="M12 18L20 24L27 15L36 22" fill="none" stroke="${col}" stroke-width="${tile ? 4 : 4.4}" stroke-linecap="round" stroke-linejoin="round"/>`;
    s += circle(12, 36, 4, col) + circle(23, 39, 4.4, col) + circle(34, 36, 4, col) + circle(18, 30, 3.2, col, ' opacity=".85"') + circle(29, 30, 3.2, col, ' opacity=".85"');
  }
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 48 48" ${aria(o.label)} focusable="false" class="w8dry ${kind}" style="display:block;flex:none;overflow:visible">${s}</svg>`;
}

// ---------------------------------------------------------------- the wet mark (stamp) and icon
const drop = (x: number, y: number, r: number, fill: string) =>
  `<path d="M${f1(x)} ${f1(y - r * 1.55)}Q${f1(x + r * 1.05)} ${f1(y - r * 0.2)} ${f1(x + r)} ${f1(y + r * 0.25)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(x - r)} ${f1(y + r * 0.25)}Q${f1(x - r * 1.05)} ${f1(y - r * 0.2)} ${f1(x)} ${f1(y - r * 1.55)}Z" fill="${fill}"/>`;
export function wetMarkSvg(size = 48, o: { tilt?: number; label?: string } = {}): string {
  const lod = size < 30;
  let s = `<g transform="rotate(${o.tilt ?? -10} 50 50)">`;
  s += circle(50, 50, 45, WET_FIELD, ` stroke="${WET_RING}" stroke-width="${lod ? 7 : 4.5}"`);
  if (!lod) s += circle(50, 50, 37, 'none', ` stroke="${WET_RING}" stroke-width="1.6" stroke-dasharray="3 3.5"`);
  if (lod) s += drop(36, 46, 11, WET) + drop(64, 46, 11, WET) + drop(50, 70, 10, WET);
  else s += drop(38, 42, 9.5, WET) + drop(63, 38, 8.5, WET) + drop(56, 66, 9.5, WET) + drop(35, 66, 7, WET);
  if (!lod) s += circle(35, 38, 2.2, '#FFFFFF', ' opacity=".9"') + circle(60, 34, 2, '#FFFFFF', ' opacity=".9"') + circle(53, 62, 2.2, '#FFFFFF', ' opacity=".9"');
  s += '</g>';
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 100 100" ${aria(o.label)} focusable="false" class="w8wet" style="display:block;overflow:visible">${s}</svg>`;
}
export function wetIconSvg(size = 14, color: string = WET_LIGHT): string {
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 48 48" aria-hidden="true" focusable="false" style="display:inline-block;vertical-align:-2px;flex:none">${drop(15, 22, 8, color)}${drop(34, 18, 7, color)}${drop(28, 38, 7.5, color)}</svg>`;
}
export function dryIconSvg(size = 14, color: string = DRY): string {
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 48 48" aria-hidden="true" focusable="false" style="display:inline-block;vertical-align:-2px;flex:none"><path d="${CRACK}" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

// ---------------------------------------------------------------- the two ways (emblem)
export function twoWaysEmblemSvg(size = 96, o: { label?: string } = {}): string {
  let s = '';
  // left half dry (clay), right half wet (indigo night), a gold ring
  s += `<path d="M50 6A44 44 0 0 0 50 94Z" fill="#5A3E24"/><path d="M50 6A44 44 0 0 1 50 94Z" fill="#1B2A66"/>`;
  // dry: cracks across the clay; wet: droplets falling
  s += `<path d="M14 40L24 46L30 38L40 48M12 62L22 58L30 66L42 60M24 24L32 30L40 24" fill="none" stroke="${DRY}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
  s += drop(62, 30, 5, WET_LIGHT) + drop(78, 40, 4.5, WET_LIGHT) + drop(68, 54, 5, WET_LIGHT) + drop(84, 60, 3.8, WET_LIGHT);
  // the two paths: a dry zigzag and a wet wave converge on the Stone at the foot
  s += `<path d="M30 14L36 30L28 46L40 62L46 76" fill="none" stroke="#F3D3A0" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>`;
  s += `<path d="M70 14Q60 26 72 36T66 58T54 76" fill="none" stroke="#C9D8FF" stroke-width="2.6" stroke-linecap="round" opacity=".9"/>`;
  // where the ways meet: the Alkahest's egg in silhouette (pale glass, its knot on top), a glow behind
  s += circle(50, 80, 11, '#CFEFF7', ' opacity=".18"');
  s += `<path d="M50 72C55 72 58.5 78 58.5 82.5C58.5 87 55 89.5 50 89.5C45 89.5 41.5 87 41.5 82.5C41.5 78 45 72 50 72Z" fill="#CFEFF7" fill-opacity=".55" stroke="#EAF6FA" stroke-width="1.6"/>`;
  s += circle(50, 84, 2.6, '#FFFFFF');
  s += `<path d="M50 72V69.5C50.5 67 53.5 66 53.5 63.8C53.5 61.4 46.5 61.4 46.5 63.8C46.5 66 49 67.5 51.2 68.8" fill="none" stroke="#EAF6FA" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
  s += `<circle cx="50" cy="50" r="44" fill="none" stroke="#C9A04A" stroke-width="3"/><path d="M50 6V68" stroke="#C9A04A" stroke-width="1.4" opacity=".6"/>`;
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 100 100" ${aria(o.label)} focusable="false" style="display:block;overflow:visible">${s}</svg>`;
}

// ---------------------------------------------------------------- Reduction (DNE): optional rail icon
/** two jars lifted off, an arrow down to the bare thing: "reduce it to the thing itself" (48 grid, stroked) */
export const REDUCTION_ICON_PATH = 'M10 14Q10 4 20 4Q30 4 30 14 M14 20Q14 10 24 10Q34 10 34 20 M38 6V18 M34 14L38 18L42 14 M14 42L24 26L34 42Z M8 44H40';
export function reductionIconSvg(size = 26, color = '#F3EEF8'): string {
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 48 48" aria-hidden="true" focusable="false" style="display:block;flex:none"><path d="${REDUCTION_ICON_PATH}" fill="none" stroke="${color}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

// ---------------------------------------------------------------- logic: the same propagation, renamed
/** the dry rules: Reduction (DNE), Revivification (IP), Rebis (LEM) (+ classical Inversion, decided by the caller) */
export const DRY_RULES = STONE_RULES;
/** lines on the dry way: { drops: the dry steps themselves, touched: every line resting on one } */
export const dryLines = (lines: readonly StoneLine[]) => {
  const r = stoneLines(lines);
  return { steps: r.drops, dust: r.touched };
};
/** a proof (or one line) on the wet way: no dry step touches it */
export const isWet = isPure;

// ---------------------------------------------------------------- copy
export const WAYS_COPY = {
  dryWay: 'the dry way',
  wetWay: 'the wet way',
  dryLatin: 'via sicca',
  wetLatin: 'via humida',
  legendStep: 'Dry way: a Reduction or dry shortcut',
  legendDust: 'rests on one',
  chipStep: 'dry step',
  chipDust: (from: number) => `dry · rests on ${from}`,
  markLabel: { step: 'Dry way: this line is a Reduction or a dry shortcut', dust: 'Dry way: this line rests on a dry step' },
  firstTime:
    'This line took the double jar apart with Reduction: a step of the dry way. Every line that rests on it is on the dry way too, and carries the dust. The proof is still good: the wet-way masters would only take a longer road.',
  sealNote: (last: number) => `A seal is on the dry way if its last line is (${last}).`,
  wetChip: 'Wet way',
  wetWin: 'The wet way: no dry step in this proof. The masters of the wet way would sign it.',
  wetLine: (n: number) => `Line ${n} is on the wet way: no dry step touches it.`,
  challenge82: 'Wet way: finish with only one line on the dry way.',
  challenge88: 'Wet way: keep “Lodestone is not ruled by the Moon” off the dry way.',
  ruleName: 'Reduction',
  ruleCard: 'If it is impossible that the thing is impossible, the thing holds. Reduction is the first step of the dry way: the wet way never takes it.',
  ruleCaption: 'Two jars, one inside the other: lift them off together, and the thing itself is left.',
  intro81: 'Alchemists reach the Stone by two ways. The dry way trusts a double “not”; the wet way does not. Tonight, you walk the dry way.',
  card83: {
    kicker: 'The two ways · 8.3',
    title: 'Your proof shows “☿Ⅱ or not ☿Ⅱ”. Which bulb holds?',
    prompts: ['Which bulb of your dumbbell holds?', 'Does your sheet tell you?'],
    paras: [
      'It does not. You showed that denying the dumbbell rots; you never found which bulb is full.',
      'The masters of the wet way accept a dumbbell only when you can point to the full bulb. They stop at line 8, the double jar.',
      'The masters of the dry way say a thing whose denial is impossible simply holds, and take line 9.',
      'Both ways reach the Stone; the Academy teaches both. (L. E. J. Brouwer and David Hilbert argued about exactly this in the 1920s.)',
    ],
  },
  card84: {
    kicker: 'From the Archivist’s margin · 8.4',
    title: 'One dry step is enough',
    prompts: ['Look at your sheet: which lines carry the dry mark?', 'Could the work inside the seal have been done on the wet way?'],
    paras: [
      'Only the last line needed the dry way. That is no accident.',
      'Whatever the dry way can prove from a page, the wet way can prove under two bell jars. One Reduction at the very end turns that into the thing itself.',
      'Valery Glivenko proved this in 1929.',
      'Sometimes a dry step in the middle is shorter, as you will see.',
    ],
  },
  winB1: 'Of any two recipes, one of them works. Only the dry way could say so.',
  finaleMotto: 'By the dry way and the wet, the Work is done: the red Stone.',
} as const;
