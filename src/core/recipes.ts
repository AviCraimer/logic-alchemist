/**
 * Recipe cards: inference rules as schemas over flat ink shapes (metavariables),
 * plus the binding engine behind the card interaction:
 *
 *   select a card → pick an ingredient → click the row you think fits it.
 *
 * Nothing is pre-highlighted. A bind either succeeds (the shapes on the card are
 * stamped with that row's facts) or fails with a mismatch that reveals nothing
 * beyond "this glass won't seat" or "this clashes with an earlier binding".
 */
import { type BinaryKind, type Eq, type Formula, HIDDEN_CAP_TEXT, type Sameness, WHITE_PRED, conjunctsOf, eqFor, equals, isHidden, isWhiteStone, lidsOpen, pourBottle, subst } from './formula';
import { freeBottle, placesOf, volatilise } from './places';
import { fixable, pouchBook, pouchFor, pouchScope, pouchStays } from './pouches';
import {
  type Cursor,
  type Line,
  type Proof,
  type RuleId,
  type Structure,
  endCursor,
  lineAccessible,
  structure,
  subproofAccessible,
  subproofEnd,
} from './proof';

export type Meta = 'tri' | 'sq' | 'pent' | 'rho';
export const METAS: readonly Meta[] = ['tri', 'sq', 'pent', 'rho'];
export const META_NAME: Record<Meta, string> = {
  tri: 'triangle',
  sq: 'square',
  pent: 'pentagon',
  rho: 'golden rhombus',
};

export type Pattern =
  | { readonly kind: 'meta'; readonly m: Meta }
  | { readonly kind: 'bot' }
  | { readonly kind: 'not'; readonly arg: Pattern }
  | { readonly kind: BinaryKind; readonly left: Pattern; readonly right: Pattern }
  /** Opus 9: a ∀ jar (the whole law is held in meta m) */
  | { readonly kind: 'jar'; readonly m: Meta }
  /** Opus 9: the jar in m poured onto the stone the player chooses (Choice.term): Decantation's result */
  | { readonly kind: 'pour'; readonly m: Meta }
  /** Opus 9: an Alkahest seal's first line, the White Stone (held in meta m as its white(wsN) line) */
  | { readonly kind: 'white'; readonly m: Meta }
  /** Opus 9: the fact in `of` with the White Stone in `by` turned into a bottle under a white jar: Distillation's result */
  | { readonly kind: 'distil'; readonly of: Meta; readonly by: Meta }
  /** Opus 11: an ∃ jar (held whole in meta m), and Fixation's result: what it says, of its Hidden Stone */
  | { readonly kind: 'exjar'; readonly m: Meta }
  | { readonly kind: 'fix'; readonly m: Meta }
  /** Opus 11: any step that names a stone, and Volatilisation's result: a red jar over it, the chosen places its bottle */
  | { readonly kind: 'about'; readonly m: Meta }
  | { readonly kind: 'vol'; readonly m: Meta };

export type Ingredient =
  | { readonly kind: 'line'; readonly pattern: Pattern }
  | { readonly kind: 'seal'; readonly assume: Pattern; readonly reach: Pattern };

export type RecipeId =
  | 'separation'
  | 'conjunction'
  | 'dissolution'
  | 'twinRetorts'
  | 'projection'
  | 'alembic'
  | 'calcination'
  | 'pelican'
  | 'annihilation'
  | 'ashes'
  | 'bondForge'
  | 'bondCrossL'
  | 'bondCrossR'
  | 'philosophersStone'
  | 'descension'
  | 'precipitation'
  | 'precipitationR'
  /**
   * Opus 8: Rectification, a two-way card: ⊢ lifts two jars (¬¬E, the first step of the dry way), ⊣ puts two jars over a
   * step (rectificationI, ¬¬I, wet-safe). Rebis (LEM) and Inversion (De Morgan, four shapes) are secret recipes, on the
   * backs of Separation and Rectification.
   */
  | 'rectification'
  | 'rectificationI'
  | 'rebis'
  | 'inversion'
  | 'inversionOr'
  | 'inversionBack'
  | 'inversionBackOr'
  /** Opus 9: Decantation (∀E) and Distillation (∀I, closes an Alkahest seal) */
  | 'decantation'
  | 'distillation'
  /** Opus 11: Volatilisation (∃I) and Fixation (∃E) */
  | 'volatilisation'
  | 'fixation';

export interface Recipe {
  readonly id: RecipeId;
  readonly rule: RuleId;
  /** period name, after Ripley's gates where one fits */
  readonly name: string;
  readonly tool: ToolIcon;
  readonly have: readonly Ingredient[];
  /** one or more results; if several, the player picks one */
  readonly make: readonly Pattern[];
  readonly explain: string;
  readonly note?: string;
  /**
   * A secret recipe (Opus 5 on; once "the Grimoire"): earned by proving the pattern once with the basic rules, then on
   * the back of its card (CARD_BACK) in any later level and on replays; Revivification is a way to break a seal instead.
   * Never in a level's own recipe box (L.cards), so par never counts it. Its rule is a derived one (MT, DS, …).
   */
  readonly grimoire?: boolean;
  /** the card the rail shows for this one (precipitationR is Precipitation used the other way round) */
  readonly shownAs?: RecipeId;
}

export type ToolIcon =
  | 'separate'
  | 'fuse'
  | 'blend'
  | 'cases'
  | 'catalyse'
  | 'assume'
  | 'alembic'
  | 'calcine'
  | 'negate'
  | 'pelican'
  | 'putrefy'
  | 'multiply'
  | 'descend'
  | 'precipitate'
  /** Opus 6 (src/art/w6Tools.ts): Sublimation, Cibation forth and back */
  | 'sublime'
  | 'cibate'
  | 'cibateBack'
  /** Opus 8 (src/art/w8Tools.ts): Rectification (the art key is still 'purify'), Revivification, Rebis, Inversion */
  | 'purify'
  | 'revive'
  | 'rebis'
  | 'invert'
  /** Opus 9 (src/art/qTincture.ts Q_TOOL_PATHS, to be wired in M2): Decantation, Distillation */
  | 'decant'
  | 'distil'
  /** Opus 11 (qTincture Q_TOOL_PATHS tinge, witness): Volatilisation, Fixation */
  | 'volatilise'
  | 'fix';

