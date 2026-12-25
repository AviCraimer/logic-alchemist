/**
 * UI state (Zustand). The logic lives in src/core; this store only keeps:
 *  - persisted progress (stars, codex facts, deciphered signs, cards seen),
 *  - the current level session: a history of core GameStates for undo/redo,
 *    the recipe card being bound, hints used, and transient feedback.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { fixable } from '../core/pouches';
import { freeBottle, placesOf } from '../core/places';
import { type Formula, WHITE_CAP, WHITE_CAP_TEXT, atomsOf, eqFor, equals, isHidden, isWhiteStone, key, subst, termsOf } from '../core/formula';
import {
  type GameState,
  activateFor,
  addBook,
  addClaim,
  addOath,
  lineCount,
  rollLearned,
  addRecall,
  addRecalls,
  addTestLine,
  applyRecipe,
  closeTwin,
  cursor,
  dryBlockers,
  type Way,
  WET_REFUSAL,
  decipheredBy,
  factsLearned,
  hiddensInReach,
  initialState,
  isSolved,
  openSeal,
  openAlkahest,
  whitesOn,
  addTome,
  whiteOf,
  openTwin,
  openTwinReusing,
  retortRange,
  reusableRetort,
  setActive,
  spendTest,
  stars,
} from '../core/game';
import { type PickUse, rebisAnchor, rebisAnswer, dissolveAnchor, dissolveAnswer, multiplyAnswer, pickOptions, sealAnchor, sealAnswer } from '../core/decoys';
import { factParts, readFormula } from '../core/world';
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
  CARD_BACK,
  type Dir,
  SECRETS,
  TWO_WAY,
  cibationDir,
  isDryShape,
  shapeFor,
  wayOf,
  isComplete,
  INVERSIONS,
  turnsOf,
  shownCard,
  unbind,
} from '../core/recipes';
import { parse } from '../core/parse';
import { type Proof, dryWayLines, stepNo, wetLines } from '../core/proof';
import { WET_COPY } from '../art/w7Ink';
import { hasIntro11 } from '../levels/opus11';
import { FORGERIES, type LevelDef, PLAYABLE_WORLDS, benchStones, cardsEarned, levelById } from '../levels';
import { CANON_COPY, TOME_NEWS, canonOf, hasIntro9 } from '../levels/opus9';
import { type TomeState, citeWin, countedOf, countsAs, emptyTome, hasLawPage, inscribe, inscribeLeaf, pageBlock, pagesCited, quillOf, recover, scrap, tomeOpenIn } from '../levels/tome';
import { WORKBOOK_NOTES } from '../levels/opus10';
import { DOORS, SPEECH } from '../levels/opus5';
import { LEVEL_INTRO } from '../levels/opus6';
import { hasIntro7 } from '../levels/opus7';
import { CHALLENGES, challengeMet } from '../levels/challenges';
import { SECRET_KEPT, WET_WAY_CHALLENGE, hasIntro8, proofWetWay } from '../levels/opus8';
import { WAYS_COPY } from '../levels/waysCopy';
import { type LibraryProgress, type NotebookTabId, withoutOldBook, type AuraProofs, type WinRecord, type BookId, addAuraProof, addWin, announced, brightestStone, discoverBooks, emptyLibrary, itemsOf, markSeen, openBook, openTab, shelf, today, volumeBook, winRecord } from '../levels/library';
import { ACHIEVEMENTS, judgeRetro, judgeTome, judgeWin, marksOfWin } from '../levels/achievements';
import { AURA_COPY, auraLevel } from '../levels/aura';
import { hintPages, premisePages } from '../levels/volumes';
import { SEALED_DOORS } from '../levels/opus5';
import { MATERIAL_NAME, type MaterialKey } from '../core/world';
import { type CoachFlags, TUTORIAL, type TutorialProgress, emptyTutorial, inCardSeenId, swapTipId, swapTipText, swappedFlask, tipsFor, tutorialLiveAtOpen } from '../levels/tutorial';

// ---------------------------------------------------------------- persisted progress
export interface LevelProgress {
  stars: number;
  bestLines: number;
}
export interface Progress {
  v: 1;
  levels: Record<string, LevelProgress>;
  /**
   * facts (ASCII keys) the player has found: tested or deduced at the top level. Written only when a
   * level is won: until then a level's discoveries are provisional (Session.tested, and the sheet itself).
   */
  codex: string[];
  /** signs deciphered: also written only when the level that deciphers them is won */
  deciphered: string[];
  cardsUsed: RecipeId[];
  /** instruments (test families) used at least once: a new instrument glints until then */
  instrumentsUsed?: string[];
  /**
   * one-off screens already seen: orderFree (the order-free flasks tutorial after 4.6); from Opus 5 'talk:5.3'
   * (a discussion card), 'door:door1' (a Sealed Door appears), 'grimoire:descension' (a Grimoire shortcut earned)
   */
  seen?: { orderFree?: boolean } & Record<string, boolean | undefined>;
  /**
   * spotlit elements the player has used or opened (src/levels/whatsNew.ts): their pulse stops for good.
   * 'card:<id>' (opened), 'recall' (a Recall line), 'book' (a book page added), 'seal' (a seal opened),
   * 'multiRecall' (several facts recalled as one line), 'laws' (Laws of the glass opened).
   * Instruments and fired cards use instrumentsUsed and cardsUsed.
   */
  spotsDone?: string[];
  /**
   * (v12, Workbench v2) the cards left back side up (their secret recipe up): card id → 'back'. A card not listed is
   * front up. Only a card whose secret is discovered can be back up.
   */
  faces?: Partial<Record<RecipeId, 'back'>>;
  /** (v12) the two-way cards left on ⊣ (Rectification, Inversion, Cibation): card id → 'back'. Not listed: ⊢ */
  dirs?: Partial<Record<RecipeId, 'back'>>;
  /** (v12) the dry/wet coin, for every proof from Opus 8 on (a wet-only level freezes it wet): absent is dry */
  coin?: 'wet';
  /** the Archivist's notes (src/levels/tutorial.ts): skip and tips switches, acks, completed tutorial levels, tips seen */
  tutorial?: TutorialProgress;
  /**
   * the Roll of the Assembly (Opus 7): honesty facts proved in dry ink on a winning sheet, per session,
   * `hon.<session>.<mask>` → true (speaks truly) / false (speaks falsely: the Forger). Written only on a win.
   */
  roll?: Record<string, boolean>;
  /**
   * Opus 8: levels with a win on the wet way (via humida): no dry step reached the goal line, or the level's
   * wet-way challenge was met (8.3, 8.9). Written only on a win. (Saves before v8: `pure`.)
   */
  wetWay?: string[];
  /** Opus 8: the Liber Mutus shows its words under the plates (the plain-reading toggle) */
  mutusPlain?: boolean;
  /**
   * what the player has set on the level list's gear (ui/Settings.tsx). Absent: every default. Kept by Reset progress.
   * recipeAnim: the recipe animations play on the proof (art/rAnim.ts); only `false` is ever stored (absent: on)
   */
  settings?: { recipeAnim?: boolean };
  /**
   * under-par runs by Grimoire shortcut: level id → shortcut (recipe id) → the fewest lines of an under-par win that
   * used it. The Grimoire page stamps a level's run under a shortcut only when that shortcut made it (saves from
   * before this field: see underParVia; '?' keeps such an older under-par best, shortcut unknown). Written only on a win.
   */
  underParBy?: Record<string, Partial<Record<RecipeId | '?', number>>>;
  /** (v5) the Library: books found and the pages of each already seen (src/levels/library.ts) */
  library?: LibraryProgress;
  /**
   * (v6) the Notebook's aura (its name: AURA_NAME, src/levels/aura.ts): material → the distinct winning proofs it is in (`level#proofKey`; the same proof
   * won again is not counted twice; replays another way are). Its level (I–V): auraLevel.
   */
  auraProofs?: AuraProofs;
  /** (v5) achievements earned: id → the day (YYYY-MM-DD) */
  achievements?: Record<string, string>;
  /** (v5) per level, the newest few distinct winning routes (compact), for route-based achievements */
  wins?: Record<string, WinRecord[]>;
  /**
   * (v7) feat tokens that span several wins (src/levels/achievements.ts): 'roads:test', 'tabula:2.5', 'glass:blue',
   * 'door:5.7:0', 'raven:5.9', 'ways:rebis', 'grim:descension', 'page:3.a', 'read:<sign>:<level>'
   */
  featMarks?: string[];
  /**
   * (v10) the Canon (Opus 9): every law distilled onto the outer sheet of a winning proof, in the order first proved:
   * its key (core/formula key, parse() reads it back), the level, the day. "Proved for every stone."
   */
  canon?: CanonEntry[];
  /** (v11) the tome (Opus 9, levels/tome.ts): present once handed over (the first win of 9.6) */
  tome?: TomeState;
  /** (v11) levels won under par with a tome page cited: the Master's stamp */
  masterStamp?: string[];
  /** the levels whose star challenge was met (src/levels/challenges.ts); never stars or par. Absent in older saves: read with challengeMet */
  challenges?: string[];
  /**
   * (v11) Opus 10.1, the workbook: how many times it was closed, and the tools it had when last opened (its card and
   * volume signature: a later card or volume shows "New tools in your workbook")
   */
  workbook?: { closes: number; tools: string };
}
export interface CanonEntry {
  law: string;
  level: string;
  day: string;
}
/** do the recipe animations play? (on unless the player turned them off; reduced motion is asked separately) */
export const recipeAnimOn = (p: Pick<Progress, 'settings'>): boolean => p.settings?.recipeAnim !== false;

const emptyProgress = (): Progress => ({
  v: 1,
  levels: {},
  codex: [],
  deciphered: [],
  cardsUsed: [],
  instrumentsUsed: [],
  seen: {},
  spotsDone: [],
  tutorial: emptyTutorial(),
  library: emptyLibrary(),
  auraProofs: {},
  achievements: {},
  wins: {},
});

/** the Grimoire has something to show: a shortcut earned or a Sealed Door found (the Library shelves it from then) */
export function grimoireFound(p: Pick<Progress, 'levels'>): boolean {
  return SECRETS.some((g) => p.levels[g.earnedIn]) || SEALED_DOORS.some((d) => p.levels[d.after]);
}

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

export type Panel = null | 'test' | 'recall' | 'book' | 'seal' | 'hint' | 'choose' | 'pour' | 'places' | 'redbottle' | 'tome' | 'workbook' | 'leave';

/** the proposition picker's five options, computed once when it opens (WORLD4-DESIGN §2.5) */
export interface Picker {
  use: PickUse;
  anchor: string;
  options: Formula[];
  /** dissolve: the line being dissolved and where the free choice goes; multiply: the ⊥ line */
  have?: number;
  side?: 'left' | 'right';
  /** seal: the option that is a speech card's words (5.4), shown first with this label */
  speech?: { index: number; label: string };
}

export interface Session {
  levelId: string;
  history: GameState[];
  index: number;
  hintTier: 0 | 1 | 2 | 3;
  /** the book hint was taken (its needed pages are marked): it caps the attempt at two stars, like any hint */
  bookHint: boolean;
  /** the toast after closing the level's book with pages added */
  bookToast?: BookToast | null;
  /** the colours held up through a tinted glass in this attempt (the feat Seven Glasses) */
  glasses?: string[];
  /** what this win added to the Notebook (a stone's new aura level, feats earned): one line each on the win card */
  libNews?: string[];
  card: RecipeId | null;
  binding: Binding | null;
  picked: number | null;
  /** extra step after binding: which result (Separation) and free shapes (Dissolution) */
  makeIndex: number | null;
  free: Env;
  /** Opus 9, Decantation: the stone chosen to pour the white tincture onto (null: not chosen yet) */
  term: string | null;
  /** Opus 10, Decantation from a shared lid (after 10.2): the bottle that pours (absent: the outermost) */
  bottle?: string | null;
  /** Opus 11, Volatilisation: the places that go up (indices into placesOf the step) */
  places?: readonly number[] | null;
  mismatchesByCard: Partial<Record<RecipeId, number>>;
  archivistSeen: string[];
  feedback: Feedback | null;
  panel: Panel;
  won: boolean;
  /** 3.8: the Forger's proof is shown first; 'spotted' once the player finds the cheating line */
  forgery: 'pending' | 'spotted' | 'done' | null;
  /** 5.7: the Three Doors are shown first; 'done' once the valid goal is chosen */
  doors: 'pending' | 'done' | null;
  /** 6.8 / 6.9: the twist or boss intro card is shown on entering, until the level is first won */
  introCard: 'pending' | 'done' | null;
  /** the secret recipes usable in this attempt (earned before it started; Opus 5 on): card backs, and Revivification */
  secrets: RecipeId[];
  /** Workbench v2: the way this proof is worked (the coin): 'wet' refuses every dry rule and direction */
  way: Way;
  /** the coin refused to go wet (the proof holds these steps made directly by a dry rule), or shivered while frozen */
  coinNudge?: { at: number; steps: number[]; frozen?: boolean; text: string } | null;
  /** Opus 9 (M4): the tome is on the bench in this attempt (handed over, and not a card-introducing level's first play) */
  tomeOpen: boolean;
  /** a law page was in the tome when the level opened (then Decantation is offered where the level lacks it) */
  tomeLaw: boolean;
  /** Opus 10.1, the workbook: the loose leaves set aside (statements, by key) */
  drafts?: string[];
  /** Opus 10.1: the cards the player has beyond the level's own (earned later in the campaign) */
  workbookCards?: RecipeId[];
  /** when a seal-closing card was used with no seal open: the bench's Hermetic Seal tile shakes */
  sealNudge: number | null;
  /** the card that just fired, for the put-down animation; null after any other change of line */
  fired: Fired | null;
  /** Opus 9: the bench nudge points at the Alkahest (Distillation tapped with no seal open) */
  alkNudge?: boolean;
  /** goes up on Restart and on opening the level again: seeds the picker's order */
  attempt: number;
  /** the open proposition picker */
  picker: Picker | null;
  /** options already shown in this attempt (use|anchor → options): re-opening never reshuffles */
  pickerMemo: Record<string, Formula[]>;
  /** the active retort was switched for the player (a card bound a row in the other retort): the cue */
  switched: { pair: number; side: 0 | 1; at: number } | null;
  /** the tutorial's steps show in this session (a tutorial level not yet completed when opened, or replayed) */
  coachLive: boolean;
  /** Opus 1: the flask just made is the wrong way round: the tip on that line (history index, line, words) */
  swapTip?: { at: number; line: number; text: string } | null;
  /** what the Test dialog shows, for the tutorial's steps (not persisted; only read while the dialog is open) */
  coachFlags: CoachFlags;
  /**
   * test results found in this attempt (provisional: Recall does not offer them in this level). `at` is the
   * history index of the state the test was spent in: Undo past it hides the result, and a new move from
   * before it drops it. They go into the codex, with the top-level facts on the sheet, when the level is won.
   */
  tested: TestedFact[];
  /**
   * 7.5: Twin Retorts were bound to a dumbbell while a closed seal on the sheet already assumes one of its bulbs:
   * the player chooses to reuse it as that retort or to open two new ones
   */
  reuseOffer?: { or: number; side: 0 | 1; seal: [number, number] } | null;
}

