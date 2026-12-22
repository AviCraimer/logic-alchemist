/**
 * The curriculum's level data, checked in CI:
 *  - every model solution passes the core checker and ends with the goal at the top level,
 *  - par equals the model's line count,
 *  - premises, book pages and tests agree with the hidden world,
 *  - Recall only uses facts the campaign knows by then,
 *  - every rule line can be reproduced through the recipe-card binding engine
 *    (so every Stage 1 level is solvable by clicking cards and rows).
 */
import { describe, expect, it } from 'vitest';
import { eqFor, equals, show, termsOf } from '../src/core/formula';
import { type Line, checkProof, dryLineCount, structure } from '../src/core/proof';
import { RECIPES, type Binding, type Env, type RecipeId, bind, emptyBinding, fire, freeMetas } from '../src/core/recipes';
import { placesOf } from '../src/core/places';
import { genericTest, truthOf as worldTruthOf } from '../src/core/world';
import { ALL_LEVELS, LEVELS, PLAYABLE_WORLDS, RAW_LEVELS, UNSUPPORTED_LEVELS } from '../src/levels';
import { checkCampaign, formatIssues } from '../src/verify/validity';

const CAMPAIGN = checkCampaign();

const RECIPES_FOR_RULE = (rule: string): RecipeId[] =>
  (Object.keys(RECIPES) as RecipeId[]).filter((id) => RECIPES[id].rule === rule);

describe('curriculum data', () => {
  it('has 104 levels (Opus 11 included, not playable yet), all loadable (the Opus 7 Turba sessions too); the game plays the playable worlds', () => {
    expect(RAW_LEVELS).toHaveLength(104);
    expect(UNSUPPORTED_LEVELS).toEqual([]);
    expect(ALL_LEVELS).toHaveLength(RAW_LEVELS.length);
    expect(UNSUPPORTED_LEVELS.every((u) => !PLAYABLE_WORLDS.has(Number(u.id.split('.')[0])))).toBe(true);
    expect(LEVELS.map((l) => l.id)).toEqual(RAW_LEVELS.filter((l) => PLAYABLE_WORLDS.has(l.world)).map((l) => l.id));
    expect(LEVELS.filter((l) => l.world === 4).map((l) => `${l.id} ${l.title}`)).toEqual([
      '4.1 Dissolution',
      '4.2 The Jeweller\'s File',
      '4.3 Twin Retorts',
      '4.4 Common Ground',
      '4.5 Constructive Dilemma',
      '4.6 Solve et Coagula',
      '4.7 The Gathered Flask',
      '4.8 Distribution',
      '4.9 The Nested Dumbbell',
    ]);
  });

  for (const L of ALL_LEVELS) {
    describe(`level ${L.id} ${L.title}`, () => {
      const raw = RAW_LEVELS.find((r) => r.id === L.id)!;

      it('model solution checks and proves the goal', () => {
        // (a workbook, 10.1, has no goal and no model proof: checked by verify/validity's workbook branch)
        if (L.workbook) return void expect(L.solution).toEqual([]);
        expect(checkProof(L.solution, { orderFree: L.orderFree })).toEqual([]);
        const last = L.solution[L.solution.length - 1]!;
        expect(last.depth).toBe(0);
        expect(equals(last.formula, L.goal)).toBe(true);
      });

      it('par counts every dry line (wet ink is blotted)', () => {
        expect(dryLineCount(L.solution)).toBe(L.par);
      });

      it('premises and tests agree with the hidden world', () => {
        for (const f of L.book) expect(truthOf(f), show(f)).toBe(true);
        for (const f of L.givens) expect(truthOf(f), show(f)).toBe(true);
        raw.proof.forEach((r, i) => {
          if (r.rule === 'TEST') {
            const f = L.solution[i]!.formula;
            const fam = f.kind === 'atom' ? f.pred : '';
            const got = genericTest(f.kind === 'atom' ? (f.args[0] as never) : ('cit' as never), fam as never);
            expect(got && equals(got, f)).toBe(true);
            expect(L.tests).toContain(fam);
          }
        });
      });

      it('Recall uses only known facts', () => {
        raw.proof.forEach((r, i) => {
          if (r.rule === 'RECALL') {
            const f = (L.sample ?? L.solution)[i]!.formula;
            expect(L.knownAtStart.some((k) => equals(k, f)), show(f)).toBe(true);
          }
        });
      });

      it('valid in the campaign: unlocked rules and tests, world table, sources', () => {
        const v = CAMPAIGN.find((c) => c.id === L.id)!;
        expect(formatIssues(v)).toBe('');
      });

      it('every rule line can be made with the recipe cards', () => {
        replayThroughCards(L.solution, L.orderFree);
      });
    });
  }
});

const truthOf = (f: import('../src/core/formula').Formula): boolean => worldTruthOf(f);