// ---------------------------------------------------------------- pattern helpers
const M = (m: Meta): Pattern => ({ kind: 'meta', m });
const T = M('tri');
const Q = M('sq');
const P = M('pent');
const pAnd = (left: Pattern, right: Pattern): Pattern => ({ kind: 'and', left, right });
const pOr = (left: Pattern, right: Pattern): Pattern => ({ kind: 'or', left, right });
const pImp = (left: Pattern, right: Pattern): Pattern => ({ kind: 'imp', left, right });
const pIff = (left: Pattern, right: Pattern): Pattern => ({ kind: 'iff', left, right });
const pNot = (arg: Pattern): Pattern => ({ kind: 'not', arg });
const pBot: Pattern = { kind: 'bot' };
const line = (pattern: Pattern): Ingredient => ({ kind: 'line', pattern });
const seal = (assume: Pattern, reach: Pattern): Ingredient => ({ kind: 'seal', assume, reach });

export const RECIPES: Record<RecipeId, Recipe> = {
  separation: {
    id: 'separation',
    rule: 'andE',
    name: 'Separation',
    tool: 'separate',
    have: [line(pAnd(T, Q))],
    make: [T, Q],
    explain: 'From a conjunction of two things, take either one out.',
    note: 'Pick the side you need: both are allowed.',
  },
  conjunction: {
    id: 'conjunction',
    rule: 'andI',
    name: 'Conjunction',
    tool: 'fuse',
    have: [line(T), line(Q)],
    make: [pAnd(T, Q)],
    explain: 'Two steps you have go into one conjunction together.',
  },
  dissolution: {
    id: 'dissolution',
    rule: 'orI',
    name: 'Dissolution',
    tool: 'blend',
    have: [line(T)],
    make: [pOr(T, Q), pOr(Q, T)],
    explain: 'From one thing you have, make a dumbbell with anything at all on the other side.',
    note: 'The dotted side is your free choice.',
  },
  twinRetorts: {
    id: 'twinRetorts',
    rule: 'orE',
    name: 'Twin Retorts',
    tool: 'cases',
    have: [line(pOr(T, Q)), seal(T, P), seal(Q, P)],
    make: [P],
    explain: 'If either side of the dumbbell leads to the same thing, you have that thing.',
    note: 'Two sealed flasks: one per side.',
  },
  projection: {
    id: 'projection',
    rule: 'impE',
    name: 'Projection',
    tool: 'catalyse',
    have: [line(pImp(T, Q)), line(T)],
    make: [Q],
    explain: 'With an alembic and the thing in its heated flask, you get what it distils into.',
  },
  alembic: {
    id: 'alembic',
    rule: 'impI',
    name: 'Alembic',
    tool: 'alembic',
    have: [seal(T, Q)],
    make: [pImp(T, Q)],
    explain: 'Break the seal you are working in. If its sealed fact leads to something, you may write the alembic.',
    note: 'Create a seal with the Hermetic Seal on your bench.',
  },
  calcination: {
    id: 'calcination',
    rule: 'notI',
    name: 'Calcination',
    tool: 'calcine',
    have: [seal(T, pBot)],
    make: [pNot(T)],
    explain: 'If assuming something leaves only the Caput Mortuum (⊥), it must be false: put it under the jar.',
    note: 'Create a seal with the Hermetic Seal on your bench.',
  },
  pelican: {
    id: 'pelican',
    rule: 'R',
    name: 'Pelican',
    tool: 'pelican',
    have: [line(T)],
    make: [T],
    explain: 'Repeat a step you can reach: above you, or outside the flask you are in.',
    note: 'Never from inside a broken seal.',
  },
  annihilation: {
    id: 'annihilation',
    rule: 'notE',
    name: 'Putrefaction',
    tool: 'putrefy',
    have: [line(T), line(pNot(T))],
    make: [pBot],
    explain: 'A thing and its jarred opposite rot together and leave only the Caput Mortuum (⊥).',
    note: 'Tap the two steps in either order.',
  },
  ashes: {
    id: 'ashes',
    rule: 'X',
    name: 'Multiplication',
    tool: 'multiply',
    have: [line(pBot)],
    make: [T],
    explain: 'From the Caput Mortuum (⊥), anything at all may be drawn.',
    note: 'What comes out is your free choice.',
  },
  bondForge: {
    id: 'bondForge',
    rule: 'iffI',
    name: 'Sublimation',
    tool: 'sublime',
    // Workbench v2: a plain recipe from two opposite alembics (the mirror pair is gone)
    have: [line(pImp(T, Q)), line(pImp(Q, T))],
    make: [pIff(T, Q)],
    explain: 'Two alembics running in opposite directions make a twin alembic.',
    note: 'Tap the two alembics: the first one’s left flask becomes the left of the bond.',
  },
  bondCrossL: {
    id: 'bondCrossL',
    rule: 'iffE',
    name: 'Cibation',
    tool: 'cibate',
    have: [line(pIff(T, Q)), line(T)],
    make: [Q],
    explain: 'Feed the left flask (△): the bond gives the right one (□).',
  },
  bondCrossR: {
    id: 'bondCrossR',
    rule: 'iffE',
    name: 'Cibation',
    tool: 'cibateBack',
    have: [line(pIff(T, Q)), line(Q)],
    make: [T],
    explain: 'Feed the right flask (□): the bond gives the left one (△).',
    // one card on the rail: Cibation run back (its switch set to "back")
    shownAs: 'bondCrossL',
  },
  philosophersStone: {
    id: 'philosophersStone',
    rule: 'IP',
    name: 'Revivification',
    tool: 'revive',
    have: [seal(pNot(T), pBot)],
    make: [T],
    explain: 'If sealing the bell jar of a thing leaves only the Caput Mortuum (⊥), the thing itself comes back.',
    note: 'A secret recipe you proved in 8.3. It breaks a seal that holds a bell jar and ends in the Caput Mortuum.',
    grimoire: true,
  },
  rectification: {
    id: 'rectification',
    rule: 'DNE',
    name: 'Rectification',
    tool: 'purify',
    have: [line(pNot(pNot(T)))],
    make: [T],
    // the designer's WAYS_COPY.ruleCaption + ruleCard, and the card hint (WAYS-DESIGN.md §3, §4)
    explain: 'Two jars, one inside the other: lift them off together, and the thing itself is left. If it is impossible that the thing is impossible, the thing holds. Lifting them is the first step of the dry way: the wet way never takes it.',
    note: 'A step of the dry way: the new step, and every step resting on it, carries the dry mark.',
  },
  rectificationI: {
    id: 'rectificationI',
    rule: 'DNI',
    name: 'Rectification',
    tool: 'purify',
    have: [line(T)],
    make: [pNot(pNot(T))],
    explain: 'Put two jars over a step: if a thing holds, it is impossible that it is impossible. Both ways may take this.',
    // one card in the box: Rectification run the other way (its switch on ⊣)
    shownAs: 'rectification',
  },
  rebis: {
    id: 'rebis',
    rule: 'LEM',
    name: 'Rebis',
    tool: 'rebis',
    // Workbench v2: the single step A ∨ ¬A, from nothing (take it into the Twin Retorts to split on A)
    have: [],
    make: [pOr(T, pNot(T))],
    explain: 'A thing or its bell jar: one of them always holds. Choose the thing, and the dumbbell is yours.',
    note: 'A secret recipe you proved in 8.4. Take the dumbbell into the Twin Retorts to work each case.',
    grimoire: true,
  },
  inversion: {
    id: 'inversion',
    rule: 'DEM',
    name: 'Inversion',
    tool: 'invert',
    have: [line(pNot(pAnd(T, Q)))],
    make: [pOr(pNot(T), pNot(Q))],
    explain: 'Turn a bell jar inside out: over a conjunction it becomes a dumbbell of jars, over a dumbbell a conjunction of jars, and back.',
    note: 'A secret recipe you proved in 8.7. The card fits itself to the step you tap.',
    grimoire: true,
  },
  inversionOr: {
    id: 'inversionOr',
    rule: 'DEM',
    name: 'Inversion',
    tool: 'invert',
    have: [line(pNot(pOr(T, Q)))],
    make: [pAnd(pNot(T), pNot(Q))],
    explain: 'Turn a bell jar inside out: over a conjunction it becomes a dumbbell of jars, over a dumbbell a conjunction of jars, and back.',
    note: 'A secret recipe you proved in 8.7. The card fits itself to the step you tap.',
    grimoire: true,
    shownAs: 'inversion',
  },
  inversionBack: {
    id: 'inversionBack',
    rule: 'DEM',
    name: 'Inversion',
    tool: 'invert',
    have: [line(pOr(pNot(T), pNot(Q)))],
    make: [pNot(pAnd(T, Q))],
    explain: 'Turn a bell jar inside out: over a conjunction it becomes a dumbbell of jars, over a dumbbell a conjunction of jars, and back.',
    note: 'A secret recipe you proved in 8.7. The card fits itself to the step you tap.',
    grimoire: true,
    shownAs: 'inversion',
  },
  inversionBackOr: {
    id: 'inversionBackOr',
    rule: 'DEM',
    name: 'Inversion',
    tool: 'invert',
    have: [line(pAnd(pNot(T), pNot(Q)))],
    make: [pNot(pOr(T, Q))],
    explain: 'Turn a bell jar inside out: over a conjunction it becomes a dumbbell of jars, over a dumbbell a conjunction of jars, and back.',
    note: 'A secret recipe you proved in 8.7. The card fits itself to the step you tap.',
    grimoire: true,
    shownAs: 'inversion',
  },
  decantation: {
    id: 'decantation',
    rule: 'allE',
    name: 'Decantation',
    tool: 'decant',
    have: [line({ kind: 'jar', m: 'tri' })],
    make: [{ kind: 'pour', m: 'tri' }],
    explain: 'Pour the white tincture onto one stone: the bottle becomes that stone wherever it stands, and its jar lifts away (on a shared lid, the other bottles stay).',
    note: 'Choose the stone: any stone of your bench, or the white stone of a seal you are working in.',
  },
  distillation: {
    id: 'distillation',
    rule: 'allI',
    name: 'Distillation',
    tool: 'distil',
    have: [seal({ kind: 'white', m: 'rho' }, Q)],
    make: [{ kind: 'distil', of: 'sq', by: 'rho' }],
    explain: 'Break the Alkahest seal: what you proved of the white stone holds of every stone. The white stone dissolves into white tincture, and the white jar closes over the step.',
    note: 'Create the seal with the Alkahest on your bench. The white stone can’t leave its seal.',
  },
  volatilisation: {
    id: 'volatilisation',
    rule: 'exI',
    name: 'Volatilisation',
    tool: 'volatilise',
    have: [line({ kind: 'about', m: 'tri' })],
    make: [{ kind: 'vol', m: 'tri' }],
    explain: 'If this stone has it, then some stone has it. The stone goes up as red vapour, which condenses into a bottle of red tincture, and the red jar closes over the step.',
    note: 'Choose which of its places melt. Places you leave stay the real stone.',
  },
  fixation: {
    id: 'fixation',
    rule: 'exE',
    name: 'Fixation',
    tool: 'fix',
    have: [line({ kind: 'exjar', m: 'tri' })],
    make: [{ kind: 'fix', m: 'tri' }],
    explain: 'Some stone has it, but which? Fixation writes it of a Hidden Stone: a velvet pouch, numbered for its ∃ step. The same ∃ step always gives the same pouch.',
    note: 'A pouch found inside a seal can’t leave it, and a pouch never stands in the goal or in your tome.',
  },
  descension: {
    id: 'descension',
    rule: 'MT',
    name: 'Descension',
    tool: 'descend',
    have: [line(pImp(T, Q)), line(pNot(Q))],
    make: [pNot(T)],
    explain: 'An alembic whose right flask is jarred: its left flask goes under the jar too.',
    note: 'A secret recipe you proved in 5.5.',
    grimoire: true,
  },
  precipitation: {
    id: 'precipitation',
    rule: 'DS',
    name: 'Precipitation',
    tool: 'precipitate',
    have: [line(pOr(T, Q)), line(pNot(T))],
    make: [Q],
    explain: 'A dumbbell with one bulb jarred: the other bulb settles out.',
    note: 'A secret recipe you proved in 5.8. Either bulb may be the jarred one.',
    grimoire: true,
  },
  precipitationR: {
    id: 'precipitationR',
    rule: 'DS',
    name: 'Precipitation',
    tool: 'precipitate',
    have: [line(pOr(T, Q)), line(pNot(Q))],
    make: [T],
    explain: 'A dumbbell with one bulb jarred: the other bulb settles out.',
    note: 'A secret recipe you proved in 5.8. Either bulb may be the jarred one.',
    grimoire: true,
    shownAs: 'precipitation',
  },
};

