/**
 * What a level newly introduces that the player can act on: the elements the
 * play screen spotlights (a soft gold pulse and a "NEW" tag) until they are used.
 *
 * Worked out from the level data, in campaign order:
 *  - a recipe card: the first level whose recipe box holds it (CARD_INTRO);
 *  - Test: an instrument offered for the first time (1.1 Prism & candle, 2.1 Athanor, …);
 *  - Recall: the first level whose model solution recalls a fact (1.5);
 *  - Old book: the first level with book pages (3.1);
 *  - Hermetic Seal: the first level with a seal-closing card (moved by SPOT_OVERRIDES, below);
 *  - Recall several facts: the first level with multi-recall (4.7);
 *  - Laws of the glass: the first level with order-free flasks (4.7);
 *  - Tinted glass (value tests): the first level with value tests (5.1).
 * SPOT_OVERRIDES adjusts what the data cannot express.
 *
 * The primary spot (the stronger pulse) is the new element the model solution uses first,
 * or the only one when there is just one.
 */
import { RECIPES, type RecipeId } from '../core/recipes';
import { INSTRUMENT, type Family } from '../core/world';
import { ALL_LEVELS, type LevelDef } from './index';
import { closesSeal } from '../core/recipes';

/** Opus 7: 'speech' the masks' cards (7.1), 'oath' Take the oath and 'copy' Copy the words (7.4) */
export type SpotId = `card:${RecipeId}` | 'test' | 'recall' | 'book' | 'seal' | 'multiRecall' | 'laws' | 'value' | 'speech' | 'oath' | 'copy' | 'alkahest';

export interface Spot {
  id: SpotId;
  /** spoken in the level-start announcement: "New in this level: …" */
  label: string;
  /** the first thing to do: the stronger pulse */
  primary: boolean;
  /** test: the instruments new in this level (the spot stops once all have been used) */
  instruments?: Family[];
}

/** what the player has used so far (persisted progress) */
export interface SpotProgress {
  cardsUsed?: readonly string[];
  instrumentsUsed?: readonly string[];
  spotsDone?: readonly string[];
}

/**
 * Overrides for what the data cannot say.
 * 3.2 opens with its seal already open (scaffolded), so opening another one there is a wrong turn:
 * the Hermetic Seal tile is spotlit in 3.3, the first level where the player opens a seal
 * (curriculum 3.3 "New": "The player opens the flask").
 */
export const SPOT_OVERRIDES: Record<string, { add?: SpotId[]; remove?: SpotId[] }> = {
  '3.2': { remove: ['seal'] },
  '3.3': { add: ['seal'] },
  // Opus 9: 9.1 opens with its Alkahest seal already open (lead, 13 Dec); 9.4 is the first level that opens one
  '9.1': { remove: ['alkahest'] },
  '9.4': { add: ['alkahest'] },
};

const idx = (L: LevelDef) => ALL_LEVELS.findIndex((l) => l.id === L.id);
const firstIndex = (p: (l: LevelDef) => boolean) => ALL_LEVELS.findIndex(p);

/** the instruments a level offers for the first time */
export function introducedInstruments(L: LevelDef): Family[] {
  const i = idx(L);
  return L.tests.filter((t) => firstIndex((l) => l.tests.includes(t)) === i);
}

const LABEL: Record<Exclude<SpotId, `card:${string}` | 'test'>, string> = {
  recall: 'Recall',
  book: 'the Old book',
  seal: 'the Hermetic Seal',
  multiRecall: 'Recall several facts at once',
  laws: 'Laws of the glass',
  value: 'Tinted glass (Test)',
  speech: 'the masks of the Assembly',
  oath: 'Take the oath',
  copy: 'Copy the words',
  alkahest: 'the Alkahest',
};

function spotLabel(id: SpotId, L: LevelDef, instruments: Family[]): string {
  if (id.startsWith('card:')) return `${RECIPES[id.slice(5) as RecipeId].name} card`;
  if (id === 'test') {
    const names = instruments.map((f) => `the ${INSTRUMENT[f] ?? f}`).join(' and ');
    return idx(L) === firstIndex((l) => l.tests.length > 0) ? `Run test (${names})` : `${names} (Test)`;
  }
  return LABEL[id as keyof typeof LABEL];
}

