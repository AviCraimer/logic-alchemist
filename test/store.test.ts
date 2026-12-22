// @vitest-environment jsdom
/**
 * Plays levels through the same store actions the UI calls (cards, ingredients,
 * rows, bench moves, seals), checking mismatches, undo, decipher and stars.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { current, recallable, useStore } from '../src/state/store';
import { levelById } from '../src/levels';
import { type Formula, conjunctsOf, eqFor, equals, instanceTerm, lidOf, lidsOpen, rotateLid, show } from '../src/core/formula';
import { placesOf, volatilise } from '../src/core/places';
import { genericTest } from '../src/core/world';
import { stars, starsWhy } from '../src/core/game';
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
    S().closeSealWith('alembic');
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
    S().closeSealWith('alembic');
    S().selectCard('pelican');
    S().clickRow(2);
    expect(S().session!.feedback).toMatchObject({ kind: 'archivist' });
  });

  it('3.6 Deciphered!: recall twice, conjoin, project, decipher the sign (the Library: par 5)', () => {
    const L = levelById('3.6')!;
    expect(L.par).toBe(5);
    S().openLevel('3.6');
    S().addBookPage(L.book[0]!);
    const fire = recallable(L, S().progress.codex).find((f) => equals(f, parseC('cit.fire')))!;
    const yellow = recallable(L, S().progress.codex).find((f) => equals(f, parseC('cit.yellow')))!;
    expect(fire).toBeDefined();
    S().recall(fire, 'element');
    S().recall(yellow, 'colour');
    S().selectCard('conjunction');
    S().pickIngredient(0);
    S().clickRow(1);
    S().clickRow(2);
    S().selectCard('projection');
    S().pickIngredient(0);
    S().clickRow(0);
    S().clickRow(3);
    expect(S().session!.won).toBe(true);
    expect(S().progress.deciphered).toContain('sun1');
    expect(S().progress.levels['3.6']!.stars).toBe(3);
  });

  it('a hint caps the attempt at two stars; the best result per level is kept', () => {
    S().openLevel('1.1');
    S().takeHint();
    expect(S().session!.hintTier).toBe(1);
    S().runTest();
    S().addTestResult(genericTest('cit', 'colour')!, 'colour');
    expect(S().progress.levels['1.1']!.stars).toBe(2);
    // Restart keeps the hint used in this session (a restart does not wash it out)
    S().restart();
    expect(S().session!.hintTier).toBe(1);
    // a replay without a hint earns three, and three stays the best after a worse attempt
    S().openLevel('1.1');
    S().runTest();
    S().addTestResult(genericTest('cit', 'colour')!, 'colour');
    expect(S().progress.levels['1.1']!.stars).toBe(3);
    S().openLevel('1.1');
    S().takeHint();
    S().runTest();
    S().addTestResult(genericTest('cit', 'colour')!, 'colour');
    expect(S().progress.levels['1.1']!.stars).toBe(3);
  });

  it('opening the Hint panel is free: only taking a hint counts', () => {
    S().openLevel('1.1');
    S().setPanel('hint');
    expect(S().session!.hintTier).toBe(0);
    S().setPanel(null);
    S().runTest();
    S().addTestResult(genericTest('cit', 'colour')!, 'colour');
    expect(S().progress.levels['1.1']!.stars).toBe(3);
  });

  it('the star table: par, par + 1, par + 2, with and without a hint', () => {
    // no hint
    expect(stars(true, 2, 3)).toBe(3); // under par
    expect(stars(true, 3, 3)).toBe(3); // at par
    expect(stars(true, 4, 3)).toBe(2); // one over
    expect(stars(true, 5, 3)).toBe(1); // two over
    // with a hint
    expect(stars(true, 2, 3, true)).toBe(2);
    expect(stars(true, 3, 3, true)).toBe(2);
    expect(stars(true, 4, 3, true)).toBe(2); // one over: two, hint or not
    expect(stars(true, 5, 3, true)).toBe(1);
    // unsolved
    expect(stars(false, 1, 3)).toBe(0);
    expect(stars(false, 1, 3, true)).toBe(0);
  });

  it('the win bar says why', () => {
    expect(starsWhy(3, 3, false)).toBe('at par');
    expect(starsWhy(4, 3, false)).toBe('one over par');
    expect(starsWhy(5, 3, false)).toBe('2 over par');
    expect(starsWhy(6, 3, true)).toBe('3 over par'); // over par the hint is not the reason
    expect(starsWhy(4, 3, true)).toBe('one over par');
    expect(starsWhy(2, 3, false)).toBe('under par');
    expect(starsWhy(3, 3, true)).toBe('at par, with a hint');
  });
});

// ---------------------------------------------------------------- every Stage 1 level, played through the store
import { LEVELS } from '../src/levels';
import { RECIPES, type RecipeId } from '../src/core/recipes';
import { type Line, checkProof } from '../src/core/proof';

const CARD_FOR: Record<string, RecipeId> = {
  andI: 'conjunction',
  andE: 'separation',
  impE: 'projection',
  impI: 'alembic',
  R: 'pelican',
  orI: 'dissolution',
  notE: 'annihilation',
  X: 'ashes',
  notI: 'calcination',
  iffE: 'bondCrossL',
  iffI: 'bondForge',
  DNE: 'rectification',
  // 8.2 Three Jars (wet only): Rectification's other way, ¬¬I
  DNI: 'rectification',
};

/** model lines that start the second retort of a Twin Retorts pair (the game writes them with the first) */
function secondRetorts(model: readonly Line[]): Set<number> {
  const out = new Set<number>();
  for (const l of model) if (l.source.kind === 'rule' && l.source.rule === 'orE') out.add(l.source.subproofs[1]![0]);
  return out;
}

