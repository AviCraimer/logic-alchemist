/**
 * Feats (the Notebook's achievements): a generic record on the save (id → the day it was earned, YYYY-MM-DD) and
 * the judges that grant them.
 *
 * ONE SWAP POINT: the curriculum designer's achievements.json (21 feats, 8 hidden; names, groups and texts),
 * copied from /home/claude/outputs/claude/curriculum/library/achievements.json. Its conditions are implemented
 * below, one judge per id (JUDGES); a feat in the file with no judge is listed but never earned (a test checks
 * that every feat has one). Kinds and icons are the designer's medals (art/libNotebook), chosen here per feat.
 *
 * What the judges read:
 *  - the win itself: its record (WinRecord) and its lines (the proof), the attempt's events (the Archivist's
 *    affirming-the-consequent note in 2.4, the tinted glasses held up);
 *  - `marks`: small persistent tokens for conditions that span several wins (featMarks on the save): 'roads:test',
 *    'tabula:2.5', 'glass:blue', 'door:5.7:0', 'raven:5.9', 'ways:rebis', 'grim:descension', 'page:3.a', and
 *    'read:<sign>:<level>' (where each sign was first read);
 *  - the save's levels (stars, best lines), books found, signs read.
 */
import type { FeatIcon, FeatKind } from '../art/libNotebook';
import { type Formula, eqFor, equals } from '../core/formula';
import { hiddensOf } from '../core/pouches';
import type { Proof } from '../core/proof';
import { wetLines } from '../core/proof';
import type { RecipeId } from '../core/recipes';
import raw from './achievements.json';
import { ALL_LEVELS, type LevelDef, PLAYABLE_WORLDS, parseC } from './index';
import type { WinRecord } from './library';
import { SECRET_LEVEL, secretUnlocked, dryWayMarks } from './opus8';
import { DOORS } from './opus5';
import { VOLUMES, hintPages, volumeFor } from './volumes';
import { type TomePage, type TomeState, TOME_CAP, activePages } from './tome';

export interface AchievementContext {
  level: Pick<LevelDef, 'id' | 'world' | 'par'>;
  win: WinRecord;
  /** the winning sheet */
  lines?: Proof;
  /** every level's recorded wins (this one included) */
  wins: Record<string, WinRecord[]>;
  levels: Record<string, { stars: number; bestLines: number }>;
  deciphered: readonly string[];
  /** books found */
  books: readonly string[];
  /** the most winning proofs any stone is in */
  brightest: number;
  /** persistent feat tokens, this win's included (see the module note) */
  marks: ReadonlySet<string>;
  /** this attempt: the Archivist explained affirming the consequent (2.4) */
  affirmNote?: boolean;
  /** Opus 9: the tome as it stands after this win */
  tome?: TomeState;
}

export interface AchievementDef {
  id: string;
  title: string;
  /** what earns it (a hidden feat shows only "A hidden feat" until earned) */
  text: string;
  group: string;
  kind: FeatKind;
  icon: FeatIcon;
  hidden?: boolean;
  /** judged on each win */
  judge: (c: AchievementContext) => boolean;
  /** how far along a locked feat is: [have, of] (the medal's progress arc, "7 of 10") */
  progress?: (c: Omit<AchievementContext, 'level' | 'win'>) => [number, number];
  /** judged once on an old save (migration), from its stars alone; leave out when stars cannot tell */
  retro?: (levels: Record<string, { stars: number; bestLines: number }>) => boolean;
  /**
   * Opus 9: a feat resting on tome pages is shown only while those pages are active (a scrapped page takes its feats
   * to the back of the book, and they come back with it: lead's decision). Undefined: always shown when earned.
   */
  shown?: (tome: TomeState | undefined) => boolean;
}

