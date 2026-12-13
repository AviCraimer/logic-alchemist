/**
 * Opus 9 (∀, the white tincture) content the curriculum data does not carry: the Alkahest tile's words, the two new
 * cards' "How it works", the move tips. Player-facing copy: second person, Canadian spelling, "Opus" not "World".
 * Provisional constants (lead): the heading reads "Opus 9"; the tome is "Liber Magistri".
 */
import { ALKAHEST_COPY } from '../art/w8Alkahest';

/** the Opus 9 heading (the lead may approve "Tinctura Alba" later) */
export const OPUS9_TITLE = 'Opus 9';
/** the tome's provisional name (M4) */
export const TOME_NAME = 'Liber Magistri';

export const ALKAHEST_TILE = {
  name: ALKAHEST_COPY.tile,
  aria: 'open a seal around a white stone, a stone with no name',
  sealLabel: ALKAHEST_COPY.sealLabel,
  spotTitle: ALKAHEST_COPY.spotTitle,
  spotBody: ALKAHEST_COPY.spotBody,
} as const;

/** the player-facing name of a White Stone (ws1 → "the white stone"), as the sheet reads it */
export const WHITE_STONE = 'the white stone';

/** Decantation's stone picker */
export const DECANT_COPY = {
  title: 'Pour onto which stone?',
  body: 'The white tincture says this holds for every stone. Choose the stone to pour it onto: one of your bench, or the white stone of a seal you are working in.',
  white: 'the white stone',
  cancel: 'Cancel',
} as const;