/** any hint taken in this attempt (a tier, or the book hint): the attempt can earn at most two stars */
export const hintUsed = (s: Pick<Session, 'hintTier' | 'bookHint'>): boolean => s.hintTier > 0 || !!s.bookHint;

/** what the Library shows: the shelf, or one book open (a volume, the Notebook on a section, the Grimoire) */
export interface LibraryView {
  book: BookId | null;
  /** the leaf to open at (0-based; a volume or the Grimoire); default: where the book was last left */
  page?: number;
  /** the Notebook's tab, or the Grimoire shortcut to open at (a recipe id) */
  section?: string;
}

/** after "Back to the sheet": the status toast ("3 pages from Tria Prima are on your sheet") */
export interface BookToast {
  book: BookId;
  n: number;
  /** the leaf (0-based) of the first page added, for the toast's words */
  page: number;
  at: number;
}

export interface TestedFact {
  fact: Formula;
  family: string;
  at: number;
}

/** this attempt's test results that still stand (not undone) */
export const liveTested = (s: Session): TestedFact[] => s.tested.filter((t) => t.at <= s.index);

/** this attempt's test results that are not on the sheet as a Test line: the Test dialog offers them again */
export function unwrittenResults(s: Session): TestedFact[] {
  const lines = current(s).lines;
  return liveTested(s).filter((t) => !lines.some((l) => l.source.kind === 'test' && equals(l.formula, t.fact)));
}

/** signs that read as deciphered now: the notebook, plus signs deciphered on the sheet in this attempt */
export function decipheredNow(progress: Progress, s: Session | null): string[] {
  if (!s) return progress.deciphered;
  const extra = decipheredBy(current(s)).filter((k) => !progress.deciphered.includes(k));
  return extra.length ? [...progress.deciphered, ...extra] : progress.deciphered;
}

/**
 * The Courier scroll's dialog (src/ui/Courier.tsx): the panel (make and copy a scroll), the reveal after Opus 1
 * (`then`: the level the win card's Next was opening), a scroll taken in on an empty device (welcome) or arriving on one with
 * progress (overwrite; `confirm`: the extra question before replacing a device that is ahead), one that cannot be read.
 */
export type CourierView =
  | { mode: 'make' }
  | { mode: 'reveal'; then?: string }
  | { mode: 'welcome' }
  | { mode: 'overwrite'; progress: Progress; confirm?: boolean }
  | { mode: 'damaged'; why: 'damaged' | 'newer' };
/** the Courier's toast (copied, taken in, kept): a status line for a few seconds */
export interface CourierToast {
  text: string;
  note?: string;
  at: number;
}

interface Store {
  progress: Progress;
  session: Session | null;
  screen: 'select' | 'play';
  /** the Library, open over either screen (not saved) */
  libraryView: LibraryView | null;
  /** the Courier scroll's dialog, open over either screen (not saved): src/ui/Courier.tsx */
  courier: CourierView | null;
  setCourier: (v: CourierView | null) => void;
  courierToast: CourierToast | null;
  setCourierToast: (t: Omit<CourierToast, 'at'> | null) => void;
  /**
   * progress brought by a Courier scroll replaces this device's: the open level is closed (its sheet belongs to the
   * old progress) and the tab forgets it, so a reload does not reopen it
   */
  adoptProgress: (p: Progress, courier?: CourierView | null) => void;

  openLevel: (id: string) => void;
  toLevelSelect: () => void;
  restart: () => void;
  undo: () => void;
  redo: () => void;
  setPanel: (p: Panel) => void;
  takeHint: () => void;
  /** the book hint: the pages this level needs are marked in its volume (costs the third star, like any hint) */
  takeBookHint: () => void;
  /** open the Library (on the shelf, or on one book) / close it */
  openLibrary: (view?: LibraryView) => void;
  /** close the Library; from the level's own book with pages added, the toast says so */
  closeLibrary: (added?: { book: BookId; n: number; page: number }) => void;
  /** a book was opened: it is no longer a new book (the Grimoire's shortcuts are seen with it) */
  markBookRead: (book: BookId) => void;
  /** a Notebook tab was opened: its new items are seen */
  seeTab: (tab: NotebookTabId) => void;
  /** one "New pages" slip was opened */
  seeItem: (book: BookId, id: string) => void;
  /** the page a book was left at */
  setLastPage: (book: BookId, page: number) => void;
  /** a book's discovery moment was shown (Later or Open it) */
  dismissAnnounce: (book: BookId) => void;
  dismissBookToast: () => void;
  /** a tinted glass was held up (value tests, from 5.1): its colour, for the feat Seven Glasses */
  noteGlass: (colour: string) => void;
  /** a door was opened in the Three Doors (5.7), right or wrong: the feat Every Door remembers it */
  pickDoor: (level: string, door: number) => void;
  /** go to a level from anywhere (the Library, the Grimoire's challenge runs, an achievement): closes the Library and opens it */
  goToLevel: (id: string) => void;

  selectCard: (id: RecipeId | null) => void;
  pickIngredient: (i: number) => void;
  clickRow: (row: number) => void;
  chooseMake: (i: number) => void;
  chooseFree: (m: Meta, f: Formula) => void;
  /** Opus 9, Decantation: pour onto this stone (a stone key, or a White Stone in reach); Opus 10: from this bottle of a shared lid */
  chooseTerm: (t: string, bottle?: string) => void;
  /** Opus 11, Volatilisation: these places of the step go up */
  choosePlaces: (places: readonly number[]) => void;
  /** Opus 11, Fixation from a shared red lid (after 11.9): this bottle pours */
  chooseBottle: (bottle: string) => void;
  cancelPick: () => void;

  runTest: () => boolean;
  /** value: the result of a tinted-glass (value) test */
  addTestResult: (fact: Formula, family: string, value?: boolean) => void;
  /** a test result found in this attempt (provisional until the level is won) */
  recordFact: (fact: Formula, family?: string) => void;
  recall: (fact: Formula, family: string) => void;
  addBookPage: (f: Formula, book?: BookId) => void;
  /** Opus 10.1, the workbook: set a step aside as a loose leaf (its quill), or put it back */
  toggleDraft: (row: number) => void;
  /** a short note (a struck quill's reason, tapped) */
  noteWhy: (text: string) => void;
  /** Opus 10.1: Close the workbook: inscribe the chosen leaves (scrapping the chosen pages first when the tome is full), the facts deduced go to the codex */
  closeWorkbook: (o: { inscribe: string[]; scrap: string[] }) => void;
  openSealWith: (f: Formula) => void;
  /** Opus 9: the Alkahest opens a seal around a new White Stone */
  openAlkahestSeal: () => void;
  /** Opus 9 (M4): a page of the tome goes on the outer sheet (a TOME line) */
  addTomePage: (id: string) => void;
  /** Opus 9 (M4): inscribe a line of the won sheet in the tome (`replace`: the page to scrap when it is full) */
  inscribeLine: (row: number, replace?: string) => void;
  scrapPage: (id: string) => void;
  recoverPage: (id: string) => void;
  closeSealWith: (id: RecipeId) => void;
  /** tap the jar on a seal-closing card (Alembic, Calcination…): close the open seal, or nudge the bench */
  tapSealCard: (id: RecipeId) => void;
  dismissFeedback: () => void;
  resetProgress: () => void;
  setForgery: (f: Session['forgery']) => void;
  /** 5.7: a door was chosen; the valid one (the level's goal) starts the level */
  setDoors: (d: Session['doors']) => void;
  /** 6.8 / 6.9: the intro card was answered */
  setIntroCard: (d: Session['introCard']) => void;
  /** a one-off screen (discussion card, Sealed Door, Grimoire earned…) was seen */
  markSeenKey: (k: string) => void;
  /** Workbench v2: turn a card over by its folded corner (only once its secret is discovered); the face left up persists */
  turnCard: (card: RecipeId) => void;
  /** a back's first discovery has been shown */
  seeDiscovery: (id: RecipeId) => void;
  /** a two-way card's switch: ⊢ ('fwd') or ⊣ ('back'); refused for a dry way with the coin wet side up */
  setCardDir: (card: RecipeId, dir: Dir) => void;
  /** set a two-way card's way with no other effect (the card fitted itself to the other way) */
  setCardDirOnly: (card: RecipeId, dir: Dir) => void;
  /** the dry/wet coin: flip it, or (refused) shake it, or (frozen) shiver */
  flipCoin: () => void;

  /** Recall several known facts about one stone as one ∧ line (from 4.7), in the order given */
  recallMany: (facts: Formula[], families: string[]) => void;
  /** Twin Retorts: make retort `side` of open pair `pair` the one new lines go into */
  setActiveRetort: (pair: number, side: 0 | 1) => void;
  /** Twin Retorts: close both retorts of open pair `pair` (only on a match) */
  closeRetorts: (pair: number) => void;
  /** 7.5: reuse the closed seal as one retort (true) or open two new retorts (false) */
  answerReuse: (reuse: boolean) => void;
  /** Rebis (Workbench v2): pick up the card: the picker asks for the thing A of A ∨ ¬A */
  openRebisPicker: () => void;
  /** Opus 7: Take the oath: the mask's testimony goes on the outer sheet (dry) */
  takeOath: (mask: string) => void;
  /** Opus 7: Copy the words: the mask's words alone, in wet ink, at the cursor */
  copyWords: (mask: string) => void;
  /** confirm the proposition picker's choice */
  confirmPick: (f: Formula) => void;
  /** Cibation's forth / back switch: the bond (first ingredient) stays bound, the other blank is picked again */
  setCibationDir: (dir: 'forth' | 'back') => void;
  /** an instrument was used (its "new" glint goes) */
  useInstrument: (family: string) => void;
  /** a one-off screen was seen */
  markSeen: (what: 'orderFree') => void;
  /** Opus 8: the Liber Mutus's words under the plates, on or off */
  setMutusPlain: (on: boolean) => void;
  /** the settings switch: recipe animations on or off */
  setRecipeAnim: (on: boolean) => void;
  /** a spotlit element was used or opened: its "new" pulse stops for good */
  markSpot: (id: string) => void;

  /** the Archivist's notes: "Got it" (or the intro's "Show me") */
  coachAck: (id: string) => void;
  /** Skip tutorial: the Archivist stays quiet (Hint → Show me how brings it back) */
  skipTutorial: () => void;
  /** No more tips: the later-move tips stop (the spotlight stays) */
  muteTips: () => void;
  /** the × on one slip: that slip only is done (a guide step or a rescue is acked; a tip is seen) */
  closeTip: (id: string, kind: 'intro' | 'step' | 'rescue' | 'tip') => void;
  /** Show me how (a level) or How to play (all of Opus 1, then opens 1.1) */
  replayTutorial: (what: string | 'opus1') => void;
  /** an in-card tip or the How it works pointer was shown and has gone */
  tipSeen: (id: string) => void;
  /** the Test dialog reports what it shows */
  setCoachFlags: (f: CoachFlags) => void;
}

export const current = (s: Session) => s.history[s.index]!;

const attempts = new Map<string, number>();
const nextAttempt = (id: string) => {
  const n = (attempts.get(id) ?? 0) + 1;
  attempts.set(id, n);
  return n;
};

/** the secret recipes a player has earned: each by winning the level that proves it */
export function earnedSecrets(progress: Pick<Progress, 'levels'>): RecipeId[] {
  return SECRETS.filter((g) => !!progress.levels[g.earnedIn]).map((g) => g.id);
}
/** @deprecated the old name of earnedSecrets */
export const earnedGrimoire = earnedSecrets;

/** the secret recipes usable in a level: earned ones, in Opus 5 and later (where bell jars are in play) */
export function secretsFor(L: LevelDef, progress: Pick<Progress, 'levels'>): RecipeId[] {
  return L.world >= 5 ? earnedSecrets(progress) : [];
}

