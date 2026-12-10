/**
 * UI state (Zustand). The logic lives in src/core; this store only keeps:
 *  - persisted progress (stars, codex facts, deciphered signs, cards seen),
 *  - the current level session: a history of core GameStates for undo/redo,
 *    the recipe card being bound, hints used, and transient feedback.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { type Formula, equals, key } from '../core/formula';
import {
  type GameState,
  addBook,
  addRecall,
  addTestLine,
  applyRecipe,
  decipheredBy,
  factsLearned,
  initialState,
  isSolved,
  openSeal,
  spendTest,
  stars,
} from '../core/game';
import {
  type Binding,
  type Env,
  type Meta,
  type Mismatch,
  RECIPES,
  type RecipeId,
  autoSealBind,
  bind,
  closesSeal,
  emptyBinding,
  envOf,
  freeMetas,
  isComplete,
  unbind,
} from '../core/recipes';
import { parse } from '../core/parse';
import { FORGERIES, type LevelDef, levelById } from '../levels';

// ---------------------------------------------------------------- persisted progress
export interface LevelProgress {
  stars: number;
  bestLines: number;
}
export interface Progress {
  v: 1;
  levels: Record<string, LevelProgress>;
  /** facts (ASCII keys) the player has found: tested or deduced at the top level */
  codex: string[];
  deciphered: string[];
  cardsUsed: RecipeId[];
}
const emptyProgress = (): Progress => ({ v: 1, levels: {}, codex: [], deciphered: [], cardsUsed: [] });

// ---------------------------------------------------------------- session
export type Feedback =
  | { kind: 'mismatch'; why: Mismatch; ingredient: number; row: number; at: number }
  | { kind: 'archivist'; text: string; at: number }
  | { kind: 'decipher'; sign: string; at: number }
  | { kind: 'note'; text: string; at: number };

/**
 * A recipe card that has just fired and written a line. Purely presentational:
 * the line is already in the proof; the UI uses this to play the card's
 * "result, put the card down, new row arrives" sequence. `seq` is unique per firing.
 */
export interface Fired {
  seq: number;
  /** the card that fired; null for a move that is not a card (a test, recall or book page) that completed the level */
  card: RecipeId | null;
  /** the binding the card fired with (the card shows it while it is put down); null with no card */
  binding: Binding | null;
  /** the history index of the state the line was written in */
  at: number;
  /** the row (line index) that was written */
  row: number;
  /** whether the card was open on screen when it fired (false: closed from a seal's close bar) */
  shown: boolean;
  /** the line is the goal, written at the top level: it completes the level (the goal box becomes this line and celebrates) */
  goal?: boolean;
}

export type Panel = null | 'test' | 'recall' | 'book' | 'seal' | 'hint' | 'choose';

export interface Session {
  levelId: string;
  history: GameState[];
  index: number;
  hintTier: 0 | 1 | 2 | 3;
  card: RecipeId | null;
  binding: Binding | null;
  picked: number | null;
  /** extra step after binding: which result (Separation) and free shapes (Dissolution) */
  makeIndex: number | null;
  free: Env;
  mismatchesByCard: Partial<Record<RecipeId, number>>;
  archivistSeen: string[];
  feedback: Feedback | null;
  panel: Panel;
  won: boolean;
  /** 3.8: the Forger's proof is shown first; 'spotted' once the player finds the cheating line */
  forgery: 'pending' | 'spotted' | 'done' | null;
  /** when a seal-closing card was used with no seal open: the bench's Hermetic Seal tile shakes */
  sealNudge: number | null;
  /** the card that just fired, for the put-down animation; null after any other change of line */
  fired: Fired | null;
}

interface Store {
  progress: Progress;
  session: Session | null;
  screen: 'select' | 'play';

  openLevel: (id: string) => void;
  toLevelSelect: () => void;
  restart: () => void;
  undo: () => void;
  redo: () => void;
  setPanel: (p: Panel) => void;
  takeHint: () => void;

  selectCard: (id: RecipeId | null) => void;
  pickIngredient: (i: number) => void;
  clickRow: (row: number) => void;
  chooseMake: (i: number) => void;
  chooseFree: (m: Meta, f: Formula) => void;
  cancelPick: () => void;

  runTest: () => boolean;
  addTestResult: (fact: Formula, family: string) => void;
  recordFact: (fact: Formula) => void;
  recall: (fact: Formula, family: string) => void;
  addBookPage: (f: Formula) => void;
  openSealWith: (f: Formula) => void;
  closeSealWith: (id: RecipeId) => void;
  /** tap the jar on a seal-closing card (Alembic, Calcination…): close the open seal, or nudge the bench */
  tapSealCard: (id: RecipeId) => void;
  dismissFeedback: () => void;
  resetProgress: () => void;
  setForgery: (f: Session['forgery']) => void;
}