// ---------------------------------------------------------------- helpers
const parOf = (id: string) => ALL_LEVELS.find((l) => l.id === id)?.par;
const order = (id: string) => ALL_LEVELS.findIndex((l) => l.id === id);
// the eight Opera (1.1–8.10, the feat's condition): Opus 9 on has feats of its own
const MAIN_LEVELS = ALL_LEVELS.filter((l) => l.id !== SECRET_LEVEL && l.world <= 8).map((l) => l.id);
/** the levels that list a Grimoire shortcut's under-par run (curriculum stars.py) */
export const ECONOMY_LEVELS = ['5.7', '5.8', '7.6', '7.7', '7.9', '7.12', '8.4', '8.5', '8.6', '8.7', '8.8', '8.9', '8.10', 'B.1'];
const GRIMOIRE_FIVE: RecipeId[] = ['descension', 'precipitation', 'philosophersStone', 'rebis', 'inversion'];
export const GLASS_COLOURS = ['yellow', 'red', 'blue', 'green', 'violet', 'white', 'black'];
const TABULA = ['2.5', '3.1', '6.2'];
// Ex Libris: every page of the six volumes of Opus 3–8 (its condition; Opus 9's canons are not among them)
const ALL_PAGES = () => VOLUMES.filter((v) => v.opus <= 8).flatMap((v) => v.pages.map((p) => p.id));
const countMarks = (m: ReadonlySet<string>, keys: readonly string[]) => keys.filter((k) => m.has(k)).length;

/** the page ids a winning sheet added from its volume (dry book lines) */
export function pagesOf(L: Pick<LevelDef, 'world'> & Partial<Pick<LevelDef, 'volume'>>, lines: Proof): string[] {
  const v = volumeFor(L);
  if (!v) return [];
  const wet = wetLines(lines);
  return lines.flatMap((l, i) => (l.source.kind === 'book' && !wet.has(i) ? v.pages.filter((p) => equals(p.formula, l.formula)).map((p) => p.id) : []));
}

/** any dry rule line cites line k (0-based), directly or through a seal */
function citesLine(lines: Proof, k: number): boolean {
  const wet = wetLines(lines);
  return lines.some((l, i) => l.source.kind === 'rule' && !wet.has(i) && (l.source.lines.includes(k) || l.source.subproofs.some(([a, b]) => a <= k && k <= b)));
}

/** 11.9's goal turned round (EXPORT-FORMAT E8, there-and-back) */
const WAY_BACK: Formula = parseC('(E y E x (x.glows & rel.y.scr.x)) > (E x E y (x.glows & rel.y.scr.x))');
/** the four masks of the Great Assembly (7.12), as top-level lines */
const FULL_ROLL: Formula[] = ['~hon.s9.dragon', '~hon.s9.unicorn', 'hon.s9.stag', 'hon.s9.lion'].map(parseC);

/**
 * The feat tokens a win adds (module note). `glasses`: the colours held up through a tinted glass in this attempt.
 * `newlyRead`: signs first read on this win.
 */
export function marksOfWin(L: Pick<LevelDef, 'id' | 'world' | 'par'>, win: WinRecord, lines: Proof, o: { glasses?: readonly string[]; newlyRead?: readonly string[] } = {}): string[] {
  const out: string[] = [];
  if (L.id === '1.4' && win.n <= 4) out.push(win.tests > 0 ? 'roads:test' : 'roads:notest');
  if (TABULA.includes(L.id) && win.recalls === 0) out.push(`tabula:${L.id}`);
  for (const g of o.glasses ?? []) out.push(`glass:${g}`);
  if ((L.id === '5.9' || L.id === '5.10') && win.n <= 2 && win.cards.includes('inversion')) out.push(`raven:${L.id}`);
  if (L.id === '8.6') {
    const grim = win.cards.filter((c) => GRIMOIRE_FIVE.includes(c));
    if (grim.length === 0 && (win.dne ?? 0) >= 1) out.push('ways:dne');
    if (win.cards.includes('rebis')) out.push('ways:rebis');
  }
  for (const c of win.cards) if (GRIMOIRE_FIVE.includes(c)) out.push(`grim:${c}`);
  for (const p of pagesOf(L, lines)) out.push(`page:${p}`);
  for (const s of o.newlyRead ?? []) out.push(`read:${s}:${L.id}`);
  return out;
}