/** every card a session offers (the feats read this): the level's cards, then its secret recipes */
export const sessionCards = (L: LevelDef, s: Session): RecipeId[] => [
  ...L.cards,
  ...s.secrets,
  // Opus 9: with a law in the open tome, a level without Decantation offers it (replays of Opus 1–8 may pour a page)
  ...(s.tomeOpen && s.tomeLaw && !L.cards.includes('decantation') ? (['decantation'] as RecipeId[]) : []),
  ...(s.workbookCards ?? []).filter((c) => !L.cards.includes(c)),
];

/** the Opera whose volumes the player has found (the Library's books v3 … v10) */
export const foundVolumes = (progress: Pick<Progress, 'library'>): number[] =>
  Object.keys(progress.library?.books ?? {})
    .map((b) => /^v(\d+)$/.exec(b)?.[1])
    .filter((n): n is string => !!n)
    .map(Number)
    .sort((a, b) => a - b);

/** the workbook's tools (its cards, any stone it has gained and the found volumes): when they change, "New tools in your workbook" */
export const workbookTools = (L: LevelDef, progress: Pick<Progress, 'levels' | 'library' | 'tome'>): string =>
  [...cardsEarned(L, progress.levels), ...secretsFor(L, progress), ...benchStones(L, progress.levels).filter((m) => !L.materials.includes(m))].sort().join(',') + '|' + foundVolumes(progress).join(',');
/** the workbook (10.1) has new tools since the player last opened it */
export const workbookNew = (L: LevelDef, progress: Progress): boolean => !!progress.workbook && progress.workbook.tools !== workbookTools(L, progress);

// ---------------------------------------------------------------- Workbench v2: cards, backs, two ways, the coin
/** the Workbench's apparatus (not cards in the box): each opens a structure on the proof; closers live on its close bar */
export const APPARATUS_CARDS: readonly RecipeId[] = ['alembic', 'calcination', 'twinRetorts', 'distillation', 'philosophersStone'];

/**
 * The Recipe box of a session: its cards (fronts), newest first (each new card goes in at the front). Apparatus
 * and the ways of breaking a seal are on the Workbench, not here; secret recipes are the backs of these cards.
 */
export function boxCards(L: LevelDef, s: Pick<Session, 'tomeOpen' | 'tomeLaw' | 'workbookCards'>): RecipeId[] {
  const all = [
    ...L.cards,
    ...(s.tomeOpen && s.tomeLaw && !L.cards.includes('decantation') ? (['decantation'] as RecipeId[]) : []),
    ...(s.workbookCards ?? []).filter((c) => !L.cards.includes(c)),
  ].filter((c, i, a) => a.indexOf(c) === i && !APPARATUS_CARDS.includes(c) && c === (RECIPES[c].shownAs ?? c));
  // each new card goes in at the front and the rest keep their order: the reverse of the order they arrived in
  return all.reverse();
}

/** the back of a card, when its secret is usable in this session (discovered, Opus 5 on); else null (a blank back) */
export const backOf = (card: RecipeId, s: Pick<Session, 'secrets'>): RecipeId | null => {
  const b = CARD_BACK[card];
  return b && s.secrets.includes(b) ? b : null;
};
/** the face a card shows: its back (secret recipe) when left back up and usable here, else its front */
export const faceOf = (card: RecipeId, p: Pick<Progress, 'faces'>, s: Pick<Session, 'secrets'>): RecipeId =>
  p.faces?.[card] === 'back' ? (backOf(card, s) ?? card) : card;
/** a two-way card's way (⊢ 'fwd' or ⊣ 'back') */
export const dirOf = (card: RecipeId, p: Pick<Progress, 'dirs'>): Dir => (p.dirs?.[card] === 'back' ? 'back' : 'fwd');
/** the recipe a card in the box is used as: its face up, on its way */
export const recipeOfCard = (card: RecipeId, p: Pick<Progress, 'faces' | 'dirs'>, s: Pick<Session, 'secrets'>): RecipeId => {
  const face = faceOf(card, p, s);
  return TWO_WAY[face] ? shapeFor(face, dirOf(face, p)) : face;
};
/** a card's way is dry by itself (Rectification ⊢, Rebis): refused, and greyed, with the coin wet side up */
export const dryNow = (id: RecipeId): boolean => isDryShape(id) && id !== 'inversion';
/** the coin is frozen wet on a wet-only level; from Opus 8 on (and B.1) it is on the proof */
export const coinShown = (L: Pick<LevelDef, 'world'>): boolean => L.world >= 8;
/** the way a new proof starts on: wet on a wet-only level, else the coin as the player left it (Opus 8 on) */
export const startWay = (L: Pick<LevelDef, 'world' | 'way'>, p: Pick<Progress, 'coin'>): Way => (L.way === 'wet' ? 'wet' : coinShown(L) && p.coin === 'wet' ? 'wet' : 'dry');
/** the two-way cards' ways with every dry end slid to its wet-safe end (the same object when nothing moves) */
export function wetSafeDirs(p: Pick<Progress, 'dirs'>): Progress['dirs'] {
  const moves = (Object.keys(TWO_WAY) as RecipeId[]).filter((c) => dryNow(shapeFor(c, dirOf(c, p))));
  if (!moves.length) return p.dirs;
  const dirs = { ...(p.dirs ?? {}) };
  for (const c of moves) dirs[c] = 'back';
  return dirs;
}
/** the words a refusal gives when the coin can't go wet */
export function coinRefusalText(stepNos: readonly number[]): string {
  if (stepNos.length === 1) return `Step ${stepNos[0]} was made by a dry rule. Undo back past it to work the wet way.`;
  const list = `${stepNos.slice(0, -1).join(', ')} and ${stepNos[stepNos.length - 1]}`;
  return `Steps ${list} were made by dry rules. Undo back past step ${stepNos[0]} to work the wet way.`;
}
export const FROZEN_TEXT = 'Frozen. This proof must be done the wet way.';
/** the secret recipes whose first discovery (the card turns by itself, once) is still owed */
export const discoveryOwed = (p: Pick<Progress, 'levels' | 'seen'>): RecipeId[] => earnedSecrets(p).filter((id) => !!SECRETS.find((g) => g.id === id)?.front && !p.seen?.[`back:${id}`]);
/** the key of a one-off moment: a back's first discovery ('back:<id>'), Revivification's first glint ('closer:philosophersStone') */
export const backSeenKey = (id: RecipeId) => `back:${id}`;
export const REVIVE_SEEN = 'closer:philosophersStone';

function newSession(L: LevelDef, tutorial?: TutorialProgress, progress?: Pick<Progress, 'levels' | 'tome' | 'coin'>): Session {
  return {
    levelId: L.id,
    history: [initialState({ givens: L.givens, scaffoldAssume: L.scaffoldAssume, orderFree: L.orderFree, claims: L.claims, stones: benchStones(L, progress?.levels ?? {}) })],
    index: 0,
    hintTier: 0,
    bookHint: false,
    card: null,
    binding: null,
    picked: null,
    makeIndex: null,
    free: {},
    term: null, bottle: null, places: null,
    mismatchesByCard: {},
    archivistSeen: [],
    feedback: null,
    panel: null,
    won: false,
    forgery: FORGERIES[L.id] ? 'pending' : null,
    doors: DOORS[L.id] ? 'pending' : null,
    // Opus 6's twist and boss, Opus 7's session intros and plates: until the level is first won
    introCard: (LEVEL_INTRO[L.id] || hasIntro7(L.id) || hasIntro8(L.id) || hasIntro9(L.id) || hasIntro11(L.id)) && !progress?.levels[L.id] ? 'pending' : null,
    secrets: progress ? secretsFor(L, progress) : [],
    way: startWay(L, progress ?? {}),
    coinNudge: null,
    tomeOpen: tomeOpenIn(L, !!progress?.tome, !!progress?.levels[L.id]),
    tomeLaw: hasLawPage(progress?.tome),
    ...(L.workbook ? { drafts: [], workbookCards: cardsEarned(L, progress?.levels ?? {}) } : {}),
    sealNudge: null,
    fired: null,
    attempt: nextAttempt(L.id),
    picker: null,
    pickerMemo: {},
    switched: null,
    coachLive: tutorialLiveAtOpen(L.id, tutorial),
    coachFlags: {},
    tested: [],
  };
}

/** families the player can name in a level: tests unlocked so far, plus families on the goal, book and sheet */
function nameableFamilies(L: LevelDef, sheet: readonly Formula[]): Set<string> {
  const out = new Set<string>(L.testsKnown);
  for (const f of [L.goal, ...L.book, ...sheet])
    for (const a of atomsOf(f)) {
      const p = a.kind === 'atom' ? factParts(a) : null;
      if (p) out.add(p.family);
    }
  return out;
}

/** the picker's five options (memoized per attempt) */
function makePicker(s: Session, L: LevelDef, codex: readonly string[], use: PickUse, have?: number, side?: 'left' | 'right'): { picker: Picker; memo: Record<string, Formula[]> } {
  const st = current(s);
  const eq = eqFor(st.orderFree);
  const sheet = st.lines.map((l) => l.formula);
  const depth = cursor(st).scope.length;
  const haveF = have !== undefined ? st.lines[have]!.formula : undefined;
  const anchor =
    use === 'seal' ? sealAnchor(st.lines, depth) : use === 'rebis' ? rebisAnchor(st.lines, depth) : use === 'multiply' ? `x|depth:${depth}|line:${have}` : dissolveAnchor(haveF!, side!);
  const memoKey = `${use}|${anchor}`;
  let options = s.pickerMemo[memoKey];
  // a speech card's words (5.4): the seal picker lists them first
  const speech = use === 'seal' ? SPEECH[L.id] : undefined;
  const stoneFirst: Formula | null = use === 'seal' && L.world === 8 && depth === 0 ? { kind: 'not', arg: L.goal } : null;
  if (!options) {
    const answer =
      use === 'seal'
        ? sealAnswer(L.solution, st.lines, depth, L.goal, eq)
        : use === 'rebis'
          ? rebisAnswer(L.book, L.goal)
          : use === 'multiply'
          ? multiplyAnswer(L.solution, st.lines, depth, L.goal, eq)
          : dissolveAnswer(L.solution, haveF!, side!, [L.goal, ...L.book, ...sheet], eq);
    // Opus 9: the model's white stone may carry another number than the player's: use the innermost one in reach
    const whites = cursor(st).scope.map((i) => whiteOf(st.lines, i)).filter((w): w is string => !!w);
    const fixWhite = (f: Formula | null): Formula | null => {
      if (!f) return f;
      const ws = [...termsOf(f)].filter(isWhiteStone);
      if (ws.every((w) => whites.includes(w))) return f;
      return ws.length === 1 && whites.length ? subst(f, ws[0]!, whites[whites.length - 1]!) : null;
    };
    // Opus 11: the same for a pouch, whose number is the order the player found it in
    const hiddens = hiddensInReach(st);
    const fixHidden = (f: Formula | null): Formula | null => {
      if (!f) return f;
      const hs = [...termsOf(f)].filter(isHidden);
      if (hs.every((h) => hiddens.includes(h))) return f;
      return hs.length === 1 && hiddens.length ? subst(f, hs[0]!, hiddens[hiddens.length - 1]!) : null;
    };
    options = pickOptions({
      use,
      levelId: L.id,
      attempt: s.attempt,
      anchor,
      answer: fixHidden(fixWhite(answer)),
      goal: L.goal,
      sheet,
      book: L.book,
      known: recallable(L, codex),
      materials: st.stones ?? L.materials,
      families: nameableFamilies(L, sheet),
      negation: L.world >= 5,
      orderFree: !!st.orderFree,
      whites,
      hiddens,
      ...(haveF && use === 'dissolve' ? { have: haveF } : {}),
    }).options;
    if (speech) options = [speech.claim, ...options.filter((o) => !equals(o, speech.claim))].slice(0, options.length);
    // Opus 8: on the outer sheet the seal picker suggests the bell jar of the goal first (the dry way's pattern)
    else if (stoneFirst) options = [stoneFirst, ...options.filter((o) => !eq(o, stoneFirst))].slice(0, options.length);
  }
  const sp = speech ? options.findIndex((o) => equals(o, speech.claim)) : stoneFirst ? options.findIndex((o) => eq(o, stoneFirst)) : -1;
  return {
    picker: { use, anchor, options, ...(have !== undefined ? { have, ...(side ? { side } : {}) } : {}), ...(sp >= 0 ? { speech: { index: sp, label: speech ? speech.label : GOAL_JAR_LABEL } } : {}) },
    memo: { ...s.pickerMemo, [memoKey]: options },
  };
}

const now = () => Date.now();

/** the note when Cibation turns round by itself (the line fitted only the other side) */
export const CIBATION_FLIP: Record<'forth' | 'back', string> = {
  forth: 'Cibation forth: feeding the left flask.',
  back: 'Cibation back: feeding the right flask.',
};
/** Opus 8: the Archivist's word when the first line goes on the dry way (the designer's WAYS_COPY.firstTime) */
export const DRY_WAY_NOTE: string = WAYS_COPY.firstTime;
/** Opus 8: the seal picker's label for the bell jar of the goal (offered first on the outer sheet) */
export const GOAL_JAR_LABEL = 'The bell jar of your goal';
/** the note when Inversion turns to another of its four shapes to fit the line tapped */
export const INVERSION_TURN = 'Inversion turned to fit the step.';
let fireSeq = 0;

/*
 * Tables the save migration reads. They stand above the store: the store hydrates (and migrates) while it is
 * created, so a table declared below it would still be uninitialised then, the migration would throw and the
 * player's saved progress would be dropped.
 */
