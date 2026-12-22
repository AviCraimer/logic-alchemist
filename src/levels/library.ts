/**
 * The Library (LIBRARY-DESIGN.md): which books the player has found, what is new in them ("New pages"), the
 * aura (AURA_NAME, src/levels/aura.ts) of each stone in the Alchemist's Notebook, and the compact per-win records that feats are judged
 * from. Pure functions over saved progress; the store (src/state/store.ts) calls them.
 *
 * Books (the designer's ids, src/art/libShelf.ts): 'notebook' (always), 'grimoire' (from Opus 5, once it has
 * something to show), 'v3' … 'v8' (an Opus's old book, found when a level of that Opus is opened).
 */
import { type Formula, atomsOf, key } from '../core/formula';
import type { Proof, RuleId } from '../core/proof';
import { isUncounted, wetLines } from '../core/proof';
import { GRIMOIRE, RECIPES, type RecipeId, shownCard } from '../core/recipes';
import { MATERIAL_NAME, type MaterialKey, SIGNS, atomFromKey, factParts, scratchOf } from '../core/world';
import { parse } from '../core/parse';
import { type BookId, BOOKS, OLD_VOLUMES } from '../art/libShelf';
import { AURA_COPY, AURA_LEVELS, auraLevel } from './aura';
import { volumeOf } from './volumes';
import { PLAYABLE_WORLDS, levelById } from './index';
import { ACHIEVEMENTS } from './achievements';
import { discoveredRecipes } from './recipeBook';

export type { BookId };

// ---------------------------------------------------------------- saved shapes
/**
 * The library on the save. books: book id → the ids of its items already seen ('@open': the book was opened);
 * a key present = the book is found. last: the page each book was last open at. announce: books found whose
 * discovery moment has not been shown yet.
 */
export interface LibraryProgress {
  books: Partial<Record<BookId, string[]>>;
  last?: Partial<Record<BookId, number>>;
  announce?: BookId[];
}
export const emptyLibrary = (): LibraryProgress => ({ books: { notebook: ['@open'] } });

/**
 * One winning proof, compact: enough to judge route-based feats ("won 5.5 without Recall", "used Descension").
 * Lists are de-duplicated and sorted.
 */
export interface WinRecord {
  /** dry lines (as par counts them) */
  n: number;
  /** recipe cards whose rules the dry lines used, as the recipe box shows them (Grimoire shortcuts included) */
  cards: RecipeId[];
  rules: RuleId[];
  /** Test lines, Recall lines (several-facts lines count once), book pages, seals opened */
  tests: number;
  recalls: number;
  pages: number;
  seals: number;
  /** several facts recalled as one line; Rectification (DNE) lines; wet-ink lines on the sheet (feats) */
  bundles?: number;
  dne?: number;
  dashed?: number;
  hint: 0 | 1 | 2 | 3;
  bookHint?: true;
  /** the proof, order-free (proofKey): the same proof won again is the same route */
  key?: string;
  /** the day of the win, YYYY-MM-DD */
  day: string;
}
/** at most this many distinct routes are kept per level (the newest; an identical route just moves to the end) */
export const WINS_PER_LEVEL = 6;

export const today = (d: Date = new Date()): string => d.toISOString().slice(0, 10);

// ---------------------------------------------------------------- the aura (AURA_NAME: "Perfection")
/**
 * A proof, order-free: its dry lines (depth, formula, how it was written), sorted, hashed. The same lines in
 * another order are the same proof (LIBRARY-DESIGN §5.2), so winning it again does not deepen a stone's aura.
 */
export function proofKey(lines: Proof): string {
  const wet = wetLines(lines);
  const parts = lines
    .filter((_, i) => !wet.has(i))
    .map((l) => `${l.depth}|${key(l.formula)}|${l.source.kind === 'rule' ? l.source.rule : l.source.kind}`)
    .sort();
  // FNV-1a, 32 bits, base 36: short and stable
  let h = 0x811c9dc5;
  for (const ch of parts.join('\n')) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}

/** the materials a proof's dry lines mention (a deciphered sign counts as the stone its meaning is about) */
export function materialsMentioned(lines: Proof, deciphered: readonly string[] = []): MaterialKey[] {
  const wet = wetLines(lines);
  const out = new Set<MaterialKey>();
  lines.forEach((l, i) => {
    if (wet.has(i)) return;
    for (const a of atomsOf(l.formula)) {
      const p = a.kind === 'sign' ? (deciphered.includes(a.key) ? factParts(atomFromKey(SIGNS[a.key]!.means)) : null) : factParts(a);
      // (Opus 9: a bottle or a white stone is no stone of the cabinet)
      if (p && p.material in MATERIAL_NAME) out.add(p.material);
    }
  });
  return [...out].sort();
}