/** the spot a model-solution line would use */
function spotOfLine(L: LevelDef, i: number): SpotId | null {
  const line = L.solution[i]!;
  const src = line.source;
  switch (src.kind) {
    case 'test':
      // a "no" (or any test once tinted glass arrives) is a value test
      return L.valueTests && firstIndex((l) => l.valueTests) === idx(L) ? 'value' : 'test';
    case 'recall':
      return 'recall';
    case 'recalls':
      return 'multiRecall';
    case 'book':
      return 'book';
    case 'oath':
      return 'oath';
    case 'claim':
      return 'copy';
    case 'assume': {
      // an assumption that starts a twin retort is made by the Twin Retorts card
      const twin = L.solution.some((l) => l.source.kind === 'rule' && l.source.rule === 'orE' && l.source.subproofs.some(([a]) => a === i));
      // and one that starts a mirror seal by the Sublimation card
      const mirror = L.solution.some((l) => l.source.kind === 'rule' && l.source.rule === 'iffI' && l.source.subproofs.some(([a]) => a === i));
      // Opus 9: an Alkahest seal (around a White Stone) is opened by the Alkahest tile
      if (src.white) return 'alkahest';
      return twin ? 'card:twinRetorts' : mirror ? 'card:bondForge' : 'seal';
    }
    case 'rule': {
      const rule = src.rule;
      const c = L.cards.find((id) => RECIPES[id].rule === rule);
      return c ? `card:${c}` : null;
    }
    default:
      return null;
  }
}

/** everything the level newly introduces (whether or not the player has used it yet) */
export function whatsNew(L: LevelDef): Spot[] {
  const i = idx(L);
  const ids: SpotId[] = [];
  for (const c of L.cards) if (firstIndex((l) => l.cards.includes(c)) === i) ids.push(`card:${c}`);
  const instruments = introducedInstruments(L);
  if (instruments.length) ids.push('test');
  if (firstIndex((l) => l.solution.some((s) => s.source.kind === 'recall')) === i) ids.push('recall');
  if (firstIndex((l) => l.book.length > 0) === i) ids.push('book');
  if (firstIndex((l) => l.cards.some(closesSeal)) === i) ids.push('seal');
  if (firstIndex((l) => l.cards.includes('distillation')) === i) ids.push('alkahest');
  if (firstIndex((l) => l.multiRecall) === i) ids.push('multiRecall');
  if (firstIndex((l) => l.orderFree) === i) ids.push('laws');
  if (firstIndex((l) => l.valueTests) === i) ids.push('value');
  if (firstIndex((l) => l.speech.length > 0) === i) ids.push('speech');
  if (firstIndex((l) => l.speech.some((sp) => sp.testimony && !sp.given)) === i) ids.push('oath');
  if (firstIndex((l) => l.speech.some((sp) => sp.claim && !sp.given)) === i) ids.push('copy');
  const o = SPOT_OVERRIDES[L.id];
  const final = [...ids.filter((id) => !o?.remove?.includes(id)), ...(o?.add ?? []).filter((id) => !ids.includes(id))];
  // the first thing to do: the first new element the model solution uses (the scaffolded seal of 3.2 is already there)
  let primary: SpotId | null = final.length === 1 ? final[0]! : null;
  if (!primary)
    for (let k = L.scaffoldAssume ? 1 : 0; k < L.solution.length; k++) {
      const s = spotOfLine(L, k);
      if (s && final.includes(s)) {
        primary = s;
        break;
      }
    }
  // the first thing to do comes first (in the announcement too)
  const ordered = primary ? [primary, ...final.filter((id) => id !== primary)] : final;
  return ordered.map((id) => ({
    id,
    label: spotLabel(id, L, instruments),
    primary: id === primary,
    ...(id === 'test' ? { instruments } : {}),
  }));
}

/** whether the player has already used (or opened) a spotlit element: then it never pulses again */
export function spotDone(spot: Spot, p: SpotProgress): boolean {
  if (spot.id === 'test') return (spot.instruments ?? []).every((f) => (p.instrumentsUsed ?? []).includes(f));
  if (spot.id.startsWith('card:') && (p.cardsUsed ?? []).includes(spot.id.slice(5))) return true;
  return (p.spotsDone ?? []).includes(spot.id);
}

/** the spots still lit in a level: none once it is won */
export function activeSpots(L: LevelDef, p: SpotProgress, won = false): Spot[] {
  if (won) return [];
  return whatsNew(L).filter((s) => !spotDone(s, p));
}

/** the level-start announcement, or '' when nothing is new */
export function spotAnnouncement(spots: readonly Spot[]): string {
  if (!spots.length) return '';
  const labels = spots.map((s) => s.label);
  const list = labels.length === 1 ? labels[0]! : `${labels.slice(0, -1).join(', ')} and ${labels[labels.length - 1]}`;
  return `New in this level: ${list}.`;
}

/** Recall is offered from the level that introduces it (1.5) on; before that it would be a dead end */
export function recallShown(L: LevelDef): boolean {
  const from = ALL_LEVELS.findIndex((l) => whatsNew(l).some((sp) => sp.id === 'recall'));
  return idx(L) >= from;
}