/** v1 → v2: the →I card was 'hermeticSeal' (now the Alembic card) and ¬I was 'caputMortuum' (now Calcination) */
const RENAMED_CARDS: Record<string, RecipeId> = { hermeticSeal: 'alembic', caputMortuum: 'calcination' };
/** v2 → v3: a new 4.6 (Solve et Coagula) was inserted, so the old 4.6–4.8 are now 4.7–4.9 */
const RENUMBERED_V3: Record<string, string> = { '4.6': '4.7', '4.7': '4.8', '4.8': '4.9' };
/** the persisted save's version (a Courier scroll carries it too) */
export const SAVE_VERSION = 14;
/** the one-off key of the Archivist's word on the dry way's mark (saves before v8: 'note:stone') */
export const DRY_WAY_SEEN = 'note:dryway';
/**
 * v7 → v8 (Dec 12, the two Ways): Purification became Reduction (card id `purification` → `reduction`; v9 renames it on
 * to `rectification`, so this table goes straight there), the Pure wins are
 * wet-way wins (`pure` → `wetWay`), the feat Two Schools is Two Ways (`two-schools` → `two-ways`, its marks
 * `schools:*` → `ways:*`), the dry way's note (`note:stone` → `note:dryway`). Every id is renamed wherever a save
 * keeps it (cards used, spotlights, tutorial tips, win records, Notebook slips seen, feats and their marks).
 */
const RENAMED_V8: [RegExp, string][] = [
  [/\bpurification\b/g, 'rectification'],
  [/\btwo-schools\b/g, 'two-ways'],
  [/^schools:/, 'ways:'],
  [/^note:stone$/, DRY_WAY_SEEN],
];
/**
 * v8 → v9 (Dec 12): the double-negation card Reduction is Rectification (lead: "reductio" means reductio ad absurdum),
 * card id `reduction` → `rectification`, wherever a save keeps it (cards, spotlights, tips, win records, slips, feats).
 */
const RENAMED_V9: [RegExp, string][] = [[/\breduction\b/g, 'rectification']];
/** levels whose par changed with the curriculum's Library (Dec 11): the old par, the new */
export const PAR_CHANGED_V7: Record<string, { from: number; to: number }> = { '3.6': { from: 3, to: 5 } };
/**
 * v14: 8.2 Three Jars (wet only) goes in after 8.1; the old 8.2–8.9 move up one (curriculum RENUMBER-8.md).
 * Highest first, so no old 8.2 lands on the new 8.2: Three Jars starts unplayed for everyone. Page ids (8.a–8.h) keep.
 */