export type AuraProofs = Partial<Record<MaterialKey, string[]>>;
/** a win adds its proof (level#key) to each stone it mentions; the same proof again adds nothing */
export function addAuraProof(t: AuraProofs, level: string, lines: Proof, deciphered: readonly string[] = []): AuraProofs {
  const next = { ...t };
  const id = `${level}#${proofKey(lines)}`;
  for (const m of materialsMentioned(lines, deciphered)) if (!(next[m] ?? []).includes(id)) next[m] = [...(next[m] ?? []), id];
  return next;
}
/** distinct winning proofs a stone is in */
export const auraProofCount = (t: AuraProofs | undefined, m: MaterialKey): number => t?.[m]?.length ?? 0;
/** the levels a stone was proved with (for the Codex: "Proved with it: …") */
export const provedWith = (t: AuraProofs | undefined, m: MaterialKey): string[] => [...new Set((t?.[m] ?? []).map((k) => k.split('#')[0]!).filter((x) => x !== 'legacy'))];
export { auraLevel, AURA_LEVELS };

// ---------------------------------------------------------------- win records
/** the rule a Grimoire shortcut writes → the shortcut's card */
const GRIMOIRE_BY_RULE: Partial<Record<RuleId, RecipeId>> = { MT: 'descension', DS: 'precipitation', IP: 'philosophersStone', LEM: 'rebis', DEM: 'inversion' };

/** the card that wrote a rule line, among the cards on offer (else any card with that rule) */
export function cardForRule(rule: RuleId, onOffer: readonly RecipeId[]): RecipeId | null {
  const g = GRIMOIRE_BY_RULE[rule];
  if (g) return g;
  const offered = onOffer.find((c) => RECIPES[c].rule === rule);
  if (offered) return shownCard(offered);
  const any = (Object.keys(RECIPES) as RecipeId[]).find((c) => RECIPES[c].rule === rule);
  return any ? shownCard(any) : null;
}

export function winRecord(lines: Proof, opts: { onOffer: readonly RecipeId[]; hint: 0 | 1 | 2 | 3; bookHint: boolean; day?: string }): WinRecord {
  const wet = wetLines(lines);
  const rules = new Set<RuleId>();
  const cards = new Set<RecipeId>();
  let tests = 0;
  let recalls = 0;
  let pages = 0;
  let seals = 0;
  let bundles = 0;
  let dne = 0;
  let n = 0;
  lines.forEach((l, i) => {
    if (wet.has(i)) return;
    // (an Alkahest seal's white stone is not a counted line)
    if (!isUncounted(l)) n++;
    const s = l.source;
    if (s.kind === 'recalls') bundles++;
    if (s.kind === 'rule' && s.rule === 'DNE') dne++;
    if (s.kind === 'rule') {
      rules.add(s.rule);
      const c = cardForRule(s.rule, opts.onOffer);
      if (c) cards.add(c);
    } else if (s.kind === 'test') tests++;
    else if (s.kind === 'recall' || s.kind === 'recalls') recalls++;
    else if (s.kind === 'book') pages++;
    else if (s.kind === 'assume') seals++;
  });
  return {
    n,
    cards: [...cards].sort(),
    rules: [...rules].sort(),
    tests,
    recalls,
    pages,
    seals,
    ...(bundles ? { bundles } : {}),
    ...(dne ? { dne } : {}),
    ...(wet.size ? { dashed: wet.size } : {}),
    hint: opts.hint,
    ...(opts.bookHint ? { bookHint: true as const } : {}),
    key: proofKey(lines),
    day: opts.day ?? today(),
  };
}

const sameRoute = (a: WinRecord, b: WinRecord) => JSON.stringify({ ...a, day: '' }) === JSON.stringify({ ...b, day: '' });
/** keep the newest WINS_PER_LEVEL distinct routes */
export function addWin(list: readonly WinRecord[] | undefined, w: WinRecord): WinRecord[] {
  const rest = (list ?? []).filter((x) => !sameRoute(x, w));
  return [...rest, w].slice(-WINS_PER_LEVEL);
}

// ---------------------------------------------------------------- books
/** what the library needs to know of the save (kept narrow so tests can build it by hand) */
export interface LibraryInput {
  levels: Record<string, unknown>;
  codex: readonly string[];
  deciphered: readonly string[];
  cardsUsed: readonly RecipeId[];
  achievements?: Record<string, string>;
  auraProofs?: AuraProofs;
  library?: LibraryProgress;
}