function playModelLine(L: (typeof LEVELS)[number], target: Line, i: number) {
  const src = target.source;
  // givens and the scaffolded seal are already on the sheet (5.2: the seal is the model's line 2, its Recall goes above it)
  if (src.kind === 'premise') return;
  // 7.3: the scribe's wet ink is on the sheet already
  if (src.kind === 'claim' && i < L.claims.length) return;
  if (src.kind === 'assume' && L.scaffoldAssume && equals(target.formula, L.scaffoldAssume) && target.depth === 1 && !L.solution.slice(0, i).some((l) => l.source.kind === 'assume')) return;
  const st = current(S().session!);
  // Twin Retorts: the first retort's start opens the pair (from the dumbbell), the second is already there
  // (7.5: one retort serves two ∨E lines; the outermost one opens here)
  const orE = [...L.solution].reverse().find((l) => l.source.kind === 'rule' && l.source.rule === 'orE' && l.source.subproofs[0]![0] === i);
  if (src.kind === 'assume' && orE && orE.source.kind === 'rule') {
    S().selectCard('twinRetorts');
    S().clickRow(orE.source.lines[0]!);
    if (S().session!.reuseOffer) S().answerReuse(false);
    expect(lines()[i]!.source.kind, `${L.id}: retort I starts at step ${i + 1}`).toBe('assume');
    expect(equals(lines()[i]!.formula, target.formula)).toBe(true);
    return;
  }
  // 7.5: a retort II whose retort I is a closed seal already on the sheet: Twin Retorts reuse it
  const reuseOr = L.solution.find((l) => l.source.kind === 'rule' && l.source.rule === 'orE' && l.source.subproofs[1]![0] === i && l.source.subproofs[0]![1] + 1 !== i);
  if (src.kind === 'assume' && reuseOr && reuseOr.source.kind === 'rule' && !(st.pairs ?? []).some((q) => q.starts[1] === i)) {
    S().selectCard('twinRetorts');
    S().clickRow(reuseOr.source.lines[0]!);
    expect(S().session!.reuseOffer, `${L.id}: reuse offered at ${i + 1}`).toBeTruthy();
    S().answerReuse(true);
    expect(equals(lines()[i]!.formula, target.formula), `${L.id}: reused retort, new retort at ${i + 1}`).toBe(true);
    return;
  }
  if (src.kind === 'assume' && secondRetorts(L.solution).has(i)) {
    const p = st.pairs!.findIndex((q) => q.starts[1] === i);
    expect(p, `${L.id}: pair for retort II at ${i + 1}`).toBeGreaterThanOrEqual(0);
    S().setActiveRetort(p, 1);
    return;
  }
  if (src.kind === 'rule' && src.rule === 'orE') {
    const p = st.pairs!.findIndex((q) => q.starts[0] === src.subproofs[0]![0] && q.starts[1] === src.subproofs[1]![0]);
    S().closeRetorts(p);
    expect(equals(lines()[i]!.formula, target.formula), `${L.id}: ∨E at ${i + 1}`).toBe(true);
    return;
  }
  // Opus 9: the Alkahest opens a seal on a white stone; Distillation closes it; Decantation pours onto a chosen stone
  if (src.kind === 'assume' && src.white) {
    S().openAlkahestSeal();
    expect(lines()[current(S().session!).lastAdded!]!.source, `${L.id}: Alkahest at ${i + 1}`).toEqual({ kind: 'assume', white: src.white });
    return;
  }
  if (src.kind === 'rule' && src.rule === 'allI') {
    S().closeSealWith('distillation');
    expect(equals(lines()[current(S().session!).lastAdded!]!.formula, target.formula), `${L.id}: Distillation at ${i + 1}`).toBe(true);
    return;
  }
  if (src.kind === 'rule' && src.rule === 'allE') {
    // Opus 10 (after 10.2): any bottle of a shared lid may pour (the picker's bottle choice)
    const law0 = lines()[src.lines[0]!]!.formula as Extract<Formula, { kind: 'all' }>;
    const vars = lidsOpen('all', L.orderFree) ? lidOf(law0)!.vars : [law0.v];
    const pick = vars.map((v) => [v, rotateLid(law0, v) as Extract<Formula, { kind: 'all' }>] as const).find(([, r]) => instanceTerm(r.body, r.v, target.formula, eqFor(L.orderFree)) !== undefined) ?? [law0.v, law0];
    const law = pick[1];
    const term = instanceTerm(law.body, law.v, target.formula, eqFor(L.orderFree))!;
    S().selectCard('decantation');
    S().pickIngredient(0);
    S().clickRow(src.lines[0]!);
    expect(S().session!.panel, `${L.id}: pour picker at ${i + 1}`).toBe('pour');
    S().chooseTerm(term, pick[0] !== law0.v ? pick[0] : undefined);
    expect(equals(lines()[current(S().session!).lastAdded!]!.formula, target.formula), `${L.id}: Decantation at ${i + 1}`).toBe(true);
    return;
  }
  // Opus 11: Volatilisation (its places chosen when a stone stands in several) and Fixation (from a shared red lid: which bottle)
  if (src.kind === 'rule' && (src.rule === 'exI' || src.rule === 'exE')) {
    const row = src.lines[0]!;
    const from = lines()[row]!.formula;
    S().selectCard(src.rule === 'exI' ? 'volatilisation' : 'fixation');
    S().clickRow(row);
    if (S().session!.panel === 'places') {
      const n = placesOf(from).length;
      const all = Array.from({ length: 2 ** n - 1 }, (_, m) => Array.from({ length: n }, (_, k) => k).filter((k) => (m + 1) & (1 << k)));
      const places = all.find((p) => {
        const f = volatilise(from, new Set(p));
        return !!f && eqFor(L.orderFree)(f, target.formula);
      });
      S().choosePlaces(places!);
    }
    expect(eqFor(L.orderFree)(lines()[current(S().session!).lastAdded!]!.formula, target.formula), `${L.id}: ${src.rule} at ${i + 1}`).toBe(true);
    return;
  }
  switch (src.kind) {
    case 'book':
      S().addBookPage(target.formula);
      return;
    case 'oath':
      S().takeOath(src.mask);
      expect(equals(lines()[current(S().session!).lastAdded!]!.formula, target.formula), `${L.id}: oath at ${i + 1}`).toBe(true);
      return;
    case 'claim':
      S().copyWords(src.mask);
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
    case 'recalls': {
      const facts = conjunctsOf(target.formula);
      for (const f of facts) expect(recallable(L, S().progress.codex).some((g) => equals(g, f)), `recall ${show(f)} in ${L.id}`).toBe(true);
      S().recallMany(facts, [...src.props]);
      return;
    }
    case 'assume':
      // the picker offers the sealed fact among its five options
      S().setPanel('seal');
      expect(S().session!.picker!.options.some((f) => equals(f, target.formula)), `${L.id} seal picker offers ${show(target.formula)}`).toBe(true);
      S().confirmPick(target.formula);
      return;
    case 'rule': {
      const id = CARD_FOR[src.rule]!;
      expect(L.cards, `${L.id} offers ${id}`).toContain(id);
      if (id === 'alembic' || id === 'calcination') {
        S().closeSealWith(id);
        expect(equals(lines()[current(S().session!).lastAdded!]!.formula, target.formula), `${L.id}: ${id} at ${i + 1}`).toBe(true);
        return;
      }
      // Rectification runs the way the model step goes (8.2, wet only, leaves it on ⊣, ¬¬I, as the switch shows)
      if (id === 'rectification') S().setCardDirOnly('rectification', src.rule === 'DNI' ? 'back' : 'fwd');
      const n = lines().length;
      const orders = src.lines.length === 2 ? [src.lines, [src.lines[1]!, src.lines[0]!]] : [src.lines];
      // order-free levels: Separation offers every fact of the flask
      const nMake = id === 'separation' && L.orderFree ? conjunctsOf(lines()[src.lines[0]!]!.formula).length : RECIPES[id].make.length;
      for (const ord of orders) {
        for (let mk = 0; mk < nMake; mk++) {
          S().selectCard(id);
          ord.forEach((row, k) => {
            S().pickIngredient(k);
            S().clickRow(row);
          });
          if (nMake > 1) S().chooseMake(mk);
          if (id === 'dissolution') {
            // the free bulb comes from the picker: the other side of the line's dumbbell
            const have = lines()[src.lines[0]!]!.formula;
            const f = target.formula as { left: Formula; right: Formula };
            const other = mk === 0 ? f.right : f.left;
            if (!equals(mk === 0 ? f.left : f.right, have)) {
              S().setPanel(null);
              continue;
            }
            expect(S().session!.picker!.options.some((g) => equals(g, other)), `${L.id} picker offers ${show(other)}`).toBe(true);
            S().confirmPick(other);
          }
          if (id === 'ashes') {
            // Multiplication: what comes out is chosen in the picker
            expect(S().session!.picker?.use, `${L.id} multiply picker`).toBe('multiply');
            expect(S().session!.picker!.options.some((g) => equals(g, target.formula)), `${L.id} picker offers ${show(target.formula)}`).toBe(true);
            S().confirmPick(target.formula);
          }
          const ls = lines();
          if (ls.length === n + 1 && equals(ls[current(S().session!).lastAdded!]!.formula, target.formula)) return;
          if (ls.length === n + 1) S().undo();
        }
      }
      throw new Error(`could not play step ${i + 1} of ${L.id}`);
    }
  }
}

