// @vitest-environment jsdom
/**
 * Opus 7 (Turba Lapidum): honesty facts, testimony lines used by Cibation, Take the oath, wet ink (Copy the words,
 * 7.3's pre-placed line) and its taint (seals through their last line only), blotting and renumbering, the dry-goal
 * rule, par counting dry lines, the speech cards, the Roll of the Assembly, the plates and session intros, 7.5's
 * reused retort, gating, the deciphers (✶Ⅱ in 7.4, ✶Ⅲ in 7.7), Sealed Door II and the 7.3 discussion card.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { type Formula, equals, key, show } from '../src/core/formula';
import { parse } from '../src/core/parse';
import { addClaim, addOath, goalOnlyWet, initialState, isSolved, lineCount, reusableRetort, rollLearned, wetCount } from '../src/core/game';
import { type Line, blot, checkProof, dryLineCount, proves, wetLines } from '../src/core/proof';
import { HONESTY, atomFromKey, atomKey, readFormula, truth } from '../src/core/world';
import { taintedLines } from '../src/art/w7Ink';
import { honestyParts } from '../src/art/w7Honesty';
import { LEVELS, PLAYABLE_WORLDS, UNSUPPORTED_LEVELS, levelById, parseC } from '../src/levels';
import { DISCUSSION, SEALED_DOORS } from '../src/levels/opus5';
import { crumbTitle, hasIntro7, shortTitle } from '../src/levels/opus7';
import { whatsNew } from '../src/levels/whatsNew';
import { current, recallable, useStore } from '../src/state/store';
import { afterWinKeys } from '../src/ui/Opus5Screens';
import { maskState } from '../src/ui/Opus7Screens';
import { Play } from '../src/ui/Play';

const S = () => useStore.getState();
const st = () => current(S().session!);
const lines = () => st().lines;
const P = parseC;
const prem = (f: string): Line => ({ formula: P(f), depth: 0, source: { kind: 'premise' } });
let div: HTMLDivElement | undefined;
let root: Root | undefined;

beforeAll(() => {
  Object.defineProperty(window, 'innerWidth', { value: 1280, configurable: true, writable: true });
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
    observe() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView = () => {};
  (globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});
beforeEach(() => S().resetProgress());
afterEach(() => {
  if (root) act(() => root!.unmount());
  div?.remove();
  root = undefined;
  div = undefined;
});
function mount() {
  div = document.createElement('div');
  document.body.appendChild(div);
  root = createRoot(div);
  act(() => root!.render(<Play />));
}
const click = (el: Element | null | undefined) => {
  expect(el, 'element to click').toBeTruthy();
  act(() => (el as HTMLElement).click());
};

/** win every level before `id` (as a returning player would have), so its Recall knows what the campaign knows */
function openFresh(id: string) {
  S().openLevel(id);
}

describe('honesty facts', () => {
  it('hon.<session>.<mask> is an atom of its own, read "the Lion speaks truly", true per session (world.py HON)', () => {
    const a = atomFromKey('hon.s4.lion');
    expect(a).toEqual({ kind: 'atom', pred: 'hon', args: ['s4', 'lion'] });
    expect(atomKey(a)).toBe('hon.s4.lion');
    expect(honestyParts(a)).toEqual({ session: 's4', mask: 'lion' });
    expect(truth(a)).toBe(true);
    expect(truth(atomFromKey('hon.s4.peacock'))).toBe(false);
    expect(truth(atomFromKey('hon.s9.unicorn'))).toBe(false);
    expect(Object.keys(HONESTY)).toHaveLength(21);
    expect(readFormula(a)).toBe('The Lion speaks truly');
    expect(readFormula(P('~hon.s4.peacock'))).toBe('The Peacock speaks falsely');
    expect(readFormula(P('~hon.s4.peacock > hon.s4.lion'))).toBe('If the Peacock speaks falsely, then the Lion speaks truly');
    // the codex key round-trips through the parser
    expect(equals(parse(key(a)), a)).toBe(true);
    expect(() => atomFromKey('hon.s4.dragon')).toThrow();
  });

  it('honesty is never tested: the checker rejects a test line of it (and its bell jar)', () => {
    for (const f of ['hon.s2.eagle', '~hon.s2.eagle']) {
      const proof: Line[] = [{ formula: P(f), depth: 0, source: { kind: 'test', prop: 'honesty', value: true } }];
      expect(checkProof(proof).map((d) => d.message)).toContain('No instrument can test a mask’s honesty.');
    }
    // and no level's bench, instrument list or Recall offers it
    for (const L of LEVELS.filter((l) => l.world === 7)) {
      expect(L.materials).not.toContain('turba');
      expect(L.knownAtStart.some((k) => (k.kind === 'not' ? k.arg : k).kind === 'atom' && ((k.kind === 'not' ? k.arg : k) as { pred: string }).pred === 'hon')).toBe(false);
    }
  });
});

