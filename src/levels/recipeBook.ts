/**
 * The Notebook's Recipes section: every discovered recipe card, with what it is in real logic.
 *
 * ONE SWAP POINT: `RAW` below: the curriculum designer's recipes.json (copied from
 * /home/claude/outputs/claude/curriculum/library/recipes.json) through fromCurriculum. A card the file does not
 * cover falls back to src/core/recipes.ts (its name, rule and one-line explanation). The file's two entries that are
 * not cards (the Hermetic Seal, a bench move; the Caput Mortuum, the symbol ⊥) are NOTEBOOK_EXTRAS.
 */
import { RULE_LABEL, type RuleId } from '../core/proof';
import { GRIMOIRE, RECIPES, type RecipeId, shownCard } from '../core/recipes';
import { ALL_LEVELS, cardLive } from './index';
import recipesJson from './recipes.json';

export interface RecipeEntry {
  id: RecipeId;
  /** the card's name in the game (Separation, Alembic…) */
  alchemical: string;
  /** the rule's standard name (Conjunction elimination…), then other names it goes by */
  standard: string;
  aka: string[];
  /** the rule, Fitch style, one line per row ("m  A", "   A ∧ B   ∧I m, n") */
  schema: string[];
  explanation: string;
  /** how the card's pictures map onto the logic ("In the workshop") */
  mapping: string;
  example: string;
  /** Grimoire shortcuts: the basic-rule proof it stands for, one line per row */
  derivation?: string[];
  grimoire: boolean;
}

const STANDARD: Record<RuleId, string> = {
  R: 'Reiteration',
  andI: 'Conjunction introduction',
  andE: 'Conjunction elimination',
  orI: 'Disjunction introduction',
  orE: 'Disjunction elimination (proof by cases)',
  impI: 'Conditional introduction (conditional proof)',
  impE: 'Conditional elimination (modus ponens)',
  notI: 'Negation introduction',
  notE: 'Negation elimination',
  X: 'Explosion (ex falso)',
  iffI: 'Biconditional introduction',
  iffE: 'Biconditional elimination',
  IP: 'Indirect proof',
  MT: 'Modus tollens',
  DS: 'Disjunctive syllogism',
  DNE: 'Double-negation elimination',
  DNI: 'Double-negation introduction',
  LEM: 'Law of excluded middle',
  DEM: 'De Morgan’s laws',
  allE: 'Universal elimination (instantiation)',
  allI: 'Universal introduction (generalisation)',
  exE: 'Existential elimination (instantiation)',
  exI: 'Existential introduction (generalisation)',
};

/** the cards the Notebook lists: one per card as the recipe box shows it (variants folded in) */
export const NOTEBOOK_CARDS: readonly RecipeId[] = (Object.keys(RECIPES) as RecipeId[]).filter((id) => shownCard(id) === id && !RECIPES[id].shownAs && cardLive(id));
/** the basic cards in the order they arrive, and the Grimoire's in the order they are earned */
export const BASIC_CARDS: readonly RecipeId[] = NOTEBOOK_CARDS.filter((id) => !RECIPES[id].grimoire);
export const GRIMOIRE_CARDS: readonly RecipeId[] = GRIMOIRE.map((g) => g.id);

function placeholder(id: RecipeId): RecipeEntry {
  const r = RECIPES[id];
  const g = GRIMOIRE.find((x) => x.id === id);
  return {
    id,
    alchemical: r.name,
    standard: g ? g.law : STANDARD[r.rule],
    aka: [],
    schema: [g ? g.rule : RULE_LABEL[r.rule]],
    explanation: r.explain,
    mapping: '',
    example: '',
    ...(g ? { derivation: [] } : {}),
    grimoire: !!r.grimoire,
  };
}