export const isFound = (p: Pick<LibraryInput, 'library'>, b: BookId): boolean => !!p.library?.books[b];
/** the old volumes on the shelf: those of the playable Opera, and any already found (Opus 9's before it opens) */
export const shelfVolumes = (p: Pick<LibraryInput, 'library'>): BookId[] => OLD_VOLUMES.filter((b) => PLAYABLE_WORLDS.has(BOOKS[b].opus) || isFound(p, b));
/** books found, in shelf order: the Notebook, the old volumes by Opus (Workbench v2: the old Grimoire book is gone) */
export function shelf(p: Pick<LibraryInput, 'library'>): BookId[] {
  return (['notebook', ...shelfVolumes(p)] as BookId[]).filter((b) => b === 'notebook' || isFound(p, b));
}

/** the facts of the codex about each material (parsed; stale keys skipped) */
export function codexByMaterial(codex: readonly string[]): Partial<Record<MaterialKey, Formula[]>> {
  const out: Partial<Record<MaterialKey, Formula[]>> = {};
  for (const k of codex) {
    let f: Formula;
    try {
      f = parse(k);
    } catch {
      continue;
    }
    const p = factParts(f.kind === 'not' ? f.arg : f);
    // a scratch is a fact about both its stones
    const about = p ? [p.material] : (([...new Set(scratchOf(f) ?? [])] as string[]).filter((m) => m in MATERIAL_NAME) as MaterialKey[]);
    for (const m of about) (out[m] ??= []).push(f);
  }
  return out;
}

/** the Grimoire shortcuts earned (by winning the level that proves each) */
export const grimoireEarned = (levels: Record<string, unknown>): RecipeId[] => GRIMOIRE.filter((g) => !!levels[g.earnedIn]).map((g) => g.id);
/** Workbench v2: drop the old Grimoire book from a save's Library (its slips, last page, discovery moment) */
export function withoutOldBook(lib: LibraryProgress | undefined): LibraryProgress | undefined {
  if (!lib) return lib;
  const books = { ...lib.books } as Record<string, string[] | undefined>;
  delete books.grimoire;
  const last = { ...(lib.last ?? {}) } as Record<string, number | undefined>;
  delete last.grimoire;
  return { ...lib, books: books as LibraryProgress['books'], ...(lib.last ? { last: last as LibraryProgress['last'] } : {}), ...(lib.announce ? { announce: lib.announce.filter((b) => (b as string) !== 'grimoire') } : {}) };
}

// ---------------------------------------------------------------- "New pages": what is new in the books
export type NotebookTabId = 'codex' | 'signs' | 'recipes' | 'feats' | 'roll' | 'canon';
/** one thing a book holds that can be new (a slip in "New pages") */
export interface LibItem {
  id: string;
  book: BookId;
  tab?: NotebookTabId;
  /** the slip's words */
  text: string;
  /** where it is: "Notebook › Signs" */
  where: string;
}

/** everything the found books hold now (new or not) */
export function itemsOf(p: LibraryInput): LibItem[] {
  const out: LibItem[] = [];
  const by = codexByMaterial(p.codex);
  for (const m of Object.keys(by) as MaterialKey[]) out.push({ id: `m:${m}`, book: 'notebook', tab: 'codex', text: `A stone in your Codex: ${MATERIAL_NAME[m]}`, where: 'Notebook › Codex' });
  for (const [m, keys] of Object.entries(p.auraProofs ?? {}) as [MaterialKey, string[]][]) {
    const lv = auraLevel(keys.length);
    if (lv >= 1) {
      out.push({ id: `t:${m}:${lv}`, book: 'notebook', tab: 'codex', text: AURA_COPY.ascends, where: `${AURA_COPY.ascendBody(MATERIAL_NAME[m], lv)} · Notebook › Codex` });
    }
  }
  for (const k of p.deciphered) if (SIGNS[k]) out.push({ id: `s:${k}`, book: 'notebook', tab: 'signs', text: `A sign is read: ${SIGNS[k]!.glyph}`, where: 'Notebook › Signs' });
  const rec = discoveredRecipes(p);
  for (const id of rec.basic) out.push({ id: `r:${id}`, book: 'notebook', tab: 'recipes', text: `A recipe: ${RECIPES[id].name}`, where: 'Notebook › Recipes' });
  // Workbench v2: the secret recipes are the Notebook's too (its recipe section, at the back)
  for (const id of rec.grimoire) out.push({ id: `r:${id}`, book: 'notebook', tab: 'recipes', text: `A secret recipe: ${RECIPES[id].name}`, where: 'Notebook › Recipes' });
  for (const a of ACHIEVEMENTS) if (p.achievements?.[a.id]) out.push({ id: `a:${a.id}`, book: 'notebook', tab: 'feats', text: `A feat: ${a.title}`, where: 'Notebook › Feats' });
  return out;
}