/** the level each sign is built to be read in (curriculum `deciphers`) */
export const READ_IN: Record<string, string> = Object.fromEntries(ALL_LEVELS.flatMap((L) => L.deciphers.map((d) => [d, L.id] as const)));
/** where a sign was first read on this save (its 'read:' mark), else the level built for it */
export function readAt(marks: readonly string[] | undefined, sign: string): string | undefined {
  const m = (marks ?? []).find((x) => x.startsWith(`read:${sign}:`));
  return m ? m.split(':')[2] : READ_IN[sign];
}

// ---------------------------------------------------------------- the judges, by id
type Judge = Pick<AchievementDef, 'kind' | 'icon' | 'judge'> & Partial<Pick<AchievementDef, 'progress' | 'retro'>>;
const JUDGES: Record<string, Judge> = {
  'two-roads': { kind: 'variation', icon: 'twoWays', judge: (c) => c.marks.has('roads:test') && c.marks.has('roads:notest'), progress: (c) => [countMarks(c.marks, ['roads:test', 'roads:notest']), 2] },
  'long-way-round': { kind: 'hidden', icon: 'twoWays', judge: (c) => c.level.id === '1.6' && !!c.lines && citesLine(c.lines, 0) },
  'fools-gold': { kind: 'hidden', icon: 'replay', judge: (c) => c.level.id === '2.4' && !!c.affirmNote && c.win.n <= c.level.par },
  'tabula-rasa': { kind: 'craft', icon: 'unaided', judge: (c) => TABULA.every((id) => c.marks.has(`tabula:${id}`)), progress: (c) => [countMarks(c.marks, TABULA.map((id) => `tabula:${id}`)), 3] },
  // early deciphers are allowed (lead, Dec 11): a sign first read on a level before the one built for it
  'reading-ahead': {
    kind: 'hidden',
    icon: 'signs',
    judge: (c) =>
      [...c.marks].some((m) => {
        const [k, sign, lv] = m.split(':');
        return k === 'read' && !!READ_IN[sign!] && order(lv!) >= 0 && order(lv!) < order(READ_IN[sign!]!);
      }),
  },
  'by-hand': { kind: 'craft', icon: 'unaided', judge: (c) => c.level.id === '4.7' && (c.win.bundles ?? 0) === 0 },
  'every-door': {
    kind: 'hidden',
    icon: 'keyhole',
    judge: (c) => {
      if (c.level.id !== '5.7') return false;
      const goal = ALL_LEVELS.find((l) => l.id === '5.7')!.goal;
      return (DOORS['5.7'] ?? []).every((d, i) => equals(d, goal) || c.marks.has(`door:5.7:${i}`));
    },
  },
  'seven-glasses': { kind: 'discovery', icon: 'moon', judge: (c) => GLASS_COLOURS.every((g) => c.marks.has(`glass:${g}`)), progress: (c) => [countMarks(c.marks, GLASS_COLOURS.map((g) => `glass:${g}`)), 7] },
  'raven-revisited': { kind: 'variation', icon: 'replay', judge: (c) => c.marks.has('raven:5.9') && c.marks.has('raven:5.10'), progress: (c) => [countMarks(c.marks, ['raven:5.9', 'raven:5.10']), 2] },
  'descent-without-fire': { kind: 'variation', icon: 'twoWays', judge: (c) => c.level.id === '6.7' && c.win.n <= c.level.par && !c.win.rules.includes('notI') },
  'blotted-page': { kind: 'hidden', icon: 'replay', judge: (c) => c.level.id === '7.3' && (c.win.dashed ?? 0) >= 2 && c.win.n <= 7 },
  'full-roll': {
    kind: 'mastery',
    icon: 'seal',
    judge: (c) => {
      if (c.level.id !== '7.12' || !c.lines) return false;
      const wet = wetLines(c.lines);
      return FULL_ROLL.every((f) => c.lines!.some((l, i) => l.depth === 0 && !wet.has(i) && equals(l.formula, f)));
    },
  },
  'one-drop': {
    kind: 'hidden',
    icon: 'stone',
    judge: (c) => {
      if (c.level.id !== '8.9' || !c.lines) return false;
      if ((c.win.dne ?? 0) !== 1 || c.win.cards.some((x) => GRIMOIRE_FIVE.includes(x))) return false;
      const { onWay } = dryWayMarks(c.lines);
      return onWay.size === 1 && onWay.has(c.lines.length - 1);
    },
  },
  'two-ways': { kind: 'variation', icon: 'twoWays', judge: (c) => c.marks.has('ways:dne') && c.marks.has('ways:rebis'), progress: (c) => [countMarks(c.marks, ['ways:dne', 'ways:rebis']), 2] },
  'whole-grimoire': { kind: 'discovery', icon: 'grimoire', judge: (c) => GRIMOIRE_FIVE.every((g) => c.marks.has(`grim:${g}`)), progress: (c) => [countMarks(c.marks, GRIMOIRE_FIVE.map((g) => `grim:${g}`)), 5] },
  'economy-of-the-stone': {
    kind: 'craft',
    icon: 'underPar',
    judge: (c) => ECONOMY_LEVELS.every((id) => (c.levels[id]?.bestLines ?? Infinity) < (parOf(id) ?? 0)),
    progress: (c) => [ECONOMY_LEVELS.filter((id) => (c.levels[id]?.bestLines ?? Infinity) < (parOf(id) ?? 0)).length, ECONOMY_LEVELS.length],
    retro: (levels) => ECONOMY_LEVELS.every((id) => (levels[id]?.bestLines ?? Infinity) < (parOf(id) ?? 0)),
  },
  'ex-libris': {
    kind: 'discovery',
    icon: 'library',
    judge: (c) => ALL_PAGES().every((p) => c.marks.has(`page:${p}`)),
    progress: (c) => [ALL_PAGES().filter((p) => c.marks.has(`page:${p}`)).length, ALL_PAGES().length],
  },
  'another-page': {
    kind: 'variation',
    icon: 'library',
    judge: (c) => c.level.id === '3.5' && !!c.lines && pagesOf(c.level, c.lines).some((p) => !hintPages('3.5').includes(p)),
  },
  'untitled-book': { kind: 'hidden', icon: 'library', judge: (c) => secretUnlocked(c.levels, parOf), retro: (levels) => secretUnlocked(levels, parOf) },
  'dummetts-choice': {
    kind: 'hidden',
    icon: 'stone',
    judge: (c) => (c.levels[SECRET_LEVEL]?.bestLines ?? Infinity) <= 13,
    retro: (levels) => (levels[SECRET_LEVEL]?.bestLines ?? Infinity) <= 13,
  },
  // Opus 11 (EXPORT-FORMAT E8)
  'there-and-back': {
    kind: 'variation',
    icon: 'twoWays',
    judge: (c) => {
      if (c.level.id !== '11.9' || !c.lines) return false;
      // under 11.9's own sameness, where red jars are still ordered: the goal itself doesn't count as its way back
      const eq = eqFor(ALL_LEVELS.find((l) => l.id === '11.9')!.orderFree);
      const wet = wetLines(c.lines);
      return c.lines.some((l, i) => l.depth === 0 && !wet.has(i) && eq(l.formula, WAY_BACK));
    },
  },
  'jewellers-answer': {
    kind: 'variation',
    icon: 'library',
    judge: (c) => {
      if (c.level.id !== '11.2' || !c.lines) return false;
      const pages = pagesOf({ world: 11, volume: 9 }, c.lines);
      return pages.includes('9.m') && !pages.includes('9.l');
    },
  },
  'full-purse': {
    kind: 'hidden',
    icon: 'stone',
    judge: (c) => {
      if (!c.lines) return false;
      const wet = wetLines(c.lines);
      return new Set(c.lines.flatMap((l, i) => (wet.has(i) ? [] : hiddensOf(l.formula)))).size === 10;
    },
  },
  'magnum-opus': {
    kind: 'mastery',
    icon: 'threeStars',
    judge: (c) => MAIN_LEVELS.every((id) => c.levels[id]?.stars === 3),
    progress: (c) => [MAIN_LEVELS.filter((id) => c.levels[id]?.stars === 3).length, MAIN_LEVELS.length],
    retro: (levels) => MAIN_LEVELS.every((id) => levels[id]?.stars === 3),
  },
};