describe('the Opus 7 levels load and are playable', () => {
  it('no level is skipped any more; Opus 7 is in the level list, 12 levels; Opus 8 is not', () => {
    expect(UNSUPPORTED_LEVELS).toEqual([]);
    expect(PLAYABLE_WORLDS.has(7)).toBe(true);
    expect(PLAYABLE_WORLDS.has(8)).toBe(false);
    expect(LEVELS.filter((l) => l.world === 7).map((l) => l.id)).toEqual(['7.1', '7.2', '7.3', '7.4', '7.5', '7.6', '7.7', '7.8', '7.9', '7.10', '7.11', '7.12']);
  });

  it('speech cards: Sessions I–III have their testimonies as givens; from IV they wait as oaths; 7.11’s Eagle has nothing to weigh', () => {
    const L1 = levelById('7.1')!;
    expect(L1.session).toBe('s1');
    expect(L1.speech.map((s) => [s.mask, s.given, !!s.testimony])).toEqual([
      ['lion', true, true],
      ['eagle', false, false],
    ]);
    const L4 = levelById('7.4')!;
    expect(L4.speech.every((s) => s.testimony && !s.given)).toBe(true);
    expect(equals(L4.speech[0]!.claim!, P('(rub.fire & rub.red) > @star3'))).toBe(true);
    const L11 = levelById('7.11')!;
    expect(L11.speech.find((s) => s.mask === 'eagle')!.testimony).toBeNull();
    expect(levelById('7.12')!.speech.map((s) => s.mask)).toEqual(['dragon', 'unicorn', 'stag', 'lion']);
    expect(levelById('7.3')!.claims.map((c) => [show(c.formula), c.mask])).toEqual([['hardness(gol, nail)', 'lion']]);
  });

  it('titles: the crumb drops "Session"; Next says "Session IV"; plates keep theirs', () => {
    expect(crumbTitle(levelById('7.4')!)).toBe('IV · The Lion’s Recipe'.replace('’', "'"));
    expect(shortTitle(levelById('7.4')!)).toBe('Session IV');
    expect(shortTitle(levelById('7.5')!)).toBe('Plate · Reverse Factoring');
    expect(crumbTitle(levelById('6.3')!)).toBe(levelById('6.3')!.title);
  });
});

describe('testimony lines: Cibation on "X speaks truly ↔ words"', () => {
  it('7.1: Recall Ruby is red, Cibation: the Lion speaks truly; won at par; the Roll learns it, the codex does not', () => {
    openFresh('7.1');
    const L = levelById('7.1')!;
    const red = recallable(L, S().progress.codex).find((f) => equals(f, P('rub.red')))!;
    S().recall(red, 'colour');
    S().selectCard('bondCrossL');
    S().clickRow(0);
    S().clickRow(1);
    expect(equals(lines()[2]!.formula, P('hon.s1.lion'))).toBe(true);
    expect(S().session!.won).toBe(true);
    expect(S().progress.levels['7.1']!.stars).toBe(3);
    expect(S().progress.roll).toEqual({ 'hon.s1.lion': true });
    expect(S().progress.codex.some((k) => k.startsWith('hon'))).toBe(false);
    // the portrait follows the proof
    expect(maskState(L, st(), S().progress, 'lion')).toBe('truly');
    expect(maskState(L, st(), S().progress, 'eagle')).toBe('unknown');
  });
});