describe('every playable level can be won through the UI actions, at par with 3 stars', () => {
  it('plays every playable Opus in order (and B.1)', () => {
    for (const L of LEVELS) {
      S().openLevel(L.id);
      // a workbook (10.1) has no goal: it is "won" by closing it
      if (L.workbook) {
        S().closeWorkbook({ inscribe: [], scrap: [] });
        expect(S().progress.levels[L.id], `${L.id} closed`).toBeTruthy();
        continue;
      }
      L.solution.forEach((t, i) => playModelLine(L, t, i));
      expect(S().session!.won, `${L.id} won`).toBe(true);
      expect(S().progress.levels[L.id]!.stars, `${L.id} stars`).toBe(3);
    }
    expect(S().progress.deciphered).toEqual(expect.arrayContaining(['sun1', 'moon0', 'star2', 'moon1', 'sun4', 'sulphur0', 'moon2']));
    // Opus 8 reads the last five signs: the Notebook is full
    expect(S().progress.deciphered).toEqual(expect.arrayContaining(['salt1', 'sulphur1', 'moon3', 'star4', 'mercury1']));
    expect(S().progress.deciphered.length).toBe(16);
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
    S().closeSealWith('alembic');
    expect(S().session!.won).toBe(false);
    expect(S().session!.feedback).toMatchObject({ kind: 'mismatch', why: { kind: 'sealTooShort' } });
    // the lesson: Pelican brings it inside, then the seal closes (par 4)
    S().selectCard('pelican');
    S().clickRow(0);
    S().closeSealWith('alembic');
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