/** the curriculum's recipes.json shape (per entry; keys are its own names, recipeIds the game's cards) */
export interface CurriculumRecipe {
  recipeIds: string[];
  notARecipeId?: boolean;
  firstIn?: string;
  alchemical: string;
  standard: string[];
  abbr?: string;
  kind: string;
  schema?: string[];
  explain?: string;
  alchemy?: string;
  example?: string;
  derived?: string[];
}
/** adapt the curriculum's file: one entry per card the recipe box shows; non-cards (the Hermetic Seal) are left out */
export function fromCurriculum(json: Record<string, CurriculumRecipe>): Partial<Record<RecipeId, Partial<RecipeEntry>>> {
  const out: Partial<Record<RecipeId, Partial<RecipeEntry>>> = {};
  for (const e of Object.values(json)) {
    const id = e.recipeIds.map((r) => r as RecipeId).find((r) => r in RECIPES);
    if (!id) continue;
    out[shownCard(id)] = {
      alchemical: e.alchemical,
      standard: e.standard[0] ?? '',
      aka: e.standard.slice(1),
      ...(e.schema ? { schema: e.schema } : {}),
      ...(e.explain ? { explanation: e.explain } : {}),
      mapping: e.alchemy ?? '',
      example: e.example ?? '',
      ...(e.derived ? { derivation: e.derived } : {}),
    };
  }
  return out;
}

// ---------------------------------------------------------------- THE SWAP POINT
export const RECIPE_BOOK_PROVISIONAL = false;
const RAW: Partial<Record<RecipeId, Partial<RecipeEntry>>> = Object.fromEntries(
  Object.entries(fromCurriculum(recipesJson as unknown as Record<string, CurriculumRecipe>)),
);

/** the Notebook's entries that are not recipe cards: the Hermetic Seal (a bench move) and the Caput Mortuum (⊥) */
export type ExtraKey = 'hermeticSeal' | 'caputMortuum';
export interface ExtraEntry extends Omit<RecipeEntry, 'id' | 'grimoire'> {
  key: ExtraKey;
  /** the symbol on its index line and its little card */
  abbr: string;
  /** shown from the level that brings it */
  firstIn: string;
}
export const NOTEBOOK_EXTRAS: readonly ExtraEntry[] = (['hermeticSeal', 'caputMortuum'] as const).flatMap((k) => {
  const e = (recipesJson as unknown as Record<string, CurriculumRecipe>)[k];
  if (!e) return [];
  return [
    {
      key: k,
      alchemical: e.alchemical,
      standard: e.standard[0] ?? '',
      aka: e.standard.slice(1),
      schema: e.schema ?? [],
      explanation: e.explain ?? '',
      mapping: e.alchemy ?? '',
      example: e.example ?? '',
      abbr: e.abbr ?? '',
      firstIn: e.firstIn ?? '3.2',
    },
  ];
});
/** the extras a save has met: their level won or open, or any later level won */
export function discoveredExtras(p: { levels: Record<string, unknown> }, openLevel?: string): ExtraKey[] {
  const at = (id: string) => ALL_LEVELS.findIndex((l) => l.id === id);
  return NOTEBOOK_EXTRAS.filter((x) => ALL_LEVELS.some((L) => at(L.id) >= at(x.firstIn) && (p.levels[L.id] || L.id === openLevel))).map((x) => x.key);
}

export const recipeEntry = (id: RecipeId): RecipeEntry => ({ ...placeholder(id), ...(RAW[id] ?? {}), id });

/**
 * The cards a save has discovered ("unlocked in progress"): every card in the recipe box of a level won, or of the
 * level open now, or used; Grimoire shortcuts once earned.
 */
export function discoveredRecipes(p: { levels: Record<string, unknown>; cardsUsed: readonly RecipeId[] }, openLevel?: string): { basic: RecipeId[]; grimoire: RecipeId[] } {
  const have = new Set<RecipeId>(p.cardsUsed.map(shownCard));
  for (const L of ALL_LEVELS) if (p.levels[L.id] || L.id === openLevel) for (const c of L.cards) have.add(shownCard(c));
  const basic = BASIC_CARDS.filter((id) => have.has(id));
  const grimoire = GRIMOIRE.filter((g) => p.levels[g.earnedIn]).map((g) => g.id);
  return { basic, grimoire };
}
