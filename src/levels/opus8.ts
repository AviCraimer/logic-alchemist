/**
 * Opus 8 (Via Sicca, the dry way) content the curriculum data does not carry (curriculum OPUS-8-PROPOSAL.md):
 * the level intros, the Liber Mutus, the Sealed Doors opening (8.1, 8.5), the 8.4 discussion card and the 8.5
 * margin card (the two Ways: the dry way, via sicca, and the wet way, via humida), the wet-way challenges (8.3, 8.9), the finale after 8.10 and the secret level B.1 (Dummett's Choice).
 * Player-facing copy: second person, Canadian spelling, "Opus" not "World".
 */
import { type Formula, type Sameness, eqFor, equals } from '../core/formula';
import { type Proof, dryWayLines, isDryRuleStep, wetLines } from '../core/proof';
import { WAYS_COPY } from './waysCopy';
import type { LevelDef } from './index';
import { parseC } from './index';

/** the Opus 8 levels in play order (B.1, the secret level, is not one of them) */
export const OPUS8_MAIN = ['8.1', '8.2', '8.3', '8.4', '8.5', '8.6', '8.7', '8.8', '8.9', '8.10'] as const;
/** the secret level */
export const SECRET_LEVEL = 'B.1';
/** an Opus 8 level that opens with an intro card until first won (8.1: the Sealed Door is the level; B.1: the secret door) */
export const hasIntro8 = (id: string) => id === '8.1' || id === 'B.1';
/** the finale's level: its first win brings the finale (the Alkahest, the universal solvent) */
export const FINALE_LEVEL = '8.10';

// ---------------------------------------------------------------- intros (the level-start line above the sheet)
export const INTROS_8: Record<string, string> = {
  '8.1': 'The silent book opens on a double jar: the lock of the Sealed Door. Tonight, you walk the dry way.',
  // 8.2 Three Jars (Workbench v2, wet only): the coin is frozen wet side up
  '8.2': 'Three bell jars over Silver’s fire, and the coin has frozen on its wet side. The quick lift of the dry way will not work here. Cover the fire and let it rot instead.',
  '8.3': 'An old recipe about pyrite’s hidden principle, written backwards. Suppose its bell jar, and see what the dry way can do with the ruin.',
  '8.4': 'Session VIII left a question: no one can deny “☿Ⅱ or not ☿Ⅱ”. Can anyone prove it?',
  '8.5': 'Lodestone, the stone that pulls iron. Behind the second Sealed Door, a recipe wants to become a dumbbell.',
  '8.6': 'Silver and its Moon, and no burnisher in the library. Two pages cover both ways its lustre could fall.',
  '8.7': 'The page jars a conjunction of two facts. Opus 5’s gates stopped short of this one; the dry way goes through.',
  '8.8': 'A page with a single sign, written twice: if not ✶Ⅳ, then ✶Ⅳ. The serpent eats its tail.',
  // the Library (Dec 11): the crossed-out recipe is a given now (its plate is no longer a page of the volume)
  '8.9': 'A crossed-out recipe about lodestone is in your proof. A broken recipe still says something. What?',
  '8.10': 'The last plate: a recipe that feeds on its own conclusion (Peirce’s law), and the last sign in the Notebook.',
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
  lead: 'The silent book has no words: only glass and signs. Each plate you add becomes a step in your proof.',
  blank: (n: string) => `Plate ${n} is blank: nothing is given. The goal comes from nothing at all.`,
  toggleOn: 'Read it aloud',
  toggleOff: 'Hide the words',
};

// ---------------------------------------------------------------- the Sealed Doors open
/** a Sealed Door's opening: the level whose win opens it (Door I in 8.1, Door II in 8.5) */
export const DOOR_OPENS: Record<string, { door: 'door1' | 'door2'; n: 1 | 2 }> = {
  '8.1': { door: 'door1', n: 1 },
  '8.5': { door: 'door2', n: 2 },
};

