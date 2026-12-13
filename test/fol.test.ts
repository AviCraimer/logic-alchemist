/**
 * Opus 9 core (predicate logic, ∀): terms, bottles, White Stones, α-sameness, truth over every stone (Star-iron too),
 * Decantation (∀E) and Distillation (∀I) in the checker and on the cards, and the classic mistakes.
 */
import { describe, expect, it } from 'vitest';
import { type Formula, all, atom, canonical, equals, imp, instanceTerm, key, orderFreeKey, show, subst, termsOf, whiteLine } from '../src/core/formula';
import { parse } from '../src/core/parse';
import { type Line, checkProof, dryLineCount, proves } from '../src/core/proof';
import { type Binding, RECIPES, autoSealBind, bind, emptyBinding, fire } from '../src/core/recipes';
import { DOMAIN, readFormula, termName, truthOf } from '../src/core/world';
import { ALL_LEVELS, PLAYABLE_WORLDS, RAW_LEVELS, parseC, rowToLine } from '../src/levels';

type Row = [number, string, string, (number | [number, number])[]?];
const P = (rows: Row[]): Line[] => rows.map(([d, f, rule, cites]) => rowToLine({ d, f, rule, cites: cites ?? [] }));
const errs = (rows: Row[]) => checkProof(P(rows));
const errAt = (rows: Row[]) => errs(rows).map((e) => e.line);

describe('formulas: bottles, jars and White Stones', () => {
  it('parses the curriculum syntax and the game syntax alike', () => {
    const a = parseC('A x (x.fire > x.hot)');
    expect(a).toEqual(all('x', imp(atom('element', 'x', 'fire'), atom('quality', 'x', 'hot'))) as Formula);
    expect(key(parse(show(a)))).toBe(key(a));
    expect(parseC('[ws1]')).toEqual(whiteLine('ws1'));
    expect(termsOf(parseC('rel.ws2.scr.cit'))).toEqual(new Set(['ws2', 'cit']));
    expect(parseC('A x A y ((x.file & y.nail) > rel.x.scr.y)').kind).toBe('all');
  });
  it('α-sameness: renaming a bottle changes nothing; the key is canonical', () => {
    const a = parseC('A x (x.fire > x.hot)');
    const b = parseC('A y (y.fire > y.hot)');
    expect(equals(a, b)).toBe(true);
    expect(key(a)).toBe(key(b));
    expect(orderFreeKey(a)).toBe(orderFreeKey(b));
    expect(equals(a, parseC('A x (x.hot > x.fire)'))).toBe(false);
    // a nested jar: the outer bottle is x, the inner y, whatever their names
    expect(key(canonical(parseC('A y A x (rel.y.scr.x)')))).toBe(key(parseC('A x A y (rel.x.scr.y)')));
    expect(equals(parseC('A y A x (rel.y.scr.x)'), parseC('A x A y (rel.y.scr.x)'))).toBe(false);
  });
  it('substitution pours one bottle; instanceTerm finds the stone poured onto', () => {
    const law = parseC('A x A y ((x.file & y.nail) > rel.x.scr.y)');
    if (law.kind !== 'all') throw new Error();
    const once = subst(law.body, law.v, 'pyr');
    expect(equals(once, parseC('A y ((pyr.file & y.nail) > rel.pyr.scr.y)'))).toBe(true);
    expect(instanceTerm(law.body, law.v, once)).toBe('pyr');
    // never onto another bottle (capture)
    expect(instanceTerm(law.body, law.v, parseC('A y ((y.file & y.nail) > rel.y.scr.y)'))).toBeUndefined();
    const l2 = parseC('A x (x.fire > x.hot)');
    if (l2.kind !== 'all') throw new Error();
    expect(instanceTerm(l2.body, l2.v, parseC('cit.fire > cit.hot'))).toBe('cit');
    expect(instanceTerm(l2.body, l2.v, parseC('cit.fire > rub.hot'))).toBeUndefined();
  });
  it('reads aloud', () => {
    expect(readFormula(parseC('A x (x.fire > x.hot)'))).toMatch(/^For every stone x/);
    expect(termName('ws1')).toBe('the white stone');
    expect(termName('ws2')).toBe('the second white stone');
  });
});

