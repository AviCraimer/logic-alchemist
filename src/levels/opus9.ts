/**
 * Opus 9 (∀, the white tincture) content the curriculum data does not carry: the Alkahest tile's words, the two new
 * cards' "How it works", the move tips. Player-facing copy: second person, Canadian spelling, "Opus" not "World".
 * Provisional constants (lead): the heading reads "Opus 9"; the tome is "Liber Magistri".
 */
import { ALKAHEST_COPY } from '../art/w8Alkahest';
import { type Formula, equals } from '../core/formula';
import { type Proof, wetLines } from '../core/proof';

/** the Opus 9 title (lead, 13 Dec): headings read "Opus 9 · The Albedo" (WORLD_TITLE) */
export const OPUS9_TITLE = 'The Albedo';
/** the tome's provisional name (M4) */
export const TOME_NAME = 'Liber Magistri';

export const ALKAHEST_TILE = {
  name: ALKAHEST_COPY.tile,
  aria: 'create a seal around a white stone, a stone with no name',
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
  none: 'No stone is in reach. Create a seal around a white stone with the Alkahest, then pour onto that.',
  cancel: 'Cancel',
} as const;

/** the Opus 9 levels in play order */
export const OPUS9 = ['9.1', '9.2', '9.3', '9.4', '9.5', '9.6', '9.7', '9.8', '9.9', '9.10'] as const;

// ---------------------------------------------------------------- intros (the level-start line above the sheet)
export const INTROS_9: Record<string, string> = {
  '9.1': 'The Alkahest has left you a white stone: a stone with no name. Whatever you prove of it, you prove of every stone.',
  '9.2': 'The new book states laws for every stone. Pour one onto Quicksilver and learn what no instrument has told you.',
  '9.3': 'One law, two stones. A law in the white jar can be poured as often as you like.',
  '9.4': 'There are stones in the world you have not met. Prove this once for the white stone, and it holds for those too.',
  '9.5': 'The Emerald Tablet binds fire to hot and dry. Pour it onto a white stone, and a new law comes out.',
  '9.6': 'All that holds sulphur holds the fire; all that holds the fire is hot. Chain two laws through one white stone.',
  '9.7': 'The Forger has a law of his own. Find his trick first, then show what pyrite really is.',
  '9.8': 'A law with two bottles: every stone that yields to the file scratches every stone that yields to the nail.',
  '9.9': 'A stone cannot answer to both the Sun and the Moon. Show that nothing that shines in the dark is lunar.',
  '9.10': 'Fire and air, the two hot elements. No stone you have met is air-aligned, yet the law must hold for every stone.',
};

// ---------------------------------------------------------------- the Forger's law (9.7)
export const FORGERY_9 = {
  title: 'The Forger’s law',
  sub: 'The Forger copied gold’s recipe from the old book and made it a law for every stone. One step cheats.',
  /** (step: the number the player sees, stepNo) */
  caught: (step: number) =>
    `Caught! Step ${step} distils a law from gold. Distillation needs a white stone, a stone with no name: what holds of gold need not hold of every stone. Pyrite will show it.`,
  wrong: (step: number) => `Step ${step} follows the rules. Look for the step that turns one stone into every stone.`,
  done: 'Now find the truth about pyrite',
} as const;

/** an Opus 9 level that opens with a scene until first won: 9.1, the Alkahest cut scene (WAYS-DESIGN §7) */
export const hasIntro9 = (id: string) => id === '9.1';
export const CUTSCENE_COPY = ALKAHEST_COPY.scene;

// ---------------------------------------------------------------- the Canon (the Notebook's record of laws proved)
export const CANON_COPY = {
  tab: 'Canon',
  title: 'The Canon',
  stamp: 'proved for every stone',
  news: 'Canon',
  empty: 'No law yet. Distil one in an Alkahest seal, and it is written here.',
  lead: 'Every law you have distilled in the outer part of a winning proof. Each holds for every stone: the ones you have met, and the ones you have not.',
  provedIn: (level: string) => `proved in ${level}`,
} as const;

/** the laws a proof distilled on its outer sheet (Distillation lines at depth 0, in dry ink) */
export function canonOf(lines: Proof): Formula[] {
  const wet = wetLines(lines);
  const out: Formula[] = [];
  lines.forEach((l, i) => {
    if (l.depth === 0 && !wet.has(i) && l.source.kind === 'rule' && l.source.rule === 'allI' && !out.some((f) => equals(f, l.formula))) out.push(l.formula);
  });
  return out;
}

// ---------------------------------------------------------------- the first law: the white elixir washes over the codex
/** after the first win of 9.1, the elixir washes over every stone's codex page at once (proposal §5, q9Opus elixirWashSvg) */
export const ELIXIR_LEVEL = '9.1';
export const ELIXIR_COPY = {
  kicker: 'Opus 9 · the first law',
  title: 'One proof, every stone',
  body: 'The white elixir runs over every page of your codex at once: what you proved of the white stone holds of each of them, and of every stone you have not met.',
  canon: 'The law is written in your Notebook’s Canon, stamped “proved for every stone”.',
  done: 'Got it',
} as const;

// ---------------------------------------------------------------- the tome (M4; art and words from q9Opus TOME_COPY)
export const TOME_NEWS = { master: 'Master’s stamp: under par with a page of your own' } as const;