export const RENUMBERED_V14: Record<string, string> = { '8.9': '8.10', '8.8': '8.9', '8.7': '8.8', '8.6': '8.7', '8.5': '8.6', '8.4': '8.5', '8.3': '8.4', '8.2': '8.3' };
/** the old Opus 8 main levels (8.1–8.9, before 8.2 Three Jars); defined before the store, which migrates as it is made */
const OLD_OPUS8_MAIN = ['8.1', '8.2', '8.3', '8.4', '8.5', '8.6', '8.7', '8.8', '8.9'];
/** an old Opus 8 id in any string of the save (a whole id: not 18.2, 8.25 or 8.2.1), highest first */
const RENUMBER_V14_TABLE: [RegExp, string][] = Object.entries(RENUMBERED_V14).map(([from, to]) => [new RegExp(`(?<![\\w.])${from.replace('.', '\\.')}(?![\\w.])`, 'g'), to]);
/** v13 (Workbench v2): Sublimation takes two alembics, so every level whose model proof forged a bond went up by 2 */
export const PAR_CHANGED_V13: Record<string, { from: number; to: number }> = {
  '6.7': { from: 12, to: 14 },
  '6.9': { from: 21, to: 23 },
  '7.9': { from: 14, to: 16 },
  '10.2': { from: 11, to: 13 },
  '10.6': { from: 9, to: 11 },
  '10.8': { from: 26, to: 28 },
};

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
        // results from undone moves go with them
        const tested = (extra.tested ?? s.tested).filter((t) => t.at <= s.index);
        // decipher: a sign alone on a top-level line (the fanfare plays now; the notebook keeps it once the level is won)
        const before = decipheredBy(current(s));
        for (const sign of decipheredBy(next)) {
          if (!progress.deciphered.includes(sign) && !before.includes(sign)) feedback = { kind: 'decipher', sign, at: now() };
        }
        const won = isSolved(next, L.goal);
        const libNews: string[] = [];
        // Opus 7: the first wet line the player writes brings the Archivist's word on wet ink (once)
        if (next.lastAdded !== undefined && next.lines.length > current(s).lines.length && wetLines(next.lines).has(next.lastAdded) && !progress.seen?.['note:wetink'] && (!feedback || feedback.kind === 'note')) {
          const copied = next.lines[next.lastAdded]!.source.kind === 'claim';
          feedback = { kind: 'archivist', text: copied ? 'Wet ink: these are only the words. Anything that cites wet ink is wet too, and it never counts.' : WET_COPY.firstTime, at: now() };
          progress.seen = { ...(progress.seen ?? {}), 'note:wetink': true };
        }
        // Opus 1: a flask made the wrong way round brings the tip on that line (at most once per level)
        let swapTip: Session['swapTip'] = null;
        if (L.world === 1 && next.lastAdded !== undefined && next.lines.length > current(s).lines.length) {
          const want = swappedFlask(L, next.lines[next.lastAdded]!.formula);
          const t = progress.tutorial ?? emptyTutorial();
          if (want && !t.tipsSeen.includes(swapTipId(L.id))) {
            const dec = new Set([...L.decipheredAtStart, ...progress.deciphered]);
            swapTip = { at: history.length - 1, line: next.lastAdded, text: swapTipText(L, want, (f) => readFormula(f, dec)) };
            progress.tutorial = { ...t, tipsSeen: [...t.tipsSeen, swapTipId(L.id)] };
          }
        }
        // Opus 8: the first line on the dry way brings the Archivist's word on its mark (once)
        if (L.world >= 8 && next.lastAdded !== undefined && next.lines.length > current(s).lines.length && dryWayLines(next.lines).has(next.lastAdded) && !progress.seen?.[DRY_WAY_SEEN] && (!feedback || feedback.kind === 'note')) {
          feedback = { kind: 'archivist', text: DRY_WAY_NOTE, at: now() };
          progress.seen = { ...(progress.seen ?? {}), [DRY_WAY_SEEN]: true };
        }
        if (won) {
          // the level's discoveries become permanent: deciphered signs, top-level facts, this attempt's test results
          progress.deciphered = [...new Set([...progress.deciphered, ...decipheredBy(next)])];
          const codex = new Set(progress.codex);
          for (const f of factsLearned(next)) codex.add(key(f));
          for (const t of tested) codex.add(key(t.fact));
          progress.codex = [...codex];
          // honesty facts proved in dry ink go on the Roll of the Assembly (Opus 7)
          const roll = rollLearned(next);
          if (Object.keys(roll).length) progress.roll = { ...(progress.roll ?? {}), ...roll };
          // par counts dry lines only (Opus 7: wet ink is blotted; provisional, lead to confirm)
          const n = lineCount(next);
          const st = stars(true, n, L.par, hintUsed(s));
          const prev = progress.levels[L.id];
          progress.levels = {
            ...progress.levels,
            [L.id]: { stars: Math.max(prev?.stars ?? 0, st), bestLines: Math.min(prev?.bestLines ?? Infinity, n) },
          };
          // an under-par win: remember which Grimoire shortcut(s) it used (the Grimoire page stamps only those)
          if (n < L.par) {
            // (a best from before underParBy was kept, shortcut unknown: it stays credited as before, under '?')
            const by = { ...(progress.underParBy?.[L.id] ?? (prev && prev.bestLines < L.par ? { '?': prev.bestLines } : {})) };
            for (const id of grimoireUsed(next.lines)) by[id] = Math.min(by[id] ?? Infinity, n);
            if (Object.keys(by).length) progress.underParBy = { ...(progress.underParBy ?? {}), [L.id]: by };
          }
          // Opus 8: a wet-way win (no dry step reached the goal line, or the level's wet-way challenge met)
          if (L.world === 8 && (proofWetWay(next.lines, L.goal, next.orderFree) || WET_WAY_CHALLENGE[L.id]?.met(next.lines)) && !(progress.wetWay ?? []).includes(L.id))
            progress.wetWay = [...(progress.wetWay ?? []), L.id];
          // a tutorial level is complete once won: its notes do not come back unless replayed
          // (this session keeps showing them, so the win's own note still appears)
          // Opus 7: the masks' cards stop being new once a session is won
          if (L.world === 7 && !(progress.spotsDone ?? []).includes('speech')) progress.spotsDone = [...(progress.spotsDone ?? []), 'speech'];
          const t = progress.tutorial ?? emptyTutorial();
          if (TUTORIAL[L.id] && !t.levels.includes(L.id)) progress.tutorial = { ...t, levels: [...t.levels, L.id] };
          // the Library: the Grimoire joins the shelf (its discovery moment is owed), the aura, the route, feats
          progress.library = discoverBooks(progress.library, progress.levels);
          if (!s.won) {
            const day = today();
            const win = winRecord(next.lines, { onOffer: sessionCards(L, s), hint: s.hintTier, bookHint: s.bookHint, day });
            const before = progress.auraProofs ?? {};
            progress.auraProofs = addAuraProof(before, L.id, next.lines, progress.deciphered);
            for (const [m, keys] of Object.entries(progress.auraProofs) as [MaterialKey, string[]][]) {
              const lv = auraLevel(keys.length);
              if (lv > auraLevel(before[m]?.length ?? 0)) libNews.push(`${AURA_COPY.ascends}: ${AURA_COPY.ascendBody(MATERIAL_NAME[m], lv)}`);
            }
            progress.wins = { ...(progress.wins ?? {}), [L.id]: addWin(progress.wins?.[L.id], win) };
            // Opus 9 (M4): the tome. 9.6's first win hands it over; a win citing pages records them (beating par with a
            // page cited: the Master's stamp)
            if (L.unlocksTome && !progress.tome) progress.tome = emptyTome();
            if (progress.tome && pagesCited(next.lines).length) {
              const under = lineCount(next) < L.par;
              progress.tome = citeWin(progress.tome, next.lines, L.id, day, under);
              if (under && !(progress.masterStamp ?? []).includes(L.id)) {
                progress.masterStamp = [...(progress.masterStamp ?? []), L.id];
                libNews.push(TOME_NEWS.master);
              }
            }
            // Opus 9: the laws this proof distilled on its outer sheet enter the Canon ("proved for every stone")
            const canonNew = canonOf(next.lines).filter((f) => !(progress.canon ?? []).some((c) => c.law === key(f)));
            if (canonNew.length) {
              progress.canon = [...(progress.canon ?? []), ...canonNew.map((f) => ({ law: key(f), level: L.id, day }))];
              for (const f of canonNew) libNews.push(`${CANON_COPY.news}: ${readFormula(f)}`);
            }
            // feat tokens of this win (achievements.ts): routes, glasses held up, pages copied, signs first read here
            const newlyRead = progress.deciphered.filter((k) => !get().progress.deciphered.includes(k));
            const marks = new Set([...(progress.featMarks ?? []), ...marksOfWin(L, win, next.lines, { glasses: s.glasses ?? [], newlyRead })]);
            progress.featMarks = [...marks];
            // the level's star challenge: met by this win, or by what the save already held (kept before old records drop out)
            const challenge = CHALLENGES[L.id];
            if (challenge && !progress.challenges?.includes(L.id)) {
              const slips = Object.values(s.mismatchesByCard).reduce((a, b) => a + (b ?? 0), 0);
              if (challenge.met({ lines: next.lines, win, marks, slips }) || challengeMet(progress, L.id)) progress.challenges = [...(progress.challenges ?? []), L.id];
            }
            const had = progress.achievements ?? {};
            progress.achievements = judgeWin(
              had,
              {
                level: L,
                win,
                lines: next.lines,
                wins: progress.wins,
                levels: progress.levels,
                deciphered: progress.deciphered,
                books: shelf(progress),
                brightest: brightestStone(progress.auraProofs)?.n ?? 0,
                marks,
                affirmNote: s.archivistSeen.includes('ac'),
                tome: progress.tome,
              },
              day,
            );
            for (const a of ACHIEVEMENTS) if (progress.achievements[a.id] && !had[a.id]) libNews.push(`Feat: ${a.title}`);
          }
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
            term: null, bottle: null, places: null,
            feedback,
            won,
            ...(won && !s.won ? { libNews } : {}),
            sealNudge: null,
            coinNudge: null,
            fired,
            picker: null,
            switched: extra.switched ?? null,
            tested,
            swapTip,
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
          // Dissolution: the free bulb is chosen in the picker (the line you have is ingredient 1);
          // Multiplication: what comes out of the ⊥ line is chosen in the same picker
          const L = levelById(s.levelId)!;
          const t = s.binding.bound[0];
          const have = t?.kind === 'line' ? t.index : undefined;
          const side = mk === 1 ? 'left' : 'right';
          const multiply = s.card === 'ashes';
          // Rebis (Workbench v2): the thing A of A ∨ ¬A is chosen in the picker
          const { picker, memo } =
            s.card === 'rebis' ? makePicker(s, L, get().progress.codex, 'rebis') : makePicker(s, L, get().progress.codex, multiply ? 'multiply' : 'dissolve', have, multiply ? undefined : side);
          set({ session: { ...s, panel: 'choose', picker, pickerMemo: memo } });
          return;
        }
        // Decantation: the stone to pour onto is chosen in its own picker
        if (recipe.make[mk]?.kind === 'pour' && !s.term) {
          set({ session: { ...s, panel: 'pour' } });
          return;
        }
        // Opus 11. Volatilisation: a stone in one place goes up at once; otherwise the places are chosen in their picker.
        // Fixation from a shared red lid: one bottle pours, chosen in its picker (each asks only what can be answered)
        const about = s.binding.bound[0]?.kind === 'line' ? current(s).lines[s.binding.bound[0].index]?.formula : undefined;
        if (recipe.make[mk]?.kind === 'vol' && !s.places && about && placesOf(about).length > 1 && freeBottle(about)) {
          set({ session: { ...s, panel: 'places' } });
          return;
        }
        if (recipe.make[mk]?.kind === 'fix' && !s.bottle && about && fixable(about, current(s).orderFree).length > 1) {
          set({ session: { ...s, panel: 'redbottle' } });
          return;
        }
        const r = applyRecipe(current(s), s.binding, { makeIndex: mk, free: s.free, ...(s.term ? { term: s.term } : {}), ...(s.bottle ? { bottle: s.bottle } : {}), ...(s.places ? { places: s.places } : {}) }, s.way);
        if (!r.ok) {
          // (Opus 11: a refused step is let go, so the next tap tries another)
          const again = s.card === 'volatilisation' || s.card === 'fixation' ? { binding: emptyBinding(s.card), picked: 0, bottle: null, places: null } : {};
          set({ session: { ...s, ...again, feedback: { kind: 'note', text: r.reason, at: now() } } });
          return;
        }
        const used = get().progress.cardsUsed;
        const shown = shownCard(s.card);
        if (!used.includes(shown)) set({ progress: { ...get().progress, cardsUsed: [...used, shown] } });
        // the line is written at once; the card is put down (the UI animates that on top)
        // a note set by the binding click itself (the card turned round, a retort switched) stays with the new line
        const note = s.feedback?.kind === 'note' ? { feedback: s.feedback } : {};
        push(r.state, { panel: null, card: null, fired: firedOf(s.card, s.binding, s, r.state, true), switched: s.switched, ...note });
      };

      return {
        progress: emptyProgress(),
        session: null,
        screen: 'select',
        libraryView: null,
        courier: null,
        setCourier: (courier) => set({ courier }),
        courierToast: null,
        setCourierToast: (t) => set({ courierToast: t ? { ...t, at: now() } : null }),
        adoptProgress: (progress, courier) => {
          rememberOpenLevel(null);
          set({ progress, session: null, screen: 'select', libraryView: null, ...(courier !== undefined ? { courier } : {}) });
        },

        openLevel: (id) => {
          const L = levelById(id);
          if (!L) return;
          const p = get().progress;
          // entering an Opus puts its old book on the Library's shelf
          const library = discoverBooks(p.library, p.levels, { ...(L.volume ? { opened: L.volume } : {}) });
          // Opus 10.1: opening the workbook sees its new tools (the badge goes)
          const workbook = L.workbook ? { closes: p.workbook?.closes ?? 0, tools: workbookTools(L, { ...p, library }) } : p.workbook;
          // a wet-only level (8.2 Three Jars): the coin is frozen wet, so two-way cards slide to their wet-safe end
          // (Rectification to ⊣, ¬¬I), as they do when the coin is flipped wet
          const dirs = L.way === 'wet' ? wetSafeDirs(p) : p.dirs;
          const changed = library !== p.library || workbook !== p.workbook || dirs !== p.dirs;
          set({ session: newSession(L, p.tutorial, p), screen: 'play', ...(changed ? { progress: { ...p, library, ...(workbook ? { workbook } : {}), ...(dirs ? { dirs } : {}) } } : {}) });
          rememberOpenLevel(id);
        },
        toLevelSelect: () => {
          rememberOpenLevel(null);
          set({ screen: 'select' });
        },
        restart: () => {
          const s = get().session;
          if (!s) return;
          const fresh = newSession(levelById(s.levelId)!, undefined, get().progress);
          // a restart keeps the screens already passed (the Forger's proof, the Three Doors), the secrets and the way of the attempt
          set({ session: { ...fresh, hintTier: s.hintTier, bookHint: s.bookHint, forgery: s.forgery, doors: s.doors, introCard: s.introCard, secrets: s.secrets, way: s.way, fired: null, coachLive: s.coachLive } });
        },
        undo: () => {
          const s = get().session;
          if (!s || s.index === 0) return;
          set({ session: { ...s, index: s.index - 1, binding: s.card ? emptyBinding(s.card) : null, picked: null, makeIndex: null, free: {}, term: null, bottle: null, places: null, won: false, feedback: null, fired: null, switched: null, reuseOffer: null, coinNudge: null } });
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
          if (!s) return;
          // the level's book is read in the Library (src/ui/Library.tsx): it opens at the page last read
          if (panel === 'book') {
            const Lb = levelById(s.levelId)!;
            const found = Lb.allVolumes ? foundVolumes(get().progress) : [];
            const v = Lb.volume ?? (Lb.allVolumes ? (found[found.length - 1] ?? null) : null);
            const b = v ? volumeBook(v) : null;
            if (b) set({ libraryView: { book: b }, session: { ...s, panel: null } });
            return;
          }
          if (panel === 'seal') {
            const { picker, memo } = makePicker(s, levelById(s.levelId)!, get().progress.codex, 'seal');
            set({ session: { ...s, panel, sealNudge: null, picker, pickerMemo: memo } });
            return;
          }
          // closing Dissolution's picker without a choice takes the card back to "pick a side", so tapping an
          // arrangement reopens the picker (otherwise the card sat at a half-filled dumbbell with no way back)
          const backToSides =
            panel === null && s.panel === 'choose' && s.card === 'dissolution'
              ? { makeIndex: null, free: {} }
              : // Multiplication's picker closed without a choice: the ⊥ line is let go, so tapping a line starts again
                panel === null && s.panel === 'choose' && s.card === 'ashes'
                ? { binding: emptyBinding('ashes'), picked: 0, free: {} }
                : // Decantation's stone picker (or Opus 11's two) closed without a choice: the step is let go, so tapping a line starts again
                  panel === null && (s.panel === 'pour' || s.panel === 'places' || s.panel === 'redbottle') && s.card
                  ? { binding: emptyBinding(s.card), picked: 0, term: null, bottle: null, places: null }
                  : {};
          set({ session: { ...s, panel, ...backToSides, ...(panel === null ? { picker: null } : {}), ...(panel !== s.panel ? { coachFlags: {} } : {}) } });
        },
        takeHint: () => {
          const s = get().session;
          if (!s || s.hintTier >= 3) return;
          set({ session: { ...s, hintTier: (s.hintTier + 1) as 1 | 2 | 3, panel: 'hint' } });
        },
        takeBookHint: () => {
          const s = get().session;
          if (!s || s.bookHint) return;
          // a level that needs no page: the book hint says so and costs nothing (lead, Dec 11)
          if (hintPages(s.levelId).length === 0) return;
          set({ session: { ...s, bookHint: true } });
        },
        openLibrary: (view) => set({ libraryView: view ?? { book: null } }),
        closeLibrary: (added) => {
          const s = get().session;
          set({ libraryView: null, ...(added && added.n > 0 && s ? { session: { ...s, bookToast: { ...added, at: now() } } } : {}) });
        },
        markBookRead: (book) => {
          const p = get().progress;
          const library = openBook(p, book);
          if (library !== p.library) set({ progress: { ...p, library } });
        },
        seeTab: (tab) => {
          const p = get().progress;
          const library = openTab(p, tab);
          if (library !== p.library) set({ progress: { ...p, library } });
        },
        seeItem: (book, id) => {
          const p = get().progress;
          const library = markSeen(p, book, [id]);
          if (library !== p.library) set({ progress: { ...p, library } });
        },
        setLastPage: (book, page) => {
          const p = get().progress;
          const lib = p.library ?? emptyLibrary();
          if (lib.last?.[book] === page) return;
          set({ progress: { ...p, library: { ...lib, last: { ...(lib.last ?? {}), [book]: page } } } });
        },
        dismissAnnounce: (book) => {
          const p = get().progress;
          if (!p.library?.announce?.includes(book)) return;
          set({ progress: { ...p, library: announced(p.library, book) } });
        },
        noteGlass: (colour) => {
          const s = get().session;
          if (s && !(s.glasses ?? []).includes(colour)) set({ session: { ...s, glasses: [...(s.glasses ?? []), colour] } });
        },
        pickDoor: (level, door) => {
          const p = get().progress;
          const m = `door:${level}:${door}`;
          if (!(p.featMarks ?? []).includes(m)) set({ progress: { ...p, featMarks: [...(p.featMarks ?? []), m] } });
        },
        dismissBookToast: () => {
          const s = get().session;
          if (s?.bookToast) set({ session: { ...s, bookToast: null } });
        },
        goToLevel: (id) => {
          if (!levelById(id)) return;
          set({ libraryView: null });
          get().openLevel(id);
        },

        selectCard: (id0) => {
          const s = get().session;
          if (!s) return;
          // a card in the box is used as the face it shows, on its way (a specific shape, e.g. 'bondCrossR', as it is)
          const p = get().progress;
          const id = id0 && (TWO_WAY[id0] || CARD_BACK[id0]) ? recipeOfCard(id0, p, s) : id0;
          // the wet way: a card whose face is dry by itself (Rebis) is greyed and can't be picked up
          if (id && s.way === 'wet' && dryNow(id) && !TWO_WAY[shownCard(id)]) {
            set({ session: { ...s, feedback: { kind: 'note', text: WET_REFUSAL, at: now() } } });
            return;
          }
          // seal-closing cards (Alembic, Calcination…) take the innermost open seal by themselves: no row to pick;
          // Rebis takes no step at all (its thing is chosen in the picker)
          const picked = id && !closesSeal(id) && RECIPES[id].have.length > 0 ? 0 : null;
          if (id) get().markSpot(`card:${shownCard(id)}`);
          set({ session: { ...s, card: id, binding: id ? emptyBinding(id) : null, picked, makeIndex: null, free: {}, term: null, bottle: null, places: null, feedback: null, reuseOffer: null } });
          if (id && RECIPES[id].have.length === 0) tryFire();
        },
        pickIngredient: (i) => {
          const s = get().session;
          if (!s || !s.binding) return;
          // Twin Retorts: only the dumbbell is picked; binding it opens the two retorts
          if (s.card === 'twinRetorts' && i !== 0) return;
          // clicking a bound ingredient releases it
          const binding = s.binding.bound[i] ? unbind(s.binding, i) : s.binding;
          set({ session: { ...s, binding, picked: i, makeIndex: null, free: {}, term: null, bottle: null, places: null, feedback: null } });
        },
        cancelPick: () => {
          const s = get().session;
          if (s) set({ session: { ...s, picked: null } });
        },
        clickRow: (row) => {
          const s0 = get().session;
          if (!s0 || !s0.binding || s0.picked === null || !s0.card || s0.won) return;
          let s = s0;
          const card = s0.card;
          const picked = s0.picked;
          const binding = s0.binding;
          let st = current(s);
          const eq = eqFor(st.orderFree);
          let r = bind(st.lines, cursor(st), binding, picked, row, eq);
          // auto-switch: a row inside the other retort of an open pair can only be used there
          let switched: Session['switched'] = null;
          if (!r.ok && st.pairs?.length) {
            const alt = activateFor(st, row);
            if (alt !== st) {
              const r2 = bind(alt.lines, cursor(alt), binding, picked, row, eq);
              if (r2.ok) {
                const history = s.history.map((h, i) => (i === s.index ? alt : h));
                const p = alt.pairs!.findIndex((q, i) => q.active !== st.pairs![i]!.active);
                switched = { pair: p, side: alt.pairs![p]!.active, at: now() };
                s = { ...s, history, switched };
                st = alt;
                r = r2;
              }
            }
          }
          // Putrefaction takes its two lines in either order: a bell jar tapped first moves to the jar's blank
          let cardNow: RecipeId = card;
          if (!r.ok && card === 'annihilation') {
            const other = binding.bound[1 - picked];
            const swapped = unbind(binding, 1 - picked);
            const a = bind(st.lines, cursor(st), swapped, 1 - picked, row, eq);
            if (a.ok && other?.kind === 'line') {
              const b2 = bind(st.lines, cursor(st), a.binding, picked, other.index, eq);
              if (b2.ok) r = b2;
            } else if (a.ok && !other) r = a;
          }
          // Precipitation works on either bulb, and Cibation runs either way: when the line fits only the other
          // side, the card turns round by itself (Cibation's switch flips: no fizzle, a short note says so)
          // (Inversion, Opus 8: one card with four shapes, turns to whichever shape the line fits)
          let flipped: 'forth' | 'back' | null = null;
          let inverted = false;
          for (const turn of turnsOf(card)) {
            if (r.ok) break;
            const mb = bind(st.lines, cursor(st), { recipe: turn, bound: binding.bound }, picked, row, eq);
            if (mb.ok) {
              r = mb;
              cardNow = turn;
              flipped = cibationDir(turn);
              inverted = INVERSIONS.includes(turn);
            }
          }
          // the wet way: Inversion fitted to a jarred flask (¬(A ∧ B) ⊢ ¬A ∨ ¬B) is dry, refused at that moment
          if (r.ok && s.way === 'wet' && isDryShape(cardNow)) {
            set({ session: { ...s, feedback: { kind: 'note', text: WET_REFUSAL, at: now() } } });
            return;
          }
          // a two-way card that fitted itself to the other way: its switch turns (and stays turned)
          const w = wayOf(cardNow);
          if (r.ok && w && cardNow !== card && wayOf(card)?.dir !== w.dir) get().setCardDirOnly(w.card, w.dir);
          if (r.ok && card === 'twinRetorts') {
            // 7.5: a closed seal already assumes one bulb: offer to reuse it as that retort
            const ru = reusableRetort(st, row);
            if (ru) {
              set({ session: { ...s, reuseOffer: { or: row, ...ru } } });
              return;
            }
            // binding the dumbbell opens the two retorts at once, each starting with one bulb
            const o = openTwin(st, row);
            if (!o.ok) {
              set({ session: { ...s, feedback: { kind: 'note', text: o.reason, at: now() } } });
              return;
            }
            const used = get().progress.cardsUsed;
            if (!used.includes('twinRetorts')) set({ progress: { ...get().progress, cardsUsed: [...used, 'twinRetorts'] } });
            set({ session: s });
            push(o.state, { panel: null, card: null });
            return;
          }
          if (!r.ok) {
            const count = (s.mismatchesByCard[card] ?? 0) + 1;
            let feedback: Feedback = { kind: 'mismatch', why: r.why, ingredient: picked, row, at: now() };
            const seen = [...s.archivistSeen];
            // one-off Archivist explanations (curriculum A4)
            const env = envOf(st.lines, binding, eq);
            const consequent = env.ok ? env.env.sq : undefined;
            if (card === 'projection' && picked === 1 && consequent && equals(st.lines[row]!.formula, consequent) && !seen.includes('ac')) {
              seen.push('ac');
              feedback = {
                kind: 'archivist',
                text: 'Recipes only run forwards. Having what an alembic makes does not give you what goes into it: that would be affirming the consequent. Fool’s gold is yellow too.',
                at: now(),
              };
            } else if (r.why.kind === 'outOfReach' && !seen.includes('scope')) {
              seen.push('scope');
              feedback = { kind: 'archivist', text: 'That step was made inside a seal that is now broken. When you break a seal, everything inside is lost except what the card makes from it.', at: now() };
            }
            set({ session: { ...s, feedback, mismatchesByCard: { ...s.mismatchesByCard, [card]: count }, archivistSeen: seen } });
            return;
          }
          // next unbound ingredient is picked automatically
          const nextFree = r.binding.bound.findIndex((t) => t === null);
          const note = switched
            ? `Moved to Retort ${switched.side === 0 ? 'I' : 'II'}: the result uses its steps.`
            : flipped
              ? CIBATION_FLIP[flipped]
              : inverted
                ? INVERSION_TURN
                : null;
          set({ session: { ...s, card: cardNow, binding: r.binding, picked: nextFree === -1 ? null : nextFree, feedback: note ? { kind: 'note', text: note, at: now() } : null } });
          tryFire();
        },
        chooseMake: (i) => {
          const s = get().session;
          if (!s) return;
          set({ session: { ...s, makeIndex: i } });
          tryFire();
        },
        chooseTerm: (t, bottle) => {
          const s = get().session;
          if (!s) return;
          set({ session: { ...s, term: t, bottle: bottle ?? null, panel: null } });
          tryFire();
        },
        choosePlaces: (places) => {
          const s = get().session;
          if (!s) return;
          set({ session: { ...s, places, panel: null } });
          tryFire();
        },
        chooseBottle: (bottle) => {
          const s = get().session;
          if (!s) return;
          set({ session: { ...s, bottle, panel: null } });
          tryFire();
        },
        chooseFree: (m, f) => {
          const s = get().session;
          if (!s) return;
          set({ session: { ...s, free: { ...s.free, [m]: f }, panel: null, picker: null } });
          tryFire();
        },
        confirmPick: (f) => {
          const s = get().session;
          if (!s || !s.picker) return;
          if (s.picker.use === 'seal') get().openSealWith(f);
          else if (s.picker.use === 'rebis' || s.picker.use === 'multiply') get().chooseFree('tri', f);
          else get().chooseFree('sq', f);
        },

        setCibationDir: (dir) => get().setCardDir('bondCrossL', dir === 'forth' ? 'fwd' : 'back'),
        setCardDirOnly: (card, dir) => {
          const p = get().progress;
          if (dirOf(card, p) === dir) return;
          const dirs = { ...(p.dirs ?? {}) };
          if (dir === 'back') dirs[card] = 'back';
          else delete dirs[card];
          set({ progress: { ...p, dirs } });
        },
        setCardDir: (card, dir) => {
          const s = get().session;
          if (!TWO_WAY[card]) return;
          // the wet way: Rectification's ⊢ (lifting two jars, ¬¬E) is dry: its switch is held on ⊣
          if (s && s.way === 'wet' && dryNow(shapeFor(card, dir))) {
            set({ session: { ...s, feedback: { kind: 'note', text: WET_REFUSAL, at: now() } } });
            return;
          }
          get().setCardDirOnly(card, dir);
          // the card in hand follows its switch: Cibation keeps its bond bound, any other card starts again
          if (!s || !s.card || s.won || shownCard(s.card) !== card) return;
          const id = shapeFor(card, dir);
          if (id === s.card) return;
          const bond = card === 'bondCrossL' ? (s.binding?.bound[0] ?? null) : null;
          set({ session: { ...get().session!, card: id, binding: { recipe: id, bound: RECIPES[id].have.map((_, i) => (i === 0 ? bond : null)) }, picked: bond ? 1 : 0, makeIndex: null, free: {}, term: null, bottle: null, places: null, feedback: null } });
        },
        turnCard: (card) => {
          const s = get().session;
          const p = get().progress;
          // only a card whose secret is discovered (and usable here) turns; with no level open, any discovered back
          const back = CARD_BACK[card];
          if (!back || !(s ? s.secrets.includes(back) : earnedSecrets(p).includes(back))) return;
          const faces = { ...(p.faces ?? {}) };
          if (faces[card] === 'back') delete faces[card];
          else faces[card] = 'back';
          set({ progress: { ...p, faces } });
          // the card in hand turns with it: the binding starts again on the new face
          if (s && s.card && shownCard(s.card) === card || (s && s.card && back && shownCard(s.card) === back)) {
            const id = recipeOfCard(card, get().progress, s!);
            const wet = s!.way === 'wet' && dryNow(id) && !TWO_WAY[shownCard(id)];
            set({ session: { ...get().session!, card: id, binding: emptyBinding(id), picked: RECIPES[id].have.length > 0 && !closesSeal(id) ? 0 : null, makeIndex: null, free: {}, term: null, bottle: null, places: null, feedback: wet ? { kind: 'note', text: WET_REFUSAL, at: now() } : null } });
          }
        },
        seeDiscovery: (id) => get().markSeenKey(backSeenKey(id)),
        flipCoin: () => {
          const s = get().session;
          if (!s || s.won) return;
          const L = levelById(s.levelId)!;
          if (!coinShown(L)) return;
          if (L.way === 'wet') {
            set({ session: { ...s, way: 'wet', coinNudge: { at: now(), steps: [], frozen: true, text: FROZEN_TEXT }, feedback: null } });
            return;
          }
          const p = get().progress;
          if (s.way === 'wet') {
            const { coin: _c, ...rest } = p;
            set({ progress: rest, session: { ...s, way: 'dry', coinNudge: null } });
            return;
          }
          // the proof holds steps made directly by a dry rule: the coin shakes and rings only those
          const st = current(s);
          const block = dryBlockers(st);
          if (block.length) {
            const nos = block.map((i) => stepNo(st.lines, i));
            set({ session: { ...s, coinNudge: { at: now(), steps: block, text: coinRefusalText(nos) }, feedback: null } });
            return;
          }
          // wet side up: two-way cards slide to their wet-safe end (Rectification to ⊣); no card is ever turned over
          set({ progress: { ...p, coin: 'wet', dirs: wetSafeDirs(p) } });
          let next: Session = { ...s, way: 'wet', coinNudge: null };
          // a card in hand on a dry way of a two-way card slides with it
          if (s.card && TWO_WAY[shownCard(s.card)] && dryNow(s.card)) {
            const id = shapeFor(shownCard(s.card), 'back');
            next = { ...next, card: id, binding: emptyBinding(id), picked: 0, makeIndex: null, free: {}, term: null, bottle: null, places: null };
          }
          set({ session: next });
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
          set({ session: { ...s, history, index: history.length - 1, fired: null, tested: s.tested.filter((t) => t.at <= s.index) } });
          return true;
        },
        addTestResult: (fact, family, value) => {
          if (!get().session) return;
          get().recordFact(fact, family);
          const s = get().session!;
          push(addTestLine(current(s), fact, family, value || fact.kind === 'not'), { panel: null });
        },
        recordFact: (fact, family) => {
          // provisional: held in the session until the level is won (Recall does not offer it in this attempt)
          const s = get().session;
          if (!s) return;
          if (liveTested(s).some((t) => equals(t.fact, fact))) return;
          const fam = family ?? factParts(fact.kind === 'not' ? fact.arg : fact)?.family ?? '';
          set({ session: { ...s, tested: [...s.tested.filter((t) => t.at <= s.index), { fact, family: fam, at: s.index }] } });
        },
        recall: (fact, family) => {
          const s = get().session;
          if (!s) return;
          get().markSpot('recall');
          push(addRecall(current(s), fact, family), { panel: null });
        },
        addBookPage: (f, book) => {
          const s = get().session;
          if (!s) return;
          const L = levelById(s.levelId)!;
          // pages come from this Opus's volume only; in the workbook (10.1) from every volume found so far
          const found = L.allVolumes ? foundVolumes(get().progress) : undefined;
          if (!premisePages(L, found).some((b) => equals(b, f))) {
            set({ session: { ...s, feedback: { kind: 'note', text: L.allVolumes ? 'That page is not in a book you have found.' : 'That page is not in this Opus’s book.', at: now() } } });
            return;
          }
          // (the workbook keeps which volume a page came from: its row carries the volume's page-id chip)
          const r = addBook(current(s), f, L.allVolumes && book ? book : 'old book');
          if (!r.ok) {
            set({ session: { ...s, feedback: { kind: 'note', text: r.reason, at: now() } } });
            return;
          }
          get().markSpot('book');
          push(r.state, { panel: null });
        },
        takeOath: (mask) => {
          const s = get().session;
          if (!s || s.won) return;
          const sp = levelById(s.levelId)!.speech.find((x) => x.mask === mask);
          if (!sp?.testimony || sp.given) return;
          const r = addOath(current(s), sp.testimony, mask);
          if (!r.ok) {
            set({ session: { ...s, feedback: { kind: 'note', text: r.reason, at: now() } } });
            return;
          }
          get().markSpot('oath');
          push(r.state, { panel: null });
        },
        copyWords: (mask) => {
          const s = get().session;
          if (!s || s.won) return;
          const sp = levelById(s.levelId)!.speech.find((x) => x.mask === mask);
          if (!sp?.claim) return;
          get().markSpot('copy');
          push(addClaim(current(s), sp.claim, mask), { panel: null });
        },
        openSealWith: (f) => {
          const s = get().session;
          if (!s) return;
          get().markSpot('seal');
          push(openSeal(current(s), f), { panel: null });
        },
        addTomePage: (id) => {
          const s = get().session;
          const t = get().progress.tome;
          const L = s ? levelById(s.levelId) : undefined;
          const page = t?.pages.find((p) => p.id === id && p.state === 'active');
          if (!s || !L || s.won || !s.tomeOpen || !page || pageBlock(page, L, eqFor(L.orderFree)) !== null) return;
          const r = addTome(current(s), parse(page.law), page.id, page.dry);
          if (!r.ok) {
            set({ session: { ...s, feedback: { kind: 'note', text: r.reason, at: now() } } });
            return;
          }
          push(r.state, { panel: null });
        },
        noteWhy: (text) => {
          const s = get().session;
          if (s) set({ session: { ...s, feedback: { kind: 'note', text, at: now() } } });
        },
        toggleDraft: (row) => {
          const s = get().session;
          const L = s ? levelById(s.levelId) : undefined;
          if (!s || !L?.workbook) return;
          const p = get().progress;
          const st = current(s);
          const l = st.lines[row];
          if (!l) return;
          const k = key(l.formula);
          const drafts = s.drafts ?? [];
          if (drafts.includes(k)) {
            set({ session: { ...s, drafts: drafts.filter((d) => d !== k) } });
            return;
          }
          const q = quillOf(st.lines, row, p.tome, drafts);
          if (q?.state !== 'ready') return;
          let feedback: Session['feedback'] = null;
          const seen = { ...(p.seen ?? {}) };
          const counted = countedOf(p.tome).map((c) => parse(c));
          const why = countsAs(l.formula, counted);
          if (why === 'tautology') {
            // Empty Vessel: refused, with the Archivist's word
            const tome = { ...(p.tome ?? emptyTome()), triedTautology: true };
            set({ session: { ...s, feedback: { kind: 'archivist', text: WORKBOOK_NOTES.tautology, at: now() } }, progress: { ...p, tome, achievements: judgeTome(p.achievements ?? {}, tome, today()) } });
            return;
          }
          // the three margin notes (§9.10), each once
          if (!seen['wb:first']) {
            feedback = { kind: 'archivist', text: WORKBOOK_NOTES.first, at: now() };
            seen['wb:first'] = true;
          } else if (why === 'padding' && !seen['wb:padding']) {
            feedback = { kind: 'archivist', text: WORKBOOK_NOTES.padding, at: now() };
            seen['wb:padding'] = true;
          } else if (lineCount(st) >= 10 && !seen['wb:worth']) {
            feedback = { kind: 'archivist', text: WORKBOOK_NOTES.worth(lineCount(st)), at: now() };
            seen['wb:worth'] = true;
          }
          set({ session: { ...s, drafts: [...drafts, k], ...(feedback ? { feedback } : {}) }, progress: { ...p, seen } });
        },
        closeWorkbook: ({ inscribe: keys, scrap: scraps }) => {
          const s = get().session;
          const L = s ? levelById(s.levelId) : undefined;
          if (!s || !L?.workbook) return;
          const p = get().progress;
          const st = current(s);
          const day = today();
          const progress: Progress = { ...p };
          // the facts deduced this session go to the codex, the laws distilled to the Canon (as on any win)
          const codex = new Set(progress.codex);
          for (const f of factsLearned(st)) codex.add(key(f));
          progress.codex = [...codex];
          const canonNew = canonOf(st.lines).filter((f) => !(progress.canon ?? []).some((c) => c.law === key(f)));
          if (canonNew.length) progress.canon = [...(progress.canon ?? []), ...canonNew.map((f) => ({ law: key(f), level: L.id, day }))];
          // the chosen leaves into the tome (scrapping first, when it is full)
          let tome = progress.tome ?? emptyTome();
          for (const id of scraps) tome = scrap(tome, id);
          const dry = dryWayLines(st.lines);
          for (const k of keys) {
            const i = st.lines.findIndex((l) => l.depth === 0 && key(l.formula) === k);
            if (i < 0) continue;
            tome = inscribeLeaf(tome, st.lines[i]!.formula, { level: L.id, day, lines: lineCount(st), dry: dry.has(i) });
          }
          progress.tome = tome;
          progress.achievements = judgeTome(progress.achievements ?? {}, tome, day);
          progress.workbook = { closes: (p.workbook?.closes ?? 0) + 1, tools: workbookTools(L, progress) };
          progress.levels = { ...progress.levels, [L.id]: { stars: 0, bestLines: progress.levels[L.id]?.bestLines ?? 0 } };
          rememberOpenLevel(null);
          set({ progress, session: null, screen: 'select' });
        },
        inscribeLine: (row, replace) => {
          const s = get().session;
          const p = get().progress;
          if (!s || !s.won || !p.tome) return;
          const day = today();
          const next = inscribe(p.tome, current(s).lines, row, s.levelId, day, replace);
          if (next !== p.tome) set({ progress: { ...p, tome: next, achievements: judgeTome(p.achievements ?? {}, next, day) } });
        },
        scrapPage: (id) => {
          const p = get().progress;
          if (p.tome) set({ progress: { ...p, tome: scrap(p.tome, id) } });
        },
        recoverPage: (id) => {
          const p = get().progress;
          if (p.tome) set({ progress: { ...p, tome: recover(p.tome, id) } });
        },
        openAlkahestSeal: () => {
          const s = get().session;
          if (!s || s.won) return;
          // five white stones at most on a sheet (one per bottle shape): the tile says why
          if (whitesOn(current(s).lines) >= WHITE_CAP) {
            set({ session: { ...s, feedback: { kind: 'note', text: WHITE_CAP_TEXT, at: now() } } });
            return;
          }
          get().markSpot('alkahest');
          push(openAlkahest(current(s)), { panel: null });
        },
        closeSealWith: (id) => {
          const s = get().session;
          if (!s || s.won) return;
          const st = current(s);
          const cur = cursor(st);
          // a retort is closed only by Twin Retorts, together with its twin
          const inner = cur.scope[cur.scope.length - 1];
          const pairOf = inner !== undefined ? st.pairs?.find((p) => p.starts.includes(inner)) : undefined;
          // Revivification is a secret: only once discovered (8.3), and never the wet way
          if (id === 'philosophersStone' && !s.secrets.includes(id)) return;
          if (pairOf) {
            const text = 'A retort closes only with its twin: make both retorts end in the same thing, then close both.';
            set({ session: { ...s, feedback: { kind: 'note', text, at: now() } } });
            return;
          }
          // the card's HAVE is the innermost open seal, filled in automatically
          const b = autoSealBind(st.lines, cur, id, eqFor(st.orderFree));
          if (!b) return;
          if (!b.ok) {
            const row = st.lines.length - 1;
            set({ session: { ...s, feedback: { kind: 'mismatch', why: b.why, ingredient: 0, row, at: now() } } });
            return;
          }
          const r = applyRecipe(st, b.binding, { makeIndex: 0, free: {} }, s.way);
          if (!r.ok) {
            set({ session: { ...s, feedback: { kind: 'note', text: r.reason, at: now() } } });
            return;
          }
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
          if (cursor(st).scope.length === 0) {
            // no seal is open: put the card down and point at the bench's Hermetic Seal
            // (Distillation points at the Alkahest, every other seal card at the Hermetic Seal)
            set({ session: { ...s, card: null, binding: null, picked: null, makeIndex: null, free: {}, term: null, bottle: null, places: null, feedback: null, sealNudge: now(), alkNudge: id === 'distillation' } });
            return;
          }
          get().closeSealWith(id);
        },
        dismissFeedback: () => {
          const s = get().session;
          if (s) set({ session: { ...s, feedback: null } });
        },
        resetProgress: () => {
          rememberOpenLevel(null);
          // (settings are not progress: they stay)
          const { settings } = get().progress;
          set({ progress: settings ? { ...emptyProgress(), settings } : emptyProgress(), session: null, screen: 'select', libraryView: null });
        },
        setForgery: (forgery) => {
          const s = get().session;
          if (s) set({ session: { ...s, forgery } });
        },
        setDoors: (doors) => {
          const s = get().session;
          if (s) set({ session: { ...s, doors } });
        },
        setIntroCard: (introCard) => {
          const s = get().session;
          if (s) set({ session: { ...s, introCard } });
        },
        markSeenKey: (k) => {
          const p = get().progress;
          if (!p.seen?.[k]) set({ progress: { ...p, seen: { ...(p.seen ?? {}), [k]: true } } });
        },
        recallMany: (facts, families) => {
          const s = get().session;
          if (!s || facts.length === 0) return;
          if (facts.length === 1) return get().recall(facts[0]!, families[0]!);
          get().markSpot('recall');
          get().markSpot('multiRecall');
          push(addRecalls(current(s), facts, families), { panel: null });
        },
        setActiveRetort: (pair, side) => {
          const s = get().session;
          if (!s || s.won) return;
          const st = current(s);
          const next = setActive(st, pair, side);
          if (next === st) return;
          // not a line: the current state changes in place (undo keeps working line by line)
          set({ session: { ...s, history: s.history.map((h, i) => (i === s.index ? next : h)), switched: null } });
        },
        closeRetorts: (pair) => {
          const s = get().session;
          if (!s || s.won) return;
          const st = current(s);
          const r = closeTwin(st, pair);
          if (!r.ok) {
            set({ session: { ...s, feedback: { kind: 'note', text: r.reason, at: now() } } });
            return;
          }
          const p = st.pairs![pair]!;
          const [s1, e1] = retortRange(st.lines, p, 0);
          const [s2, e2] = retortRange(st.lines, p, 1);
          const cardId: RecipeId = 'twinRetorts';
          const binding: Binding = { recipe: 'twinRetorts', bound: [{ kind: 'line', index: p.or }, { kind: 'seal', start: s1, end: e1 }, { kind: 'seal', start: s2, end: e2 }] };
          const used = get().progress.cardsUsed;
          if (!used.includes(cardId)) set({ progress: { ...get().progress, cardsUsed: [...used, cardId] } });
          push(r.state, { panel: null, fired: firedOf(cardId, binding, s, r.state, false) });
        },
        answerReuse: (reuse) => {
          const s = get().session;
          const ro = s?.reuseOffer;
          if (!s || !ro || s.won) return;
          const st = current(s);
          const o = reuse ? openTwinReusing(st, ro.or, ro) : openTwin(st, ro.or);
          if (!o.ok) {
            set({ session: { ...s, reuseOffer: null, feedback: { kind: 'note', text: o.reason, at: now() } } });
            return;
          }
          const used = get().progress.cardsUsed;
          if (!used.includes('twinRetorts')) set({ progress: { ...get().progress, cardsUsed: [...used, 'twinRetorts'] } });
          push(o.state, { panel: null, card: null, reuseOffer: null });
        },
        openRebisPicker: () => get().selectCard('rebis'),
        setMutusPlain: (on) => set({ progress: { ...get().progress, mutusPlain: on } }),
        setRecipeAnim: (on) => {
          const { settings: old, ...rest } = get().progress;
          const { recipeAnim: _was, ...others } = old ?? {};
          const settings = on ? others : { ...others, recipeAnim: false };
          set({ progress: Object.keys(settings).length ? { ...rest, settings } : rest });
        },
        useInstrument: (family) => {
          const p = get().progress;
          const used = p.instrumentsUsed ?? [];
          if (!used.includes(family)) set({ progress: { ...p, instrumentsUsed: [...used, family] } });
        },
        markSeen: (what) => {
          const p = get().progress;
          set({ progress: { ...p, seen: { ...(p.seen ?? {}), [what]: true } } });
        },
        markSpot: (id) => {
          const p = get().progress;
          const done = p.spotsDone ?? [];
          if (!done.includes(id)) set({ progress: { ...p, spotsDone: [...done, id] } });
        },

        coachAck: (id) => {
          const p = get().progress;
          const t = p.tutorial ?? emptyTutorial();
          if (!t.acked.includes(id)) set({ progress: { ...p, tutorial: { ...t, acked: [...t.acked, id] } } });
        },
        skipTutorial: () => {
          const p = get().progress;
          const s = get().session;
          set({
            progress: { ...p, tutorial: { ...(p.tutorial ?? emptyTutorial()), off: true } },
            ...(s ? { session: { ...s, feedback: { kind: 'note', text: 'The Archivist will stay quiet. Hint → Show me how brings the tutorial back.', at: now() } } } : {}),
          });
        },
        closeTip: (id, kind) => {
          if (kind === 'tip') get().tipSeen(id);
          else get().coachAck(id);
        },
        muteTips: () => {
          const p = get().progress;
          const s = get().session;
          set({
            progress: { ...p, tutorial: { ...(p.tutorial ?? emptyTutorial()), tips: false } },
            ...(s ? { session: { ...s, feedback: { kind: 'note', text: 'No more tips. Hint → Show me how brings them back for a level.', at: now() } } } : {}),
          });
        },
        replayTutorial: (what) => {
          const p = get().progress;
          let t = { ...(p.tutorial ?? emptyTutorial()) };
          const ids = what === 'opus1' ? Object.keys(TUTORIAL) : [what];
          for (const id of ids) {
            if (TUTORIAL[id]) {
              t = { ...t, off: false, acked: t.acked.filter((a) => !a.startsWith(`${id}/`)), levels: t.levels.filter((l) => l !== id) };
            } else {
              const L = levelById(id);
              const spots = L ? Object.keys(tipsFor(L)) : [];
              t = { ...t, tips: true, tipsSeen: t.tipsSeen.filter((x) => !spots.some((sp) => x === inCardSeenId(sp as never)) && !x.startsWith(`note:${id}/`)) };
            }
          }
          set({ progress: { ...p, tutorial: t } });
          if (what === 'opus1') {
            get().openLevel('1.1');
            return;
          }
          const s = get().session;
          if (s && s.levelId === what) set({ session: { ...s, coachLive: !!TUTORIAL[what], panel: null, picker: null } });
        },
        tipSeen: (id) => {
          const p = get().progress;
          const t = p.tutorial ?? emptyTutorial();
          if (!t.tipsSeen.includes(id)) set({ progress: { ...p, tutorial: { ...t, tipsSeen: [...t.tipsSeen, id] } } });
        },
        setCoachFlags: (f) => {
          const s = get().session;
          if (!s) return;
          const c = s.coachFlags;
          if (c.testResult === f.testResult && c.material === f.material) return;
          set({ session: { ...s, coachFlags: f } });
        },
      };
    },
    {
      name: 'logic-alchemist',
      version: SAVE_VERSION,
      partialize: (s) => ({ progress: s.progress }),
      migrate: (persisted, version) => migrateProgress(persisted, version) as never,
    },
  ),
);