describe('the world: every stone, Star-iron included', () => {
  it('the domain is the cabinet and Star-iron', () => {
    expect(DOMAIN).toContain('sti');
    expect(DOMAIN).toHaveLength(15);
  });
  it('canon laws hold; near-laws fail on the stone that breaks them', () => {
    for (const law of [
      'A x (x.fire > x.hot)',
      'A x (x.fire <> (x.hot & x.dry))',
      'A x (x.water <> (x.cold & x.wet))',
      'A x (x.air <> (x.hot & x.wet))',
      'A x ~(x.hot & x.cold)',
      'A x ~rel.x.scr.x',
      'A x A y ((x.file & y.nail) > rel.x.scr.y)',
      'A x ((x.fire + x.air) > x.hot)',
    ])
      expect(truthOf(parseC(law)), law).toBe(true);
    // hot is not fire: Star-iron is hot and air
    expect(truthOf(parseC('A x (x.hot > x.fire)'))).toBe(false);
    expect(truthOf(parseC('sti.hot & sti.air'))).toBe(true);
  });
  it('every Opus 9 page and goal is true of every stone', () => {
    for (const L of ALL_LEVELS.filter((l) => l.world === 9)) {
      expect(truthOf(L.goal), L.id).toBe(true);
      for (const b of L.book) expect(truthOf(b), `${L.id} ${show(b)}`).toBe(true);
    }
  });
});

describe('Opus 9 levels load from the export', () => {
  it('9.1–9.10 are there, checked and playable (M3)', () => {
    const ids = ALL_LEVELS.filter((l) => l.world === 9).map((l) => l.id);
    expect(ids).toEqual(['9.1', '9.2', '9.3', '9.4', '9.5', '9.6', '9.7', '9.8', '9.9', '9.10']);
    expect(PLAYABLE_WORLDS.has(9)).toBe(true);
    for (const L of ALL_LEVELS.filter((l) => l.world === 9)) {
      expect(checkProof(L.solution), L.id).toEqual([]);
      expect(proves(L.solution, L.goal), L.id).toBe(true);
      // (the Alkahest seal's white stone is not a counted line: lead, 13 Dec)
      expect(dryLineCount(L.solution), L.id).toBe(L.par);
    }
  });
  it('cards: Distillation from 9.1, Decantation from 9.2; the tome flags', () => {
    const by = (id: string) => ALL_LEVELS.find((l) => l.id === id)!;
    expect(by('9.1').cards).toContain('distillation');
    expect(by('9.1').cards).not.toContain('decantation');
    expect(by('9.2').cards).toContain('decantation');
    expect(by('8.9')?.cards ?? []).not.toContain('distillation');
    const raw = (id: string) => RAW_LEVELS.find((l) => l.id === id)!;
    expect(raw('9.1').tomeOpen).toBe(false);
    expect(raw('9.2').tomeOpen).toBe(false);
    expect(raw('9.6').unlocksTome).toBe(true);
  });
});

