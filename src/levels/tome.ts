/**
 * Opus 9 (M4): THE TOME, the player's own book (provisional name Liber Magistri; PREDICATE-PROPOSAL §9).
 *
 *  - Handed over on the first win of 9.6 (LevelDef.unlocksTome). Twelve pages; a removed page goes to Scrapped pages,
 *    from which it can be recovered into a free page (nothing is re-proved).
 *  - What may be inscribed (§9.2), only from a won sheet: a solid line of the outer sheet (no wet ink), closed, TRUSTED
 *    (it rests only on volume pages, tests, Recall and earlier tome pages: never on a given, a testimony or wet ink;
 *    a closed seal's assumption is discharged), a law or a compound (never a single fact, nor a flask of facts about
 *    one stone: those go to the codex), and not already a page of a volume or of the tome.
 *  - Pages are premises in later levels and in replays (a TOME line, one line like a book page), never on the level
 *    where the page was proved, and a page equal to the goal is greyed. The tome stays shut on the first play of a
 *    card-introducing level (LevelDef.tomeOpen false). Par never counts on it.
 *  - Each page keeps the wins that cited it (under par: a win citing a page and beating par earns the Master's stamp).
 *    Feats resting on pages are judged from ACTIVE pages: a scrapped page keeps its citations, its feats disappear
 *    from the interface while it is scrapped and come back when it is recovered (lead's decision, §9.3).
 */
import { type Formula, conjunctsOf, equals, instanceTerm, isConjunctPart, isQ, isVar, isWhiteStone, key, lidOf, rotateLid, subst, termsOf } from '../core/formula';
import { type Proof, dryLineCount, dryWayLines, wetLines } from '../core/proof';
import { parse } from '../core/parse';
import { factParts } from '../core/world';
import { mentionsHidden } from '../core/pouches';
import type { LevelDef } from './index';
import { ALL_VOLUMES } from './volumes';

export const TOME_CAP = 12;

export interface TomeCitation {
  level: string;
  day: string;
  /** the win beat par (with this page cited: the Master's stamp) */
  underPar: boolean;
}
export interface TomePage {
  /** stable id: the inscription order and the law's key */
  id: string;
  /** the law (core key; parse() reads it back) */
  law: string;
  /** where it was proved */
  level: string;
  day: string;
  /** the lines of the proof it came from */
  lines: number;
  /** proved on the dry way: the mark travels with the page */
  dry: boolean;
  state: 'active' | 'scrapped';
  /** when it was inscribed and (if so) last scrapped, on the tome's own clock (for Palimpsest) */
  at: number;
  scrappedAt?: number;
  cited: TomeCitation[];
}
export interface TomeState {
  pages: TomePage[];
  /** every law ever inscribed (keys): the inscription ladder never forgets */
  inscribed: string[];
  /** the tome's clock: one tick per inscription or scrap */
  clock: number;
  /** Opus 10.1, the inscription ladder: the statements that counted (keys; §9.10), never undone by scrapping */
  counted?: string[];
  /** the longest proof of a statement inscribed (for the hidden feat Quod Erat Demonstrandum: 20 steps or more) */
  longest?: number;
  /** the player tried to inscribe a statement true of every world (hidden feat Empty Vessel) */
  triedTautology?: boolean;
}
export const emptyTome = (): TomeState => ({ pages: [], inscribed: [], clock: 0 });

export const activePages = (t: TomeState | undefined): TomePage[] => (t?.pages ?? []).filter((p) => p.state === 'active');
export const scrappedPages = (t: TomeState | undefined): TomePage[] => (t?.pages ?? []).filter((p) => p.state === 'scrapped');
export const pageFormula = (p: TomePage): Formula => parse(p.law);
/** a page's number among the active pages (I, II, …), or 0 */
export const pageNumber = (t: TomeState | undefined, id: string): number => activePages(t).findIndex((p) => p.id === id) + 1;

const ROMAN: [number, string][] = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
export function roman(n: number): string {
  let s = '';
  for (const [v, r] of ROMAN) while (n >= v) (s += r), (n -= v);
  return s;
}

// ---------------------------------------------------------------- what may be inscribed
/**
 * Trusted lines of a sheet: volume pages, tests, Recall, tome pages and closed seals' assumptions are trusted; givens,
 * testimony and wet ink are not; a rule line is trusted when every line it cites, and every line inside every seal it
 * cites, is trusted.
 */