/**
 * The secret recipes, in the order they are earned, with the level that earns each (Workbench v2: no Grimoire). Each is
 * the back of a card (`front`), except Revivification, a way to break a Hermetic Seal (`front` absent).
 */
export interface SecretRecipe {
  readonly id: RecipeId;
  readonly earnedIn: string;
  readonly law: string;
  readonly rule: string;
  /** the card whose back it is; absent for Revivification (a closer on the Hermetic Seal's close bar) */
  readonly front?: RecipeId;
}
export const SECRETS: readonly SecretRecipe[] = [
  { id: 'descension', earnedIn: '5.5', law: 'Modus tollens', rule: 'A → B, ¬B ⊢ ¬A', front: 'projection' },
  { id: 'precipitation', earnedIn: '5.8', law: 'Disjunctive syllogism', rule: 'A ∨ B, ¬A ⊢ B', front: 'annihilation' },
  // Opus 8: the dry way's secrets (Rectification itself is a basic card)
  { id: 'philosophersStone', earnedIn: '8.3', law: 'Indirect proof', rule: '¬A … ⊥ ⊢ A' },
  { id: 'rebis', earnedIn: '8.4', law: 'Excluded middle', rule: '⊢ A ∨ ¬A', front: 'separation' },
  { id: 'inversion', earnedIn: '8.7', law: 'De Morgan’s laws', rule: '¬(A ∧ B) ⊣⊢ ¬A ∨ ¬B, ¬(A ∨ B) ⊣⊢ ¬A ∧ ¬B', front: 'rectification' },
];
/** @deprecated the old name of SECRETS (internal only: no player-facing Grimoire) */
export const GRIMOIRE = SECRETS;