// ---------------------------------------------------------------- the checker
const LAW = 'A x (x.fire > x.hot)';
describe('Distillation and Decantation in the checker', () => {
  it('a correct Distillation (9.1) and Decantation onto a stone and onto the White Stone (9.6)', () => {
    expect(
      errs([
        [1, '[ws1]', 'WS'],
        [2, 'ws1.fire & ws1.hot', 'AS'],
        [2, 'ws1.hot', '&E', [2]],
        [1, '(ws1.fire & ws1.hot) > ws1.hot', '>I', [[2, 3]]],
        [0, 'A y ((y.fire & y.hot) > y.hot)', 'AI', [[1, 4]]],
      ]),
    ).toEqual([]);
    expect(errs([[0, LAW, 'GIVEN'], [0, 'mer.fire > mer.hot', 'AE', [1]]])).toEqual([]);
    // any stone of the world, met or not: Star-iron too
    expect(errs([[0, LAW, 'GIVEN'], [0, 'sti.fire > sti.hot', 'AE', [1]]])).toEqual([]);
  });

  it('mistake: Distillation over a Hermetic seal (no White Stone)', () => {
    expect(
      errAt([
        [1, 'cit.fire & cit.hot', 'AS'],
        [1, 'cit.hot', '&E', [1]],
        [0, 'A x ((x.fire & x.hot) > x.hot)', 'AI', [[1, 2]]],
      ]),
    ).toContain(2);
  });
  it('mistake: generalising a real stone (the Forger, 9.7)', () => {
    expect(
      errAt([
        [0, 'A x ~(x.base & x.fine)', 'GIVEN'],
        [0, '~(pyr.base & pyr.fine)', 'AE', [1]],
        [0, 'A x ~(x.base & x.fine)', 'AI', [[2, 2]]],
      ]),
    ).toContain(2);
  });
  it('mistake: the White Stone escapes its seal', () => {
    expect(
      errAt([
        [1, '[ws1]', 'WS'],
        [2, 'ws1.fire', 'AS'],
        [1, 'ws1.fire > ws1.fire', '>I', [[2, 2]]],
        [0, 'ws1.fire > ws1.fire', 'R', [3]],
      ]),
    ).toContain(3);
    // a White Stone with no Alkahest
    expect(errAt([[1, 'ws1.fire', 'AS'], [0, 'ws1.fire > ws1.fire', '>I', [[1, 1]]]])).toContain(0);
  });
  it('mistake: a White Stone that is not new', () => {
    expect(
      errAt([
        [1, '[ws1]', 'WS'],
        [2, 'ws1.fire', 'AS'],
        [1, 'ws1.fire > ws1.fire', '>I', [[2, 2]]],
        [0, 'A x (x.fire > x.fire)', 'AI', [[1, 3]]],
        [1, '[ws1]', 'WS'],
      ]),
    ).toContain(4);
  });
  it('mistake: the law keeps the White Stone', () => {
    expect(
      errAt([
        [0, 'A x A y ((x.file & y.nail) > rel.x.scr.y)', 'GIVEN'],
        [1, '[ws1]', 'WS'],
        [1, 'A y ((ws1.file & y.nail) > rel.ws1.scr.y)', 'AE', [1]],
        [1, '(ws1.file & ws1.nail) > rel.ws1.scr.ws1', 'AE', [3]],
        [0, 'A x ((ws1.file & x.nail) > rel.ws1.scr.x)', 'AI', [[2, 4]]],
      ]),
    ).toContain(4);
  });
  it('mistake: a wrong Decantation (two stones for one bottle, or the wrong law)', () => {
    expect(errAt([[0, LAW, 'GIVEN'], [0, 'cit.fire > rub.hot', 'AE', [1]]])).toEqual([1]);
    expect(errAt([[0, LAW, 'GIVEN'], [0, 'cit.hot > cit.fire', 'AE', [1]]])).toEqual([1]);
    // two bottles at once: one line pours one bottle
    expect(errAt([[0, 'A x A y ((x.file & y.nail) > rel.x.scr.y)', 'GIVEN'], [0, '(pyr.file & gol.nail) > rel.pyr.scr.gol', 'AE', [1]]])).toEqual([1]);
  });
  it('mistake: pouring onto a White Stone outside its seal', () => {
    expect(
      errAt([
        [0, LAW, 'GIVEN'],
        [1, '[ws1]', 'WS'],
        [1, 'ws1.fire > ws1.hot', 'AE', [1]],
        [0, 'A x (x.fire > x.hot)', 'AI', [[2, 3]]],
        [0, 'ws1.fire > ws1.hot', 'AE', [1]],
      ]),
    ).toContain(4);
  });
  it('mistake: an Alembic closing an Alkahest seal; Distillation closing a Hermetic seal', () => {
    expect(
      errAt([
        [1, '[ws1]', 'WS'],
        [1, 'cit.fire > cit.fire', '>I', [[1, 1]]],
      ]),
    ).toContain(1);
    expect(errAt([[1, 'cit.fire', 'AS'], [0, 'A x (x.fire)', 'AI', [[1, 1]]]])).toContain(1);
  });
  it('mistake: a Test, a Recall or a book page about the White Stone', () => {
    const lines = P([[1, '[ws1]', 'WS']]);
    const base = lines[0]!;
    const fact = parseC('ws1.fire');
    for (const source of [{ kind: 'test', prop: 'element' }, { kind: 'recall', prop: 'element' }, { kind: 'book', book: 'old book' }] as Line['source'][])
      expect(checkProof([base, { formula: fact, depth: 1, source }]).map((e) => e.line), source.kind).toContain(1);
  });
});