export function trustedLines(lines: Proof): Set<number> {
  const ok = new Set<number>();
  const wet = wetLines(lines);
  lines.forEach((l, i) => {
    if (wet.has(i)) return;
    const s = l.source;
    switch (s.kind) {
      case 'book':
      case 'test':
      case 'recall':
      case 'recalls':
      case 'tome':
      case 'assume':
        ok.add(i);
        return;
      case 'rule': {
        const inner = s.subproofs.flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, k) => a + k));
        if ([...s.lines, ...inner].every((k) => ok.has(k))) ok.add(i);
        return;
      }
      default:
        return;
    }
  });
  return ok;
}

const literal = (f: Formula) => f.kind === 'atom' || f.kind === 'sign' || (f.kind === 'not' && (f.arg.kind === 'atom' || f.arg.kind === 'sign'));
const stoneOf = (f: Formula): string | null => {
  const a = f.kind === 'not' ? f.arg : f;
  if (a.kind !== 'atom') return null;
  return factParts(a)?.material ?? null;
};
/** a single fact, or a flask of facts about one stone: the codex keeps those, a page would be wasted */
export function isCodexKind(f: Formula): boolean {
  if (literal(f)) return true;
  const cs = conjunctsOf(f);
  if (cs.length > 1 && cs.every(literal)) {
    const stones = new Set(cs.map(stoneOf));
    return stones.size === 1 && !stones.has(null);
  }
  return false;
}

export type InscribeWhy = 'wet' | 'seal' | 'open' | 'pouch' | 'untrusted' | 'fact' | 'onPage' | 'inTome' | null;
export const INSCRIBE_WHY: Record<Exclude<InscribeWhy, null>, string> = {
  wet: 'Wet ink never goes in the tome.',
  seal: 'Only a step of the outer proof can be inscribed.',
  open: 'A page cannot mention the white stone.',
  pouch: 'A page cannot mention a Hidden Stone.',
  untrusted: 'It rests on the level’s givens or on someone’s words: the tome takes only what rests on books, tests, Recall and your own pages.',
  fact: 'A single fact goes to your codex, not to a page.',
  onPage: 'An old book already states it.',
  inTome: 'It is already a page of your tome.',
};

/** why line i of a won sheet cannot be inscribed, or null when it can */
export function inscribeWhy(lines: Proof, i: number, tome: TomeState | undefined, trusted: Set<number> = trustedLines(lines), restored = true): InscribeWhy {
  const l = lines[i]!;
  if (wetLines(lines).has(i)) return 'wet';
  if (l.depth !== 0) return 'seal';
  if ([...termsOf(l.formula)].some((t) => isWhiteStone(t) || isVar(t))) return 'open';
  if (mentionsHidden(l.formula)) return 'pouch';
  if (!trusted.has(i)) return 'untrusted';
  if (isCodexKind(l.formula)) return 'fact';
  // (a page of Leges Lapidum's torn chapter counts only once the chapter is restored: before 9.10 the player has not seen it)
  if (l.source.kind === 'book' || ALL_VOLUMES.some((v) => v.pages.some((p) => (restored || !p.fromOpus) && equals(p.formula, l.formula)))) return 'onPage';
  if (l.source.kind === 'tome' || activePages(tome).some((p) => equals(pageFormula(p), l.formula))) return 'inTome';
  return null;
}

/** the lines of a won sheet that may be inscribed (distinct formulas), the goal first */
export function inscribable(lines: Proof, tome: TomeState | undefined, goal?: Formula, restored = true): number[] {
  const trusted = trustedLines(lines);
  const out: number[] = [];
  lines.forEach((l, i) => {
    if (inscribeWhy(lines, i, tome, trusted, restored) === null && !out.some((k) => equals(lines[k]!.formula, l.formula))) out.push(i);
  });
  if (goal) out.sort((a, b) => Number(equals(lines[b]!.formula, goal)) - Number(equals(lines[a]!.formula, goal)));
  return out;
}