/** a card's back: its secret recipe (blank until earned) */
export const CARD_BACK: Partial<Record<RecipeId, RecipeId>> = Object.fromEntries(SECRETS.filter((g) => g.front).map((g) => [g.front!, g.id]));
/** the card a back belongs to */
export const frontOf = (back: RecipeId): RecipeId | null => SECRETS.find((g) => g.id === back)?.front ?? null;

/**
 * Two-way cards (Workbench v2): a switch inside two circling arrows sets ⊢ ('fwd') or ⊣ ('back'). Each way lists its
 * recipe shapes; the card fits itself to the step tapped among them (Inversion has two shapes each way).
 */
export type Dir = 'fwd' | 'back';
export const TWO_WAY: Partial<Record<RecipeId, Record<Dir, readonly RecipeId[]>>> = {
  bondCrossL: { fwd: ['bondCrossL'], back: ['bondCrossR'] },
  rectification: { fwd: ['rectification'], back: ['rectificationI'] },
  inversion: { fwd: ['inversion', 'inversionOr'], back: ['inversionBack', 'inversionBackOr'] },
};
/** the two-way card a recipe shape belongs to, and its way */
export function wayOf(id: RecipeId): { card: RecipeId; dir: Dir } | null {
  for (const [card, ways] of Object.entries(TWO_WAY) as [RecipeId, Record<Dir, readonly RecipeId[]>][])
    for (const dir of ['fwd', 'back'] as const) if (ways[dir].includes(id)) return { card, dir };
  return null;
}
/** the shape a two-way card is used as on way `dir` (its first shape there); any other card: itself */
export const shapeFor = (card: RecipeId, dir: Dir): RecipeId => TWO_WAY[card]?.[dir][0] ?? card;
/** every rule a card in the box can write (both ways of a two-way card) */
export const cardRules = (card: RecipeId): RuleId[] => {
  const ways = TWO_WAY[card];
  return ways ? [...new Set([...ways.fwd, ...ways.back].map((id) => RECIPES[id].rule))] : [RECIPES[card].rule];
};

/**
 * The dry way (Workbench v2): a recipe shape that is dry by itself (Rectification ⊢, Rebis, Revivification). The
 * classical Inversion (¬(A ∧ B) to ¬A ∨ ¬B) is dry too, a shape of its own ('inversion').
 */