/**
 * The level open in this tab, kept in sessionStorage so an accidental reload (e.g. a pull-to-refresh) reopens
 * it instead of dropping the player on the level list. Per tab: a fresh visit still starts at the list.
 */
const OPEN_LEVEL_KEY = 'logic-alchemist.open-level';
export function rememberOpenLevel(id: string | null) {
  try {
    if (id) sessionStorage.setItem(OPEN_LEVEL_KEY, `${id}@14`);
    else sessionStorage.removeItem(OPEN_LEVEL_KEY);
  } catch {
    /* storage unavailable: nothing to remember */
  }
}
export function openLevelToResume(): string | null {
  try {
    const raw = sessionStorage.getItem(OPEN_LEVEL_KEY);
    // an untagged id was written before v14 (Opus 8 renumbered around 8.2 Three Jars): read it under the new ids
    const id = raw === null ? null : raw.endsWith('@14') ? raw.slice(0, -3) : (RENUMBERED_V14[raw] ?? raw);
    const L = id ? levelById(id) : undefined;
    return L && PLAYABLE_WORLDS.has(L.world) ? id : null;
  } catch {
    return null;
  }
}

function firedOf(card: RecipeId, binding: Binding, s: Session, next: GameState, shown: boolean): Fired {
  return { seq: ++fireSeq, card, binding, at: s.index + 1, row: next.lastAdded ?? next.lines.length - 1, shown };
}