describe('Take the oath', () => {
  it('writes the testimony on the outer sheet, dry, once per mask; it counts like a book page', () => {
    openFresh('7.4');
    S().takeOath('peacock');
    expect(lines()[1]!.source).toEqual({ kind: 'oath', mask: 'peacock' });
    expect(equals(lines()[1]!.formula, P('hon.s4.peacock <> rub.nail'))).toBe(true);
    S().takeOath('peacock');
    expect(lines()).toHaveLength(2);
    expect(S().session!.feedback).toMatchObject({ kind: 'note', text: 'That oath is already on your sheet.' });
    expect(lineCount(st())).toBe(2);
    // inside an open seal, the oath lands above it (like a book page)
    S().openSealWith(P('hon.s4.peacock'));
    S().takeOath('lion');
    expect(lines().map((l) => [l.source.kind, l.depth])).toEqual([
      ['premise', 0],
      ['oath', 0],
      ['oath', 0],
      ['assume', 1],
    ]);
    expect(checkProof(lines())).toEqual([]);
  });

  it('is refused for a testimony that is already a given (I–III) and for a jibe with nothing to weigh (7.11 Eagle)', () => {
    openFresh('7.1');
    S().takeOath('lion');
    S().takeOath('eagle');
    expect(lines()).toHaveLength(1);
    openFresh('7.11');
    S().takeOath('eagle');
    S().copyWords('eagle');
    expect(lines()).toHaveLength(0);
    // the checker: a testimony inside a seal is refused
    const bad: Line[] = [
      { formula: P('hon.s4.lion'), depth: 1, source: { kind: 'assume' } },
      { formula: P('hon.s4.peacock <> rub.nail'), depth: 1, source: { kind: 'oath', mask: 'peacock' } },
    ];
    expect(checkProof(bad).length).toBeGreaterThan(0);
  });
});

