/**
 * The aura a stone gains in the Alchemist's Notebook from the distinct winning proofs it is in.
 *
 * Its player-facing NAME is ONE constant, art/libNotebook's TINCTURE_NAME, re-exported here as AURA_NAME (lead, Dec 11: "Perfection"; "Tincture" is reserved
 * for something else, so no player-facing text may use it). The levels' thresholds are the designer's
 * (art/libNotebook TINCTURE_LEVELS: 1, 3, 6, 10, 15); their words too (the lead's: Tinged, Infused, Invested, Transfigured, Perfected). The
 * thresholds stay internal: player-facing text names the level only (no numbers, no numerals). The art (tinctureSvg, the pips)
 * keeps the designer's function names: they draw, they never say the name.
 */
import { TINCTURE_LEVELS, TINCTURE_NAME } from '../art/libNotebook';

/** the aura's name, as the player reads it: the ONE constant is the designer's TINCTURE_NAME (art/libNotebook) */
export const AURA_NAME: string = TINCTURE_NAME;

/** the five levels' words (I–V), the designer's (lead: V is "Perfected") */
export const AURA_LEVEL_WORDS: readonly string[] = TINCTURE_LEVELS.map((t) => t.word);

export interface AuraLevel {
  level: number;
  /** distinct winning proofs needed */
  min: number;
  word: string;
  roman: string;
}
export const AURA_LEVELS: readonly AuraLevel[] = TINCTURE_LEVELS.map((t, i) => ({ level: t.level, min: t.min, roman: t.roman, word: AURA_LEVEL_WORDS[i]! }));

/** the level (0–5) for a number of distinct winning proofs */
export function auraLevel(proofs: number): number {
  let l = 0;
  for (const t of AURA_LEVELS) if (proofs >= t.min) l = t.level;
  return l;
}
/** proofs still needed for the next level (null at V) */
export function auraNext(proofs: number): number | null {
  const t = AURA_LEVELS.find((x) => proofs < x.min);
  return t ? t.min - proofs : null;
}
/** the player-facing form of a level: "Perfection: Infused" (names only, never numbers or numerals) */
export const auraLabel = (level: number): string => (level ? `${AURA_NAME}: ${AURA_LEVELS[level - 1]!.word}` : `No ${AURA_NAME.toLowerCase()} yet`);
/** kept for older callers: the same words as auraLabel */
export const auraTitle = auraLabel;

/** the Notebook's words about the aura (names only: no numbers, no numerals) */
export const AURA_COPY = {
  codexLead: `Every stone you have met, with what you know of it. A stone grows towards its ${AURA_NAME} each time it is part of a new winning proof.`,
  none: `No ${AURA_NAME.toLowerCase()} yet: win a proof with this stone on the sheet.`,
  noneShort: `no ${AURA_NAME.toLowerCase()} yet`,
  /** the next step, in words */
  line: (_proofs: number, next: number | null) => (next ? `Win it into a new proof to raise its ${AURA_NAME.toLowerCase()}.` : 'It can grow no further.'),
  deepen: `Replay one another way to raise its ${AURA_NAME.toLowerCase()}.`,
  /** the level-up notice (win card and New pages slip): title, then "Emerald is Infused" */
  ascends: `${AURA_NAME} Ascends`,
  ascendBody: (stone: string, level: number) => `${stone} is ${AURA_LEVELS[level - 1]!.word}`,
  /** the shelf's trophy */
  trophy: 'your brightest stone',
} as const;