/** a found book never opened: its own slip */
const newBookItem = (b: BookId): LibItem => ({ id: '@open', book: b, text: `A new book: ${BOOKS[b].title}`, where: 'The old books' });

/** what is new: unseen items of found books, and found books never opened */
export function newItems(p: LibraryInput): LibItem[] {
  const books = p.library?.books ?? {};
  const out: LibItem[] = [];
  for (const b of shelf(p)) if (b !== 'notebook' && !(books[b] ?? []).includes('@open')) out.push(newBookItem(b));
  for (const it of itemsOf(p)) if (books[it.book] && !books[it.book]!.includes(it.id)) out.push(it);
  return out;
}
/** the Library button's count */
export const newCount = (p: LibraryInput): number => newItems(p).length;
/** new items in one book (a spine's slips), or in one Notebook tab */
export const newIn = (p: LibraryInput, b: BookId, tab?: NotebookTabId): number => newItems(p).filter((i) => i.book === b && (!tab || i.tab === tab)).length;

/** mark items seen (and the book opened) */
export function markSeen(p: LibraryInput, book: BookId, ids: readonly string[]): LibraryProgress {
  const lib = p.library ?? emptyLibrary();
  const have = lib.books[book] ?? [];
  const next = [...new Set([...have, '@open', ...ids])];
  if (next.length === have.length) return lib;
  return { ...lib, books: { ...lib.books, [book]: next } };
}
/** open a book: it is seen as a book; an old volume's pages are all seen with it (a Notebook tab marks its own) */
export function openBook(p: LibraryInput, book: BookId): LibraryProgress {
  return markSeen(p, book, []);
}
/** a Notebook tab opened: its items are seen */
export const openTab = (p: LibraryInput, tab: NotebookTabId): LibraryProgress =>
  markSeen(
    p,
    'notebook',
    itemsOf(p).filter((i) => i.book === 'notebook' && i.tab === tab).map((i) => i.id),
  );

/** add a book to the shelf (no change if it is there); `announce`: its discovery moment is owed */
export function findBook(lib: LibraryProgress | undefined, book: BookId, announce = false): LibraryProgress {
  const l = lib ?? emptyLibrary();
  if (l.books[book]) return l;
  return { ...l, books: { ...l.books, [book]: [] }, ...(announce ? { announce: [...(l.announce ?? []), book] } : {}) };
}

/** the old volume of an Opus, or null */
export const volumeBook = (opus: number): BookId | null => volumeOf(opus)?.id ?? null;
/** the old volume of an Opus whose laws live in an older book (Opus 10 → Leges Lapidum) is that book */

/**
 * The books a save has earned: the Notebook; the volume of every Opus with a level won, or of the Opus being
 * entered now (`opened`, which owes its discovery moment); the Grimoire once it has anything to show.
 */
export function discoverBooks(lib: LibraryProgress | undefined, levels: Record<string, unknown>, opts: { opened?: number; announce?: boolean } = {}): LibraryProgress {
  let l = lib ?? emptyLibrary();
  if (!l.books.notebook) l = { ...l, books: { ...l.books, notebook: ['@open'] } };
  for (const id of Object.keys(levels)) {
    const v = levelById(id)?.volume;
    const b = v ? volumeBook(v) : null;
    if (b) l = findBook(l, b, false);
  }
  if (opts.opened !== undefined) {
    const b = volumeBook(opts.opened);
    if (b) l = findBook(l, b, opts.announce ?? true);
  }
  return l;
}

/** the discovery moment was shown (Later or Open it) */
export const announced = (lib: LibraryProgress, book: BookId): LibraryProgress => ({ ...lib, announce: (lib.announce ?? []).filter((b) => b !== book) });

/** the Opus of a level id ('4.6' → 4; B.1, the Opus 8 secret level → 8) */
export const worldOf = (id: string): number => (id.startsWith('B.') ? 8 : Number(id.split('.')[0]));

/** the stone with the most winning proofs (the shelf's trophy), or null */
export function brightestStone(t: AuraProofs | undefined): { m: MaterialKey; n: number } | null {
  let best: { m: MaterialKey; n: number } | null = null;
  for (const [m, keys] of Object.entries(t ?? {}) as [MaterialKey, string[]][]) if (keys.length > 0 && (!best || keys.length > best.n)) best = { m, n: keys.length };
  return best;
}