describe('wet ink', () => {
  const claim = (f: string, depth = 0): Line => ({ formula: P(f), depth, source: { kind: 'claim', mask: 'lion' } });
  const rule = (f: string, depth: number, r: 'iffE' | 'notE' | 'notI' | 'R' | 'impE', ls: number[], sps: [number, number][] = []): Line => ({
    formula: P(f),
    depth,
    source: { kind: 'rule', rule: r, lines: ls, subproofs: sps },
  });

  it('a claim is wet; a line citing a wet line directly is wet; a seal counts only through its last line', () => {
    // 7.4: a copied recipe inside the Peacock's seal: the seal closes dry
    const proof: Line[] = [
      prem('hon.s4.peacock <> rub.nail'),
      { formula: P('~rub.nail'), depth: 0, source: { kind: 'test', prop: 'hardness', value: true } },
      { formula: P('hon.s4.peacock'), depth: 1, source: { kind: 'assume' } },
      claim('(rub.fire & rub.red) > @star3', 1),
      rule('rub.nail', 1, 'iffE', [0, 2]),
      rule('#', 1, 'notE', [4, 1]),
      rule('~hon.s4.peacock', 0, 'notI', [], [[2, 5]]),
    ];
    expect(checkProof(proof)).toEqual([]);
    expect([...wetLines(proof)]).toEqual([3]);
    expect(dryLineCount(proof)).toBe(6);
    // the same, but the seal's last line is the wet one (Pelican of it): the seal closes wet
    const wetEnd: Line[] = [
      prem('hon.s2.eagle <> rub.blue'),
      { formula: P('hon.s2.eagle'), depth: 1, source: { kind: 'assume' } },
      claim('rub.blue', 1),
      rule('rub.blue', 1, 'R', [2]),
      { formula: P('hon.s2.eagle > rub.blue'), depth: 0, source: { kind: 'rule', rule: 'impI', lines: [], subproofs: [[1, 3]] } },
    ];
    expect(checkProof(wetEnd)).toEqual([]);
    expect([...wetLines(wetEnd)]).toEqual([2, 3, 4]);
    // the designer's reference (art/w7Ink.taintedLines) agrees
    for (const pr of [proof, wetEnd]) {
      const ref = taintedLines(
        pr.map((l, i) => ({
          n: i + 1,
          claim: l.source.kind === 'claim',
          cites: l.source.kind === 'rule' ? l.source.lines.map((k) => k + 1) : [],
          seals: l.source.kind === 'rule' ? l.source.subproofs.map(([a, b]) => [a + 1, b + 1] as const) : [],
        })),
      );
      expect([...ref].map((n) => n - 1).sort()).toEqual([...wetLines(pr)].sort());
    }
  });

  it('blotting removes the wet lines and renumbers every citation; the blotted sheet still checks', () => {
    const L = levelById('7.3')!;
    const b = blot(L.solution);
    expect(b.proof).toHaveLength(7);
    expect(b.map).toEqual([null, 0, 1, 2, 3, 4, 5, 6]);
    expect(checkProof(b.proof)).toEqual([]);
    expect(b.proof[6]!.source).toMatchObject({ kind: 'rule', rule: 'iffE', lines: [0, 5] });
    expect(proves(b.proof, L.goal)).toBe(true);
  });

  it('7.3: the goal sits on line 1 in wet ink and the level is not won; a goal reached through the ink does not count', () => {
    openFresh('7.3');
    expect(lines()[0]!.source).toEqual({ kind: 'claim', mask: 'lion' });
    expect(S().session!.won).toBe(false);
    expect(goalOnlyWet(st(), levelById('7.3')!.goal)).toBe(0);
    // the trap: Cibation 2, 1 gives "the Lion speaks truly", wet; feeding it back gives the goal, wet
    S().selectCard('bondCrossL');
    S().clickRow(1);
    S().clickRow(0);
    expect(wetLines(lines()).has(4)).toBe(true);
    expect(S().session!.feedback).toMatchObject({ kind: 'archivist' });
    S().selectCard('bondCrossL');
    S().clickRow(1);
    S().clickRow(4);
    expect(equals(lines()[5]!.formula, P('gol.nail'))).toBe(true);
    expect(wetLines(lines()).has(5)).toBe(true);
    expect(S().session!.won).toBe(false);
    expect(isSolved(st(), P('gol.nail'))).toBe(false);
    expect(lineCount(st())).toBe(3);
    expect(wetCount(st())).toBe(3);
    // wet ink never enters the codex or the Roll
    expect(rollLearned(st())).toEqual({});
  });

  it('Copy the words writes the words in wet ink at the cursor (inside an open seal); par counts dry lines only (7.4 at par with a copy)', () => {
    openFresh('7.4');
    const L = levelById('7.4')!;
    S().takeOath('lion');
    S().takeOath('peacock');
    expect(S().runTest()).toBe(true);
    S().addTestResult(P('~rub.nail'), 'hardness', true);
    S().openSealWith(P('hon.s4.peacock'));
    S().copyWords('lion');
    expect(lines()[5]).toMatchObject({ depth: 1, source: { kind: 'claim', mask: 'lion' } });
    const play = (card: Parameters<ReturnType<typeof S>['selectCard']>[0], rows: number[]) => {
      S().selectCard(card);
      rows.forEach((r) => S().clickRow(r));
    };
    play('bondCrossL', [2, 4]);
    play('annihilation', [6, 3]);
    S().closeSealWith('calcination');
    expect(wetLines(lines())).toEqual(new Set([5]));
    play('projection', [0, 8]);
    play('bondCrossL', [1, 9]);
    S().recallMany([P('rub.fire'), P('rub.red')], ['element', 'colour']);
    play('projection', [10, 11]);
    expect(S().session!.won).toBe(true);
    expect(lines()).toHaveLength(13);
    expect(lineCount(st())).toBe(12);
    expect(S().progress.levels['7.4']).toEqual({ stars: 3, bestLines: 12 });
    // ✶Ⅱ deciphered (Ruby is ruled by the fixed stars); the Peacock unmasked and the Lion cleared on the Roll
    expect(S().progress.deciphered).toContain('star3');
    expect(S().progress.roll).toMatchObject({ 'hon.s4.peacock': false, 'hon.s4.lion': true });
    expect(maskState(L, st(), S().progress, 'peacock')).toBe('falsely');
  });

  it('wet ink never deciphers a sign', () => {
    const s0 = initialState({ givens: [] });
    const s1 = addClaim(s0, P('@star1'), 'swan');
    expect(s1.lines[0]!.source.kind).toBe('claim');
    const r = addOath(s1, P('hon.s6.swan <> (@star1 + sap.red)'), 'swan');
    expect(r.ok).toBe(true);
    expect(goalOnlyWet(s1, P('@star1'))).toBe(0);
  });
});

