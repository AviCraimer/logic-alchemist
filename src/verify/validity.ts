/**
 * Curriculum validity: replays the whole campaign in order and checks every
 * level's model proof, the way the game would see it.
 *
 *  1. logic: every line checks under forall x (core checker), the last line is
 *     the goal at the outermost scope, par = number of lines;
 *  2. unlocks: every rule line uses a recipe card available at that level, every
 *     assumption is opened with a seal card available at that level, tests use
 *     instruments offered by the level and unlocked by then, value tests and
 *     bundles only after their unlock, tests within the supply;
 *  3. world: given and book premises are true in the hidden world, Turba claims
 *     are false, test results are true, every top-level line that does not
 *     depend on a claim is true, and the goal is true;
 *  4. sources: Recall and Bundle only use facts the campaign knows by then;
 *     given/claim lines are exactly the level's, placed first; book lines are
 *     pages of the level's book, outside every seal.
 *
 * Pure: no Node APIs. Used by the CI tests and by scripts/verify-curriculum.ts.
 */
import { type Formula, conjunctsOf, eqFor, equals, show, subst } from '../core/formula';
import { hiddensOf, pouchBook } from '../core/pouches';
import { premisePages } from '../levels/volumes';
import { type Proof, checkProof, dryLineCount, proves, structure } from '../core/proof';
import { type RecipeId, cardRules as rulesOfCard } from '../core/recipes';
import { DOMAIN, type Family, VALUE_FAMILY, factParts, truthOf as worldTruthOf } from '../core/world';
import { ALL_LEVELS, type LevelDef, RAW_LEVELS, type RawLevel, isBindToken, isRedBindToken, parseC } from '../levels';

export type Category = 'logic' | 'unlocks' | 'world' | 'sources' | 'par';

export interface Issue {
  category: Category;
  line?: number; // 1-based
  message: string;
}

export interface LevelValidity {
  id: string;
  title: string;
  par: number;
  lines: number;
  issues: Issue[];
}

const SEAL_CARDS: RecipeId[] = ['alembic', 'twinRetorts', 'calcination', 'philosophersStone'];

/** truth in the world (now with laws over every stone): world.ts */
export const truthOf = (f: Formula): boolean => worldTruthOf(f);

/**
 * Opus 11 (E7): a step about a pouch has no truth of its own, so each pouch found on the outer proof is given a real stone its ∃
 * step is true of (one must exist: that step is true). Every outer step about it must then hold of that stone, as engine.py
 * checks. A pouch found inside a seal rests on an assumption: it gets no stone, and it never reaches the outer proof.
 */
export function pouchStones(proof: Proof, orderFree: LevelDef['orderFree']): Map<string, string> {
  const st = structure(proof);
  const book = pouchBook(proof, st.enclosing, orderFree);
  const out = new Map<string, string>();
  for (const [h, { step, at }] of book.home) {
    if (st.enclosing[step]!.length) continue;
    const f = withStones(proof[at]!.formula, out);
    const stone = DOMAIN.find((m) => {
      const g = subst(f, h, m);
      return hiddensOf(g).length === 0 && truthOf(g);
    });
    if (stone) out.set(h, stone);
  }
  return out;
}
const withStones = (f: Formula, stones: ReadonlyMap<string, string>): Formula => [...stones].reduce((g, [h, m]) => subst(g, h, m), f);

/** The campaign's unlock state before a level (tests, value tools, bundle). */
export interface Unlocks {
  tests: Set<string>;
  value: boolean;
  bundle: boolean;
}

/** Unlock state at the start of every level, in campaign order. */
export function unlocksByLevel(): Map<string, Unlocks> {
  const u: Unlocks = { tests: new Set(), value: false, bundle: false };
  const apply = (k: string) => {
    if (k === 'value') u.value = true;
    else if (k === 'bundle') u.bundle = true;
    else if (!isBindToken(k) && !isRedBindToken(k) && k !== 'orderfree') u.tests.add(k);
  };
  const out = new Map<string, Unlocks>();
  for (const L of RAW_LEVELS) {
    L.unlockBefore.forEach(apply);
    out.set(L.id, { tests: new Set(u.tests), value: u.value, bundle: u.bundle });
    L.unlockAfter.forEach(apply);
  }
  return out;
}

/** the facts of a recalled flask (through any grouping) */
const bundleParts = (f: Formula): Formula[] => conjunctsOf(f);