export const DRY_SHAPES: readonly RecipeId[] = ['rectification', 'rebis', 'philosophersStone', 'inversion'];
export const isDryShape = (id: RecipeId): boolean => DRY_SHAPES.includes(id);

/** the card a recipe is shown as in the recipe box (Precipitation used the other way round is still Precipitation) */
export const shownCard = (id: RecipeId): RecipeId => RECIPES[id].shownAs ?? id;

/** the same card used the other way round (Cibation forth/back, Precipitation on either bulb), or null */
export function mirrorRecipe(id: RecipeId): RecipeId | null {
  switch (id) {
    case 'bondCrossL':
      return 'bondCrossR';
    case 'bondCrossR':
      return 'bondCrossL';
    case 'precipitation':
      return 'precipitationR';
    case 'precipitationR':
      return 'precipitation';
    default:
      return null;
  }
}

/** Inversion's four shapes: one card in the box, which fits itself to the step tapped */
export const INVERSIONS: readonly RecipeId[] = ['inversion', 'inversionOr', 'inversionBack', 'inversionBackOr'];

/**
 * The other shapes of a card that fits itself to a step (Cibation, Precipitation, Inversion). Inversion's own way comes
 * first, then the other way (the switch turns, as Cibation's does). Rectification never turns by itself: ¬¬A fits both
 * of its ways, so its switch is always the player's.
 */
export function turnsOf(id: RecipeId): RecipeId[] {
  if (INVERSIONS.includes(id)) {
    const w = wayOf(id)!;
    const ways = TWO_WAY.inversion!;
    return [...ways[w.dir], ...ways[w.dir === 'fwd' ? 'back' : 'fwd']].filter((x) => x !== id);
  }
  const m = mirrorRecipe(id);
  return m ? [m] : [];
}

/** Cibation's direction: forth feeds the left flask (bondCrossL), back the right one (bondCrossR) */
export const cibationDir = (id: RecipeId): 'forth' | 'back' | null => (id === 'bondCrossL' ? 'forth' : id === 'bondCrossR' ? 'back' : null);

// ---------------------------------------------------------------- matching
export type Env = Partial<Record<Meta, Formula>>;

export type Mismatch =
  /** the row's glassware has the wrong shape for this ingredient */
  | { kind: 'wrongGlass' }
  /** the row fits, but a shape on it is already held to a different fact */
  | { kind: 'clash'; meta: Meta }
  /** the row is sealed inside a flask that is closed from here */
  | { kind: 'outOfReach' }
  /** a sealed-flask ingredient needs a seal (an indented block), not a loose row */
  | { kind: 'notASeal' }
  /** a seal that has only its assumption so far cannot be closed */
  | { kind: 'sealTooShort' };

type MatchResult = { ok: true; env: Env } | { ok: false; why: Mismatch };

/**
 * Match a pattern against a formula. `eq` compares a shape that is already held to a fact: strict
 * equality, or order-free ∧ (levels from 4.7), where a flask matches whatever its facts' order and grouping.
 */
export function match(p: Pattern, f: Formula, env: Env, eq: Eq = equals): MatchResult {
  switch (p.kind) {
    case 'meta': {
      const cur = env[p.m];
      if (cur === undefined) return { ok: true, env: { ...env, [p.m]: f } };
      return eq(cur, f) ? { ok: true, env } : { ok: false, why: { kind: 'clash', meta: p.m } };
    }
    case 'bot':
      return f.kind === 'bot' ? { ok: true, env } : { ok: false, why: { kind: 'wrongGlass' } };
    case 'not':
      return f.kind === 'not' ? match(p.arg, f.arg, env, eq) : { ok: false, why: { kind: 'wrongGlass' } };
    case 'jar':
      return f.kind === 'all' ? match({ kind: 'meta', m: p.m }, f, env, eq) : { ok: false, why: { kind: 'wrongGlass' } };
    case 'white':
      return f.kind === 'atom' && f.pred === WHITE_PRED ? match({ kind: 'meta', m: p.m }, f, env, eq) : { ok: false, why: { kind: 'wrongGlass' } };
    case 'exjar':
      return f.kind === 'ex' ? match({ kind: 'meta', m: p.m }, f, env, eq) : { ok: false, why: { kind: 'wrongGlass' } };
    case 'about':
      return placesOf(f).length ? match({ kind: 'meta', m: p.m }, f, env, eq) : { ok: false, why: { kind: 'wrongGlass' } };
    case 'pour':
    case 'distil':
    case 'fix':
    case 'vol':
      // results only, never an ingredient
      return { ok: false, why: { kind: 'wrongGlass' } };
    default: {
      if (f.kind !== p.kind) return { ok: false, why: { kind: 'wrongGlass' } };
      const fb = f as Extract<Formula, { kind: BinaryKind }>;
      // check the shape of both sides before any clash, so a clash is only reported for a glass that fits
      if (!shapeFits(p.left, fb.left) || !shapeFits(p.right, fb.right)) return { ok: false, why: { kind: 'wrongGlass' } };
      const l = match(p.left, fb.left, env, eq);
      if (!l.ok) return l;
      return match(p.right, fb.right, l.env, eq);
    }
  }
}

function shapeFits(p: Pattern, f: Formula): boolean {
  switch (p.kind) {
    case 'meta':
      return true;
    case 'bot':
      return f.kind === 'bot';
    case 'not':
      return f.kind === 'not' && shapeFits(p.arg, f.arg);
    case 'jar':
      return f.kind === 'all';
    case 'white':
      return f.kind === 'atom' && f.pred === WHITE_PRED;
    case 'exjar':
      return f.kind === 'ex';
    case 'about':
      return placesOf(f).length > 0;
    case 'pour':
    case 'distil':
    case 'fix':
    case 'vol':
      return false;
    default:
      return f.kind === p.kind && shapeFits(p.left, (f as Extract<Formula, { kind: BinaryKind }>).left) &&
        shapeFits(p.right, (f as Extract<Formula, { kind: BinaryKind }>).right);
  }
}