/** the rule each Grimoire shortcut writes (Opus 5: MT, DS; Opus 8: IP, LEM, DeM) */
const GRIMOIRE_RULE: Record<string, RecipeId> = { MT: 'descension', DS: 'precipitation', IP: 'philosophersStone', LEM: 'rebis', DEM: 'inversion' };
/** the Grimoire shortcuts a sheet used, in dry ink (wet lines are blotted at the win and never count) */
export function grimoireUsed(lines: Proof): RecipeId[] {
  const wet = wetLines(lines);
  const out = new Set<RecipeId>();
  lines.forEach((l, k) => {
    if (l.source.kind === 'rule' && !wet.has(k) && GRIMOIRE_RULE[l.source.rule]) out.add(GRIMOIRE_RULE[l.source.rule]!);
  });
  return [...out];
}

/**
 * The lines of a level's under-par run made with a Grimoire shortcut, or null. A save from before underParBy (no
 * entry for the level) cannot say which shortcut was used: its best is credited to the one listed run whose route
 * has exactly that many lines, else (none or several match) to every listed run, as before.
 */
export function underParVia(p: Pick<Progress, 'levels' | 'underParBy'>, id: RecipeId, level: string, par: number, listed: readonly { id: RecipeId; lines: number }[]): number | null {
  const rec = p.underParBy?.[level];
  const legacy = rec ? rec['?'] : p.levels[level]?.bestLines;
  let old: number | null = null;
  if (legacy !== undefined && legacy < par) {
    const exact = listed.filter((r) => r.lines === legacy);
    old = exact.length === 1 && exact[0]!.id !== id ? null : legacy;
  }
  const mine = rec?.[id];
  return mine !== undefined && (old === null || mine <= old) ? mine : old;
}

