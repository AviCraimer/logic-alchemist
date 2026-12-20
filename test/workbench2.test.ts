/**
 * Workbench v2, M1 (the engine): the rule changes (Sublimation from two alembics, Rebis as one step, Rectification and
 * Inversion two-way, Revivification a closer, ¬¬E / ¬¬I / ⊥E), cards and their backs, the wet way (the coin), par
 * search, the provisional curriculum overlay and the v12 save.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { equals } from '../src/core/formula';
import { type GameState, WET_REFUSAL, applyRecipe, dryBlockers, initialState } from '../src/core/game';
import { type Line, type RuleId, RULE_LABEL, checkProof, dryRuleSteps, dryWayLines, justificationText } from '../src/core/proof';
import { CARD_BACK, RECIPES, SECRETS, TWO_WAY, type RecipeId, bind, cardRules, emptyBinding, frontOf, isDryShape, shapeFor, turnsOf, wayOf } from '../src/core/recipes';
import { LEVELS, RAW_LEVELS, levelById, parseC, rowToLine } from '../src/levels';
import { dryWayMarks } from '../src/levels/opus8';
import { searchShortest, setupLevel } from '../src/verify/search';
import { unlocksByLevel } from '../src/verify/validity';
import { PAR_CHANGED_V13, SAVE_VERSION, boxCards, coinRefusalText, current, discoveryOwed, migrateProgress, recipeOfCard, useStore } from '../src/state/store';

const P = parseC;
const S = () => useStore.getState();
const lines = () => current(S().session!).lines;
const rule = (f: string, r: RuleId, ls: number[] = [], depth = 0): Line => ({ formula: P(f), depth, source: { kind: 'rule', rule: r, lines: ls, subproofs: [] } });
const prem = (f: string): Line => ({ formula: P(f), depth: 0, source: { kind: 'premise' } });
function won(...ids: string[]) {
  const p = S().progress;
  const levels = { ...p.levels };
  for (const id of ids) levels[id] = { stars: 3, bestLines: levelById(id)!.par };
  useStore.setState({ progress: { ...p, levels } });
}
const pick = (card: RecipeId, ...rows: number[]) => {
  S().selectCard(card);
  rows.forEach((r, k) => {
    S().pickIngredient(k);
    S().clickRow(r);
  });
};
beforeEach(() => S().resetProgress());

describe('the rules (checker)', () => {
  it('rule codes: ¬¬E, ¬¬I and ⊥E', () => {
    expect(RULE_LABEL.DNE).toBe('¬¬E');
    expect(RULE_LABEL.DNI).toBe('¬¬I');
    expect(RULE_LABEL.X).toBe('⊥E');
    const pr = [prem('~~sal.red'), rule('sal.red', 'DNE', [0])];
    expect(justificationText(pr, 1)).toBe('¬¬E 1');
  });

  it('Sublimation: two opposite alembics, either order, give the bond; the old two-seal form is refused', () => {
    const base = [prem('sal.red > sal.hot'), prem('sal.hot > sal.red')];
    expect(checkProof([...base, rule('sal.red <> sal.hot', 'iffI', [0, 1])])).toEqual([]);
    expect(checkProof([...base, rule('sal.red <> sal.hot', 'iffI', [1, 0])])).toEqual([]);
    expect(checkProof([...base, rule('sal.hot <> sal.red', 'iffI', [0, 1])])).toEqual([]);
    expect(checkProof([...base, rule('sal.red <> sal.hot', 'iffI', [0, 0])])).not.toEqual([]);
    const old: Line[] = [
      { formula: P('sal.red'), depth: 1, source: { kind: 'assume' } },
      { formula: P('sal.red'), depth: 1, source: { kind: 'rule', rule: 'R', lines: [0], subproofs: [] } },
      { formula: P('sal.red'), depth: 1, source: { kind: 'assume' } },
      { formula: P('sal.red'), depth: 1, source: { kind: 'rule', rule: 'R', lines: [2], subproofs: [] } },
      { formula: P('sal.red <> sal.red'), depth: 0, source: { kind: 'rule', rule: 'iffI', lines: [], subproofs: [[0, 1], [2, 3]] } },
    ];
    expect(checkProof(old)).not.toEqual([]);
  });

  it('Rectification ⊣ (¬¬I) puts two jars over a step, never one; Rebis is A ∨ ¬A from nothing', () => {
    expect(checkProof([prem('sal.red'), rule('~~sal.red', 'DNI', [0])])).toEqual([]);
    expect(checkProof([prem('sal.red'), rule('~sal.red', 'DNI', [0])])).not.toEqual([]);
    expect(checkProof([prem('sal.red'), rule('~~sal.hot', 'DNI', [0])])).not.toEqual([]);
    expect(checkProof([rule('sal.red + ~sal.red', 'LEM')])).toEqual([]);
    expect(checkProof([rule('~sal.red + sal.red', 'LEM')])).not.toEqual([]);
  });

  it('the dry way: ¬¬E, IP, LEM and the classical Inversion are dry steps; ¬¬I and the other Inversions are not', () => {
    const pr: Line[] = [prem('~~sal.red'), prem('~(sal.red & sal.hot)'), prem('~sal.red + ~sal.hot'), rule('sal.red', 'DNE', [0]), rule('~~~~sal.red', 'DNI', [0]), rule('sal.hot + ~sal.hot', 'LEM'), rule('~sal.red + ~sal.hot', 'DEM', [1]), rule('~(sal.red & sal.hot)', 'DEM', [2]), rule('sal.red & sal.red', 'andI', [3, 3])];
    expect(checkProof(pr)).toEqual([]);
    expect(dryRuleSteps(pr)).toEqual([3, 5, 6]);
    expect([...dryWayMarks(pr).steps].sort()).toEqual([3, 5, 6]);
    expect(dryWayLines(pr).has(8)).toBe(true); // rests on a dry step: marked, not ringed
    expect(dryWayLines(pr).has(4)).toBe(false);
    expect(dryWayLines(pr).has(7)).toBe(false);
  });
});

describe('cards, backs and two ways (data)', () => {
  it('four backs, each a secret recipe; Revivification is no back (a way to break a seal)', () => {
    expect(CARD_BACK).toEqual({ projection: 'descension', annihilation: 'precipitation', separation: 'rebis', rectification: 'inversion' });
    expect(frontOf('rebis')).toBe('separation');
    expect(frontOf('philosophersStone')).toBeNull();
    expect(SECRETS.map((g) => g.earnedIn)).toEqual(['5.5', '5.8', '8.3', '8.4', '8.7']);
  });

  it('Sublimation is a plain recipe; Rebis takes nothing and makes A ∨ ¬A', () => {
    expect(RECIPES.bondForge.have.every((h) => h.kind === 'line')).toBe(true);
    expect(RECIPES.rebis.have).toEqual([]);
    expect(RECIPES.rebis.make[0]).toMatchObject({ kind: 'or', right: { kind: 'not' } });
  });

  it('two-way cards: Cibation, Rectification and Inversion; each way lists its shapes', () => {
    expect(Object.keys(TWO_WAY).sort()).toEqual(['bondCrossL', 'inversion', 'rectification']);
    expect(shapeFor('rectification', 'back')).toBe('rectificationI');
    expect(wayOf('inversionBackOr')).toEqual({ card: 'inversion', dir: 'back' });
    expect(cardRules('rectification').sort()).toEqual(['DNE', 'DNI']);
    // Inversion fits its own way first, then the other way
    expect(turnsOf('inversionBack')).toEqual(['inversionBackOr', 'inversion', 'inversionOr']);
    expect(turnsOf('rectification')).toEqual([]);
    expect(isDryShape('rectification') && isDryShape('inversion') && isDryShape('rebis') && isDryShape('philosophersStone')).toBe(true);
    expect(isDryShape('rectificationI') || isDryShape('inversionOr') || isDryShape('inversionBack')).toBe(false);
  });
});

describe('the wet way (engine)', () => {
  const s0 = (...ls: string[]): GameState => initialState({ givens: ls.map(P) });
  it('a dry rule is refused the wet way; its wet-safe way is not', () => {
    const s = s0('~~sal.red');
    const b = bind(s.lines, 0, emptyBinding('rectification'), 0, 0);
    expect(b.ok).toBe(true);
    const dry = applyRecipe(s, (b as unknown as { binding: never }).binding, { makeIndex: 0, free: {} }, 'wet');
    expect(dry).toEqual({ ok: false, reason: WET_REFUSAL });
    expect(applyRecipe(s, (b as unknown as { binding: never }).binding, { makeIndex: 0, free: {} }, 'dry').ok).toBe(true);
    const b2 = bind(s.lines, 0, emptyBinding('rectificationI'), 0, 0);
    expect(applyRecipe(s, (b2 as unknown as { binding: never }).binding, { makeIndex: 0, free: {} }, 'wet').ok).toBe(true);
  });

  it('Inversion: the jarred flask is dry, the jarred dumbbell is not', () => {
    const s = s0('~(sal.red & sal.hot)', '~(sal.red + sal.hot)');
    const a = bind(s.lines, 0, emptyBinding('inversion'), 0, 0) as unknown as { binding: never };
    const o = bind(s.lines, 0, emptyBinding('inversionOr'), 0, 1) as unknown as { binding: never };
    expect(applyRecipe(s, a.binding, { makeIndex: 0, free: {} }, 'wet').ok).toBe(false);
    expect(applyRecipe(s, o.binding, { makeIndex: 0, free: {} }, 'wet').ok).toBe(true);
  });

  it('the coin can’t go wet while a step made directly by a dry rule is on the proof', () => {
    const s = { ...s0('~~sal.red'), lines: [prem('~~sal.red'), rule('sal.red', 'DNE', [0]), rule('sal.red & sal.red', 'andI', [1, 1])] };
    expect(dryBlockers(s)).toEqual([1]);
    expect(coinRefusalText([2])).toBe('Step 2 was made by a dry rule. Undo back past it to work the wet way.');
    expect(coinRefusalText([8, 12])).toBe('Steps 8 and 12 were made by dry rules. Undo back past step 8 to work the wet way.');
    expect(coinRefusalText([3, 8, 12])).toBe('Steps 3, 8 and 12 were made by dry rules. Undo back past step 3 to work the wet way.');
  });
});

describe('the store: the Recipe box, turning cards, the switch and the coin', () => {
  it('the box holds cards only (no apparatus, no closers), newest first: each new card goes in at the front', () => {
    S().openLevel('8.1');
    const box = boxCards(levelById('8.1')!, S().session!);
    expect(box).toEqual(['rectification', 'bondForge', 'bondCrossL', 'ashes', 'annihilation', 'dissolution', 'pelican', 'projection', 'separation', 'conjunction']);
    for (const c of ['alembic', 'calcination', 'twinRetorts', 'philosophersStone', 'bondCrossR', 'rebis'] as RecipeId[]) expect(box).not.toContain(c);
    expect(box).toContain('bondForge');
  });

  it('a card turns only once its secret is discovered; the face left up persists and is what the card is used as', () => {
    S().openLevel('5.9');
    S().turnCard('projection');
    expect(S().progress.faces?.projection).toBeUndefined();
    won('5.5');
    S().openLevel('5.9');
    S().turnCard('projection');
    expect(S().progress.faces?.projection).toBe('back');
    expect(recipeOfCard('projection', S().progress, S().session!)).toBe('descension');
    S().selectCard('projection');
    expect(S().session!.card).toBe('descension');
    S().turnCard('projection');
    expect(S().session!.card).toBe('projection'); // the card in hand turns with it
    expect(S().progress.faces?.projection).toBeUndefined();
  });

  it('a first discovery is owed for each back earned, until seen', () => {
    won('5.5', '8.3');
    expect(discoveryOwed(S().progress)).toEqual(['descension']);
    S().seeDiscovery('descension');
    expect(discoveryOwed(S().progress)).toEqual([]);
  });

  it('Rectification’s switch: ⊣ puts two jars over a step', () => {
    S().openLevel('8.1');
    const page = levelById('8.1')!.book[0]!;
    S().addBookPage(page);
    S().setCardDir('rectification', 'back');
    expect(S().progress.dirs?.rectification).toBe('back');
    pick('rectification', 0);
    expect(lines()[1]!.source).toMatchObject({ rule: 'DNI' });
    expect(equals(lines()[1]!.formula, { kind: 'not', arg: { kind: 'not', arg: page } })).toBe(true);
  });

  it('Rebis on the back of Separation: picking the card up asks for the thing, then writes A ∨ ¬A', () => {
    won('8.4');
    S().openLevel('8.6');
    S().turnCard('separation');
    S().selectCard('separation');
    expect(S().session!.picker?.use).toBe('rebis');
    S().confirmPick(P('sil.lustrous'));
    expect(lines()[lines().length - 1]!.source).toMatchObject({ rule: 'LEM' });
  });

  it('the coin: wet side up slides Rectification to ⊣ and refuses Rebis; it refuses to go wet over a dry step', () => {
    won('8.4');
    S().openLevel('8.1');
    expect(S().session!.way).toBe('dry');
    S().flipCoin();
    expect(S().session!.way).toBe('wet');
    expect(S().progress.coin).toBe('wet');
    expect(S().progress.dirs?.rectification).toBe('back');
    S().setCardDir('rectification', 'fwd');
    expect(S().session!.feedback).toMatchObject({ text: WET_REFUSAL });
    S().turnCard('separation');
    S().selectCard('separation');
    expect(S().session!.card).toBeNull();
    S().turnCard('separation');
    // back to dry: Rectification may lift two jars again
    S().flipCoin();
    expect(S().progress.coin).toBeUndefined();
    S().setCardDir('rectification', 'fwd');
    S().addBookPage(levelById('8.1')!.book[0]!);
    pick('rectification', 0);
    expect(S().session!.won).toBe(true);
  });

  it('the coin refuses with the steps ringed', () => {
    S().openLevel('8.3');
    const L = levelById('8.3')!;
    S().addBookPage(L.book[0]!);
    // a dry step written by hand, then the coin
    const st = current(S().session!);
    const dry: GameState = { ...st, lines: [...st.lines, rule('~~~~@salt1', 'DNI', [0]), rule('~~@salt1', 'DNE', [1])] };
    useStore.setState({ session: { ...S().session!, history: [...S().session!.history, dry], index: S().session!.history.length } });
    S().flipCoin();
    expect(S().session!.way).toBe('dry');
    expect(S().session!.coinNudge?.steps).toEqual([2]);
    expect(S().session!.coinNudge?.text).toBe('Step 3 was made by a dry rule. Undo back past it to work the wet way.');
  });

  it('a wet-only level opens wet; the coin is frozen and only shivers', () => {
    const L = levelById('8.1')!;
    L.way = 'wet';
    try {
      S().openLevel('8.1');
      expect(S().session!.way).toBe('wet');
      S().flipCoin();
      expect(S().session!.way).toBe('wet');
      expect(S().session!.coinNudge).toMatchObject({ frozen: true });
      expect(S().session!.coinNudge?.text).toBe('Frozen. This proof must be done the wet way.');
      expect(S().progress.coin).toBeUndefined();
      // par search never takes a dry rule there
      expect(setupLevel(L, unlocksByLevel().get('8.1')!).rules.has('DNE')).toBe(false);
      expect(setupLevel(L, unlocksByLevel().get('8.1')!).rules.has('DNI')).toBe(true);
    } finally {
      delete L.way;
    }
  });

  it('Revivification breaks a seal only once discovered, and never the wet way', () => {
    S().openLevel('8.8');
    const L = levelById('8.8')!;
    const play = () => {
      S().addBookPage(L.book[0]!);
      S().setPanel('seal');
      S().confirmPick(P('~@star4'));
      pick('projection', 0, 1);
      pick('annihilation', 2, 1);
    };
    play();
    S().closeSealWith('philosophersStone');
    expect(lines()).toHaveLength(4);
    won('8.3');
    S().openLevel('8.8');
    S().flipCoin();
    play();
    S().closeSealWith('philosophersStone');
    expect(lines()).toHaveLength(4);
    expect(S().session!.feedback).toMatchObject({ text: WET_REFUSAL });
    S().flipCoin(); // (refused: nothing dry on the proof yet, so it turns dry)
    expect(S().session!.way).toBe('dry');
    S().closeSealWith('philosophersStone');
    expect(S().session!.won).toBe(true);
  });

  it('Inversion with the coin wet: a jarred flask is refused at the tap, a jarred dumbbell is fitted', () => {
    won('8.7');
    S().openLevel('5.9');
    const st = current(S().session!);
    const extra: GameState = { ...st, lines: [...st.lines, prem('~(sel.lustrous & sel.glows)')] };
    useStore.setState({ session: { ...S().session!, way: 'wet', history: [extra], index: 0 } });
    S().turnCard('rectification');
    S().selectCard('rectification');
    expect(S().session!.card).toBe('inversion');
    S().clickRow(1);
    expect(S().session!.feedback).toMatchObject({ text: WET_REFUSAL });
    expect(lines()).toHaveLength(2);
    S().clickRow(0); // the jarred dumbbell: wet-safe, the card fits itself
    expect(lines()[2]!.source).toMatchObject({ rule: 'DEM' });
  });
});

describe('par search (Workbench v2 rules)', () => {
  it('6.3 Forge a Bond: nothing shorter than par 7 (the forged alembic, then Sublimation)', () => {
    const L = levelById('6.3')!;
    expect(L.par).toBe(7);
    const r = searchShortest(L, unlocksByLevel().get('6.3')!, 20000, undefined, { maxLines: 6 });
    expect(r.kind).not.toBe('shorter');
    expect(L.solution[6]!.source).toMatchObject({ rule: 'iffI', lines: [0, 5] });
  });

  it('8.1: Rectification offers both ways to the search', () => {
    const S8 = setupLevel(levelById('8.1')!, unlocksByLevel().get('8.1')!);
    expect(S8.rules.has('DNE') && S8.rules.has('DNI')).toBe(true);
  });
});

describe('the Workbench v2 curriculum export', () => {
  it('every model proof passes the Workbench v2 rules', () => {
    const bad = RAW_LEVELS.filter((R) => !R.workbook && checkProof(R.proof.map(rowToLine), { orderFree: levelById(R.id)?.orderFree }).length > 0).map((R) => R.id);
    expect(bad).toEqual([]);
  });

  it('the new pars, and 6.3 Forge a Bond', () => {
    const pars: Record<string, number> = { '6.3': 7, '6.7': 14, '6.9': 23, '7.9': 16, '10.2': 13, '10.6': 11, '10.8': 28 };
    for (const [id, par] of Object.entries(pars)) {
      const L = levelById(id)!;
      expect(L.par, id).toBe(par);
      expect(equals(L.solution[L.solution.length - 1]!.formula, L.goal), id).toBe(true);
    }
    expect(levelById('6.3')!.title).toBe('Forge a Bond');
  });

  it('Sublimation cites two steps; 8.2 Three Jars is the one wet-only level', () => {
    const iffI = RAW_LEVELS.flatMap((R) => R.proof).filter((r) => (r as { rule?: string }).rule === '<>I');
    expect(iffI.length).toBeGreaterThan(0);
    for (const r of iffI) expect((r as { cites: unknown[] }).cites.every((c) => typeof c === 'number')).toBe(true);
    expect(RAW_LEVELS.filter((R) => R.way === 'wet').map((R) => R.id)).toEqual(['8.2']);
    expect(LEVELS.length).toBeGreaterThan(0);
  });
});

describe('the save, v11 → v12', () => {
  it('earned Grimoire shortcuts become discovered backs (no discovery replayed); the Grimoire switch goes; stars are kept', () => {
    expect(SAVE_VERSION).toBe(14);
    const v11 = {
      progress: {
        v: 1,
        levels: { '5.5': { stars: 3, bestLines: 9 }, '8.2': { stars: 2, bestLines: 8 }, '8.3': { stars: 3, bestLines: 9 } },
        codex: ['colour(cit, yellow)'],
        deciphered: ['sun1'],
        cardsUsed: ['projection', 'rebis'],
        seen: { 'grimoire:descension': true },
        grimoireOff: true,
        tome: undefined,
        library: { books: { notebook: ['@open'], grimoire: ['@open', 'g:descension'], v5: ['@open'] }, last: { grimoire: 3, v5: 1 }, announce: ['grimoire'] },
      },
    };
    const { progress } = migrateProgress(v11, 11);
    // (v14: the old 8.2 and 8.3 are 8.3 and 8.4, after 8.2 Three Jars)
    expect(progress.levels).toEqual({ '5.5': { stars: 3, bestLines: 9 }, '8.3': { stars: 2, bestLines: 8 }, '8.4': { stars: 3, bestLines: 9 } });
    expect(progress.codex).toEqual(['colour(cit, yellow)']);
    expect((progress as { grimoireOff?: boolean }).grimoireOff).toBeUndefined();
    expect(progress.seen).toMatchObject({ 'grimoire:descension': true, 'back:descension': true, 'back:rebis': true, 'closer:philosophersStone': true });
    expect(progress.faces).toBeUndefined();
    expect(progress.coin).toBeUndefined();
    expect(discoveryOwed(progress)).toEqual([]);
    // the old Grimoire book is gone, cleanly: no books entry, no last page, no discovery moment owed
    expect(progress.library!.books).toEqual({ notebook: ['@open'], v5: ['@open'] });
    expect(progress.library!.last).toEqual({ v5: 1 });
    expect(progress.library!.announce).toEqual([]);
  });
});

describe('the save, v12 → v13: old bests rise to the new pars', () => {
  const base = { v: 1, codex: [], deciphered: [], cardsUsed: [] };
  it('the table is every level whose par rose, and matches the curriculum', () => {
    expect(Object.keys(PAR_CHANGED_V13).sort()).toEqual(['10.2', '10.6', '10.8', '6.7', '6.9', '7.9']);
    for (const [id, { from, to }] of Object.entries(PAR_CHANGED_V13)) {
      expect(levelById(id)!.par, id).toBe(to);
      expect(to - from, id).toBe(2);
    }
  });

  it('a best under the new par becomes the new par; stars are kept; its stamps go', () => {
    const v12 = {
      progress: {
        ...base,
        levels: { '6.7': { stars: 3, bestLines: 12 }, '7.9': { stars: 2, bestLines: 11 }, '10.6': { stars: 3, bestLines: 9 }, '6.9': { stars: 1, bestLines: 30 }, '5.5': { stars: 3, bestLines: 7 } },
        underParBy: { '7.9': { descension: 11 }, '5.5': { descension: 7 } },
        masterStamp: ['10.6', '9.9'],
      },
    };
    const { progress } = migrateProgress(v12, 12);
    expect(progress.levels['6.7']).toEqual({ stars: 3, bestLines: 14 });
    expect(progress.levels['7.9']).toEqual({ stars: 2, bestLines: 16 });
    expect(progress.levels['10.6']).toEqual({ stars: 3, bestLines: 11 });
    // a best over the new par is untouched, and so is a level whose par did not change
    expect(progress.levels['6.9']).toEqual({ stars: 1, bestLines: 30 });
    expect(progress.levels['5.5']).toEqual({ stars: 3, bestLines: 7 });
    expect(progress.underParBy).toEqual({ '5.5': { descension: 7 } });
    expect(progress.masterStamp).toEqual(['9.9']);
    // unplayed levels stay unplayed
    expect(progress.levels['10.8']).toBeUndefined();
  });

  it('a v13 save is left alone', () => {
    const v13 = { progress: { ...base, levels: { '6.7': { stars: 3, bestLines: 13 } }, underParBy: { '6.7': { descension: 13 } } } };
    const { progress } = migrateProgress(v13, 13);
    expect(progress.levels['6.7']).toEqual({ stars: 3, bestLines: 13 });
    expect(progress.underParBy).toEqual({ '6.7': { descension: 13 } });
  });
});

describe('8.2 Three Jars: the frozen coin’s first level (wet only)', () => {
  it('opens wet, frozen; Rectification on ⊣ (¬¬I); the dry lift and Revivification are refused; the wet way wins at par 5', () => {
    S().openLevel('8.2');
    const L = levelById('8.2')!;
    expect(L.title).toBe('Three Jars');
    expect(L.par).toBe(5);
    expect(S().session!.way).toBe('wet');
    expect(S().progress.dirs?.rectification).toBe('back');
    // the coin will not flip: it shivers, frozen
    S().flipCoin();
    expect(S().session!.way).toBe('wet');
    expect(S().session!.coinNudge).toMatchObject({ frozen: true });
    // the dry way's quick lift (¬¬E on the three jars) is refused
    S().setCardDirOnly('rectification', 'fwd');
    pick('rectification', 0);
    expect(lines()).toHaveLength(1);
    expect(S().session!.feedback).toMatchObject({ text: WET_REFUSAL });
    S().setCardDirOnly('rectification', 'back');
    // seal the fire; Revivification (discovered or not) never breaks a seal here
    S().setPanel('seal');
    S().confirmPick(P('sil.fire'));
    S().closeSealWith('philosophersStone');
    expect(lines()).toHaveLength(2);
    // cover it with two jars (¬¬I), let the three jars rot it, then Calcination
    pick('rectification', 1);
    expect(lines()[2]!.source).toMatchObject({ rule: 'DNI', lines: [1] });
    pick('annihilation', 0, 2);
    S().closeSealWith('calcination');
    expect(S().session!.won).toBe(true);
    expect(lines()).toHaveLength(5);
    expect(checkProof(lines())).toEqual([]);
  });

  it('a short tip the first time the frozen coin appears, pointing at the coin', async () => {
    const { coachFor } = await import('../src/levels/tutorial');
    const { whatsNew } = await import('../src/levels/whatsNew');
    expect(whatsNew(levelById('8.2')!).map((s) => s.id)).toContain('frozen');
    expect(LEVELS.filter((l) => whatsNew(l).some((s) => s.id === 'frozen')).map((l) => l.id)).toEqual(['8.2']);
    useStore.setState({ progress: { ...S().progress, tutorial: { ...S().progress.tutorial!, off: false, tips: true } } });
    S().openLevel('8.2');
    const v = coachFor(levelById('8.2')!, S().session!, S().progress);
    expect(v).toMatchObject({ kind: 'tip', anchor: 'coin' });
    expect((v as { text: string }).text).toMatch(/frozen/);
  });
});

describe('the save, v13 → v14: Opus 8 renumbered around 8.2 Three Jars', () => {
  const old = () => ({
    progress: {
      v: 1,
      codex: ['colour(cit, yellow)'],
      deciphered: [],
      cardsUsed: ['rectification'],
      levels: { '8.1': { stars: 3, bestLines: 2 }, '8.2': { stars: 3, bestLines: 7 }, '8.4': { stars: 2, bestLines: 12 }, '8.9': { stars: 3, bestLines: 9 }, '7.8': { stars: 3, bestLines: 8 } },
      wetWay: ['8.2', '8.8'],
      underParBy: { '8.5': { rebis: 8 } },
      wins: { '8.2': [{ n: 7, cards: ['rectification'], rules: ['DNE'], tests: 0, recalls: 0, pages: 1, seals: 1, hint: 0, day: '2026-12-12' }] },
      seen: { 'dooropen:door2': true, 'incard:8.4': true, 'back:rebis': true },
      achievements: { 'one-drop': '2026-12-12' },
    } as never,
  });

  it('every old 8.2–8.9 id moves up one, highest first; the new 8.2 starts unplayed; other levels and facts keep', () => {
    const { progress } = migrateProgress(old(), 13);
    expect(progress.levels).toEqual({ '8.1': { stars: 3, bestLines: 2 }, '8.3': { stars: 3, bestLines: 7 }, '8.5': { stars: 2, bestLines: 12 }, '8.10': { stars: 3, bestLines: 9 }, '7.8': { stars: 3, bestLines: 8 } });
    expect(progress.levels['8.2']).toBeUndefined();
    expect(progress.wetWay).toEqual(['8.3', '8.9']);
    expect(progress.underParBy).toEqual({ '8.6': { rebis: 8 } });
    expect(Object.keys(progress.wins!)).toEqual(['8.3']);
    expect(progress.seen).toMatchObject({ 'dooropen:door2': true, 'incard:8.5': true, 'back:rebis': true });
    expect(progress.seen?.['incard:8.4']).toBeUndefined();
    expect(progress.achievements).toEqual({ 'one-drop': '2026-12-12' });
    expect(progress.codex).toEqual(['colour(cit, yellow)']);
    expect(progress.seen?.['secret:B.1']).toBeUndefined();
  });

  it('a save that had opened B.1 keeps it open, though it has not played the new 8.2', async () => {
    const levels: Record<string, { stars: number; bestLines: number }> = {};
    ['8.1', '8.2', '8.3', '8.4', '8.5', '8.6', '8.7', '8.8', '8.9'].forEach((id, k) => (levels[id] = { stars: 3, bestLines: levelById(['8.1', '8.3', '8.4', '8.5', '8.6', '8.7', '8.8', '8.9', '8.10'][k]!)!.par }));
    const { progress } = migrateProgress({ progress: { v: 1, codex: [], deciphered: [], cardsUsed: [], levels } as never }, 13);
    expect(progress.levels['8.2']).toBeUndefined();
    expect(progress.seen?.['secret:B.1']).toBe(true);
    const { secretShown } = await import('../src/ui/Opus8Screens');
    expect(secretShown(progress)).toBe(true);
    // a new player still needs 8.2 at par
    const fresh = { ...progress, seen: {} };
    expect(secretShown(fresh)).toBe(false);
  });

  it('a v14 save is left alone', () => {
    const { progress } = migrateProgress({ progress: { v: 1, codex: [], deciphered: [], cardsUsed: [], levels: { '8.2': { stars: 3, bestLines: 5 } } } as never }, 14);
    expect(progress.levels).toEqual({ '8.2': { stars: 3, bestLines: 5 } });
  });
});