// ---------------------------------------------------------------- inscribing, scrapping, recovering
/** inscribe line i of a won sheet; `replace`: the active page to scrap first when the tome is full */
export function inscribe(t: TomeState, lines: Proof, i: number, level: string, day: string, replace?: string): TomeState {
  let next = t;
  if (activePages(next).length >= TOME_CAP) {
    if (!replace) return t;
    next = scrap(next, replace);
  }
  const f = lines[i]!.formula;
  const clock = next.clock + 1;
  const page: TomePage = {
    id: `${clock}:${key(f)}`,
    law: key(f),
    level,
    day,
    lines: dryLineCount(lines),
    dry: dryWayLines(lines).has(i),
    state: 'active',
    at: clock,
    cited: [],
  };
  return { pages: [...next.pages, page], inscribed: next.inscribed.includes(key(f)) ? next.inscribed : [...next.inscribed, key(f)], clock };
}
export function scrap(t: TomeState, id: string): TomeState {
  const clock = t.clock + 1;
  return { ...t, clock, pages: t.pages.map((p) => (p.id === id && p.state === 'active' ? { ...p, state: 'scrapped' as const, scrappedAt: clock } : p)) };
}
/** a scrapped page back into a free page (its citations, and the feats they earned, come back with it) */
export function recover(t: TomeState, id: string): TomeState {
  if (activePages(t).length >= TOME_CAP) return t;
  return { ...t, pages: t.pages.map((p) => (p.id === id && p.state === 'scrapped' ? { ...p, state: 'active' as const } : p)) };
}

// ---------------------------------------------------------------- using pages in a level
/** the tome is on the bench: handed over, and not a card-introducing level's first play */
export function tomeOpenIn(L: Pick<LevelDef, 'id' | 'tomeOpen'>, unlocked: boolean, won: boolean): boolean {
  return unlocked && (L.tomeOpen || won);
}
export type PageBlock = 'here' | 'goal' | null;
export const PAGE_BLOCK: Record<Exclude<PageBlock, null>, string> = {
  here: 'Proved in this level: your own answer cannot be your proof.',
  goal: 'This page is the goal itself: your own answer cannot be your proof.',
};
/** why a page cannot be cited in level L, or null */
export function pageBlock(p: TomePage, L: Pick<LevelDef, 'id' | 'goal' | 'orderFree'>, eq: (a: Formula, b: Formula) => boolean = equals): PageBlock {
  if (p.level === L.id) return 'here';
  if (eq(pageFormula(p), L.goal)) return 'goal';
  return null;
}
/** the pages a winning sheet cited */
export const pagesCited = (lines: Proof): string[] => [...new Set(lines.flatMap((l) => (l.source.kind === 'tome' ? [l.source.page] : [])))];
/** record a win's citations on its pages */
export function citeWin(t: TomeState, lines: Proof, level: string, day: string, underPar: boolean): TomeState {
  const ids = pagesCited(lines);
  if (!ids.length) return t;
  return { ...t, pages: t.pages.map((p) => (ids.includes(p.id) && p.state === 'active' ? { ...p, cited: [...p.cited, { level, day, underPar }] } : p)) };
}
/** does a ∀ page sit in the tome (then Decantation is offered on a replay that lacks it) */
export const hasLawPage = (t: TomeState | undefined): boolean => activePages(t).some((p) => holdsLaw(pageFormula(p)));
const holdsLaw = (f: Formula): boolean => f.kind === 'all' || (f.kind === 'ex' ? holdsLaw(f.body) : f.kind === 'not' ? holdsLaw(f.arg) : 'left' in f && (holdsLaw(f.left) || holdsLaw(f.right)));

// ---------------------------------------------------------------- Opus 10.1: the workbook and the inscription ladder (§9.10)
/**
 * The counting key (§9.10 "What counts as a distinct inscription"): the game's sameness with orderless binding
 * (order-free ∧, bottles of a lid as a set, α by depth), and for counting only ∨ and ↔ are symmetric and repeated
 * conjuncts or disjuncts drop (A ∧ A = A, A ∨ A = A).
 */
