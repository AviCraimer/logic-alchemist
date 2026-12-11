/**
 * Opus 8 (The Philosopher's Stone) content the curriculum data does not carry (curriculum OPUS-8-PROPOSAL.md):
 * the level intros, the Liber Mutus, the Sealed Doors opening (8.1, 8.4), the 8.3 discussion card and the 8.4
 * margin card, the Pure challenges (8.2, 8.8), the finale after 8.9 and the secret level B.1 (Dummett's Choice).
 * Player-facing copy: second person, Canadian spelling, "Opus" not "World".
 */
import { type Formula, eqFor, equals } from '../core/formula';
import { type Proof, classicalInversion, stoneLines, wetLines } from '../core/proof';
import type { LevelDef } from './index';
import { parseC } from './index';

/** the Opus 8 levels in play order (B.1, the secret level, is not one of them) */
export const OPUS8_MAIN = ['8.1', '8.2', '8.3', '8.4', '8.5', '8.6', '8.7', '8.8', '8.9'] as const;
/** the secret level */
export const SECRET_LEVEL = 'B.1';
/** an Opus 8 level that opens with an intro card until first won (8.1: the Sealed Door is the level; B.1: the secret door) */
export const hasIntro8 = (id: string) => id === '8.1' || id === 'B.1';
/** the finale's level: its first win brings the Philosopher's Stone */
export const FINALE_LEVEL = '8.9';

// ---------------------------------------------------------------- intros (the level-start line above the sheet)
export const INTROS_8: Record<string, string> = {
  '8.1': 'The silent book opens on a double jar: the lock of the Sealed Door. A new card lies beside it.',
  '8.2': 'An old recipe about pyrite’s hidden principle, written backwards. Suppose its bell jar, and see what the Stone can do with the ruin.',
  '8.3': 'Session VIII left a question: no one can deny “☿Ⅱ or not ☿Ⅱ”. Can anyone prove it?',
  '8.4': 'Lodestone, the stone that pulls iron. Behind the second Sealed Door, a recipe wants to become a dumbbell.',
  '8.5': 'Silver and its Moon, and no burnisher in the library. Two pages cover both ways its lustre could fall.',
  '8.6': 'The page jars a flask of two facts. Opus 5’s gates stopped short of this one; the Stone goes through.',
  '8.7': 'A page with a single sign, written twice: if not ✶Ⅳ, then ✶Ⅳ. The serpent eats its tail.',
  // the Library (Dec 11): the crossed-out recipe is a given now (its plate is no longer a page of the volume)
  '8.8': 'A crossed-out recipe about lodestone is on your sheet. A broken recipe still says something. What?',
  '8.9': 'The last plate: a recipe that feeds on its own conclusion, and the last sign in the Notebook.',
  'B.1': 'A blank page, and two recipes about gold and silver. “Of any two recipes, one of them works.”',
};

// ---------------------------------------------------------------- the Liber Mutus
/** every Opus 8 book page is a plate of the Liber Mutus, the silent book: shown as a picture only (no words) */
export const isMutus = (L: Pick<LevelDef, 'world'>) => L.world === 8;
export const MUTUS_TITLE = 'Liber Mutus';
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
/** a level's plate of the Liber Mutus, numbered through the book in play order (8.1 is Plate I; B.1, Plate X) */
export const plateNumeral = (levelId: string) => ROMAN[[...OPUS8_MAIN, 'B.1'].indexOf(levelId as (typeof OPUS8_MAIN)[number])] ?? '';
export const MUTUS_COPY = {
  dialog: 'The Liber Mutus is open',
  lead: 'The silent book has no words: only glass and signs. Each plate you add becomes a line on your sheet.',
  blank: (n: string) => `Plate ${n} is blank: nothing is given. The goal comes from nothing at all.`,
  toggleOn: 'Read it aloud',
  toggleOff: 'Hide the words',
};

// ---------------------------------------------------------------- the Sealed Doors open
/** a Sealed Door's opening: the level whose win opens it (Door I in 8.1, Door II in 8.4) */
export const DOOR_OPENS: Record<string, { door: 'door1' | 'door2'; n: 1 | 2 }> = {
  '8.1': { door: 'door1', n: 1 },
  '8.4': { door: 'door2', n: 2 },
};