export function instantiate(p: Pattern, env: Env, term?: string, bottle?: string): Formula | null {
  switch (p.kind) {
    case 'meta':
    case 'jar':
    case 'white':
    case 'exjar':
    case 'about':
      return env[p.m] ?? null;
    case 'fix': {
      // Fixation: one bottle of the red jar becomes the pouch (`term`); the rest stay on the lid
      const some = env[p.m];
      return some?.kind === 'ex' && term ? pourBottle(some, bottle ?? some.v, term) : null;
    }
    case 'vol':
      // which places melt is the player's choice: fire() builds it (core/places.ts)
      return null;
    case 'pour': {
      // Decantation: the law poured onto the chosen stone
      const law = env[p.m];
      if (!law || law.kind !== 'all' || !term) return null;
      // Opus 10: one bottle of a shared lid pours; the rest stay on the lid
      if (bottle && bottle !== law.v) return pourBottle(law, bottle, term);
      return subst(law.body, law.v, term);
    }
    case 'distil': {
      // Distillation: every place of the White Stone becomes the bottle (the first shape free in the fact)
      const fact = env[p.of];
      const w = env[p.by];
      if (!fact || !w || w.kind !== 'atom') return null;
      const ws = w.args[0]!;
      const v = freeBottle(fact);
      return v === null ? null : { kind: 'all', v, body: subst(fact, ws, v) };
    }
    case 'bot':
      return { kind: 'bot' };
    case 'not': {
      const a = instantiate(p.arg, env);
      return a && { kind: 'not', arg: a };
    }
    default: {
      const l = instantiate(p.left, env, term);
      const r = instantiate(p.right, env, term);
      return l && r && { kind: p.kind, left: l, right: r };
    }
  }
}

export function metasOf(p: Pattern, acc: Set<Meta> = new Set()): Set<Meta> {
  if (p.kind === 'meta' || p.kind === 'jar' || p.kind === 'white' || p.kind === 'pour' || p.kind === 'exjar' || p.kind === 'fix' || p.kind === 'about' || p.kind === 'vol') acc.add(p.m);
  else if (p.kind === 'distil') {
    acc.add(p.of);
    acc.add(p.by);
  } else if (p.kind === 'not') metasOf(p.arg, acc);
  else if (p.kind !== 'bot') {
    metasOf(p.left, acc);
    metasOf(p.right, acc);
  }
  return acc;
}

// ---------------------------------------------------------------- binding state
export type Target = { kind: 'line'; index: number } | { kind: 'seal'; start: number; end: number };

export interface Binding {
  readonly recipe: RecipeId;
  /** one slot per ingredient, in card order */
  readonly bound: readonly (Target | null)[];
}

export const emptyBinding = (recipe: RecipeId): Binding => ({
  recipe,
  bound: RECIPES[recipe].have.map(() => null),
});

/** The cursor: a Cursor, or (the common case, no Twin Retorts open) a depth at the end of the sheet. */
export type At = number | Cursor;
export function cursorOf(proof: Proof, at: At, st: Structure = structure(proof)): Cursor {
  return typeof at === 'number' ? endCursor(proof, at, st) : at;
}

/** Where a rule's result would land: depth, and the scope it sees. */
export function resultPlacement(
  proof: Proof,
  st: Structure,
  at: At,
  bound: readonly (Target | null)[],
): { depth: number; scope: readonly number[] } {
  const cur = cursorOf(proof, at, st);
  const innermost = cur.scope[cur.scope.length - 1];
  const closesInnermost = innermost !== undefined && bound.some((t) => t?.kind === 'seal' && t.start === innermost);
  const scope = closesInnermost ? cur.scope.slice(0, -1) : cur.scope;
  return { depth: scope.length, scope };
}

/** Recompute the shape environment from every bound ingredient (in card order). */
export function envOf(proof: Proof, b: Binding, eq: Eq = equals): { ok: true; env: Env } | { ok: false; why: Mismatch; at: number } {
  const recipe = RECIPES[b.recipe];
  let env: Env = {};
  for (let i = 0; i < recipe.have.length; i++) {
    const t = b.bound[i];
    if (!t) continue;
    const r = matchIngredient(recipe.have[i]!, t, proof, env, eq);
    if (!r.ok) return { ok: false, why: r.why, at: i };
    env = r.env;
  }
  return { ok: true, env };
}

function matchIngredient(ing: Ingredient, t: Target, proof: Proof, env: Env, eq: Eq): MatchResult {
  if (ing.kind === 'line') {
    if (t.kind !== 'line') return { ok: false, why: { kind: 'wrongGlass' } };
    return match(ing.pattern, proof[t.index]!.formula, env, eq);
  }
  if (t.kind !== 'seal') return { ok: false, why: { kind: 'notASeal' } };
  // Opus 9: an Alkahest seal (on a White Stone) is closed by Distillation alone, and Distillation closes nothing else
  const alkahest = (proof[t.start]!.source as { white?: string }).white !== undefined;
  if (alkahest !== (ing.assume.kind === 'white')) return { ok: false, why: { kind: 'wrongGlass' } };
  const a = match(ing.assume, proof[t.start]!.formula, env, eq);
  if (!a.ok) return a;
  return match(ing.reach, proof[t.end]!.formula, a.env, eq);
}

/**
 * The seal a click on row `k` refers to, for a sealed-flask ingredient: the
 * innermost seal around k that is either already closed and usable from here,
 * or the innermost seal still open at the cursor (binding it will close it).
 */