describe('7.5: one closed seal serves two Twin Retorts', () => {
  it('Twin Retorts on a dumbbell whose bulb a closed seal already assumes offer to reuse it; par 11', () => {
    openFresh('7.5');
    const L = levelById('7.5')!;
    S().addBookPage(L.book[0]!);
    S().selectCard('separation');
    S().clickRow(0);
    S().chooseMake(0);
    S().selectCard('separation');
    S().clickRow(0);
    S().chooseMake(1);
    S().selectCard('twinRetorts');
    S().clickRow(1);
    expect(S().session!.reuseOffer ?? null).toBeNull();
    S().selectCard('dissolution');
    S().clickRow(3);
    S().chooseMake(0);
    S().chooseFree('sq', P('sil.white & sil.lustrous'));
    S().setActiveRetort(0, 1);
    expect(reusableRetort(st(), 2)).toEqual({ side: 0, seal: [3, 4] });
    S().selectCard('twinRetorts');
    S().clickRow(2);
    expect(S().session!.reuseOffer).toEqual({ or: 2, side: 0, seal: [3, 4] });
    S().answerReuse(true);
    expect(lines()[6]).toMatchObject({ depth: 2, source: { kind: 'assume' } });
    expect(st().pairs![1]).toMatchObject({ reused: 0, starts: [3, 6], active: 1 });
    S().selectCard('conjunction');
    S().clickRow(5);
    S().clickRow(6);
    S().selectCard('dissolution');
    S().clickRow(7);
    S().chooseMake(1);
    S().chooseFree('sq', P('@moon3'));
    S().closeRetorts(1);
    expect(lines()[9]).toMatchObject({ depth: 1, source: { kind: 'rule', rule: 'orE', lines: [2], subproofs: [[3, 4], [6, 8]] } });
    S().closeRetorts(0);
    expect(S().session!.won).toBe(true);
    expect(lines()).toHaveLength(11);
    expect(checkProof(lines())).toEqual([]);
  });

  it('"Two new retorts" opens both, as before', () => {
    openFresh('7.5');
    S().addBookPage(levelById('7.5')!.book[0]!);
    S().selectCard('separation');
    S().clickRow(0);
    S().chooseMake(0);
    S().selectCard('separation');
    S().clickRow(0);
    S().chooseMake(1);
    S().selectCard('twinRetorts');
    S().clickRow(1);
    S().setActiveRetort(0, 1);
    S().selectCard('twinRetorts');
    S().clickRow(2);
    S().answerReuse(false);
    expect(st().pairs).toHaveLength(2);
    expect(st().pairs![1]!.reused).toBeUndefined();
  });
});

