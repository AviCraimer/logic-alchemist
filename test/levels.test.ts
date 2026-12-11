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
import { equals, show } from '../src/core/formula';
import { type Line, checkProof, structure } from '../src/core/proof';
import { RECIPES, type Binding, type Env, type RecipeId, bind, emptyBinding, fire, freeMetas } from '../src/core/recipes';
import { genericTest, truth } from '../src/core/world';
import { ALL_LEVELS, LEVELS, PLAYABLE_WORLDS, RAW_LEVELS, UNSUPPORTED_LEVELS } from '../src/levels';
import { checkCampaign, formatIssues } from '../src/verify/validity';

const CAMPAIGN = checkCampaign();

const RECIPES_FOR_RULE = (rule: string): RecipeId[] =>
  (Object.keys(RECIPES) as RecipeId[]).filter((id) => RECIPES[id].rule === rule);

describe('curriculum data', () => {
  it('has 73 levels; the Opus 7 Turba sessions are not loadable yet; the game plays the playable worlds', () => {
    expect(RAW_LEVELS).toHaveLength(73);
    expect(UNSUPPORTED_LEVELS.map((u) => u.id)).toEqual(['7.1', '7.2', '7.3', '7.4', '7.6', '7.7', '7.9', '7.11', '7.12']);
    expect(ALL_LEVELS).toHaveLength(73 - UNSUPPORTED_LEVELS.length);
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
        expect(checkProof(L.solution)).toEqual([]);
        const last = L.solution[L.solution.length - 1]!;
        expect(last.depth).toBe(0);
        expect(equals(last.formula, L.goal)).toBe(true);
      });

      it('par counts every line', () => {
        expect(L.solution.length).toBe(L.par);
      });

      it('premises and tests agree with the hidden world', () => {
        for (const f of L.book) expect(truthOf(f), show(f)).toBe(true);
        if (raw.claims.length === 0) for (const f of L.givens) expect(truthOf(f), show(f)).toBe(true);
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
            const f = L.solution[i]!.formula;
            expect(L.knownAtStart.some((k) => equals(k, f)), show(f)).toBe(true);
          }
        });
      });

      it('valid in the campaign: unlocked rules and tests, world table, sources', () => {
        const v = CAMPAIGN.find((c) => c.id === L.id)!;
        expect(formatIssues(v)).toBe('');
      });

      it('every rule line can be made with the recipe cards', () => {
        replayThroughCards(L.solution);
      });
    });
  }
});

function truthOf(f: import('../src/core/formula').Formula): boolean {
  switch (f.kind) {
    case 'atom':
    case 'sign':
      return truth(f);
    case 'bot':
      return false;
    case 'not':
      return !truthOf(f.arg);
    case 'and':
      return truthOf(f.left) && truthOf(f.right);
    case 'or':
      return truthOf(f.left) || truthOf(f.right);
    case 'imp':
      return !truthOf(f.left) || truthOf(f.right);
    case 'iff':
      return truthOf(f.left) === truthOf(f.right);
  }
}

/** Rebuild the model proof line by line, making each rule line by binding a card to the cited rows. */
function replayThroughCards(model: Line[]) {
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
    const made = tryCards(lines, depth, target);
    expect(made, `could not make line ${lines.length + 1}: ${show(target.formula)} by ${src.rule}`).not.toBeNull();
    lines = [...lines, made!];
    depth = made!.depth;
  }
  expect(checkProof(lines)).toEqual([]);
}

function tryCards(lines: Line[], depth: number, target: Line): Line | null {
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
        for (const fr of tries) {
          const r = fire(lines, depth, b, { makeIndex, free: fr });
          if (r.ok && equals(r.line.formula, target.formula) && r.line.depth === target.depth) return r.line;
        }
      }
    }
  }
  void st;
  return null;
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
      expect(t!.length, L.id).toBeLessThan(160);
      expect(t, L.id).not.toMatch(/\bplayer\b|\bthe level\b|par\b/i);
    }
  });
});
