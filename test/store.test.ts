// @vitest-environment jsdom
/**
 * Plays levels through the same store actions the UI calls (cards, ingredients,
 * rows, bench moves, seals), checking mismatches, undo, decipher and stars.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { current, recallable, useStore } from '../src/state/store';
import { levelById } from '../src/levels';
import { equals } from '../src/core/formula';
import { genericTest } from '../src/core/world';
import { parseC } from '../src/levels';

const S = () => useStore.getState();
const lines = () => current(S().session!).lines;

beforeEach(() => {
  S().resetProgress();
});

describe('playing through the store', () => {
  it('1.2 Two Stones: tests, Conjunction, three stars', () => {
    S().openLevel('1.2');
    for (const m of ['sap', 'rub'] as const) {
      expect(S().runTest()).toBe(true);
      S().addTestResult(genericTest(m, 'colour')!, 'colour');
    }
    S().selectCard('conjunction');
    S().pickIngredient(0);
    S().clickRow(0);
    S().clickRow(1);
    expect(S().session!.won).toBe(true);
    expect(S().progress.levels['1.2']).toEqual({ stars: 3, bestLines: 3 });
    expect(S().progress.codex).toContain('colour(sap, blue)');
  });

  it('1.3 Separation: wrong glass, then choose a side', () => {
    S().openLevel('1.3');
    S().selectCard('projection'); // not in this level's box, but the engine still refuses: a flask is not an alembic
    S().pickIngredient(0);
    S().clickRow(0);
    expect(S().session!.feedback).toMatchObject({ kind: 'mismatch', why: { kind: 'wrongGlass' } });
    S().selectCard('separation');
    S().clickRow(0);
    expect(S().session!.won).toBe(false);
    S().chooseMake(0);
    expect(S().session!.won).toBe(true);
  });

  it('3.3 Outside In: book, seal, close, undo', () => {
    const L = levelById('3.3')!;
    S().openLevel('3.3');
    S().addBookPage(L.book[0]!);
    S().openSealWith(parseC('gol.lustrous & gol.fire'));
    S().selectCard('separation');
    S().clickRow(1);
    S().chooseMake(1);
    S().selectCard('projection');
    S().pickIngredient(0);
    S().clickRow(0);
    S().clickRow(2);
    S().closeSealWith('hermeticSeal');
    expect(S().session!.won).toBe(true);
    expect(lines()).toHaveLength(L.par);
    S().undo();
    expect(S().session!.won).toBe(false);
    expect(current(S().session!).depth).toBe(1);
  });

  it('a line inside a closed seal is out of reach (scope)', () => {
    S().openLevel('3.3');
    const L = levelById('3.3')!;
    S().addBookPage(L.book[0]!);
    S().openSealWith(parseC('gol.lustrous & gol.fire'));
    S().selectCard('separation');
    S().clickRow(1);
    S().chooseMake(1);
    S().selectCard('pelican');
    S().clickRow(2); // repeat inside: fine
    S().closeSealWith('hermeticSeal');
    S().selectCard('pelican');
    S().clickRow(2);
    expect(S().session!.feedback).toMatchObject({ kind: 'archivist' });
  });

  it('3.6 Deciphered!: recall, project, decipher the sign', () => {
    const L = levelById('3.6')!;
    S().openLevel('3.6');
    S().addBookPage(L.book[0]!);
    const fire = recallable(L, S().progress.codex).find((f) => equals(f, parseC('cit.fire')))!;
    expect(fire).toBeDefined();
    S().recall(fire, 'element');
    S().selectCard('projection');
    S().pickIngredient(0);
    S().clickRow(0);
    S().clickRow(1);
    expect(S().session!.won).toBe(true);
    expect(S().progress.deciphered).toContain('sun1');
    expect(S().progress.levels['3.6']!.stars).toBe(3);
  });

  it('hints cost the third star', () => {
    S().openLevel('1.1');
    S().takeHint();
    S().runTest();
    S().addTestResult(genericTest('cit', 'colour')!, 'colour');
    expect(S().progress.levels['1.1']!.stars).toBe(2);
  });
});

// ---------------------------------------------------------------- every Stage 1 level, played through the store
import { LEVELS } from '../src/levels';
import { RECIPES, type RecipeId } from '../src/core/recipes';
import { type Line, checkProof } from '../src/core/proof';

const CARD_FOR: Record<string, RecipeId> = { andI: 'conjunction', andE: 'separation', impE: 'projection', impI: 'hermeticSeal', R: 'pelican' };

function playModelLine(L: (typeof LEVELS)[number], target: Line, i: number) {
  const src = target.source;
  if (i < current(S().session!).locked) return; // givens and scaffold are already on the sheet
  switch (src.kind) {
    case 'premise':
      return;
    case 'book':
      S().addBookPage(target.formula);
      return;
    case 'test':
      expect(S().runTest()).toBe(true);
      S().addTestResult(target.formula, src.prop);
      return;
    case 'recall': {
      const ok = recallable(L, S().progress.codex).some((f) => equals(f, target.formula));
      expect(ok, `recall in ${L.id}`).toBe(true);
      S().recall(target.formula, src.prop);
      return;
    }
    case 'assume':
      S().openSealWith(target.formula);
      return;
    case 'rule': {
      const id = CARD_FOR[src.rule]!;
      expect(L.cards, `${L.id} offers ${id}`).toContain(id);
      if (id === 'hermeticSeal') {
        S().closeSealWith('hermeticSeal');
        return;
      }
      const n = lines().length;
      const orders = src.lines.length === 2 ? [src.lines, [src.lines[1]!, src.lines[0]!]] : [src.lines];
      for (const ord of orders) {
        for (const mk of RECIPES[id].make.length > 1 ? [0, 1] : [0]) {
          S().selectCard(id);
          ord.forEach((row, k) => {
            S().pickIngredient(k);
            S().clickRow(row);
          });
          if (RECIPES[id].make.length > 1) S().chooseMake(mk);
          const ls = lines();
          if (ls.length === n + 1 && equals(ls[n]!.formula, target.formula)) return;
          if (ls.length === n + 1) S().undo();
        }
      }
      throw new Error(`could not play line ${i + 1} of ${L.id}`);
    }
  }
}

describe('every Stage 1 level can be won through the UI actions, at par with 3 stars', () => {
  it('plays Worlds 1–3 in order', () => {
    for (const L of LEVELS) {
      S().openLevel(L.id);
      L.solution.forEach((t, i) => playModelLine(L, t, i));
      expect(S().session!.won, `${L.id} won`).toBe(true);
      expect(S().progress.levels[L.id]!.stars, `${L.id} stars`).toBe(3);
    }
    expect(S().progress.deciphered).toEqual(expect.arrayContaining(['sun1', 'moon0']));
  });
});

// ---------------------------------------------------------------- bench facts go to the outermost sheet
describe('Test, Recall and book lines made inside a seal land above the outermost open seal', () => {
  it('3.7 Pelican: recalling inside the seal no longer closes it in 3 lines (the play-test exploit)', () => {
    S().openLevel('3.7');
    S().openSealWith(parseC('pyr.lustrous'));
    const L = levelById('3.7')!;
    const fact = recallable(L, S().progress.codex).find((f) => equals(f, parseC('cit.sun')))!;
    S().recall(fact, 'ruling');
    // the recalled fact went to line 1, outside the seal; the seal still has only its assumption
    expect(lines().map((l) => l.depth)).toEqual([0, 1]);
    expect(equals(lines()[0]!.formula, parseC('cit.sun'))).toBe(true);
    S().closeSealWith('hermeticSeal');
    expect(S().session!.won).toBe(false);
    expect(S().session!.feedback).toMatchObject({ kind: 'mismatch', why: { kind: 'sealTooShort' } });
    // the lesson: Pelican brings it inside, then the seal closes (par 4)
    S().selectCard('pelican');
    S().clickRow(0);
    S().closeSealWith('hermeticSeal');
    expect(S().session!.won).toBe(true);
    expect(lines()).toHaveLength(4);
    expect(checkProof(lines())).toEqual([]);
  });

  it('a book page added inside a seal is inserted above it and every citation is renumbered', () => {
    const L = levelById('3.3')!;
    S().openLevel('3.3');
    S().openSealWith(parseC('gol.lustrous & gol.fire'));
    S().selectCard('separation');
    S().clickRow(0);
    S().chooseMake(1); // line 2: gol.fire, cites line 1 (the assumption)
    S().addBookPage(L.book[0]!);
    expect(lines().map((l) => l.depth)).toEqual([0, 1, 1]);
    expect(lines()[2]!.source).toMatchObject({ kind: 'rule', lines: [1] });
    expect(checkProof(lines())).toEqual([]);
    expect(current(S().session!).lastAdded).toBe(0);
  });
});