describe('screens', () => {
  it('each session opens with its intro card, each recess with its plate, until first won', () => {
    for (const id of ['7.1', '7.4', '7.12']) expect(hasIntro7(id)).toBe(true);
    for (const id of ['7.5', '7.8', '7.10']) expect(hasIntro7(id)).toBe(true);
    openFresh('7.4');
    expect(S().session!.introCard).toBe('pending');
    mount();
    expect(div!.querySelector('.w7intro h2')!.textContent).toContain('Session IV');
    expect(div!.querySelector('.w7intro')!.textContent).toContain('Take your seat');
    click(div!.querySelector('.w7intro .btn.primary'));
    expect(S().session!.introCard).toBe('done');
    // the plate
    act(() => S().openLevel('7.5'));
    expect(div!.querySelector('.w7plate .w7motto')!.textContent).toContain('SOLVE BIS');
    click(div!.querySelector('.w7plate .btn.primary'));
    expect(div!.querySelector('.w7plate')).toBeNull();
  });

  it('the speech cards: Take the oath writes the line, then reads "Oath taken · line N"; Copy the words writes wet ink', () => {
    openFresh('7.4');
    S().setIntroCard('done');
    mount();
    const card = () => div!.querySelector('.w7speech:not(.folded)')!;
    expect(card().textContent).toContain('The Lion');
    expect(div!.querySelector('.w7ruling')!.textContent).toContain('The Assembly rules');
    click(card().querySelector('.w7oath'));
    expect(lines()[1]!.source).toEqual({ kind: 'oath', mask: 'lion' });
    expect(card().querySelector('.w7oath')!.textContent).toContain('Oath taken · line 2');
    click(card().querySelector('.w7copy'));
    expect(lines()[2]!.source.kind).toBe('claim');
    expect(div!.querySelector('.row.w7wet')).toBeTruthy();
    expect(div!.querySelector('.linecount')!.textContent).toContain('+1 wet');
    // the wet row says so to a screen reader
    expect(div!.querySelector('.row.w7wet')!.getAttribute('aria-description')).toBe('wet ink: does not count');
    // opening the Peacock's card folds the Lion's
    click(div!.querySelector('.w7speech.folded .w7chev'));
    expect(card().textContent).toContain('The Peacock');
  });

  it('7.11: the Eagle’s card has its oath button disabled, “Nothing here to weigh”', () => {
    openFresh('7.11');
    S().setIntroCard('done');
    mount();
    click(div!.querySelector('.w7speech.folded .w7chev'));
    const b = div!.querySelector<HTMLButtonElement>('.w7speech:not(.folded) .w7oath')!;
    expect(b.textContent).toContain('Nothing here to weigh');
    expect(b.disabled).toBe(true);
    expect(div!.querySelector('.w7speech:not(.folded) .w7copy')).toBeNull();
  });

  it('Sessions I–III: folded cards with no buttons, "on your sheet"', () => {
    openFresh('7.2');
    S().setIntroCard('done');
    mount();
    expect(div!.querySelectorAll('.w7speech.folded')).toHaveLength(2);
    expect(div!.querySelector('.w7oath, .w7copy, .w7chev')).toBeNull();
    expect(div!.textContent).toContain('on your sheet');
  });

  it('7.3: the wet goal message; the 7.3 discussion card; 7.8 brings Sealed Door II', () => {
    openFresh('7.3');
    S().setIntroCard('done');
    mount();
    expect(div!.querySelector('.goalrow.w7wetgoal')).toBeTruthy();
    expect(div!.querySelector('.w7goalmsg')!.textContent).toContain('only in wet ink');
    expect(DISCUSSION['7.3']!.title).toContain('The Lion said so');
    expect(afterWinKeys(levelById('7.3')!)).toEqual(['talk:7.3']);
    expect(SEALED_DOORS.find((d) => d.after === '7.8')).toMatchObject({ id: 'door2', opensIn: '8.4' });
    expect(afterWinKeys(levelById('7.8')!)).toEqual(['door:door2']);
  });

  it('the Roll of the Assembly lists each session; slots fill only from winning sheets', () => {
    S().openLevel('7.2');
    S().runTest();
    S().addTestResult(P('~rub.blue'), 'colour', true);
    S().openSealWith(P('hon.s2.eagle'));
    S().selectCard('bondCrossL');
    S().clickRow(0);
    S().clickRow(2);
    S().selectCard('annihilation');
    S().clickRow(3);
    S().clickRow(1);
    S().closeSealWith('calcination');
    expect(S().session!.won).toBe(true);
    expect(S().progress.roll).toEqual({ 'hon.s2.eagle': false });
    act(() => S().toLevelSelect());
    div = document.createElement('div');
    document.body.appendChild(div);
    root = createRoot(div);
    act(() => root!.render(<RollHost />));
    const rows = div.querySelectorAll('.w7rs');
    expect(rows).toHaveLength(9);
    expect(rows[1]!.textContent).toContain('the Forger');
    expect(rows[1]!.textContent).toContain('not proved'); // the Lion of Session II
    expect(rows[0]!.textContent).toContain('The Assembly has not sat yet.');
  });
});