export function sealForClick(proof: Proof, st: Structure, at: At, k: number): Target | null {
  const chain = st.enclosing[k] ?? [];
  const cur = cursorOf(proof, at, st);
  const innermostOpen = cur.scope[cur.scope.length - 1];
  const scopeHere = cur.scope;
  const scopeOut = cur.scope.slice(0, -1);
  for (let i = chain.length - 1; i >= 0; i--) {
    const s = chain[i]!;
    if (s === innermostOpen) return { kind: 'seal', start: s, end: subproofEnd(st, s) };
    if (subproofAccessible(st, s, scopeHere) || subproofAccessible(st, s, scopeOut)) {
      return { kind: 'seal', start: s, end: subproofEnd(st, s) };
    }
  }
  return null;
}

export type BindResult = { ok: true; binding: Binding; env: Env } | { ok: false; why: Mismatch };

/**
 * Try to bind ingredient `ing` of the current card to the row the player clicked.
 * Pure: returns a new binding or the reason the glass won't seat.
 */
export function bind(proof: Proof, at: At, b: Binding, ing: number, row: number, eq: Eq = equals): BindResult {
  const recipe = RECIPES[b.recipe];
  const ingredient = recipe.have[ing];
  if (!ingredient || row < 0 || row >= proof.length) return { ok: false, why: { kind: 'wrongGlass' } };
  const st = structure(proof);
  const cur = cursorOf(proof, at, st);
  let target: Target;
  if (ingredient.kind === 'line') {
    target = { kind: 'line', index: row };
  } else {
    const s = sealForClick(proof, st, cur, row);
    if (!s || s.kind !== 'seal') return { ok: false, why: { kind: 'notASeal' } };
    if (s.end === s.start) return { ok: false, why: { kind: 'sealTooShort' } };
    target = s;
  }
  const bound = b.bound.map((t, i) => (i === ing ? target : t));
  // scope: every bound line/seal must be usable where the result will land
  const place = resultPlacement(proof, st, cur, bound);
  for (const t of bound) {
    if (!t) continue;
    // lines below the cursor (the other retort of an open pair) are never in reach
    if (t.kind === 'line' && (t.index >= cur.at || !lineAccessible(st, t.index, place.scope))) return { ok: false, why: { kind: 'outOfReach' } };
    if (t.kind === 'seal' && (t.end >= cur.at || !subproofAccessible(st, t.start, place.scope))) return { ok: false, why: { kind: 'outOfReach' } };
  }
  // shapes: match this ingredient against the env built from the others
  const others: Binding = { recipe: b.recipe, bound: b.bound.map((t, i) => (i === ing ? null : t)) };
  const base = envOf(proof, others, eq);
  if (!base.ok) return { ok: false, why: base.why };
  const r = matchIngredient(ingredient, target, proof, base.env, eq);
  if (!r.ok) return { ok: false, why: r.why };
  const next: Binding = { recipe: b.recipe, bound };
  const full = envOf(proof, next, eq);
  if (!full.ok) return { ok: false, why: full.why };
  return { ok: true, binding: next, env: full.env };
}

export function unbind(b: Binding, ing: number): Binding {
  return { recipe: b.recipe, bound: b.bound.map((t, i) => (i === ing ? null : t)) };
}

export const isComplete = (b: Binding) => b.bound.every((t) => t !== null);

/** Shapes that appear in a result but in no ingredient: the player must choose them. */
export function freeMetas(recipe: Recipe, makeIndex: number): Meta[] {
  const have = new Set<Meta>();
  for (const ing of recipe.have) {
    if (ing.kind === 'line') metasOf(ing.pattern, have);
    else {
      metasOf(ing.assume, have);
      metasOf(ing.reach, have);
    }
  }
  const make = recipe.make[makeIndex];
  return make ? [...metasOf(make)].filter((m) => !have.has(m)) : [];
}

export interface Choice {
  /** which result, when a card offers several (e.g. Separation: △ or □) */
  readonly makeIndex: number;
  /** formulas for shapes that are the player's free choice (e.g. Dissolution's dotted side) */
  readonly free: Env;
  /** Opus 9, Decantation: the stone the white tincture is poured onto (a stone key, a White Stone or a pouch in reach). Volatilisation: the stone that melts */
  readonly term?: string;
  /** Opus 10, Decantation from a shared lid (after 10.2), and Fixation from a red one (after 11.9): which bottle pours (default: the outermost) */
  readonly bottle?: string;
  /** Opus 11, Volatilisation: which places melt, as indices into placesOf(step). Absent: every place of `term` (or of the only stone) */
  readonly places?: readonly number[];
}

export type FireResult = { ok: true; line: Line } | { ok: false; reason: string; /** refused because this pouch may not leave its seal: the step it would have made (the close bar draws it, greyed) */ kept?: { pouch: string; formula: Formula } };

/**
 * Separation under order-free ∧ (from 4.7): a flask of three or more facts gives any one of them
 * (its facts through any grouping, in reading order). Otherwise null: the card's own results (△ or □).
 */
export function separationChoices(proof: Proof, b: Binding, orderFree: Sameness | undefined): Formula[] | null {
  if (!orderFree || b.recipe !== 'separation') return null;
  const t = b.bound[0];
  if (!t || t.kind !== 'line') return null;
  const f = proof[t.index]!.formula;
  return f.kind === 'and' ? conjunctsOf(f) : null;
}

export interface FireOptions {
  /** order-free ∧ (levels from 4.7) */
  orderFree?: Sameness;
  /** Opus 9: the bench's stones (Decantation pours only onto one of them, or a White Stone in reach) */
  stones?: readonly string[];
}