// ---------------------------------------------------------------- the cards
describe('the cards: Decantation (choose the stone) and Distillation (close the Alkahest seal)', () => {
  it('Decantation pours the law onto the chosen stone, or onto a White Stone in reach only', () => {
    const lines = P([[0, LAW, 'GIVEN']]);
    const r = bind(lines, 0, emptyBinding('decantation'), 0, 0);
    expect(r.ok).toBe(true);
    const b = (r as { binding: Binding }).binding;
    const f = fire(lines, 0, b, { makeIndex: 0, free: {}, term: 'cit' });
    expect(f.ok && show(f.line.formula)).toBe(show(parseC('cit.fire > cit.hot')));
    expect(fire(lines, 0, b, { makeIndex: 0, free: {} }).ok).toBe(false);
    expect(fire(lines, 0, b, { makeIndex: 0, free: {}, term: 'ws1' }).ok).toBe(false);
    // inside the Alkahest seal, the White Stone is in reach
    const inSeal = P([[0, LAW, 'GIVEN'], [1, '[ws1]', 'WS']]);
    const r2 = bind(inSeal, 1, emptyBinding('decantation'), 0, 0);
    const f2 = fire(inSeal, 1, (r2 as { binding: Binding }).binding, { makeIndex: 0, free: {}, term: 'ws1' });
    expect(f2.ok && show(f2.line.formula)).toBe(show(parseC('ws1.fire > ws1.hot')));
  });
  it('Distillation binds the open Alkahest seal and writes the law; it will not bind a Hermetic seal', () => {
    const lines = P([
      [1, '[ws1]', 'WS'],
      [2, 'ws1.fire & ws1.hot', 'AS'],
      [2, 'ws1.hot', '&E', [2]],
      [1, '(ws1.fire & ws1.hot) > ws1.hot', '>I', [[2, 3]]],
    ]);
    const r = autoSealBind(lines, 1, 'distillation');
    expect(r?.ok).toBe(true);
    const f = fire(lines, 1, (r as { binding: Binding }).binding, { makeIndex: 0, free: {} });
    expect(f.ok).toBe(true);
    if (f.ok) {
      expect(equals(f.line.formula, parseC('A x ((x.fire & x.hot) > x.hot)'))).toBe(true);
      expect(f.line.depth).toBe(0);
      expect(checkProof([...lines, f.line])).toEqual([]);
    }
    const herm = P([[1, 'cit.fire', 'AS']]);
    expect(autoSealBind(herm, 1, 'distillation')?.ok ?? false).toBe(false);
    // and the Alembic will not close the Alkahest seal
    expect(autoSealBind(P([[1, '[ws1]', 'WS'], [1, 'cit.fire > cit.fire', '>I', [[1, 1]]]]).slice(0, 1), 1, 'alembic')?.ok ?? false).toBe(false);
    expect(RECIPES.distillation.rule).toBe('allI');
    expect(RECIPES.decantation.rule).toBe('allE');
  });
});

describe('lead decisions (13 Dec): the white stone’s line is not counted; Decantation pours onto the bench', () => {
  it('an Alkahest seal’s first line is on the sheet and citable, but no counted line (a Hermetic Seal’s assumption is)', () => {
    const ls = P([
      [1, '[ws1]', 'WS'],
      [2, 'ws1.fire & ws1.hot', 'AS'],
      [2, 'ws1.hot', '&E', [2]],
      [1, '(ws1.fire & ws1.hot) > ws1.hot', '>I', [[2, 3]]],
      [0, 'A x ((x.fire & x.hot) > x.hot)', 'AI', [[1, 4]]],
    ]);
    expect(checkProof(ls)).toEqual([]);
    expect(ls).toHaveLength(5);
    expect(dryLineCount(ls)).toBe(4);
    expect(ALL_LEVELS.find((l) => l.id === '9.1')!.par).toBe(4);
  });
  it('with the bench in view, Decantation pours only onto a bench stone or a White Stone in reach', () => {
    const law = [0, LAW, 'GIVEN'] as Row;
    expect(checkProof(P([law, [0, 'sti.fire > sti.hot', 'AE', [1]]]), { stones: ['cit', 'rub'] }).map((d) => d.line)).toEqual([1]);
    expect(checkProof(P([law, [0, 'cit.fire > cit.hot', 'AE', [1]]]), { stones: ['cit', 'rub'] })).toEqual([]);
    expect(
      checkProof(P([law, [1, '[ws1]', 'WS'], [1, 'ws1.fire > ws1.hot', 'AE', [1]], [0, LAW, 'AI', [[2, 3]]]]), { stones: ['cit'] }),
    ).toEqual([]);
    // the card agrees with the checker
    const lines = P([law]);
    const b = (bind(lines, 0, emptyBinding('decantation'), 0, 0) as { binding: Binding }).binding;
    expect(fire(lines, 0, b, { makeIndex: 0, free: {}, term: 'sti' }, { stones: ['cit', 'rub'] }).ok).toBe(false);
    expect(fire(lines, 0, b, { makeIndex: 0, free: {}, term: 'rub' }, { stones: ['cit', 'rub'] }).ok).toBe(true);
    // every Opus 9 model proof keeps to its bench
    for (const L of ALL_LEVELS.filter((l) => l.world === 9)) expect(checkProof(L.solution, { stones: L.materials }), L.id).toEqual([]);
  });
});
