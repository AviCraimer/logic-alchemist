/**
 * Star challenges: the `star` texts of the curriculum that ask for something beyond three stars and that the game can judge
 * (lead, 21 Dec). Each is judged on a win and remembered (progress.challenges); it never touches stars or par.
 *
 * Left out on purpose: "No hints", "Par" (the third star already); what nobody can judge ("Explain the forgery…"); and what every
 * proof at par does anyway: 1.3 and 4.4 (their instruments only add a step), 6.5 (its bench has one test), 8.3 (one dry step).
 */
import { type Proof, type RuleId, wetLines } from '../core/proof';
import { RECIPES, type RecipeId, SECRETS } from '../core/recipes';
import type { WinRecord } from './library';
import { WET_WAY_CHALLENGE } from './opus8';

/** what the win being judged shows (`marks`: progress.featMarks, this win's included; `slips`: wrong taps in the attempt) */
export interface ChallengeWin {
  lines: Proof;
  win: WinRecord;
  marks: ReadonlySet<string>;
  slips: number;
}
/** the parts of a save a challenge is read from (all optional: any save, however old) */
export interface ChallengeSave {
  challenges?: readonly string[];
  levels: Readonly<Record<string, unknown>>;
  wins?: Readonly<Record<string, readonly WinRecord[]>>;
  featMarks?: readonly string[];
  masterStamp?: readonly string[];
  wetWay?: readonly string[];
  tome?: unknown;
}
export interface Challenge {
  /** what to do, after "Challenge:" */
  text: string;
  met: (w: ChallengeWin) => boolean;
  /** a save from before challenges were kept: does what it stored prove one? */
  proved?: (p: ChallengeSave) => boolean;
  /** shown only once this holds (no spoilers) */
  shown?: (p: ChallengeSave) => boolean;
}

const won = (id: string, ok: (w: WinRecord) => boolean) => (p: ChallengeSave) => (p.wins?.[id] ?? []).some(ok);

const noTest = (id: string, text = 'win without a test.'): Record<string, Challenge> => ({
  [id]: { text, met: (w) => w.win.tests === 0, proved: won(id, (w) => w.tests === 0) },
});

const bothRoads = (marks: ReadonlySet<string>) => ['roads:test', 'roads:notest'].every((m) => marks.has(m));

const RUN_RULE: Partial<Record<RecipeId, RuleId>> = { descension: 'MT', precipitation: 'DS', philosophersStone: 'IP', rebis: 'LEM' };
/** a secret-recipe run: at most `most` steps, with the recipe. `also`: a rule an old record must hold to count (see below) */
const run = (id: string, recipe: RecipeId, most: number, text: string, also?: RuleId): Record<string, Challenge> => {
  const ok = (w: WinRecord) => w.n <= most && w.rules.includes(RUN_RULE[recipe]!);
  const earnedIn = SECRETS.find((x) => x.id === recipe)!.earnedIn;
  return { [id]: { text, met: (w) => ok(w.win), proved: won(id, (w) => ok(w) && (!also || w.rules.includes(also))), shown: (p) => !!p.levels[earnedIn] } };
};
const inSteps = (id: string, recipe: RecipeId, n: number, also?: RuleId) => run(id, recipe, n, `win in ${n} steps with the secret recipe ${RECIPES[recipe].name}.`, also);

export const CHALLENGES: Readonly<Record<string, Challenge>> = {
  '1.4': { text: 'find both shortest proofs, one with a test and one without.', met: (w) => bothRoads(w.marks), proved: (p) => bothRoads(new Set(p.featMarks ?? [])) },
  '2.4': { text: 'win without tapping a step that doesn’t fit.', met: (w) => w.slips === 0 },
  ...noTest('2.5'),
  ...noTest('3.1'),
  ...noTest('3.4'),
  ...noTest('3.6'),
  ...noTest('4.1', 'win without a test. Recall a fact you know.'),
  ...inSteps('5.7', 'descension', 4),
  ...inSteps('5.8', 'precipitation', 3),
  ...noTest('6.2'),
  '7.3': {
    text: 'win without using step 1, the wet ink.',
    met: (w) => !w.lines.some((l) => l.source.kind === 'rule' && l.source.lines.includes(0)),
    // (a step that uses wet ink is wet too: with only the scribe's own step wet, nothing used it)
    proved: won('7.3', (w) => (w.dashed ?? 0) <= 1),
  },
  ...inSteps('7.6', 'precipitation', 8),
  ...inSteps('7.7', 'precipitation', 11),
  // (Sublimation once took its two alembics as one mirror seal, two steps shorter: a record from then has no →I)
  ...inSteps('7.9', 'precipitation', 11, 'impI'),
  ...inSteps('7.12', 'precipitation', 16),
  ...inSteps('8.4', 'philosophersStone', 8),
  // (Rebis once wrote no step of its own: a record from then has no ∨E beside it)
  ...inSteps('8.5', 'rebis', 8, 'orE'),
  ...inSteps('8.6', 'rebis', 8, 'orE'),
  ...inSteps('8.7', 'rebis', 11, 'orE'),
  ...inSteps('8.8', 'philosophersStone', 5),
  '8.9': { text: 'win with “Lodestone is not ruled by the Moon” off the dry way.', met: (w) => WET_WAY_CHALLENGE['8.9']!.met(w.lines), proved: (p) => !!p.wetWay?.includes('8.9') },
  ...run('10.5', 'precipitation', 14, 'beat par with the secret recipe Precipitation.'),
  '11.6': {
    text: 'beat par with a page of your own Tome.',
    met: (w) => w.win.n < 14 && w.lines.some((l, i) => l.source.kind === 'tome' && !wetLines(w.lines).has(i)),
    proved: (p) => !!p.masterStamp?.includes('11.6'),
    shown: (p) => !!p.tome,
  },
};

/** met on this save: remembered, or proved by what the save kept before challenges were remembered */
export const challengeMet = (p: ChallengeSave, id: string): boolean => !!p.challenges?.includes(id) || !!CHALLENGES[id]?.proved?.(p);

/** a level's challenge as this player may see it, or null */
export function challengeOf(p: ChallengeSave, id: string): { text: string; met: boolean } | null {
  const c = CHALLENGES[id];
  if (!c) return null;
  const met = challengeMet(p, id);
  return met || (c.shown?.(p) ?? true) ? { text: c.text, met } : null;
}