/** All ingredients bound and choices made: produce the new line. */
export function fire(proof: Proof, at: At, b: Binding, choice: Choice, opts: FireOptions = {}): FireResult {
  if (!isComplete(b)) return { ok: false, reason: 'Not every ingredient is bound yet.' };
  const recipe = RECIPES[b.recipe];
  const eq = eqFor(opts.orderFree);
  const e = envOf(proof, b, eq);
  if (!e.ok) return { ok: false, reason: 'The bindings clash.' };
  const st = structure(proof);
  const cur = cursorOf(proof, at, st);
  const place = resultPlacement(proof, st, cur, b.bound);
  const pouches = pouchBook(proof, st.enclosing, opts.orderFree);
  /** Fixation on a shared red lid: the bottle it took */
  let took: string | undefined;
  let fixed = false;
  let f: Formula | null;
  const parts = separationChoices(proof, b, opts.orderFree);
  if (parts) {
    f = parts[choice.makeIndex] ?? null;
    if (!f) return { ok: false, reason: 'No such result.' };
  } else {
    const make = recipe.make[choice.makeIndex];
    if (!make) return { ok: false, reason: 'No such result.' };
    for (const m of freeMetas(recipe, choice.makeIndex)) {
      if (!choice.free[m]) return { ok: false, reason: `Choose what the ${META_NAME[m]} stands for.` };
    }
    const from = b.bound[0]?.kind === 'line' ? b.bound[0].index : -1;
    if (make.kind === 'vol') {
      const places = placesOf(proof[from]!.formula);
      const stone = choice.term ?? (new Set(places).size === 1 ? places[0] : undefined);
      if (!choice.places && !stone) return { ok: false, reason: 'Choose the stone that melts.' };
      const melt = choice.places ?? places.flatMap((t, i) => (t === stone ? [i] : []));
      if (!melt.length || melt.some((i) => places[i] === undefined)) return { ok: false, reason: 'Choose at least one place to melt.' };
      if (new Set(melt.map((i) => places[i])).size > 1) return { ok: false, reason: 'Two different stones never melt into one bottle.' };
      f = volatilise(proof[from]!.formula, new Set(melt));
      if (!f) return { ok: false, reason: 'All five bottle shapes stand in this step already, so no shape is left to take the stone’s place.' };
    } else if (make.kind === 'fix') {
      const some = proof[from]!.formula;
      const bottles = fixable(some, opts.orderFree);
      const v = choice.bottle ?? bottles[0];
      if (!v) return { ok: false, reason: 'This red jar’s bottle stands nowhere in it, so it speaks of no stone.' };
      if (!bottles.includes(v)) return { ok: false, reason: lidsOpen('ex', opts.orderFree) ? 'That bottle is not on this lid.' : 'Only the outer bottle pours (the jars are nested).' };
      const h = pouchFor(proof, pouches, from, v);
      if (!h) return { ok: false, reason: HIDDEN_CAP_TEXT };
      f = instantiate(make, e.env, h, v);
      fixed = true;
      if (bottles.length > 1) took = v;
    } else {
      if (make.kind === 'pour' && !choice.term) return { ok: false, reason: 'Choose the stone to pour onto.' };
      if (choice.bottle && !lidsOpen('all', opts.orderFree)) return { ok: false, reason: 'Only the outer bottle pours (the jars are nested).' };
      f = instantiate(make, { ...choice.free, ...e.env }, choice.term, choice.bottle);
      // Opus 9: a White Stone may be poured onto only inside its own seal
      if (make.kind === 'pour' && isWhiteStone(choice.term!) && !place.scope.some((k) => (proof[k]!.source as { white?: string }).white === choice.term))
        return { ok: false, reason: 'The White Stone is not in reach here.' };
      if (make.kind === 'pour' && !isWhiteStone(choice.term!) && !isHidden(choice.term!) && opts.stones && !opts.stones.includes(choice.term!)) return { ok: false, reason: 'Pour onto a stone on your bench.' };
    }
  }
  if (!f) return { ok: false, reason: 'Could not build the result.' };
  // Opus 11: a pouch never leaves the scope of its ∃ step (Fixation itself finds its pouch, on a step in reach)
  const out = fixed ? null : pouchScope(f, cur.at - 1, place.scope, st.enclosing, pouches);
  if (out) return out.why === 'left' && b.bound.some((t) => t!.kind === 'seal') ? { ok: false, reason: pouchStays(out.pouch), kept: { pouch: out.pouch, formula: f } } : { ok: false, reason: 'That Hidden Stone is not in reach here.' };
  const lines: number[] = [];
  const subproofs: [number, number][] = [];
  for (const t of b.bound) {
    if (t!.kind === 'line') lines.push(t!.index);
    else subproofs.push([t!.start, t!.end]);
  }
  return {
    ok: true,
    line: { formula: f, depth: place.depth, source: { kind: 'rule', rule: recipe.rule, lines, subproofs, ...(took ? { bottle: took } : {}) } },
  };
}

// ---------------------------------------------------------------- seal-closing cards (Alembic, Calcination, …)
/**
 * Cards whose only ingredient is a sealed flask close the seal you are working in:
 * the Hermetic Seal on the bench opens a seal, and one of these cards closes it.
 * Their HAVE is filled in automatically with the innermost open seal.
 */
export const closesSeal = (id: RecipeId): boolean => {
  const have = RECIPES[id].have;
  return have.length === 1 && have[0]!.kind === 'seal';
};

/** The innermost seal still open at the cursor (assumption … last line), or null if none is open. */
export function innermostOpenSeal(proof: Proof, at: At): Extract<Target, { kind: 'seal' }> | null {
  const st = structure(proof);
  const cur = cursorOf(proof, at, st);
  const start = cur.scope[cur.scope.length - 1];
  if (start === undefined) return null;
  return { kind: 'seal', start, end: subproofEnd(st, start) };
}

/** Bind a seal-closing card to the innermost open seal: the card's HAVE, filled in for the player. */
export function autoSealBind(proof: Proof, at: At, id: RecipeId, eq: Eq = equals): BindResult | null {
  const s = innermostOpenSeal(proof, at);
  if (!s || !closesSeal(id)) return null;
  return bind(proof, at, emptyBinding(id), 0, s.start, eq);
}