// ---------------------------------------------------------------- THE SWAP POINT: achievements.json
interface RawFeat {
  name: string;
  group: string;
  hidden: boolean;
  text: string;
}
export const ACHIEVEMENTS_PROVISIONAL = false;
const ACHIEVEMENTS_ALL: AchievementDef[] = Object.entries(raw as Record<string, RawFeat>).map(([id, f]) => ({
  id,
  title: f.name,
  text: f.text,
  group: f.group,
  ...(f.hidden ? { hidden: true } : {}),
  ...(JUDGES[id] ?? { kind: 'craft' as const, icon: 'codex' as const, judge: () => false }),
}));
/** every feat: the curriculum's (achievements.json) and the tome's (Opus 9, below) */
/**
 * The feats the game knows: those of the Opera it plays. Opus 11's are in the file and have their judges, but until Opus 11 is
 * playable no list names them and no count includes them (test/opus11hidden.test.tsx).
 */
const FEAT_OPUS: Record<string, number> = { 'there-and-back': 11, 'jewellers-answer': 11, 'full-purse': 11 };
export const ACHIEVEMENTS: AchievementDef[] = ACHIEVEMENTS_ALL.filter((a) => PLAYABLE_WORLDS.has(FEAT_OPUS[a.id] ?? 1));
/** every feat in the file, live or not (tests) */
export const EVERY_FEAT: readonly AchievementDef[] = ACHIEVEMENTS_ALL;
// ---------------------------------------------------------------- Opus 9: the tome's feats (PREDICATE-PROPOSAL §9.8)
const worldOf = (id: string) => ALL_LEVELS.find((l) => l.id === id)?.world ?? 0;
const masterCites = (p: TomePage) => p.cited.filter((c) => c.underPar);
const TOME_JUDGE: Record<string, (t: TomeState | undefined) => boolean> = {
  'liber-magistri': (t) => (t?.inscribed.length ?? 0) > 0,
  'master-old-work': (t) => new Set(activePages(t).flatMap((p) => masterCites(p).map((c) => c.level)).filter((id) => worldOf(id) <= 8)).size >= 3,
  'full-tome': (t) => activePages(t).length === TOME_CAP && activePages(t).every((p) => masterCites(p).length > 0),
  'one-lemma-many-doors': (t) => activePages(t).some((p) => new Set(masterCites(p).map((c) => worldOf(c.level))).size >= 3),
  // a page scrapped, then a win under par in its Opus citing a page inscribed after the scrap
  // Opus 10.1, the inscription ladder (§9.10): distinct statements counted, never undone by scrapping
  'first-leaves': (t) => (t?.counted?.length ?? 0) >= 3,
  'a-folio': (t) => (t?.counted?.length ?? 0) >= 7,
  'liber-proprius': (t) => (t?.counted?.length ?? 0) >= 12,
  'empty-vessel': (t) => !!t?.triedTautology,
  'quod-erat-demonstrandum': (t) => (t?.longest ?? 0) >= 20,
  palimpsest: (t) =>
    (t?.pages ?? []).some((old) => old.scrappedAt !== undefined && activePages(t).some((p) => p.at > old.scrappedAt! && masterCites(p).some((c) => worldOf(c.level) === worldOf(old.level)))),
};
/** the inscription ladder's feats and its hidden twins: they count statements ever inscribed, so scrapping never hides them */
const LADDER_FEATS = ['first-leaves', 'a-folio', 'liber-proprius', 'empty-vessel', 'quod-erat-demonstrandum'];
const TOME_FEATS: AchievementDef[] = [
  { id: 'liber-magistri', title: 'Liber Magistri', text: 'Inscribe your first page in your own tome.', group: 'The Tome', kind: 'discovery', icon: 'library' },
  { id: 'master-old-work', title: 'Master of the Old Work', text: 'Earn the Master’s stamp on three levels of Opus 1–8.', group: 'The Tome', kind: 'mastery', icon: 'underPar' },
  { id: 'full-tome', title: 'The Full Tome', text: 'Fill all twelve pages, each cited in a win under par.', group: 'The Tome', kind: 'mastery', icon: 'threeStars' },
  { id: 'one-lemma-many-doors', title: 'One Lemma, Many Doors', text: 'Cite one page in wins under par in three different Opera.', group: 'The Tome', kind: 'craft', icon: 'twoWays' },
  { id: 'first-leaves', title: 'First Leaves', text: 'Inscribe three distinct statements in your tome (Tome Tinkering).', group: 'The Tome', kind: 'discovery', icon: 'library' },
  { id: 'a-folio', title: 'A Folio', text: 'Inscribe seven distinct statements in your tome.', group: 'The Tome', kind: 'craft', icon: 'library' },
  { id: 'liber-proprius', title: 'Liber Proprius', text: 'Inscribe twelve distinct statements in your tome.', group: 'The Tome', kind: 'mastery', icon: 'library' },
  { id: 'empty-vessel', title: 'Empty Vessel', text: 'Try to inscribe a statement true of every world, and read the Archivist’s refusal.', group: 'The Tome', kind: 'hidden', icon: 'codex', hidden: true },
  { id: 'quod-erat-demonstrandum', title: 'Quod Erat Demonstrandum', text: 'Inscribe a statement whose own proof took twenty steps or more.', group: 'The Tome', kind: 'hidden', icon: 'threeStars', hidden: true },
  { id: 'palimpsest', title: 'Palimpsest', text: 'Scrap a page, then win under par in its Opus with the page that replaced it.', group: 'The Tome', kind: 'hidden', icon: 'replay', hidden: true },
].map((f) => ({
  ...f,
  judge: (c: AchievementContext) => TOME_JUDGE[f.id]!(c.tome),
  ...(['liber-magistri', ...LADDER_FEATS].includes(f.id) ? {} : { shown: (t: TomeState | undefined) => TOME_JUDGE[f.id]!(t) }),
})) as AchievementDef[];
ACHIEVEMENTS_ALL.push(...TOME_FEATS);
ACHIEVEMENTS.push(...TOME_FEATS);
/** the tome's feats a change to the tome newly earns (an inscription happens after the win) */
export function judgeTome(earned: Record<string, string>, tome: TomeState | undefined, day: string): Record<string, string> {
  const out = { ...earned };
  for (const a of TOME_FEATS) if (!out[a.id] && TOME_JUDGE[a.id]!(tome)) out[a.id] = day;
  return out;
}
/** an earned feat is on view: earned, and (for a feat resting on pages) its pages are active */
export const featShown = (a: AchievementDef, earned: Record<string, string>, tome: TomeState | undefined): boolean => !!earned[a.id] && (a.shown?.(tome) ?? true);

/** feats in the file with no judge (none: a test checks) */
export const UNJUDGED = Object.keys(raw).filter((id) => !JUDGES[id]);

/** the achievements a win newly earns */
export function judgeWin(earned: Record<string, string>, c: AchievementContext, day: string): Record<string, string> {
  const out = { ...earned };
  for (const a of ACHIEVEMENTS) if (!out[a.id] && a.judge(c)) out[a.id] = day;
  return out;
}

/** an old save's achievements, from its stars (migration) */
export function judgeRetro(earned: Record<string, string>, levels: AchievementContext['levels'], day: string): Record<string, string> {
  const out = { ...earned };
  for (const a of ACHIEVEMENTS) if (!out[a.id] && a.retro?.(levels)) out[a.id] = day;
  return out;
}
