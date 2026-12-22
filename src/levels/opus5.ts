/**
 * Opus 5 (Caput Corvi) content the curriculum data does not carry: the Forger's speech card (5.4), the
 * Three Doors (5.7), the discussion card (5.3), the Sealed Door (after 5.6) and the win lines.
 * Player-facing copy: second person, Canadian spelling, "Opus" not "World".
 */
import { type Formula, atomsOf, evaluate, key } from '../core/formula';
import { parseC } from './index';
import { SPEAKER_NAME } from '../art/w5Forger';
import { DISCUSSION_7, SEALED_DOOR_II, WIN_LINES_7 } from './opus7';
import { DISCUSSION_8, WIN_LINES_8 } from './opus8';

// ---------------------------------------------------------------- speech cards (5.4; reused in Opus 7)
export interface Speech {
  /** who speaks (shown on the card) */
  speaker: string;
  /** the portrait drawn beside the words */
  portrait: 'forger';
  /** the one line of speech */
  words: string;
  /** what the words claim, as a proposition: the seal picker offers it first, under `label` */
  claim: Formula;
  label: string;
}

/**
 * A speech card stands beside the sheet like the open book, but nothing on it is ever written on the sheet:
 * the only way to use the words is to seal them (Hermetic Seal) and see what follows.
 */
export const SPEECH: Record<string, Speech> = {
  '5.4': {
    speaker: SPEAKER_NAME.forger,
    portrait: 'forger',
    words: 'I have read your notebook, apprentice. Amethyst is ruled by the Sun: your own page says so.',
    claim: parseC('ame.sun'),
    label: 'The Forger’s words',
  },
};

// ---------------------------------------------------------------- Three Doors (5.7)
/** the three goals offered before the level starts; exactly one (the level's goal) follows from the book */
export const DOORS: Record<string, Formula[]> = {
  // the Library (Dec 11): the page is about the emerald's principle (salt), which no instrument reads
  '5.7': ['@star2 > eme.salt', '~eme.salt > ~@star2', '~@star2 > ~eme.salt'].map(parseC),
};

/**
 * A counter-example: values for the atoms (an "imagined stone") under which every premise holds and the
 * conclusion fails, or null if the conclusion follows. Truth tables, so only for small formulas.
 */
export function counterExample(premises: readonly Formula[], conclusion: Formula): { atom: Formula; value: boolean }[] | null {
  const atoms: Formula[] = [];
  for (const p of premises) atomsOf(p, atoms);
  atomsOf(conclusion, atoms);
  const keys = atoms.map(key);
  for (let mask = 0; mask < 1 << keys.length; mask++) {
    const val = (k: string) => ((mask >> keys.indexOf(k)) & 1) === 1;
    if (premises.every((p) => evaluate(p, val)) && !evaluate(conclusion, val)) return atoms.map((atom, i) => ({ atom, value: ((mask >> i) & 1) === 1 }));
  }
  return null;
}

// ---------------------------------------------------------------- one-off screens after a win
export interface Discussion {
  kicker: string;
  title: string;
  /** the recipe to look at (drawn on the card) */
  recipe?: Formula;
  /** questions to talk over before the answer */
  prompts: readonly string[];
  /** the alchemist's answer (shown on request) */
  paras: readonly string[];
  /** 8.4: the two Ways side by side (the answer then shows paras[0], the two ways, and the coda) */
  ways?: readonly { way: 'wet' | 'dry'; title: string; latin: string; text: string }[];
  coda?: string;
  /** the closing button once the answer is shown */
  ok?: string;
}

/** 5.3's discussion card: why anything follows from the Caput Mortuum (and 7.3's, src/levels/opus7.ts) */
export const DISCUSSION: Record<string, Discussion> = {
  ...DISCUSSION_7,
  ...DISCUSSION_8,
  '5.3': {
    kicker: 'From the Archivist’s margin · 5.3',
    title: 'Why may anything follow from the Caput Mortuum?',
    recipe: parseC('ame.blue > ame.sun'),
    prompts: ['Is the recipe “if amethyst is blue, it is ruled by the Sun” true?', 'Could you ever catch it out? What would you need to find?'],
    paras: [
      'The dead head only appears where something impossible has been supposed: a fact and its own bell jar, side by side. The world never holds both, so if a seal reaches ⊥, what you sealed in it cannot be true.',
      'A recipe is only broken by a stone that fits its left flask and fails its right. “If amethyst is blue, it is ruled by the Sun” has no such stone: amethyst is never blue. So the recipe stands, whatever its right flask says.',
      'Multiplication says the same thing from the inside: once you have reached the impossible, nothing more you write can be shown false.',
    ],
  },
};

/** the Sealed Doors: laws you can see but not yet prove; each opens in a later Opus */
export interface SealedDoor {
  id: string;
  /** the level after whose win it appears */
  after: string;
  /** the law, in symbols */
  law: string;
  /** what it says, in words */
  says: string;
  opensIn: string;
}
export const SEALED_DOORS: SealedDoor[] = [
  {
    id: 'door1',
    after: '5.6',
    law: '¬¬A ⊢ A',
    says: 'Two bell jars, one inside the other, should give back the thing itself. You can build a double jar, but you cannot yet take one apart.',
    opensIn: '8.1',
  },
  // Sealed Door II (7.8, the converse; opens in 8.5)
  SEALED_DOOR_II,
];

/** where a level's given premises come from, when it is not just "given" (5.4: the Academy's teaching) */
export const GIVEN_SOURCE: Record<string, string> = { '5.4': 'the Academy', '11.7': 'proved in 11.4' };

/** a line said when the level is won, beside the stars */
export const WIN_LINES: Record<string, string> = {
  ...WIN_LINES_7,
  ...WIN_LINES_8,
  '5.4': 'The mask slips. Whatever he says next, seal it first.',
};