// ---------------------------------------------------------------- discussion and margin cards
/** 8.4's card (the two Ways: Brouwer's wet way, Hilbert's dry way) and 8.5's margin card, from WAYS_COPY */
export const DISCUSSION_8 = {
  '8.4': {
    ...WAYS_COPY.card83,
    recipe: parseC('@mercury1 + ~@mercury1'),
    /** the two ways side by side (the wet way first: it stops at line 8) */
    ways: [
      { way: 'wet' as const, title: 'The wet way', latin: WAYS_COPY.wetLatin, text: 'Its masters accept a dumbbell only when you can point to the full bulb. They stop at step 8, the double jar.' },
      { way: 'dry' as const, title: 'The dry way', latin: WAYS_COPY.dryLatin, text: 'Its masters say a thing whose denial is impossible simply holds, and take step 9.' },
    ],
    coda: WAYS_COPY.card83.paras[3]!,
    ok: 'Both ways',
  },
  '8.5': WAYS_COPY.card84,
};

/** a line said when an Opus 8 level is won, beside the stars */
export const WIN_LINES_8: Record<string, string> = {
  '8.1': 'One rectification, quickly done: the jars are lifted.',
  '8.5': 'A recipe and its dumbbell are one thing, said two ways.',
  '8.8': 'The serpent has eaten its tail. The fixed stars rule the lodestone.',
  '8.10': 'The last sign is read.',
  'B.1': WAYS_COPY.winB1,
};

// ---------------------------------------------------------------- the two Ways: the dry way's mark, the wet-way challenges
/** the lines on the dry way (B12): the dry steps themselves (Rectification, Revivification, Rebis, classical Inversion), and every line on it */
export function dryWayMarks(proof: Proof): { steps: Set<number>; onWay: Set<number> } {
  const onWay = dryWayLines(proof);
  const steps = new Set<number>();
  for (const i of onWay) if (isDryRuleStep(proof, i)) steps.add(i);
  return { steps, onWay };
}

/** a finished sheet is of the wet way when no dry step reaches its goal line (the masters of the wet way would sign it) */
export function proofWetWay(proof: Proof, goal: Formula, orderFree?: Sameness): boolean {
  const eq = eqFor(orderFree);
  const { onWay } = dryWayMarks(proof);
  const wet = wetLines(proof);
  return proof.some((l, i) => l.depth === 0 && !wet.has(i) && eq(l.formula, goal) && !onWay.has(i));
}

/** the wet-way challenges (curriculum §5): checked on a winning sheet */
export const WET_WAY_CHALLENGE: Record<string, { text: string; met: (proof: Proof) => boolean }> = {
  '8.3': {
    text: WAYS_COPY.challenge82,
    met: (proof) => dryWayMarks(proof).onWay.size === 1,
  },
  '8.9': {
    text: WAYS_COPY.challenge88,
    met: (proof) => {
      const moon = parseC('~lod.moon');
      const { onWay } = dryWayMarks(proof);
      return proof.some((l, i) => l.depth === 0 && equals(l.formula, moon) && !onWay.has(i));
    },
  },
};

// ---------------------------------------------------------------- B.1, the secret level
/**
 * B.1 opens when every Opus 8 level (8.1–8.10) is finished at par or under (curriculum, open question 5: provisional).
 * A save that had already opened it before 8.2 Three Jars existed keeps it open (SECRET_KEPT, set by the v14 migration).
 */
export const SECRET_KEPT = 'secret:B.1';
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
    { level: '8.4', lines: 8 },
    { level: '8.5', lines: 10 },
    { level: '8.6', lines: 10 },
    { level: '8.7', lines: 13 },
    { level: '8.8', lines: 5 },
    { level: '8.9', lines: 10 },
    { level: '8.10', lines: 9 },
  ],
  // Workbench v2 (provisional, until the curriculum re-checks them): Rebis writes A ∨ ¬A as a step, one line more
  rebis: [
    { level: '8.5', lines: 8 },
    { level: '8.6', lines: 8 },
    { level: '8.7', lines: 11 },
  ],
  inversion: [
    { level: '5.9', lines: 2, replay: true },
    { level: '5.10', lines: 2, replay: true },
  ],
};