/**
 * Saved-progress migration. v1 → v2: the →I card was 'hermeticSeal' (now the
 * Alembic card; Hermetic Seal is a bench move) and ¬I was 'caputMortuum' (now Calcination).
 */
export function migrateProgress(persisted: unknown, version: number): { progress: Progress } {
  const p = (persisted as { progress?: Partial<Progress> } | null)?.progress;
  if (!p) return { progress: emptyProgress() };
  const progress: Progress = { ...emptyProgress(), ...p, v: 1 };
  if (version < 2) {
    const ids = (p.cardsUsed ?? []).map((id) => RENAMED_CARDS[id as string] ?? id);
    progress.cardsUsed = ids.filter((id, i) => ids.indexOf(id) === i && id in RECIPES);
  }
  if (version < 3) {
    const levels: Progress['levels'] = {};
    for (const [id, lp] of Object.entries(progress.levels)) levels[RENUMBERED_V3[id] ?? id] = lp;
    progress.levels = levels;
  }
  // v14: Opus 8 renumbered around 8.2 Three Jars (by id, highest first; B.1 stays open where it was open). It runs
  // first, so every later step (the backs' earnedIn, the feats' levels) reads the new ids
  if (version < 14) Object.assign(progress, renumberOpus8(progress));
  if (version < 4) progress.tutorial = migrateTutorial(progress);
  else progress.tutorial = { ...emptyTutorial(), ...(p.tutorial ?? {}) };
  if (version < 6) Object.assign(progress, migrateLibrary(progress, p as Record<string, unknown>));
  if (version < 7) Object.assign(progress, migrateCurriculumLibrary(progress));
  if (version < 8) {
    const ways = migrateWays(progress);
    delete (progress as Progress & { pure?: unknown }).pure;
    Object.assign(progress, ways);
  }
  if (version < 9) Object.assign(progress, renameIds(progress, RENAMED_V9));
  if (version < 10) {
    // Opus 9: the Canon starts empty; an aura key that is no cabinet stone (a bottle or white stone) is dropped
    progress.canon = progress.canon ?? [];
    if (progress.auraProofs) progress.auraProofs = Object.fromEntries(Object.entries(progress.auraProofs).filter(([m]) => m in MATERIAL_NAME)) as AuraProofs;
  }
  // v11 (Opus 9, the tome): a save that won 9.6 before the tome existed (M3) is handed its blank tome
  if (version < 11 && progress.levels['9.6'] && !progress.tome) progress.tome = emptyTome();
  // v12 (Workbench v2): the Grimoire is gone; its earned shortcuts are discovered backs (their discovery, already
  // announced on the old Grimoire screen, is not played again); the Grimoire switch goes; every card is front up
  if (version < 12) {
    Object.assign(progress, migrateBacks(progress));
    delete (progress as Progress & { grimoireOff?: boolean }).grimoireOff;
    // the old Grimoire book is gone: its secret recipes and Sealed Doors are in the Notebook's recipe section
    progress.library = withoutOldBook(progress.library);
  }
  // v13 (Workbench v2 pars): a best under a raised par came from the old rules; it becomes the new par (stars kept)
  if (version < 13) Object.assign(progress, raiseOldBests(progress, PAR_CHANGED_V13));
  return { progress };
}

/**
 * v13 → v14: every Opus 8 id from 8.2 up moves up one, everywhere in the save: level records, bests and stars, win
 * records, under-par runs, stamps, seen and tip keys, wet-way list, canon and tome sources. The codex (facts) is
 * kept as it is. A save that had already opened B.1 keeps it open (SECRET_KEPT), though it has not played 8.2.
 */
export function renumberOpus8(p: Progress): Progress {
  const wasOpen = oldSecretUnlocked(p.levels);
  const out = renameIds(p, RENUMBER_V14_TABLE);
  const levels: Progress['levels'] = {};
  for (const [id, lp] of Object.entries(p.levels)) levels[RENUMBERED_V14[id] ?? id] = lp;
  out.levels = levels;
  if (wasOpen) out.seen = { ...(out.seen ?? {}), [SECRET_KEPT]: true };
  return out;
}
function oldSecretUnlocked(levels: Progress['levels']): boolean {
  return OLD_OPUS8_MAIN.every((id) => {
    const lp = levels[id];
    const par = levelById(RENUMBERED_V14[id] ?? id)?.par;
    return !!lp && par !== undefined && lp.bestLines <= par;
  });
}

/**
 * v12 → v13: for each level whose par rose, a saved best under the new par came from the old rules and is raised to
 * the new par. Stars are kept. Its under-par records (underParBy) and the Master's stamp go too, unless the best still
 * beats the new par (after the raise it never does; a best at or over the new par never had a stamp to keep).
 */
export function raiseOldBests(p: Progress, table: Record<string, { from: number; to: number }>): Pick<Progress, 'levels'> & Partial<Pick<Progress, 'underParBy' | 'masterStamp'>> {
  const levels = { ...p.levels };
  const underParBy = p.underParBy ? { ...p.underParBy } : undefined;
  let stamps = p.masterStamp;
  for (const [id, { to }] of Object.entries(table)) {
    const lp = levels[id];
    if (lp && lp.bestLines < to) levels[id] = { ...lp, bestLines: to };
    const beats = !!levels[id] && levels[id]!.bestLines < to;
    if (beats) continue;
    if (underParBy) delete underParBy[id];
    if (stamps) stamps = stamps.filter((x) => x !== id);
  }
  return { levels, ...(underParBy ? { underParBy } : {}), ...(stamps ? { masterStamp: stamps } : {}) };
}

/** v11 → v12: earned Grimoire shortcuts become discovered backs (seen); grimoireOff is dropped; faces, ways and coin start at their defaults */
export function migrateBacks(p: Progress): Progress {
  const out: Progress & { grimoireOff?: boolean } = { ...p, seen: { ...(p.seen ?? {}) } };
  delete out.grimoireOff;
  for (const g of SECRETS) {
    if (!p.levels[g.earnedIn]) continue;
    if (g.front) out.seen![backSeenKey(g.id)] = true;
    else out.seen![REVIVE_SEEN] = true;
  }
  return out;
}

/**
 * v3 → v4: the Archivist's notes arrive. A player who has won any level has learnt the basics:
 * Opus 1's tutorial is marked complete for them, and the in-card tips of the cards (and seal)
 * they have already used are marked seen. (Spot tips stop by themselves once the move is used.)
 */
export function migrateTutorial(p: Progress): TutorialProgress {
  const t = emptyTutorial();
  if (Object.keys(p.levels ?? {}).length > 0) {
    // Opus 1's first-run tutorial, and the tutorial of any level the save had won (a v3 save cannot have won 9.1,
    // so 9.1's guide still shows)
    const done = Object.keys(TUTORIAL).filter((id) => id.startsWith('1.') || !!p.levels?.[id]);
    t.levels = done;
    t.acked = done.map((id) => `${id}/intro`);
  }
  t.tipsSeen = [...(p.cardsUsed ?? []).map((id) => inCardSeenId(`card:${id}`)), ...((p.spotsDone ?? []).includes('seal') ? [inCardSeenId('seal')] : [])];
  return t;
}

/**
 * v4/v5 → v6: the Library.
 *  - Books found: the Notebook, the old book of every Opus with a level won, the Grimoire if it has anything to show.
 *    No discovery moments for them (the player met these books before the Library existed); each old book and the
 *    Grimoire is a "new book" slip until opened. What the Notebook already held (stones, signs, recipes, feats) is
 *    not new. (A v5 save's 'vol:N' books become 'vN'.)
 *  - The aura: one proof per level already won (its model proof: the save never kept the player's own; provisional).
 *    A v5 save's aura counts are kept as that many anonymous proofs.
 *  - Feats: those the stars alone can tell. Win records are kept (v5) or start empty.
 */
export function migrateLibrary(p: Progress, raw: Record<string, unknown> = {}): Pick<Progress, 'library' | 'auraProofs' | 'achievements' | 'wins'> {
  let auraProofs: AuraProofs = {};
  const aura = raw.aura as Partial<Record<MaterialKey, number>> | undefined;
  if (aura) for (const [m, n] of Object.entries(aura) as [MaterialKey, number][]) auraProofs[m] = Array.from({ length: n }, (_, i) => `legacy#${i}`);
  else
    for (const id of Object.keys(p.levels)) {
      const L = levelById(id);
      if (L) auraProofs = addAuraProof(auraProofs, id, L.solution, p.deciphered);
    }
  // v5's books: 'vol:N' → 'vN' (seen lists dropped: the new items are counted differently)
  const oldBooks = Object.keys((raw.library as LibraryProgress | undefined)?.books ?? {}).flatMap((b) => (b.startsWith('vol:') ? [`v${b.slice(4)}` as BookId] : []));
  let library = discoverBooks(emptyLibrary(), p.levels, { announce: false });
  for (const b of oldBooks) library = discoverBooks(library, {}, { opened: Number(b.slice(1)), announce: false });
  const achievements = judgeRetro(p.achievements ?? {}, p.levels, today());
  const held = itemsOf({ ...p, auraProofs, achievements, library });
  library = markSeen({ ...p, library }, 'notebook', held.filter((i) => i.book === 'notebook').map((i) => i.id));
  // the Grimoire's shortcuts were seen on its old page: only the book itself is new (until opened)
  // (the Grimoire book's slips were seen on its old page: v12 drops the book itself)
  return { library, auraProofs, achievements, wins: p.wins ?? {} };
}

/**
 * v6 → v7: the curriculum's Library (volumes, feats). Level ids are unchanged; stars and wins are kept (a goal or a
 * page that changed does not take back a star). A best line count under a raised par was the old par: it becomes the
 * new par (no false under-par stamp, and its old under-par record goes). The provisional feats give way to the
 * curriculum's 21: ids the file no longer has are dropped, and those the stars alone decide are judged now.
 */
export function migrateCurriculumLibrary(p: Progress): Pick<Progress, 'levels' | 'achievements'> & Partial<Pick<Progress, 'underParBy'>> {
  const levels = { ...p.levels };
  const underParBy = { ...(p.underParBy ?? {}) };
  for (const [id, { to }] of Object.entries(PAR_CHANGED_V7)) {
    const lp = levels[id];
    if (lp && lp.bestLines < to) levels[id] = { ...lp, bestLines: to };
    delete underParBy[id];
  }
  const known = new Set(ACHIEVEMENTS.map((a) => a.id));
  const kept = Object.fromEntries(Object.entries(p.achievements ?? {}).filter(([id]) => known.has(id)));
  return { levels, ...(p.underParBy ? { underParBy } : {}), achievements: judgeRetro(kept, levels, today()) };
}

/** v7 → v8: the two Ways (RENAMED_V8): every renamed id, in values and keys, everywhere in the save */
/** rename ids in every string of a save (values and keys), except its facts and level records, which are kept exactly */
export function renameIds(p: Progress, table: readonly [RegExp, string][]): Progress {
  const ren = (x: string) => table.reduce((t, [re, to]) => t.replace(re, to), x);
  const walk = (v: unknown): unknown =>
    typeof v === 'string' ? ren(v) : Array.isArray(v) ? v.map(walk) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [ren(k), walk(x)])) : v;
  const out = walk(p) as Progress;
  out.levels = p.levels;
  out.codex = p.codex;
  return out;
}
export function migrateWays(p: Progress): Progress {
  const { pure, ...rest } = p as Progress & { pure?: string[] };
  const out = renameIds(rest as Progress, RENAMED_V8);
  const wetWay = [...new Set([...(p.wetWay ?? []), ...(pure ?? [])])];
  if (wetWay.length) out.wetWay = wetWay;
  return out;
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