describe('spotlight and gating', () => {
  it('7.1 spotlights the masks; 7.4 Take the oath (first) and Copy the words', () => {
    expect(whatsNew(levelById('7.1')!).map((s) => s.id)).toContain('speech');
    const w4 = whatsNew(levelById('7.4')!);
    expect(w4.find((s) => s.primary)!.id).toBe('oath');
    expect(w4.map((s) => s.id)).toContain('copy');
  });

  it('deciphers per the plan: ✶Ⅱ (Ruby) in 7.4, ✶Ⅲ (Sapphire) in 7.7', () => {
    expect(levelById('7.4')!.deciphers).toEqual(['star3']);
    expect(levelById('7.7')!.deciphers).toEqual(['star1']);
    expect(levelById('7.8')!.decipheredAtStart).toEqual(expect.arrayContaining(['star3', 'star1']));
  });

  it('the Grimoire is in the recipe box in Opus 7 (Precipitation under-par routes)', () => {
    S().openLevel('5.8');
    // earn it the quick way: mark 5.8 won
    useStore.setState({ progress: { ...S().progress, levels: { ...S().progress.levels, '5.5': { stars: 3, bestLines: 6 }, '5.8': { stars: 3, bestLines: 8 } } } });
    S().openLevel('7.6');
    expect(S().session!.grimoire).toContain('precipitation');
    // the 8-line Grimoire run: under par 11
    S().takeOath('swan');
    const L = levelById('7.6')!;
    for (const f of ['~sel.lustrous', '~sel.glows']) S().recall(recallable(L, S().progress.codex).find((g) => equals(g, P(f)))!, f.includes('lustrous') ? 'lustre' : 'light');
    S().openSealWith(P('hon.s5.swan'));
    S().selectCard('bondCrossL');
    S().clickRow(0);
    S().clickRow(3);
    S().selectCard('precipitation');
    S().clickRow(4);
    S().clickRow(1);
    expect(equals(lines()[5]!.formula, P('sel.glows'))).toBe(true);
    S().selectCard('annihilation');
    S().clickRow(5);
    S().clickRow(2);
    S().closeSealWith('calcination');
    expect(S().session!.won).toBe(true);
    expect(S().progress.levels['7.6']).toEqual({ stars: 3, bestLines: 8 });
    expect(S().progress.roll).toMatchObject({ 'hon.s5.swan': false });
  });
});

import { RollPage } from '../src/ui/Opus7Screens';
function RollHost() {
  return <RollPage onClose={() => {}} />;
}

void key;
void ({} as Formula);
