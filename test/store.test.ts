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