/** Rebuild the model proof line by line, making each rule line by binding a card to the cited rows. */
function replayThroughCards(model: Line[], orderFree: import('../src/core/formula').Sameness = false) {
  let lines: Line[] = [];
  let depth = 0;
  for (const target of model) {
    const src = target.source;
    if (src.kind !== 'rule') {
      // moves and assumptions: placed directly (the UI does the same)
      if (src.kind !== 'assume' && target.depth < depth) depth = target.depth; // plain close (∨E / ↔I pairs)
      if (src.kind === 'assume' && target.depth <= depth) depth = target.depth - 1;
      lines = [...lines, target];
      depth = target.depth;
      continue;
    }
    // a sibling seal pair (∨E, ↔I) may need the innermost seal ended first: the engine handles open or closed seals
    const made = tryCards(lines, depth, target, orderFree);
    expect(made, `could not make step ${lines.length + 1}: ${show(target.formula)} by ${src.rule}`).not.toBeNull();
    lines = [...lines, made!];
    depth = made!.depth;
  }
  expect(checkProof(lines, { orderFree })).toEqual([]);
}

function tryCards(lines: Line[], depth: number, target: Line, orderFree: import('../src/core/formula').Sameness = false): Line | null {
  const src = target.source;
  if (src.kind !== 'rule') return null;
  const st = structure(lines);
  for (const id of RECIPES_FOR_RULE(src.rule)) {
    const recipe = RECIPES[id];
    // the rows the player would click, in card order: line ingredients take cited lines, seals take cited seal starts
    const lineRows = [...src.lines];
    const sealRows = src.subproofs.map(([a]) => a);
    // ¬E / →E / ↔E cite lines in either order: try both
    const orders = lineRows.length === 2 ? [lineRows, [lineRows[1]!, lineRows[0]!]] : [lineRows];
    for (const ord of orders) {
      let b: Binding = emptyBinding(id);
      let li = 0;
      let si = 0;
      let ok = true;
      recipe.have.forEach((ing, i) => {
        if (!ok) return;
        const row = ing.kind === 'line' ? ord[li++] : sealRows[si++];
        if (row === undefined) {
          ok = false;
          return;
        }
        const r = bind(lines, depth, b, i, row);
        if (r.ok) b = r.binding;
        else ok = false;
      });
      if (!ok) continue;
      for (let makeIndex = 0; makeIndex < recipe.make.length; makeIndex++) {
        const free: Env = {};
        const fm = freeMetas(recipe, makeIndex);
        // free shapes: the player picks the part of the target that the card leaves open
        const candidates = fm.length ? freeCandidates(target) : [];
        const tries: Env[] = fm.length ? candidates.map((c) => Object.fromEntries(fm.map((m) => [m, c])) as Env) : [free];
        // Decantation: the player picks the stone the bottle is poured onto (any term of the target)
        const make = recipe.make[makeIndex]!.kind;
        const terms: (string | undefined)[] = make === 'pour' ? [...termsOf(target.formula)] : [undefined];
        // Opus 10 (orderless binding): any bottle of a shared lid may pour (Opus 11: or be fixed, on a red one)
        const lids = (make === 'pour' && (orderFree === 'bind' || orderFree === 'bind2')) || (make === 'fix' && orderFree === 'bind2');
        const bottles: (string | undefined)[] = lids ? [undefined, 'x', 'y', 'z', 'w', 'v'] : [undefined];
        // Opus 11, Volatilisation: the player picks a stone, then any of its places (at least one)
        const from = b.bound[0];
        const melts = make === 'vol' && from?.kind === 'line' ? subsets(placesOf(lines[from.index]!.formula)) : [undefined];
        const same = eqFor(orderFree);
        for (const fr of tries) for (const term of terms) for (const bottle of bottles) for (const places of melts) {
          const r = fire(lines, depth, b, { makeIndex, free: fr, term, ...(bottle ? { bottle } : {}), ...(places ? { places } : {}) }, { orderFree });
          // (a melted bottle goes on the outside of its lid: the same step under the level's own sameness)
          if (r.ok && (make === 'vol' ? same : equals)(r.line.formula, target.formula) && r.line.depth === target.depth) return r.line;
        }
      }
    }
  }
  void st;
  return null;
}

/** every non-empty choice of places held by one stone */
function subsets(places: string[]): number[][] {
  return Array.from({ length: (1 << places.length) - 1 }, (_, m) => places.flatMap((_, i) => ((m + 1) & (1 << i) ? [i] : []))).filter((is) => new Set(is.map((i) => places[i])).size === 1);
}

function freeCandidates(t: Line) {
  const f = t.formula;
  const out = [f];
  if (f.kind === 'or') out.push(f.left, f.right);
  return out;
}

import { INTROS } from '../src/levels/intros';
describe('player-facing intros', () => {
  it('every Stage 1 level has one, short and with no designer notes', () => {
    for (const L of LEVELS) {
      const t = INTROS[L.id];
      expect(t, L.id).toBeTruthy();
      // (8.2 Three Jars: the lead's own words, 165 characters; 11.11's line in the curriculum has 160)
      expect(t!.length, L.id).toBeLessThan(L.id === '8.2' ? 170 : 161);
      expect(t, L.id).not.toMatch(/\bplayer\b|\bthe level\b|par\b/i);
    }
  });
});