export const current = (s: Session) => s.history[s.index]!;

function newSession(L: LevelDef): Session {
  return {
    levelId: L.id,
    history: [initialState({ givens: L.givens, scaffoldAssume: L.scaffoldAssume })],
    index: 0,
    hintTier: 0,
    card: null,
    binding: null,
    picked: null,
    makeIndex: null,
    free: {},
    mismatchesByCard: {},
    archivistSeen: [],
    feedback: null,
    panel: null,
    won: false,
    forgery: FORGERIES[L.id] ? 'pending' : null,
    sealNudge: null,
    fired: null,
  };
}

const now = () => Date.now();
let fireSeq = 0;

export const useStore = create<Store>()(
  persist(
    (set, get) => {
      /** push a new game state, then work out decipher / codex / win */
      const push = (next: GameState, extra: Partial<Session> = {}) => {
        const s = get().session!;
        const L = levelById(s.levelId)!;
        const history = [...s.history.slice(0, s.index + 1), next];
        const progress = { ...get().progress };
        let feedback: Feedback | null = extra.feedback ?? null;
        // decipher: a sign alone on a top-level line
        for (const sign of decipheredBy(next)) {
          if (!progress.deciphered.includes(sign)) {
            progress.deciphered = [...progress.deciphered, sign];
            feedback = { kind: 'decipher', sign, at: now() };
          }
        }
        // codex: top-level facts
        const codex = new Set(progress.codex);
        for (const f of factsLearned(next)) codex.add(key(f));
        progress.codex = [...codex];
        const won = isSolved(next, L.goal);
        if (won) {
          const st = stars(true, next.lines.length, L.par, s.hintTier > 0);
          const prev = progress.levels[L.id];
          progress.levels = {
            ...progress.levels,
            [L.id]: { stars: Math.max(prev?.stars ?? 0, st), bestLines: Math.min(prev?.bestLines ?? Infinity, next.lines.length) },
          };
        }
        const card = extra.card !== undefined ? extra.card : s.card;
        // the move that completes the level gets its show too, card or not: the goal box becomes the line
        const row = next.lastAdded ?? next.lines.length - 1;
        let fired: Fired | null = extra.fired ?? null;
        if (won && !s.won) fired = { ...(fired ?? { seq: ++fireSeq, card: null, binding: null, at: history.length - 1, row, shown: false }), goal: true };
        set({
          progress,
          session: {
            ...s,
            ...extra,
            history,
            index: history.length - 1,
            binding: card ? emptyBinding(card) : null,
            picked: null,
            makeIndex: null,
            free: {},
            feedback,
            won,
            sealNudge: null,
            fired,
          },
        });
      };

      const tryFire = () => {
        const s = get().session!;
        if (!s.binding || !s.card || !isComplete(s.binding)) return;
        const recipe = RECIPES[s.card];
        // extra steps: which result, and free choices
        if (recipe.make.length > 1 && s.makeIndex === null) {
          set({ session: { ...s, panel: s.card === 'dissolution' ? null : s.panel } });
          return;
        }
        const mk = s.makeIndex ?? 0;
        const fm = freeMetas(recipe, mk);
        if (fm.some((m) => !s.free[m])) {
          set({ session: { ...s, panel: 'choose' } });
          return;
        }
        const r = applyRecipe(current(s), s.binding, { makeIndex: mk, free: s.free });
        if (!r.ok) {
          set({ session: { ...s, feedback: { kind: 'note', text: r.reason, at: now() } } });
          return;
        }
        const used = get().progress.cardsUsed;
        if (!used.includes(s.card)) set({ progress: { ...get().progress, cardsUsed: [...used, s.card] } });
        // the line is written at once; the card is put down (the UI animates that on top)
        push(r.state, { panel: null, card: null, fired: firedOf(s.card, s.binding, s, r.state, true) });
      };

      return {
        progress: emptyProgress(),
        session: null,
        screen: 'select',

        openLevel: (id) => {
          const L = levelById(id);
          if (!L) return;
          set({ session: newSession(L), screen: 'play' });
        },
        toLevelSelect: () => set({ screen: 'select' }),
        restart: () => {
          const s = get().session;
          if (!s) return;
          const fresh = newSession(levelById(s.levelId)!);
          set({ session: { ...fresh, hintTier: s.hintTier, forgery: s.forgery, fired: null } });
        },
        undo: () => {
          const s = get().session;
          if (!s || s.index === 0) return;
          set({ session: { ...s, index: s.index - 1, binding: s.card ? emptyBinding(s.card) : null, picked: null, makeIndex: null, free: {}, won: false, feedback: null, fired: null } });
        },
        redo: () => {
          const s = get().session;
          if (!s || s.index >= s.history.length - 1) return;
          const L = levelById(s.levelId)!;
          const next = s.history[s.index + 1]!;
          set({ session: { ...s, index: s.index + 1, binding: s.card ? emptyBinding(s.card) : null, picked: null, won: isSolved(next, L.goal), fired: null } });
        },
        setPanel: (panel) => {
          const s = get().session;
          if (s) set({ session: { ...s, panel, sealNudge: panel === 'seal' ? null : s.sealNudge } });
        },
        takeHint: () => {
          const s = get().session;
          if (!s || s.hintTier >= 3) return;
          set({ session: { ...s, hintTier: (s.hintTier + 1) as 1 | 2 | 3, panel: 'hint' } });
        },

        selectCard: (id) => {
          const s = get().session;
          if (!s) return;
          // seal-closing cards (Alembic, Calcination…) take the innermost open seal by themselves: no row to pick
          const picked = id && !closesSeal(id) ? 0 : null;
          set({ session: { ...s, card: id, binding: id ? emptyBinding(id) : null, picked, makeIndex: null, free: {}, feedback: null } });
        },
        pickIngredient: (i) => {
          const s = get().session;
          if (!s || !s.binding) return;
          // clicking a bound ingredient releases it
          const binding = s.binding.bound[i] ? unbind(s.binding, i) : s.binding;
          set({ session: { ...s, binding, picked: i, makeIndex: null, free: {}, feedback: null } });
        },
        cancelPick: () => {
          const s = get().session;
          if (s) set({ session: { ...s, picked: null } });
        },
        clickRow: (row) => {
          const s = get().session;
          if (!s || !s.binding || s.picked === null || !s.card || s.won) return;
          const st = current(s);
          const r = bind(st.lines, st.depth, s.binding, s.picked, row);
          if (!r.ok) {
            const count = (s.mismatchesByCard[s.card] ?? 0) + 1;
            let feedback: Feedback = { kind: 'mismatch', why: r.why, ingredient: s.picked, row, at: now() };
            const seen = [...s.archivistSeen];
            // one-off Archivist explanations (curriculum A4)
            const env = envOf(st.lines, s.binding);
            const consequent = env.ok ? env.env.sq : undefined;
            if (s.card === 'projection' && s.picked === 1 && consequent && equals(st.lines[row]!.formula, consequent) && !seen.includes('ac')) {
              seen.push('ac');
              feedback = {
                kind: 'archivist',
                text: 'Recipes only run forwards. Having what an alembic makes does not give you what goes into it: that would be affirming the consequent. Fool’s gold is yellow too.',
                at: now(),
              };
            } else if (r.why.kind === 'outOfReach' && !seen.includes('scope')) {
              seen.push('scope');
              feedback = { kind: 'archivist', text: 'That line was made inside a seal that is now closed. A fact made inside a sealed flask stays inside it.', at: now() };
            }
            set({ session: { ...s, feedback, mismatchesByCard: { ...s.mismatchesByCard, [s.card]: count }, archivistSeen: seen } });
            return;
          }
          // next unbound ingredient is picked automatically
          const nextFree = r.binding.bound.findIndex((t) => t === null);
          set({ session: { ...s, binding: r.binding, picked: nextFree === -1 ? null : nextFree, feedback: null } });
          tryFire();
        },
        chooseMake: (i) => {
          const s = get().session;
          if (!s) return;
          set({ session: { ...s, makeIndex: i } });
          tryFire();
        },
        chooseFree: (m, f) => {
          const s = get().session;
          if (!s) return;
          set({ session: { ...s, free: { ...s.free, [m]: f }, panel: null } });
          tryFire();
        },

        runTest: () => {
          const s = get().session;
          if (!s) return false;
          const L = levelById(s.levelId)!;
          const r = spendTest(current(s), L.supply);
          if (!r.ok) {
            set({ session: { ...s, feedback: { kind: 'note', text: r.reason, at: now() } } });
            return false;
          }
          const history = [...s.history.slice(0, s.index + 1), r.state];
          set({ session: { ...s, history, index: history.length - 1, fired: null } });
          return true;
        },
        addTestResult: (fact, family) => {
          const s = get().session;
          if (!s) return;
          get().recordFact(fact);
          push(addTestLine(current(s), fact, family), { panel: null });
        },
        recordFact: (fact) => {
          const p = get().progress;
          const k = key(fact);
          if (!p.codex.includes(k)) set({ progress: { ...p, codex: [...p.codex, k] } });
        },
        recall: (fact, family) => {
          const s = get().session;
          if (!s) return;
          push(addRecall(current(s), fact, family), { panel: null });
        },
        addBookPage: (f) => {
          const s = get().session;
          if (!s) return;
          const r = addBook(current(s), f, 'old book');
          if (!r.ok) {
            set({ session: { ...s, feedback: { kind: 'note', text: r.reason, at: now() } } });
            return;
          }
          push(r.state, { panel: null });
        },
        openSealWith: (f) => {
          const s = get().session;
          if (!s) return;
          push(openSeal(current(s), f), { panel: null });
        },
        closeSealWith: (id) => {
          const s = get().session;
          if (!s || s.won) return;
          const st = current(s);
          // the card's HAVE is the innermost open seal, filled in automatically
          const b = autoSealBind(st.lines, st.depth, id);
          if (!b) return;
          if (!b.ok) {
            const row = st.lines.length - 1;
            set({ session: { ...s, feedback: { kind: 'mismatch', why: b.why, ingredient: 0, row, at: now() } } });
            return;
          }
          const r = applyRecipe(st, b.binding, { makeIndex: 0, free: {} });
          if (!r.ok) return;
          const used = get().progress.cardsUsed;
          if (!used.includes(id)) set({ progress: { ...get().progress, cardsUsed: [...used, id] } });
          // the card is put down if it was the one open; closing from the seal's close bar leaves another open card alone
          const shown = s.card === id;
          push(r.state, { panel: null, ...(shown ? { card: null } : {}), fired: firedOf(id, b.binding, s, r.state, shown) });
        },
        tapSealCard: (id) => {
          const s = get().session;
          if (!s || s.won) return;
          const st = current(s);
          if (st.depth === 0) {
            // no seal is open: put the card down and point at the bench's Hermetic Seal
            set({ session: { ...s, card: null, binding: null, picked: null, makeIndex: null, free: {}, feedback: null, sealNudge: now() } });
            return;
          }
          get().closeSealWith(id);
        },
        dismissFeedback: () => {
          const s = get().session;
          if (s) set({ session: { ...s, feedback: null } });
        },
        resetProgress: () => set({ progress: emptyProgress(), session: null, screen: 'select' }),
        setForgery: (forgery) => {
          const s = get().session;
          if (s) set({ session: { ...s, forgery } });
        },
      };
    },
    {
      name: 'logic-alchemist',
      version: 2,
      partialize: (s) => ({ progress: s.progress }),
      migrate: (persisted, version) => migrateProgress(persisted, version) as never,
    },
  ),
);

