// @vitest-environment jsdom
/**
 * World 4: order-free ∧ (and its level gating), Twin Retorts (open pairs, active retort, auto-switch,
 * seal states, close only on a match, undo), the proposition picker, and recalling several facts.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { type Formula, conjunctsOf, equals, isConjunctPart, key, orderFreeEquals, orderFreeKey } from '../src/core/formula';
import { checkProof, justificationText } from '../src/core/proof';
import { bind, emptyBinding, separationChoices } from '../src/core/recipes';
import { closeTwin, cursor, initialState, insertLine, isSolved, openTwin, retortLast, twinMatches } from '../src/core/game';
import { OPTION_COUNT, dissolveAnswer, pickOptions, sealAnswer } from '../src/core/decoys';
import { orderFreeKey as artKey } from '../src/art/w4Nary';
import { ALL_LEVELS, LEVELS, levelById, parseC } from '../src/levels';
import { current, migrateProgress, recallable, useStore } from '../src/state/store';

const f = parseC;
const S = () => useStore.getState();
const lines = () => current(S().session!).lines;

beforeEach(() => S().resetProgress());

describe('order-free ∧', () => {
  it('matches any order and grouping, at any depth; ∨ → stay ordered; nothing merges', () => {
    expect(orderFreeEquals(f('cit.yellow & cit.sun'), f('cit.sun & cit.yellow'))).toBe(true);
    expect(orderFreeEquals(f('(sal.red & sal.fire) & sal.middling'), f('sal.middling & (sal.fire & sal.red)'))).toBe(true);
  });
  it('agrees with the designer reference key', () => {
    for (const s of ['cit.yellow & (cit.sun & cit.fire)', 'gol.lustrous & (gol.fire + gol.water)', '(sal.red & sal.fire) > sal.middling'])
      expect(orderFreeKey(f(s))).toBe(artKey(f(s)));
  });
  it('keeps ∨ and → ordered and never merges A ∧ A into A', () => {
    expect(orderFreeEquals(f('gol.fire + gol.water'), f('gol.water + gol.fire'))).toBe(false);
    expect(orderFreeEquals(f('cit.fire > cit.sun'), f('cit.sun > cit.fire'))).toBe(false);
    expect(orderFreeEquals(f('cit.fire & cit.fire'), f('cit.fire'))).toBe(false);
    expect(orderFreeEquals(f('(cit.fire & cit.sun) + gol.water'), f('(cit.sun & cit.fire) + gol.water'))).toBe(true);
  });
  it('∧E takes any fact (or several) of a flask', () => {
    const w = f('(sal.red & sal.fire) & sal.middling');
    expect(isConjunctPart(f('sal.fire'), w)).toBe(true);
    expect(isConjunctPart(f('sal.middling & sal.red'), w)).toBe(true);
    expect(isConjunctPart(w, w)).toBe(false);
    expect(isConjunctPart(f('sal.glows'), w)).toBe(false);
  });

  it('is a property of the level: on from 4.7, off up to and including 4.6 (replays too)', () => {
    const on = ALL_LEVELS.filter((l) => l.orderFree).map((l) => l.id);
    expect(on[0]).toBe('4.7');
    for (const id of ['1.4', '1.6', '1.7', '4.5', '4.6']) expect(levelById(id)!.orderFree, id).toBe(false);
    expect(levelById('4.7')!.multiRecall).toBe(true);
    expect(levelById('4.6')!.multiRecall).toBe(false);
    expect(levelById('4.6')!.unlockAfter).toEqual(['orderfree', 'bundle']);
    expect(levelById('4.5')!.unlockAfter).toEqual([]);
    // replaying an early level after the unlock: still strict
    S().progress.levels['4.6'] = { stars: 3, bestLines: 7 };
    S().openLevel('1.4');
    expect(current(S().session!).orderFree).toBeFalsy();
  });

  it('4.6 Solve et Coagula is strict: the given flask is not the goal, Pelican cannot finish it', () => {
    const L = levelById('4.6')!;
    expect(L.title).toBe('Solve et Coagula');
    expect(L.par).toBe(7);
    S().openLevel('4.6'); // (the flask is a given now: line 1)
    S().selectCard('pelican');
    S().clickRow(0);
    expect(S().session!.won).toBe(false);
    expect(isSolved({ ...current(S().session!), orderFree: true }, L.goal)).toBe(true); // it would be, order-free
  });

  it('the checker: a goal reached in another order counts only in an order-free level', () => {
    const proof = [
      { formula: f('cit.yellow & cit.sun'), depth: 0, source: { kind: 'premise' as const } },
      { formula: f('cit.sun & cit.yellow'), depth: 0, source: { kind: 'rule' as const, rule: 'R' as const, lines: [0], subproofs: [] } },
    ];
    expect(checkProof(proof)).toHaveLength(1);
    expect(checkProof(proof, { orderFree: true })).toEqual([]);
  });

  it('a card binds a flask whatever the order of its facts (4.7: the ticked flask feeds the book alembic)', () => {
    S().openLevel('4.7');
    const L = levelById('4.7')!;
    S().addBookPage(L.book[0]!);
    const known = recallable(L, S().progress.codex);
    const pick = (s: string) => known.find((k) => equals(k, f(s)))!;
    S().recallMany([pick('cit.fire'), pick('cit.yellow'), pick('cit.sun')], ['element', 'colour', 'ruling']);
    expect(key(lines()[1]!.formula)).toBe(key(f('(cit.fire & cit.yellow) & cit.sun'))); // the order ticked, left to right
    S().selectCard('projection');
    S().clickRow(0);
    S().clickRow(1);
    expect(S().session!.won).toBe(true);
    expect(lines()).toHaveLength(3);
  });

  it('Separation on a flask of three offers each fact (order-free only)', () => {
    const p = [{ formula: f('(sal.red & sal.fire) & sal.middling'), depth: 0, source: { kind: 'premise' as const } }];
    const b = bind(p, 0, emptyBinding('separation'), 0, 0);
    expect(b.ok).toBe(true);
    if (!b.ok) return;
    expect(separationChoices(p, b.binding, true)!.map(key)).toEqual(['colour(sal, red)', 'element(sal, fire)', 'fineness(sal, middling)'].map((s) => s));
    expect(separationChoices(p, b.binding, false)).toBeNull();
  });
});

describe('recalling several facts', () => {
  it('writes one ordinary ∧ line labelled Recalled facts, families as the citation', () => {
    S().openLevel('4.7');
    const L = levelById('4.7')!;
    const known = recallable(L, S().progress.codex).filter((k) => k.kind === 'atom' && (k.args[0] as string) === 'cit').slice(0, 3);
    S().recallMany(known, known.map((k) => (k as { pred: string }).pred));
    const l = lines()[0]!;
    expect(l.formula.kind).toBe('and');
    expect(conjunctsOf(l.formula).map(key)).toEqual(known.map(key));
    expect(l.source).toMatchObject({ kind: 'recalls' });
    expect(justificationText(lines(), 0)).toBe('Recalled facts');
    expect(justificationText(lines(), 0)).not.toMatch(/bundle/i);
  });
});

describe('Twin Retorts', () => {
  const start = () => {
    S().openLevel('4.5');
    const L = levelById('4.5')!;
    for (const b of L.book) S().addBookPage(b);
    S().selectCard('twinRetorts');
    S().clickRow(0);
  };

  it('binding the dumbbell writes both starting lines and makes Retort I active', () => {
    start();
    const st = current(S().session!);
    expect(lines().map((l) => l.depth)).toEqual([0, 0, 0, 1, 1]);
    expect(key(lines()[3]!.formula)).toBe(key(f('eme.salt')));
    expect(key(lines()[4]!.formula)).toBe(key(f('eme.sulphur')));
    expect(st.pairs).toHaveLength(1);
    expect(st.pairs![0]!.active).toBe(0);
    expect(cursor(st)).toEqual({ at: 4, scope: [3] });
    // both seals are empty until a line after the start
    expect(retortLast(st, st.pairs![0]!, 0)).toBeNull();
    expect(retortLast(st, st.pairs![0]!, 1)).toBeNull();
    expect(S().session!.card).toBeNull();
  });

  it('new lines go into the active retort; switching moves the cursor; close only on a match', () => {
    start();
    S().selectCard('projection');
    S().clickRow(1);
    S().clickRow(3); // line 5 in Retort I: ✶Ⅱ
    expect(lines().map((l) => l.depth)).toEqual([0, 0, 0, 1, 1, 1]);
    expect(lines()[5]!.source.kind).toBe('assume'); // Retort II's start moved down
    const st = current(S().session!);
    expect(retortLast(st, st.pairs![0]!, 0)).toBe(4);
    expect(twinMatches(st, 0)).toBe(false);
    expect(closeTwin(st, 0).ok).toBe(false);
    S().setActiveRetort(0, 1);
    expect(cursor(current(S().session!)).at).toBe(6);
    S().selectCard('projection');
    S().clickRow(2);
    S().clickRow(5); // Retort II: Emerald is base-grade
    expect(current(S().session!).pairs![0]!.changed).toBe(2);
    expect(checkProof(lines())).toEqual([]);
  });

  it('auto-switch: a card that binds a row in the other retort writes there', () => {
    start();
    S().setActiveRetort(0, 1);
    S().selectCard('projection');
    S().clickRow(1);
    S().clickRow(3); // eme.salt is Retort I's start: out of reach from Retort II
    const st = current(S().session!);
    expect(st.pairs![0]!.active).toBe(0);
    expect(lines()[4]!.depth).toBe(1);
    expect(key(lines()[4]!.formula)).toBe(key(f('@star2')));
    expect(S().session!.switched).toMatchObject({ pair: 0, side: 0 });
  });

  it('a recalled fact goes above both retorts', () => {
    S().openLevel('4.4');
    // (the Library, Dec 11: 4.4's dumbbell is a given now: line 1)
    S().selectCard('twinRetorts');
    S().clickRow(0);
    S().setActiveRetort(0, 1);
    const st = current(S().session!);
    const next = insertLine(st, { formula: f('gol.yellow'), depth: 0, source: { kind: 'recall', prop: 'colour' } }, 1);
    expect(next.pairs![0]!.starts).toEqual([2, 3]);
    expect(next.pairs![0]!.or).toBe(0);
  });

  it('closes on a match, below both retorts, and undo reopens the pair', () => {
    S().openLevel('4.4');
    // (the Library, Dec 11: 4.4's dumbbell is a given now: line 1)
    S().selectCard('twinRetorts');
    S().clickRow(0);
    for (const [side, row] of [[0, 1], [1, 3]] as const) {
      S().setActiveRetort(0, side);
      S().selectCard('separation');
      S().clickRow(row);
      S().chooseMake(0);
    }
    expect(twinMatches(current(S().session!), 0)).toBe(true);
    S().closeRetorts(0);
    expect(S().session!.won).toBe(true);
    expect(lines()).toHaveLength(6);
    expect(lines()[5]!.source).toMatchObject({ kind: 'rule', rule: 'orE', lines: [0], subproofs: [[1, 2], [3, 4]] });
    expect(current(S().session!).pairs).toBeUndefined();
    S().undo();
    expect(current(S().session!).pairs).toHaveLength(1);
    expect(S().session!.won).toBe(false);
  });

  it('a seal-closing card never closes a retort', () => {
    start();
    S().selectCard('pelican');
    S().clickRow(1);
    S().closeSealWith('alembic');
    expect(lines().some((l) => l.source.kind === 'rule' && l.source.rule === 'impI')).toBe(false);
  });

  it('openTwin refuses a line that is not a dumbbell', () => {
    const st = initialState({ givens: [f('cit.yellow')] });
    expect(openTwin(st, 0).ok).toBe(false);
  });
});

describe('the proposition picker', () => {
  const ctx = (attempt: number) => {
    const L = levelById('4.1')!;
    return {
      use: 'dissolve' as const,
      levelId: '4.1',
      attempt,
      anchor: 'fineness(pyr, base)|right',
      answer: f('pyr.fine'),
      goal: L.goal,
      sheet: [f('pyr.base')],
      book: [],
      known: [],
      materials: L.materials,
      families: new Set(['colour', 'element', 'lustre', 'fineness']),
      negation: false,
      have: f('pyr.base'),
    };
  };
  it('has five different options, one of them the answer, and is the same every time in one attempt', () => {
    for (let a = 1; a < 40; a++) {
      const r = pickOptions(ctx(a));
      expect(r.options).toHaveLength(OPTION_COUNT);
      expect(new Set(r.options.map(key)).size).toBe(OPTION_COUNT);
      expect(equals(r.options[r.answerIndex]!, f('pyr.fine'))).toBe(true);
      expect(pickOptions(ctx(a)).options.map(key)).toEqual(r.options.map(key));
    }
  });
  it('the answer lands in every slot over many attempts', () => {
    const slots = new Set<number>();
    for (let a = 0; a < 200; a++) slots.add(pickOptions(ctx(a)).answerIndex);
    expect([...slots].sort()).toEqual([0, 1, 2, 3, 4]);
  });
  it('decoys follow the rules: no ¬/⊥ before World 5, nothing holding the bulb you have, nameable families only', () => {
    for (let a = 0; a < 50; a++)
      for (const o of pickOptions(ctx(a)).options) {
        expect(key(o)).not.toMatch(/[~#]/);
        expect(o.kind === 'or' && (equals(o.left, f('pyr.base')) || equals(o.right, f('pyr.base')))).toBe(false);
        if (o.kind === 'atom') expect(['colour', 'element', 'lustre', 'fineness']).toContain(o.pred);
      }
  });
  it('the answer comes from the model solution', () => {
    const L33 = levelById('3.3')!;
    expect(key(sealAnswer(L33.solution, [], 0, L33.goal)!)).toBe(key(L33.solution.find((l) => l.source.kind === 'assume')!.formula));
    const L45 = levelById('4.5')!;
    expect(key(dissolveAnswer(L45.solution, f('@star2'), 'right', [L45.goal])!)).toBe(key(f('eme.base')));
    expect(key(dissolveAnswer(L45.solution, f('eme.base'), 'left', [L45.goal])!)).toBe(key(f('@star2')));
  });
  it('the store keeps the options for the attempt: re-opening shows the same five; nothing is written until confirm', () => {
    S().openLevel('3.3');
    S().setPanel('seal');
    const first = S().session!.picker!.options.map(key);
    expect(lines()).toHaveLength(0);
    S().setPanel(null);
    S().setPanel('seal');
    expect(S().session!.picker!.options.map(key)).toEqual(first);
    // a wrong pick goes through silently
    const wrong = S().session!.picker!.options.find((o) => !equals(o, sealAnswer(levelById('3.3')!.solution, [], 0, levelById('3.3')!.goal)!))!;
    S().confirmPick(wrong);
    expect(lines()).toHaveLength(1);
    expect(S().session!.feedback).toBeNull();
  });
});

describe('saved progress', () => {
  it('v2 → v3 renumbers the old 4.6–4.8', () => {
    const m = migrateProgress({ progress: { v: 1, levels: { '4.6': { stars: 3, bestLines: 3 }, '4.8': { stars: 1, bestLines: 13 }, '3.1': { stars: 2, bestLines: 2 } }, codex: [], deciphered: [], cardsUsed: [] } }, 2);
    expect(Object.keys(m.progress.levels).sort()).toEqual(['3.1', '4.7', '4.9']);
  });
  it('World 4 is playable', () => {
    expect(LEVELS.some((l) => l.id === '4.9')).toBe(true);
  });
});

void (null as unknown as Formula);