export function inscriptionKey(f: Formula): string {
  const parts = (g: Formula, k: 'and' | 'or'): Formula[] => (g.kind === k ? [...parts(g.left, k), ...parts(g.right, k)] : [g]);
  const ik = (g: Formula, d: number): string => {
    switch (g.kind) {
      case 'atom':
        return `${g.pred}(${g.args.join(',')})`;
      case 'sign':
        return `@${g.key}`;
      case 'bot':
        return '#';
      case 'not':
        return `~${ik(g.arg, d)}`;
      case 'and':
      case 'or':
        return `${g.kind === 'and' ? '&' : '|'}[${[...new Set(parts(g, g.kind).map((h) => ik(h, d)))].sort().join(';')}]`;
      case 'iff':
        return `<>[${[ik(g.left, d), ik(g.right, d)].sort().join(';')}]`;
      case 'imp':
        return `>(${ik(g.left, d)},${ik(g.right, d)})`;
      case 'all':
      case 'ex': {
        const lid = lidOf(g)!;
        let best: string | null = null;
        const perms = (xs: string[]): string[][] => (xs.length <= 1 ? [xs] : xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p])));
        for (const order of perms(lid.vars)) {
          let body = lid.body;
          order.forEach((v, i) => (body = subst(body, v, `_b${d + i}`)));
          const k = ik(body, d + order.length);
          if (best === null || k < best) best = k;
        }
        return `${g.kind === 'ex' ? 'E' : 'A'}${lid.vars.length}(${best})`;
      }
    }
  };
  return ik(f, 0);
}

/**
 * "True of every world, and so it says nothing about this one" (§9.10 rule 2): the propositional skeleton is a
 * tautology. Quantified subformulas and atoms are letters (by their counting key); at most 14 letters are tried.
 */
export function isTautology(f: Formula): boolean {
  const letters: string[] = [];
  const letter = (g: Formula) => {
    const k = inscriptionKey(g);
    if (!letters.includes(k)) letters.push(k);
    return letters.indexOf(k);
  };
  type Sk = { t: 'l'; i: number } | { t: 'bot' } | { t: 'not'; a: Sk } | { t: 'and' | 'or' | 'imp' | 'iff'; a: Sk; b: Sk };
  const sk = (g: Formula): Sk => {
    switch (g.kind) {
      case 'bot':
        return { t: 'bot' };
      case 'not':
        return { t: 'not', a: sk(g.arg) };
      case 'and':
      case 'or':
      case 'imp':
      case 'iff':
        return { t: g.kind, a: sk(g.left), b: sk(g.right) };
      default:
        return { t: 'l', i: letter(g) };
    }
  };
  const s = sk(f);
  if (letters.length > 14) return false;
  const ev = (n: Sk, v: number): boolean => {
    switch (n.t) {
      case 'l':
        return !!(v & (1 << n.i));
      case 'bot':
        return false;
      case 'not':
        return !ev(n.a, v);
      case 'and':
        return ev(n.a, v) && ev(n.b, v);
      case 'or':
        return ev(n.a, v) || ev(n.b, v);
      case 'imp':
        return !ev(n.a, v) || ev(n.b, v);
      case 'iff':
        return ev(n.a, v) === ev(n.b, v);
    }
  };
  for (let v = 0; v < 1 << letters.length; v++) if (!ev(s, v)) return false;
  return true;
}

/**
 * Padding (§9.10 rule 3): f follows in ONE step from a single statement `from` (a page of any volume, or a statement
 * already counted): one Separation (a part of its conjunction), Dissolution (a disjunction with it on one side), or
 * Decantation (an instance of its law, any one bottle onto any stone), or Volatilisation (some of its places of one stone melted).
 */
export function oneStepFrom(f: Formula, from: Formula): boolean {
  const k = inscriptionKey(f);
  if (from.kind === 'and') {
    const cs = conjunctsOf(from);
    if (cs.some((c) => inscriptionKey(c) === k)) return true;
    if (isConjunctPart(f, from, inscriptionKey)) return true;
  }
  if (f.kind === 'or' && [f.left, f.right].some((s) => inscriptionKey(s) === inscriptionKey(from))) return true;
  // Volatilisation backwards: f with one bottle of its red lid poured onto a stone of `from`
  if (f.kind === 'ex') {
    for (const v of lidOf(f)!.vars) {
      const r = rotateLid(f, v);
      if (isQ(r) && termsOf(r.body).has(v) && [...termsOf(from)].some((t) => inscriptionKey(subst(r.body, v, t)) === inscriptionKey(from))) return true;
    }
  }
  if (from.kind === 'all') {
    for (const v of lidOf(from)!.vars) {
      const r = rotateLid(from, v);
      if (r.kind === 'all' && instanceTerm(r.body, r.v, f, (a, b) => inscriptionKey(a) === inscriptionKey(b)) !== undefined) return true;
    }
  }
  return false;
}