// ---------------------------------------------------------------- discussion and margin cards
export const DISCUSSION_8 = {
  '8.3': {
    kicker: 'The two schools · 8.3',
    title: 'Your proof shows “☿Ⅱ or not ☿Ⅱ”. Which bulb holds?',
    recipe: parseC('@mercury1 + ~@mercury1'),
    prompts: ['Which bulb of your dumbbell holds?', 'Does your sheet tell you?'],
    paras: [
      'It does not. You showed that denying the dumbbell rots; you never found which bulb is full.',
      'The Constructors accept a dumbbell only when you can point to the full bulb. They stop at line 8, the double jar.',
      'The Stone-Bearers say a thing whose denial is impossible simply holds, and take line 9.',
      'Both schools are honest; the Academy keeps both books. (L. E. J. Brouwer and David Hilbert argued about exactly this in the 1920s.)',
    ],
  },
  '8.4': {
    kicker: 'From the Archivist’s margin · 8.4',
    title: 'One drop is enough',
    prompts: ['Look at your sheet: which lines carry the Stone’s red speck?', 'Could the work inside the seal have been done without the Stone?'],
    paras: [
      'Only the last line needed the Stone. That is no accident.',
      'Whatever the Stone-Bearers can prove from a page, the Constructors can prove under two bell jars. One drop of Purification at the very end turns that into the thing itself.',
      'Valery Glivenko proved this in 1929.',
      'Sometimes a drop in the middle is shorter, as you will see.',
    ],
  },
};

/** a line said when an Opus 8 level is won, beside the stars */
export const WIN_LINES_8: Record<string, string> = {
  '8.1': 'The door was never locked by a law you lacked. It was waiting for the Stone.',
  '8.4': 'A recipe and its dumbbell are one thing, said two ways.',
  '8.7': 'The serpent has eaten its tail. The fixed stars rule the lodestone.',
  '8.9': 'The last sign is read.',
  'B.1': 'Of any two recipes, one of them works. Only the Stone could say so.',
};

// ---------------------------------------------------------------- the Stone mark and the Pure challenges
/** lines touched by the Stone (B12), and the drops themselves (the classical steps) */
export function stoneMarks(proof: Proof): { drops: Set<number>; touched: Set<number> } {
  const touched = stoneLines(proof);
  const drops = new Set<number>();
  for (const i of touched) {
    const s = proof[i]!.source;
    if (s.kind === 'rule' && (s.rule === 'DNE' || s.rule === 'IP' || s.rule === 'LEM' || classicalInversion(proof, i))) drops.add(i);
  }
  return { drops, touched };
}

/** a finished sheet is Pure when the Stone never touched its goal line (the Constructors would sign it) */
export function proofPure(proof: Proof, goal: Formula, orderFree?: boolean): boolean {
  const eq = eqFor(orderFree);
  const { touched } = stoneMarks(proof);
  const wet = wetLines(proof);
  return proof.some((l, i) => l.depth === 0 && !wet.has(i) && eq(l.formula, goal) && !touched.has(i));
}

/** the Pure challenges (curriculum §5): checked on a winning sheet */
export const PURE_CHALLENGE: Record<string, { text: string; met: (proof: Proof) => boolean }> = {
  '8.2': {
    text: 'Pure: finish with only one line touched by the Stone.',
    met: (proof) => stoneMarks(proof).touched.size === 1,
  },
  '8.8': {
    text: 'Pure: keep “Lodestone is not ruled by the Moon” free of the Stone.',
    met: (proof) => {
      const moon = parseC('~lod.moon');
      const { touched } = stoneMarks(proof);
      return proof.some((l, i) => l.depth === 0 && equals(l.formula, moon) && !touched.has(i));
    },
  },
};

// ---------------------------------------------------------------- B.1, the secret level
/** B.1 opens when every Opus 8 level (8.1–8.9) is finished at par or under (curriculum, open question 5: provisional) */
export function secretUnlocked(levels: Record<string, { bestLines: number } | undefined>, parOf: (id: string) => number | undefined): boolean {
  return OPUS8_MAIN.every((id) => {
    const p = levels[id];
    const par = parOf(id);
    return !!p && par !== undefined && p.bestLines <= par;
  });
}

/** how many Opus 8 levels are at par or under (the secret door's hint) */
export function atParCount(levels: Record<string, { bestLines: number } | undefined>, parOf: (id: string) => number | undefined): number {
  return OPUS8_MAIN.filter((id) => {
    const p = levels[id];
    const par = parOf(id);
    return !!p && par !== undefined && p.bestLines <= par;
  }).length;
}

// ---------------------------------------------------------------- Grimoire runs (curriculum §6: under-par routes)
export const RUNS_8: Record<string, { level: string; lines: number; replay?: boolean }[]> = {
  philosophersStone: [
    { level: '8.3', lines: 8 },
    { level: '8.4', lines: 10 },
    { level: '8.5', lines: 10 },
    { level: '8.6', lines: 13 },
    { level: '8.7', lines: 5 },
    { level: '8.8', lines: 10 },
    { level: '8.9', lines: 9 },
  ],
  rebis: [
    { level: '8.4', lines: 7 },
    { level: '8.5', lines: 7 },
    { level: '8.6', lines: 10 },
  ],
  inversion: [
    { level: '5.9', lines: 2, replay: true },
    { level: '5.10', lines: 2, replay: true },
  ],
};