const materialOf = (f: Formula) => factParts(f.kind === 'not' ? f.arg : f)?.material;

export function checkLevel(L: LevelDef, raw: RawLevel, unlocks: Unlocks): LevelValidity {
  const issues: Issue[] = [];
  const add = (category: Category, message: string, line?: number) => issues.push({ category, message, line });
  const proof = L.solution;
  const cardRules = new Set(L.cards.flatMap(rulesOfCard));

  // Opus 10.1 Tome Tinkering: no goal, no par, no model proof. Its sources must be true, and a workbook has no
  // instruments and no givens (PREDICATE-PROPOSAL §9.10: everything provable there is trusted, so inscribable)
  if (L.workbook) {
    if (proof.length) add('logic', 'A workbook has no model proof.');
    if (L.givens.length) add('sources', 'A workbook has no givens.');
    if (L.tests.length || L.supply) add('unlocks', 'A workbook has no instruments.');
    if (!L.allVolumes) add('sources', 'A workbook offers every found volume (volumes: allFound).');
    for (const b of premisePages(L)) if (!truthOf(b)) add('world', `Book page is false in the world: ${show(b)}`);
    return { id: L.id, title: L.title, par: L.par, lines: 0, issues };
  }

  // 1. logic (order-free ∧ from 4.7, as the game plays it)
  for (const d of checkProof(proof, { orderFree: L.orderFree, stones: L.materials })) add('logic', d.message, d.line + 1);
  const last = proof[proof.length - 1];
  if (!last || last.depth !== 0 || !eqFor(L.orderFree)(last.formula, L.goal)) add('logic', 'The last line is not the goal at the outermost scope.');
  // par counts dry lines only (Opus 7: wet ink is blotted at the end; provisional, lead to confirm)
  const dry = dryLineCount(proof);
  if (dry !== L.par) add('par', `Par ${L.par} but the model proof has ${dry} dry lines.`);
  if (proves(proof, L.goal, { orderFree: L.orderFree }) === false && last && last.depth === 0 && eqFor(L.orderFree)(last.formula, L.goal))
    add('logic', 'The goal is reached only in wet ink.');

  // fixed lines first: wet ink pre-placed by the scribe (7.3), then the givens, exactly once each
  const fixed: { f: Formula; kind: 'claim' | 'premise' }[] = [...L.claims.map((c) => ({ f: c.formula, kind: 'claim' as const })), ...L.givens.map((f) => ({ f, kind: 'premise' as const }))];
  fixed.forEach((g, i) => {
    const ln = proof[i];
    if (!ln || ln.source.kind !== g.kind || !equals(ln.formula, g.f)) add('sources', `Given/claim ${show(g.f)} is not line ${i + 1}.`, i + 1);
  });

  // 3. world: premises (a wet-ink claim may be true or false: it is only words)
  for (const g of L.givens) if (!truthOf(g)) add('world', `Given premise is false in the world: ${show(g)}`);
  for (const o of raw.oath ?? []) if (!truthOf(parseC(o))) add('world', `Testimony is false in the world: ${o}`);
  for (const b of premisePages(L)) if (!truthOf(b)) add('world', `Book page is false in the world: ${show(b)}`);
  if (!truthOf(L.goal) && !(L.goal.kind === 'bot' && raw.claims.length > 0)) add('world', `Goal is false in the world: ${show(L.goal)}`);

  // Keep testing: results recorded in the codex without a line; they cost supply
  const knowsNow = (f: Formula) => L.knownAtStart.some((k) => equals(k, f)) || L.keep.some((k) => equals(k, f));
  let tests = 0;
  for (const k of L.keep) {
    tests++;
    const a = k.kind === 'not' ? k.arg : k;
    const p = factParts(a);
    if (!p || !unlocks.tests.has(p.family) || !L.tests.includes(p.family as Family)) add('unlocks', `Keep testing ${show(k)} needs an instrument on this bench.`);
    if (k.kind === 'not' && !unlocks.value) add('unlocks', 'Keep testing a "no" needs value tests.');
    if (!truthOf(k)) add('world', `Keep-testing result is false in the world: ${show(k)}`);
  }

  // per line
  const tainted = new Set<number>();
  const stones = pouchStones(proof, L.orderFree);
  raw.proof.forEach((r, i) => {
    const ln = proof[i]!;
    const f = ln.formula;
    const n = i + 1;
    // wet ink (engine.py): a claim; a line citing a wet line directly, or a seal whose last line is wet
    if (r.rule === 'CLAIM') tainted.add(i);
    for (const c of r.cites) if (tainted.has(Array.isArray(c) ? c[1] - 1 : c - 1)) tainted.add(i);
    switch (r.rule) {
      case 'GIVEN':
        if (ln.depth !== 0) add('sources', 'Premise inside a seal.', n);
        break;
      case 'CLAIM':
        if (!L.speech.some((sp) => sp.claim && equals(sp.claim, f))) add('sources', `Wet ink that no mask said: ${show(f)}`, n);
        break;
      case 'OATH':
        if (ln.depth !== 0) add('sources', 'A testimony inside a seal.', n);
        if (!(raw.oath ?? []).some((o) => equals(parseC(o), f))) add('sources', `Not a testimony of this session: ${show(f)}`, n);
        break;
      case 'BOOK':
        if (!premisePages(L).some((b) => equals(b, f))) add('sources', `Not a page of this Opus's volume: ${show(f)}`, n);
        if (ln.depth !== 0) add('sources', 'Book page inside a seal (book pages are top level only).', n);
        break;
      case 'TEST':
      case 'VTEST': {
        tests++;
        const a = f.kind === 'not' ? f.arg : f;
        const p = factParts(a);
        if (!p) {
          add('unlocks', `Only facts about materials can be tested (honesty never): ${show(f)}`, n);
          break;
        }
        if (r.rule === 'TEST' && f.kind !== 'atom') add('unlocks', 'A generic test only gives positive facts.', n);
        if (r.rule === 'VTEST' && !unlocks.value) add('unlocks', 'Value tests are not unlocked yet.', n);
        if (!unlocks.tests.has(p.family)) add('unlocks', `The ${p.family} test is not unlocked yet.`, n);
        if (!L.tests.includes(p.family as Family)) add('unlocks', `The ${p.family} instrument is not on this level's bench.`, n);
        if (!truthOf(f)) add('world', `Test result is false in the world: ${show(f)}`, n);
        break;
      }
      case 'RECALL':
        if (!knowsNow(f)) add('sources', `Recall of a fact not known yet: ${show(f)}`, n);
        break;
      case 'BUNDLE': {
        if (!unlocks.bundle) add('unlocks', 'Bundle is not unlocked yet.', n);
        const parts = bundleParts(f);
        if (parts.length < 2) add('sources', 'A bundle needs at least two facts.', n);
        // (a scratch is about two stones: it is recalled alone)
        if (new Set(parts.map(materialOf)).size !== 1 || !materialOf(parts[0]!)) add('sources', 'A bundle must be about one material.', n);
        for (const p of parts) if (!knowsNow(p)) add('sources', `Bundle part not known yet: ${show(p)}`, n);
        break;
      }
      case 'AS':
        if (!SEAL_CARDS.some((c) => L.cards.includes(c))) add('unlocks', 'No seal card is available to open a seal.', n);
        break;
      default:
        if (ln.source.kind === 'rule' && !cardRules.has(ln.source.rule)) add('unlocks', `Rule ${r.rule} has no recipe card at this level.`, n);
    }
    // world: untainted top-level lines must be true
    const real = withStones(f, stones);
    if (ln.depth === 0 && !tainted.has(i) && f.kind !== 'bot' && (hiddensOf(real).length > 0 || !truthOf(real))) add('world', `Top-level line is false in the world: ${show(f)}`, n);
  });
  if (tests > L.supply) add('unlocks', `Uses ${tests} tests, supply is ${L.supply}.`);
  void VALUE_FAMILY;
  return { id: L.id, title: L.title, par: L.par, lines: dryLineCount(proof), issues };
}

/** Check every level in campaign order. */
export function checkCampaign(): LevelValidity[] {
  const unlocks = unlocksByLevel();
  return ALL_LEVELS.map((L) => checkLevel(L, RAW_LEVELS.find((r) => r.id === L.id)!, unlocks.get(L.id)!));
}

export const formatIssues = (v: LevelValidity) =>
  v.issues.map((i) => `${v.id} [${i.category}]${i.line ? ` line ${i.line}` : ''}: ${i.message}`).join('\n');