function firedOf(card: RecipeId, binding: Binding, s: Session, next: GameState, shown: boolean): Fired {
  return { seq: ++fireSeq, card, binding, at: s.index + 1, row: next.lastAdded ?? next.lines.length - 1, shown };
}

/**
 * Saved-progress migration. v1 → v2: the →I card was 'hermeticSeal' (now the
 * Alembic card; Hermetic Seal is a bench move) and ¬I was 'caputMortuum' (now Calcination).
 */
const RENAMED_CARDS: Record<string, RecipeId> = { hermeticSeal: 'alembic', caputMortuum: 'calcination' };
export function migrateProgress(persisted: unknown, version: number): { progress: Progress } {
  const p = (persisted as { progress?: Partial<Progress> } | null)?.progress;
  if (!p) return { progress: emptyProgress() };
  const progress: Progress = { ...emptyProgress(), ...p, v: 1 };
  if (version < 2) {
    const ids = (p.cardsUsed ?? []).map((id) => RENAMED_CARDS[id as string] ?? id);
    progress.cardsUsed = ids.filter((id, i) => ids.indexOf(id) === i && id in RECIPES);
  }
  return { progress };
}

/** the facts a player can Recall in a level: the campaign's knowledge at the start, plus their own codex */
export function recallable(L: LevelDef, codex: readonly string[]): Formula[] {
  const out: Formula[] = [...L.knownAtStart];
  for (const k of codex) {
    try {
      const f = parse(k);
      if (!out.some((g) => equals(g, f))) out.push(f);
    } catch {
      /* ignore stale entries */
    }
  }
  return out;
}
