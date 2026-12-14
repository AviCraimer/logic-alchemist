/**
 * Opus 10 (∀ practice + the tome): player-facing copy and small helpers that are not art.
 * Lids (orderless binding, after 10.2) and the workbook (10.1 Tome Tinkering): PREDICATE-PROPOSAL §9.10, §11;
 * design/lids/LIDS-DESIGN.md, design/tinker/TINKER-DESIGN.md (the designer's copy lives in art/qLids.ts and art/qTinker.ts).
 */
import { PLAYABLE_WORLDS } from './index';

/** Decantation from a shared lid: the bottle picker above the stones */
export const LID_POUR_COPY = {
  which: 'Which bottle pours?',
  whichNote: 'One bottle pours per step. The others stay on the lid.',
  bottle: (shape: string) => `The ${shape} bottle`,
} as const;

/** the bottle shapes' names (qTincture VAR_SHAPE: x diamond, y round, z tall, w cone, v six-sided) */
export const SHAPE_NAME: Record<string, string> = { diamond: 'diamond', round: 'round', tall: 'tall', cone: 'cone', hex: 'six-sided' };

/** the Archivist's three margin notes in the workbook (§9.10), each shown once, and the refusal of a tautology */
export const WORKBOOK_NOTES = {
  first: 'Your hand, your book. A page costs a step wherever you use it.',
  padding: 'This page only repeats an old book in one step. It saves you nothing, and it does not raise your count.',
  worth: (n: number) => `Now that is worth a page: it does in one step what took you ${n}.`,
  tautology: 'True of every world, and so it says nothing about this one.',
} as const;

/** the workbook's bench tile opens the book switcher (TINKER-DESIGN: labelled "Books" there) */
export const WORKBOOK_TILE_LABEL = 'Books';

/**
 * The missing leaves of Leges Lapidum (lead, 14 Dec): Opus 10's laws are a chapter torn out of the Opus 9 volume.
 * Until 9.10 is won the reader shows torn stubs after the last leaf; 9.10's win restores them (a one-off reveal,
 * Opus 9's closing reward: the after-win key `leaves:9.10`, remembered in progress.seen).
 */
export const LEAVES_LEVEL = '9.10';
/**
 * The gate (coordinator, 14 Dec): the torn chapter, its stubs and the reveal are live only once Opus 10 is playable
 * (M3). Until then the deployed game reads Leges Lapidum exactly as before: no stubs, no restored leaves, no reveal.
 * Tests turn it on with setLeavesLive(true).
 */
let LIVE = PLAYABLE_WORLDS.has(10);
export const leavesLive = (): boolean => LIVE;
export const setLeavesLive = (on: boolean): void => {
  LIVE = on;
};
export const leavesRestored = (levels: Readonly<Record<string, unknown>>): boolean => LIVE && !!levels[LEAVES_LEVEL];