export type CountWhy = 'counts' | 'tautology' | 'padding' | 'again';
/** does inscribing f raise the ladder's count? (pages: every volume page; counted: statements already counted, as formulas) */
export function countsAs(f: Formula, counted: readonly Formula[], pages: readonly Formula[] = ALL_VOLUMES.flatMap((v) => v.pages.map((p) => p.formula))): CountWhy {
  const k = inscriptionKey(f);
  if (counted.some((c) => inscriptionKey(c) === k)) return 'again';
  if (isTautology(f)) return 'tautology';
  if ([...pages, ...counted].some((g) => oneStepFrom(f, g))) return 'padding';
  return 'counts';
}

/** the ladder's rungs (feats First Leaves, A Folio, Liber Proprius) */
export const LADDER = [3, 7, 12] as const;
/** the distinct statements counted so far (scrapping never undoes a count) */
export const countedOf = (t: TomeState | undefined): string[] => t?.counted ?? [];

/**
 * Inscribe a workbook leaf (10.1): like inscribe(), plus the ladder (counted, by counting key: the law itself is
 * kept, parseable), the hidden feats' tokens (tried a tautology; a statement whose own proof took 20+ steps).
 */
export function inscribeLeaf(t: TomeState, f: Formula, o: { level: string; day: string; lines: number; dry: boolean; replace?: string }): TomeState {
  let next = t;
  if (activePages(next).length >= TOME_CAP) {
    if (!o.replace) return t;
    next = scrap(next, o.replace);
  }
  const clock = next.clock + 1;
  const page: TomePage = { id: `${clock}:${key(f)}`, law: key(f), level: o.level, day: o.day, lines: o.lines, dry: o.dry, state: 'active', at: clock, cited: [] };
  const counted = (next.counted ?? []).map((k) => parse(k));
  const why = countsAs(f, counted);
  return {
    ...next,
    pages: [...next.pages, page],
    inscribed: next.inscribed.includes(key(f)) ? next.inscribed : [...next.inscribed, key(f)],
    clock,
    ...(why === 'counts' ? { counted: [...(next.counted ?? []), key(f)] } : {}),
    ...(o.lines >= 20 ? { longest: Math.max(next.longest ?? 0, o.lines) } : {}),
  };
}

/** the quill on a step of the workbook (10.1): ready, drafted (a loose leaf) or struck (why: INSCRIBE_REASONS, or a
 * line of INSCRIBE_WHY); null: no quill (a book or tome line keeps an empty gutter) */
export type QuillView = { state: 'ready' | 'drafted' } | { state: 'struck'; why: 'openSeal' | 'whiteStone' | 'hiddenStone' | 'singleFact' | 'alreadyPage' | 'duplicate' | 'onPage' | 'untrusted' };
export function quillOf(lines: Proof, i: number, tome: TomeState | undefined, drafts: readonly string[]): QuillView | null {
  const l = lines[i];
  if (!l) return null;
  if (l.source.kind === 'book' || l.source.kind === 'tome') return null;
  const k = key(l.formula);
  const first = lines.findIndex((m) => m.depth === 0 && key(m.formula) === k);
  if (l.depth === 0 && drafts.includes(k)) return first === i ? { state: 'drafted' } : { state: 'struck', why: 'duplicate' };
  const why = inscribeWhy(lines, i, tome);
  switch (why) {
    case null:
      return { state: 'ready' };
    case 'seal':
      return { state: 'struck', why: 'openSeal' };
    case 'open':
      return { state: 'struck', why: 'whiteStone' };
    case 'pouch':
      return { state: 'struck', why: 'hiddenStone' };
    case 'fact':
      return { state: 'struck', why: 'singleFact' };
    case 'inTome':
      return { state: 'struck', why: 'alreadyPage' };
    case 'onPage':
      return { state: 'struck', why: 'onPage' };
    default:
      return { state: 'struck', why: 'untrusted' };
  }
}
