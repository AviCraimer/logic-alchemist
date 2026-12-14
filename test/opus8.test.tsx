// @vitest-environment jsdom
/**
 * Opus 8 (The Philosopher's Stone): Purification (DNE, the one basic classical card), the Stone mark and the Pure
 * challenges, the Grimoire shortcuts Revivification (IP, 8.2), Rebis (LEM, 8.3) and Inversion (De Morgan, 8.6:
 * earn, use, under par), the Sealed Doors opening (8.1, 8.4), the Liber Mutus, the ✶Ⅳ decipher (8.7), the finale
 * after 8.9 and the secret level B.1 (its gate).
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { leafIndexOf, volumeOf } from '../src/levels/volumes';
import { readFormula as readFormulaW } from '../src/core/world';
import { type Formula, equals, show } from '../src/core/formula';
import { type Line, checkProof, proves, dryWayLines } from '../src/core/proof';
import { GRIMOIRE, RECIPES, type RecipeId, bind, emptyBinding, fire, shownCard, turnsOf } from '../src/core/recipes';
import { LEVELS, levelById, parseC, rowToLine } from '../src/levels';
import { INTROS } from '../src/levels/intros';
import { HOWTO } from '../src/levels/tutorial';
import { whatsNew } from '../src/levels/whatsNew';
import { OPUS8_MAIN, WET_WAY_CHALLENGE, SECRET_LEVEL, atParCount, proofWetWay, secretUnlocked, dryWayMarks } from '../src/levels/opus8';
import { DRY_WAY_SEEN, GOAL_JAR_LABEL, current, decipheredNow, earnedGrimoire, grimoireFor, grimoireUsed, migrateProgress, recallable, underParVia, useStore } from '../src/state/store';
import { LevelSelect, Play } from '../src/ui/Play';
import { owedScreen } from '../src/ui/Opus5Screens';
import { secretShown } from '../src/ui/Opus8Screens';
import { WAYS_COPY } from '../src/levels/waysCopy';

const S = () => useStore.getState();
const lines = () => current(S().session!).lines;
const P = parseC;
let div: HTMLDivElement | undefined;
let root: Root | undefined;

beforeAll(() => {
  Object.defineProperty(window, 'innerWidth', { value: 390, configurable: true });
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
function mount(what: 'play' | 'select' = 'play') {
  div = document.createElement('div');
  document.body.appendChild(div);
  root = createRoot(div);
  act(() => root!.render(what === 'play' ? <Play /> : <LevelSelect />));
}
const click = (el: Element | null | undefined) => act(() => (el as HTMLElement).click());
const text = () => div!.textContent ?? '';
const button = (label: string) => [...div!.querySelectorAll('button')].find((b) => b.textContent?.trim() === label);
/** mark levels won (stars 3, at par unless given), as a realistic save would */
function won(ids: string[], lines: Record<string, number> = {}) {
  const p = S().progress;
  const levels = { ...p.levels };
  for (const id of ids) levels[id] = { stars: 3, bestLines: lines[id] ?? levelById(id)!.par };
  useStore.setState({ progress: { ...p, levels } });
}
/** a curriculum listing ("f ; RULE ; cites", | for depth), as rows the game can read */
function listing(src: string): Line[] {
  return src
    .trim()
    .split('\n')
    .map((row) => {
      const [f0, rule, cites] = row.split(' ; ');
      const d = f0!.match(/^\|*/)![0].length;
      const cs = (cites ?? '')
        .split(',')
        .filter(Boolean)
        .map((c) => (c.includes('-') ? (c.split('-').map(Number) as [number, number]) : Number(c)));
      return rowToLine({ d, f: f0!.slice(d).trim(), rule: rule!.trim(), cites: cs });
    });
}
/** play a level's model proof through the store (the same moves the UI makes) */
function playModel(id: string) {
  S().openLevel(id);
  playSteps(id, 0);
  expect(S().session!.won, `${id} won`).toBe(true);
}
/** play the model proof's lines from..to-1 in the open level */
function playSteps(id: string, from: number, to = Infinity) {
  const L = levelById(id)!;
  for (const t of L.solution.slice(from, to)) {
    const src = t.source;
    if (src.kind === 'book') S().addBookPage(t.formula);
    else if (src.kind === 'recall') S().recall(t.formula, src.prop);
    else if (src.kind === 'assume') {
      S().setPanel('seal');
      S().confirmPick(t.formula);
    } else if (src.kind === 'rule' && (src.rule === 'notI' || src.rule === 'impI')) S().closeSealWith(src.rule === 'notI' ? 'calcination' : 'alembic');
    else if (src.kind === 'rule') {
      const CARD: Record<string, RecipeId> = { DNE: 'rectification', impE: 'projection', notE: 'annihilation', andI: 'conjunction', orI: 'dissolution', X: 'ashes', R: 'pelican' };
      const card = CARD[src.rule]!;
      expect(card, `${id}: ${src.rule}`).toBeDefined();
      S().selectCard(card);
      src.lines.forEach((row, k) => {
        S().pickIngredient(k);
        S().clickRow(row);
      });
      if (card === 'dissolution') {
        const f = t.formula as { left: Formula; right: Formula };
        const have = lines()[src.lines[0]!]!.formula;
        const left = equals(f.left, have);
        S().chooseMake(left ? 0 : 1);
        S().confirmPick(left ? f.right : f.left);
      }
      if (card === 'ashes') S().confirmPick(t.formula);
    }
  }
}

// ---------------------------------------------------------------- data
describe('Opus 8 in the game', () => {
  it('is playable: 8.1–8.9 and B.1 in order, The Philosopher’s Stone, each with an intro', () => {
    expect(LEVELS.filter((l) => l.world === 8).map((l) => l.id)).toEqual([...OPUS8_MAIN, 'B.1']);
    expect(levelById('8.7')!.title).toBe('The Ouroboros');
    expect(levelById('8.8')!.title).toBe('The Recipe Unmasked');
    expect(levelById('8.9')!.par).toBe(10);
    for (const id of [...OPUS8_MAIN, 'B.1']) expect(INTROS[id], id).toBeTruthy();
  });

  it('Purification is the one new basic card, from 8.1; Revivification is a Grimoire shortcut, never in a level’s own box', () => {
    expect(levelById('7.12')!.cards).not.toContain('rectification');
    for (const id of [...OPUS8_MAIN, 'B.1']) {
      expect(levelById(id)!.cards, id).toContain('rectification');
      expect(levelById(id)!.cards, id).not.toContain('philosophersStone');
    }
    expect(RECIPES.rectification.grimoire).toBeFalsy();
    expect(RECIPES.philosophersStone.grimoire).toBe(true);
    expect(GRIMOIRE.map((g) => [g.id, g.earnedIn])).toEqual([
      ['descension', '5.5'],
      ['precipitation', '5.8'],
      ['philosophersStone', '8.2'],
      ['rebis', '8.3'],
      ['inversion', '8.6'],
    ]);
    // the spotlight: Purification pulses in 8.1, with its How it works and in-card tip
    expect(whatsNew(levelById('8.1')!).map((s) => s.id)).toContain('card:rectification');
    expect(HOWTO.rectification).toBeTruthy();
    for (const g of ['philosophersStone', 'rebis', 'inversion'] as const) expect(HOWTO[g]!.from).toBe(GRIMOIRE.find((x) => x.id === g)!.earnedIn);
  });

  it('Inversion is one card on the rail with four shapes', () => {
    expect(turnsOf('inversion')).toEqual(['inversionOr', 'inversionBack', 'inversionBackOr']);
    for (const id of ['inversionOr', 'inversionBack', 'inversionBackOr'] as const) expect(shownCard(id)).toBe('inversion');
  });
});

// ---------------------------------------------------------------- the checker
describe('the checker: DNE, LEM, DeM', () => {
  it('Purification takes two jars off, never one, never backwards', () => {
    const base = listing('~~@salt1 ; BOOK');
    const dne = (f: string) => [...base, { formula: P(f), depth: 0, source: { kind: 'rule' as const, rule: 'DNE' as const, lines: [0], subproofs: [] } }];
    expect(checkProof(dne('@salt1'))).toEqual([]);
    expect(checkProof(dne('~@salt1'))).not.toEqual([]);
    expect(checkProof([...listing('~@salt1 ; BOOK'), { formula: P('@salt1'), depth: 0, source: { kind: 'rule', rule: 'DNE', lines: [0], subproofs: [] } }])).not.toEqual([]);
    expect(checkProof([...listing('@salt1 ; BOOK'), { formula: P('~~@salt1'), depth: 0, source: { kind: 'rule', rule: 'DNE', lines: [0], subproofs: [] } }])).not.toEqual([]);
  });

  it('the Grimoire routes of the curriculum (stars.py) check, prove their goals and are under par', () => {
    const routes: [string, string, number][] = [
      // the Library (Dec 11): 8.4's page is about the lodestone's element now (curriculum stars.py)
      ['8.4', `lod.earth > lod.lustrous ; BOOK
|lod.earth ; AS
|lod.lustrous ; >E ; 1,2
|~lod.earth + lod.lustrous ; +I ; 3
|~lod.earth ; AS
|~lod.earth + lod.lustrous ; +I ; 5
~lod.earth + lod.lustrous ; LEM ; 2-4,5-6`, 7],
      ['8.7', `~@star4 > @star4 ; BOOK
|~@star4 ; AS
|@star4 ; >E ; 1,2
|# ; ~E ; 3,2
@star4 ; IP ; 2-4`, 5],
      ['5.9', `~(sel.lustrous + sel.glows) ; GIVEN
~sel.lustrous & ~sel.glows ; DEM ; 1`, 2],
      ['5.10', `~sel.sun + ~sel.stars ; GIVEN
~(sel.sun & sel.stars) ; DEM ; 1`, 2],
    ];
    for (const [id, src, n] of routes) {
      const pr = listing(src);
      const L = levelById(id)!;
      expect(checkProof(pr, { orderFree: L.orderFree }), id).toEqual([]);
      expect(proves(pr, L.goal, { orderFree: L.orderFree }), id).toBe(true);
      expect(pr.length, id).toBe(n);
      expect(n).toBeLessThan(L.par);
    }
  });

  it('LEM needs a thing and its own bell jar; De Morgan rejects a wrong shape', () => {
    const bad = listing(`@star4 > lod.lustrous ; BOOK
|@star4 ; AS
|lod.lustrous ; >E ; 1,2
|~@star4 + lod.lustrous ; +I ; 3
|~lod.lustrous ; AS
|~@star4 + lod.lustrous ; +I ; 5`);
    expect(checkProof([...bad, { formula: P('~@star4 + lod.lustrous'), depth: 0, source: { kind: 'rule', rule: 'LEM', lines: [], subproofs: [[1, 3], [4, 5]] } }])).not.toEqual([]);
    const g = listing('~(sel.lustrous + sel.glows) ; GIVEN');
    expect(checkProof([...g, { formula: P('~sel.lustrous + ~sel.glows'), depth: 0, source: { kind: 'rule', rule: 'DEM', lines: [0], subproofs: [] } }])).not.toEqual([]);
  });

  it('the Stone mark spreads like wet ink: a drop, what cites it, a seal through its last line only', () => {
    // 8.8's par route: lines 8–12 are touched (curriculum §5)
    expect([...dryWayLines(levelById('8.8')!.solution)].map((i) => i + 1).sort((a, b) => a - b)).toEqual([8, 9, 10, 11, 12]);
    // the one-drop pattern: only the last line
    for (const id of ['8.1', '8.2', '8.3', '8.4', '8.5', '8.6', '8.7', '8.9', 'B.1']) {
      const sol = levelById(id)!.solution;
      expect([...dryWayLines(sol)], id).toEqual([sol.length - 1]);
    }
    // only the classical shape of Inversion is a drop
    expect(dryWayLines(listing(`~(sel.lustrous + sel.glows) ; GIVEN
~sel.lustrous & ~sel.glows ; DEM ; 1`)).size).toBe(0);
    expect([...dryWayLines(listing(`~(@star4 & lod.moon) ; BOOK
~@star4 + ~lod.moon ; DEM ; 1`))]).toEqual([1]);
    const m = dryWayMarks(levelById('8.8')!.solution);
    expect([...m.steps].sort((a, b) => a - b)).toEqual([7, 11]);
  });
});

// ---------------------------------------------------------------- 8.1, Purification, Door I
describe('8.1 The Philosopher’s Stone', () => {
  it('opens on the Sealed Door; one Purification line wins at par 2 and reads 🜔', () => {
    won(['5.6']);
    S().openLevel('8.1');
    expect(S().session!.introCard).toBe('pending');
    mount();
    expect(text()).toContain('The Sealed Door');
    expect(text()).toContain('¬¬A ⊢ A');
    click(button('To the bench'));
    expect(S().session!.introCard).toBe('done');
    S().addBookPage(levelById('8.1')!.book[0]!);
    S().selectCard('rectification');
    S().clickRow(0);
    expect(lines()[1]!.source).toMatchObject({ kind: 'rule', rule: 'DNE', lines: [0] });
    expect(S().session!.won).toBe(true);
    expect(S().progress.levels['8.1']).toEqual({ stars: 3, bestLines: 2 });
    expect(S().progress.deciphered).toContain('salt1');
    expect(S().progress.cardsUsed).toContain('rectification');
  });

  it('the win opens Door I: the door screen, then the Grimoire marks it open', () => {
    won(['5.6']);
    playModel('8.1');
    expect(owedScreen(levelById('8.1')!, S().progress)).toBe('dooropen:door1');
    mount();
    act(() => useStore.setState({ session: { ...S().session!, fired: null } }));
    expect(text()).toContain('The Sealed Door opens');
    expect(text()).toContain('The door was never locked by a law you lacked');
    expect(div!.querySelector('.w8opened .w8door')).not.toBeNull();
    click(button('Take the card'));
    expect(S().progress.seen?.['dooropen:door1']).toBe(true);
    expect(div!.querySelector('.winbar')).not.toBeNull();
    click(div!.querySelector('.grimoirelink'));
    // the Grimoire book: its Sealed Doors page
    click(div!.querySelector('.lib-grimoire [aria-label="The Sealed Doors"]'));
    const page = div!.querySelector('.lib-grimoire')!;
    expect(page.querySelector('.w8open')?.textContent).toContain('Opened in 8.1');
  });

  it('the dry way’s mark marks the Rectification line (a dry step); the win bar counts it', () => {
    won(['5.6']);
    playModel('8.1');
    useStore.setState({ progress: { ...S().progress, seen: { ...S().progress.seen, 'dooropen:door1': true } } });
    mount();
    act(() => useStore.setState({ session: { ...S().session!, fired: null } }));
    // the Rectification line is the goal line: the goal box carries the dry mark (a dry step: the clod split by the crack)
    const dry = div!.querySelectorAll('.sheet .row.wydry');
    expect(dry).toHaveLength(1);
    expect(dry[0]!.getAttribute('data-line')).toBe('1');
    expect(dry[0]!.querySelector('svg.w8dry.step')).not.toBeNull();
    expect(dry[0]!.classList.contains('w8drop')).toBe(true);
    expect(dry[0]!.getAttribute('aria-label')).toContain(WAYS_COPY.markLabel.step);
    expect(div!.querySelector('.winbar .wydrychip')?.textContent).toContain('one step on the dry way');
    // the old red speck is gone: the red Stone is never a line mark
    expect(div!.querySelector('.sheet .w8speckbox svg:not(.w8dry)')).toBeNull();
  });
});

// ---------------------------------------------------------------- 8.2, the Stone's pattern; Revivification earned
describe('8.2 What Burns and Revivification', () => {
  it('the model route meets the Pure challenge and earns Revivification', () => {
    won(['8.1']);
    playModel('8.2');
    expect(S().progress.levels['8.2']!.bestLines).toBe(7);
    expect(WET_WAY_CHALLENGE['8.2']!.met(lines())).toBe(true);
    expect(S().progress.wetWay).toContain('8.2');
    expect(S().progress.deciphered).toContain('sulphur1');
    expect(owedScreen(levelById('8.2')!, S().progress)).toBe('grimoire:philosophersStone');
    mount();
    act(() => useStore.setState({ session: { ...S().session!, fired: null } }));
    expect(div!.querySelector('.w8earned')).not.toBeNull();
    expect(text()).toContain('Revivification');
    expect(text()).toContain('the thing itself comes back');
  });

  it('a route that purifies early touches more than one line: the challenge is not met', () => {
    // Purification at once on a double jar, then more work on it
    const pr = listing(`~~@salt1 ; BOOK
@salt1 ; DNE ; 1
@salt1 + pyr.fire ; +I ; 2`);
    expect(WET_WAY_CHALLENGE['8.2']!.met(pr)).toBe(false);
  });

  it('the seal picker in Opus 8 suggests the bell jar of the goal first, labelled', () => {
    won(['8.1']);
    S().openLevel('8.2');
    S().setPanel('seal');
    const pk = S().session!.picker!;
    expect(equals(pk.options[0]!, P('~@sulphur1'))).toBe(true);
    expect(pk.speech).toEqual({ index: 0, label: GOAL_JAR_LABEL });
  });

  it('once earned it closes a seal on a bell jar in one step: 8.7 in five lines, under par, deciphering ✶Ⅳ', () => {
    expect(grimoireFor(levelById('8.3')!, S().progress)).toEqual([]);
    won(['8.2']);
    expect(earnedGrimoire(S().progress)).toEqual(['philosophersStone']);
    S().openLevel('8.7');
    expect(S().session!.grimoire).toEqual(['philosophersStone']);
    S().addBookPage(levelById('8.7')!.book[0]!);
    S().setPanel('seal');
    S().confirmPick(P('~@star4'));
    S().selectCard('projection');
    S().clickRow(0);
    S().clickRow(1);
    S().selectCard('annihilation');
    S().clickRow(2);
    S().clickRow(1);
    mount();
    // the seal's close bar offers Revivification (a Grimoire card) beside Calcination
    expect(div!.querySelector('.closebar')?.textContent).toContain('Revivification');
    act(() => S().closeSealWith('philosophersStone'));
    expect(lines()[4]!.source).toMatchObject({ kind: 'rule', rule: 'IP' });
    expect(S().session!.won).toBe(true);
    expect(S().progress.levels['8.7']).toEqual({ stars: 3, bestLines: 5 });
    expect(S().progress.deciphered).toContain('star4');
    act(() => useStore.setState({ session: { ...S().session!, fired: null } }));
    expect(div!.querySelector('.winbar .underparstamp')).not.toBeNull();
  });
});

// ---------------------------------------------------------------- Rebis (8.3) and Inversion (8.6)
describe('Rebis: split on a thing and its bell jar', () => {
  it('8.3’s win brings the two-schools card, then Rebis', () => {
    won(['8.2']);
    playModel('8.3');
    expect(owedScreen(levelById('8.3')!, S().progress)).toBe('talk:8.3');
    S().markSeenKey('talk:8.3');
    expect(owedScreen(levelById('8.3')!, S().progress)).toBe('grimoire:rebis');
  });

  it('8.5 in seven lines: the card opens two retorts at once, closed as LEM, deciphering ☽Ⅳ', () => {
    won(['8.2', '8.3']);
    S().openLevel('8.5');
    expect(S().session!.grimoire).toEqual(['philosophersStone', 'rebis']);
    const L = levelById('8.5')!;
    S().addBookPage(L.book[0]!);
    S().addBookPage(L.book[1]!);
    S().selectCard('rebis');
    S().openRebisPicker();
    expect(S().session!.picker!.use).toBe('rebis');
    expect(S().session!.picker!.options.some((f) => equals(f, P('sil.lustrous')))).toBe(true);
    S().confirmPick(P('sil.lustrous'));
    expect(lines().map((l) => show(l.formula)).slice(2)).toEqual([show(P('sil.lustrous')), show(P('~sil.lustrous'))]);
    // Retort I: Projection
    S().selectCard('projection');
    S().clickRow(0);
    S().clickRow(2);
    // Retort II
    S().setActiveRetort(0, 1);
    S().selectCard('projection');
    S().clickRow(1);
    S().clickRow(4);
    mount();
    expect(div!.querySelector('.w8splithead')?.textContent).toContain('Rebis on');
    act(() => S().closeRetorts(0));
    const last = lines()[lines().length - 1]!;
    expect(last.source).toMatchObject({ kind: 'rule', rule: 'LEM', lines: [] });
    expect(S().session!.won).toBe(true);
    expect(S().progress.levels['8.5']).toEqual({ stars: 3, bestLines: 7 });
    expect(S().progress.deciphered).toContain('moon3');
    expect(checkProof(lines(), { orderFree: true })).toEqual([]);
  });
});

describe('Rebis in the UI', () => {
  it('the card’s MAKE opens the split picker; confirming writes the thing and its bell jar as two retorts', () => {
    won(['8.3']);
    S().openLevel('8.4');
    S().addBookPage(levelById('8.4')!.book[0]!);
    mount();
    click(div!.querySelector('.librailtab.libgrimtab')); // phones: the Grimoire tab of the recipe box
    click(div!.querySelector('.railbtn.card-rebis'));
    click(div!.querySelector('.card .make .slot.choose-me'));
    expect(text()).toContain('What do you split on?');
    const opt = [...div!.querySelectorAll('.w4opt')].find((b) => b.querySelector('.w4say')?.textContent === 'Lodestone is earth-aligned');
    expect(opt).toBeTruthy();
    click(opt);
    click(button('Split on it'));
    expect(lines().map((l) => l.source.kind)).toEqual(['book', 'assume', 'assume']);
    expect(equals(lines()[2]!.formula, P('~lod.earth'))).toBe(true);
    expect(div!.querySelector('.w8splithead')).not.toBeNull();
  });
});

describe('Inversion: one card, four shapes', () => {
  it('earned in 8.6; on a replay of 5.9 it turns to fit the jarred dumbbell and wins in two lines', () => {
    won(['8.6']);
    expect(owedScreen(levelById('8.6')!, S().progress)).toBe('grimoire:inversion');
    S().openLevel('5.9');
    expect(S().session!.grimoire).toContain('inversion');
    S().selectCard('inversion');
    S().clickRow(0);
    expect(S().session!.feedback).toMatchObject({ kind: 'note', text: 'Inversion turned to fit the step.' });
    expect(lines()[1]!.source).toMatchObject({ kind: 'rule', rule: 'DEM' });
    expect(S().session!.won).toBe(true);
    expect(S().progress.levels['5.9']!.bestLines).toBe(2);
  });

  it('every shape binds only its own glass', () => {
    const lns = listing('~sel.sun + ~sel.stars ; GIVEN');
    expect(bind(lns, 0, emptyBinding('inversion'), 0, 0).ok).toBe(false);
    const r = bind(lns, 0, emptyBinding('inversionBack'), 0, 0);
    expect(r.ok).toBe(true);
    const f = fire(lns, 0, (r as { binding: ReturnType<typeof emptyBinding> }).binding, { makeIndex: 0, free: {} });
    expect(f.ok && equals(f.line.formula, P('~(sel.sun & sel.stars)'))).toBe(true);
  });
});

// ---------------------------------------------------------------- 8.4 Door II, the margin card, the Liber Mutus
describe('8.4 Material Implication', () => {
  it('opens Door II, then the Archivist’s margin: one drop is enough', () => {
    won(['8.1', '7.8']);
    playModel('8.4');
    expect(owedScreen(levelById('8.4')!, S().progress)).toBe('dooropen:door2');
    mount();
    act(() => useStore.setState({ session: { ...S().session!, fired: null } }));
    expect(text()).toContain('The second door opens');
    click(button('Lock the bond'));
    expect(text()).toContain('One dry step is enough');
  });

  it('the Liber Mutus: the plate is a picture, its words only on request', () => {
    S().openLevel('8.4');
    S().setPanel('book');
    act(() => S().openLibrary({ book: 'v8', page: leafIndexOf(volumeOf(8)!, levelById('8.4')!.book[0]!) }));
    mount();
    // the level's book opens in the Library: the Liber Mutus, words hidden under its plates
    expect(div!.querySelector('.libbook.lib-v8')?.getAttribute('aria-label')).toMatch(/^Liber Mutus/);
    const item = div!.querySelector('.libpassage')!;
    expect(item.querySelector('.sr-only')).not.toBeNull();
    click([...div!.querySelectorAll<HTMLButtonElement>('.libaddbtn')].find((b) => b.closest('.libpassage')?.getAttribute('aria-label') === readFormulaW(levelById('8.4')!.book[0]!, new Set(decipheredNow(S().progress, S().session)))));
    act(() => S().closeLibrary());
    const row = div!.querySelector('.sheet .row[data-line="0"]')!;
    expect(row.classList.contains('w8plate')).toBe(true);
    expect(row.textContent).toContain('Liber Mutus');
    expect(div!.querySelector('.sheet')!.classList.contains('plain')).toBe(false);
    click(div!.querySelector('.w8mutustoggle'));
    expect(S().progress.mutusPlain).toBe(true);
    expect(div!.querySelector('.sheet')!.classList.contains('plain')).toBe(true);
  });
});

describe('the Liber Mutus: plates and blank plates', () => {
  it('plates are numbered through the book; 8.3 and B.1 are blank plates', () => {
    S().openLevel('8.3');
    mount();
    expect(div!.querySelector('.w8blankplate')?.textContent).toContain('Plate III is blank');
    act(() => root!.unmount());
    root = undefined;
    div!.remove();
    S().openLevel('8.7');
    S().addBookPage(levelById('8.7')!.book[0]!);
    mount();
    expect(div!.querySelector('.sheet .row[data-line="0"]')!.textContent).toContain('Liber Mutus · plate VII');
  });

  it('the first line on the dry way brings the Archivist’s word on its mark, once', () => {
    won(['8.2']);
    playModel('8.3');
    expect(S().session!.feedback).toMatchObject({ kind: 'archivist' });
    expect((S().session!.feedback as { text: string }).text).toBe(WAYS_COPY.firstTime);
    expect(S().progress.seen?.[DRY_WAY_SEEN]).toBe(true);
  });
});

// ---------------------------------------------------------------- 8.8 Pure
describe('8.8 The Recipe Unmasked: the Pure challenge', () => {
  it('the par route touches the Moon half; the 16-line route keeps it free of the Stone', () => {
    const L = levelById('8.8')!;
    expect(WET_WAY_CHALLENGE['8.8']!.met(L.solution)).toBe(false);
    const pure = listing(`~(lod.black > lod.moon) ; BOOK
|lod.moon ; AS
||lod.black ; AS
||lod.moon ; R ; 2
|lod.black > lod.moon ; >I ; 3-4
|# ; ~E ; 5,1
~lod.moon ; ~I ; 2-6
|~lod.black ; AS
||lod.black ; AS
||# ; ~E ; 9,8
||lod.moon ; X ; 10
|lod.black > lod.moon ; >I ; 9-11
|# ; ~E ; 12,1
~~lod.black ; ~I ; 8-13
lod.black ; DNE ; 14
lod.black & ~lod.moon ; &I ; 15,7`);
    expect(checkProof(pure, { orderFree: true })).toEqual([]);
    expect(proves(pure, L.goal, { orderFree: true })).toBe(true);
    expect(pure).toHaveLength(16);
    expect(WET_WAY_CHALLENGE['8.8']!.met(pure)).toBe(true);
    expect(proofWetWay(pure, L.goal, true)).toBe(false); // the goal itself still rests on the Stone
  });
});

// ---------------------------------------------------------------- 8.9, the finale; B.1
describe('the finale and the secret level', () => {
  it('8.9 reads ☿Ⅱ; its first win brings the Philosopher’s Stone', () => {
    won(['8.8']);
    playModel('8.9');
    expect(S().progress.deciphered).toContain('mercury1');
    expect(owedScreen(levelById('8.9')!, S().progress)).toBe('finale:8.9');
    mount();
    act(() => useStore.setState({ session: { ...S().session!, fired: null } }));
    expect(div!.querySelector('.w8finale')).not.toBeNull();
    expect(text()).toContain('The Alkahest');
    expect(text()).not.toContain('Philosopher’s Stone');
    expect(text()).toContain('One book on the Opus 8 shelf has no title.');
    click(button('Got it'));
    expect(S().progress.seen?.['finale:8.9']).toBe(true);
  });

  it('B.1 is hidden until every Opus 8 level is at par or under', () => {
    const parOf = (id: string) => levelById(id)?.par;
    won(['8.1', '8.2', '8.3', '8.4', '8.5', '8.6', '8.7', '8.8'], {});
    won(['8.9'], { '8.9': 11 });
    expect(secretUnlocked(S().progress.levels, parOf)).toBe(false);
    expect(atParCount(S().progress.levels, parOf)).toBe(8);
    expect(secretShown(S().progress)).toBe(false);
    mount('select');
    expect(div!.querySelector(`.levelbtn[data-level="${SECRET_LEVEL}"]`)).toBeNull();
    expect(div!.querySelector('.w8shelf')?.textContent).toContain('8/9');
    act(() => root!.unmount());
    root = undefined;
    div!.remove();
    // under par counts too
    won(['8.9'], { '8.9': 9 });
    expect(secretUnlocked(S().progress.levels, parOf)).toBe(true);
    mount('select');
    expect(div!.querySelector(`.levelbtn[data-level="${SECRET_LEVEL}"]`)).not.toBeNull();
    expect(div!.querySelector('.w8shelf')).toBeNull();
  });

  it('the win bar of 8.9 offers B.1 as next only once it is found (Opus 9 until then)', () => {
    won(['8.1', '8.2', '8.3', '8.4', '8.5', '8.6', '8.7']);
    won(['8.8'], { '8.8': 13 });
    playModel('8.9');
    useStore.setState({ progress: { ...S().progress, seen: { ...S().progress.seen, 'finale:8.9': true } } });
    mount();
    act(() => useStore.setState({ session: { ...S().session!, fired: null } }));
    // (Opus 9 follows: 8.9's win bar leads on into it until B.1 is found)
    expect(div!.querySelector('.winbar')!.textContent).toContain('Next: 9.1 The White Stone');
    act(() => root!.unmount());
    root = undefined;
    div!.remove();
    won(['8.8']);
    mount();
    act(() => useStore.setState({ session: { ...S().session!, fired: null } }));
    expect(div!.querySelector('.winbar')!.textContent).toContain('Next: B.1');
  });

  it('B.1 opens on the secret door, and its model proof wins at par 13', () => {
    S().openLevel('B.1');
    expect(S().session!.introCard).toBe('pending');
    mount();
    expect(text()).toContain('A door behind the books');
    click(button('Go through'));
    act(() => root!.unmount());
    root = undefined;
    div!.remove();
    playModel('B.1');
    expect(S().progress.levels['B.1']).toEqual({ stars: 3, bestLines: 13 });
  });
});

// ---------------------------------------------------------------- saves
describe('saves', () => {
  it('a version-3 save with Opus 1–7 won needs no migration: Opus 8 opens, nothing is earned yet', () => {
    const levels: Record<string, { stars: number; bestLines: number }> = {};
    for (const L of LEVELS.filter((l) => l.world <= 7)) levels[L.id] = { stars: 3, bestLines: L.par };
    const { progress } = migrateProgress({ progress: { v: 1, levels, codex: [], deciphered: [], cardsUsed: [], instrumentsUsed: [] } }, 3);
    useStore.setState({ progress });
    expect(earnedGrimoire(S().progress)).toEqual(['descension', 'precipitation']);
    S().openLevel('8.1');
    expect(S().session!.levelId).toBe('8.1');
    expect(recallable(levelById('8.1')!, S().progress.codex)).toBeDefined();
  });
});

// ---------------------------------------------------------------- Opus 8 polish (the open items of the build)
/** 8.5 with Rebis in seven lines (under par 11), the split closed as LEM */
function rebis85() {
  S().openLevel('8.5');
  const L = levelById('8.5')!;
  S().addBookPage(L.book[0]!);
  S().addBookPage(L.book[1]!);
  S().selectCard('rebis');
  S().openRebisPicker();
  S().confirmPick(P('sil.lustrous'));
  S().selectCard('projection');
  S().clickRow(0);
  S().clickRow(2);
  S().setActiveRetort(0, 1);
  S().selectCard('projection');
  S().clickRow(1);
  S().clickRow(4);
  S().closeRetorts(0);
}
const unmount = () => {
  act(() => root!.unmount());
  root = undefined;
  div!.remove();
};
/** the Grimoire book in the Library (from the level list), at a page: a shortcut's, or the Sealed Doors */
const openGrimoire = (section: string = 'doors') => act(() => S().openLibrary({ book: 'grimoire', section }));
/** the Grimoire's "Where it beats par" tile of a level under a shortcut */
const runRow = (shortcut: RecipeId, level: string) => {
  const entry = [...div!.querySelectorAll('.lib-grimoire .grimoireentry.earned')].find((e) => e.querySelector('h3')?.textContent?.includes(RECIPES[shortcut].name));
  return [...(entry?.querySelectorAll('.liblevel') ?? [])].find((r) => r.textContent?.startsWith(`${level} `));
};

describe('Opus 8 polish: the Grimoire page', () => {
  it('a newly opened door’s entry flashes gold once (w8fresh), the first time the page is seen after it opened', () => {
    won(['5.6']);
    mount('select');
    openGrimoire();
    expect(div!.querySelector('.lib-grimoire .door')).not.toBeNull();
    expect(div!.querySelector('.lib-grimoire .w8fresh')).toBeNull();
    expect(S().progress.seen?.['grimoire:open:door1']).toBeUndefined();
    unmount();
    won(['8.1']);
    mount('select');
    openGrimoire();
    const entry = div!.querySelector('.lib-grimoire .door.w8open')!;
    expect(entry.classList.contains('w8fresh')).toBe(true);
    expect(S().progress.seen?.['grimoire:open:door1']).toBe(true);
    unmount();
    mount('select');
    openGrimoire();
    expect(div!.querySelector('.lib-grimoire .door.w8open')).not.toBeNull();
    expect(div!.querySelector('.lib-grimoire .w8fresh')).toBeNull();
  });

  it('an under-par stamp shows only under the shortcut the run used (8.5 with Rebis: not under Revivification)', () => {
    won(['8.2', '8.3']);
    rebis85();
    expect(S().session!.won).toBe(true);
    expect(S().progress.underParBy?.['8.5']).toEqual({ rebis: 7 });
    act(() => useStore.setState({ session: null }));
    mount('select');
    openGrimoire('rebis');
    expect(runRow('rebis', '8.5')!.querySelector('.libstamp')).not.toBeNull();
    expect(runRow('rebis', '8.5')!.textContent).toContain('7 steps');
    openGrimoire('philosophersStone'); // (phones show one page at a time)
    const revive = runRow('philosophersStone', '8.5')!;
    expect(revive.querySelector('.libstamp')).toBeNull();
    expect(revive.textContent).toContain('Play it');
  });

  it('the shortcuts a sheet used are read from its dry lines', () => {
    won(['8.2', '8.3']);
    rebis85();
    expect(grimoireUsed(lines())).toEqual(['rebis']);
    expect(grimoireUsed(listing('~~sal.red ; GIVEN\nsal.red ; DNE ; 1'))).toEqual([]);
  });

  it('older saves (no underParBy): the best is credited to the one run of that many lines, else to every run, as before', () => {
    const runs = [
      { id: 'philosophersStone' as RecipeId, lines: 10 },
      { id: 'rebis' as RecipeId, lines: 7 },
    ];
    const at = (best: number) => ({ levels: { '8.5': { stars: 3, bestLines: best } } });
    expect(underParVia(at(7), 'rebis', '8.5', 11, runs)).toBe(7);
    expect(underParVia(at(7), 'philosophersStone', '8.5', 11, runs)).toBeNull();
    expect(underParVia(at(9), 'rebis', '8.5', 11, runs)).toBe(9);
    expect(underParVia(at(9), 'philosophersStone', '8.5', 11, runs)).toBe(9);
    expect(underParVia(at(11), 'rebis', '8.5', 11, runs)).toBeNull();
    // a v4 save loads as it is (no store version bump): the field is simply absent
    const { progress } = migrateProgress({ progress: { v: 1, ...at(9), codex: [], deciphered: [], cardsUsed: [] } }, 4);
    expect(progress.underParBy).toBeUndefined();
  });

  it('a new under-par win keeps an older save’s best (shortcut unknown) beside the new shortcut', () => {
    won(['8.2', '8.3']);
    won(['8.5'], { '8.5': 9 });
    rebis85();
    expect(S().progress.underParBy?.['8.5']).toEqual({ '?': 9, rebis: 7 });
    const runs = [
      { id: 'philosophersStone' as RecipeId, lines: 10 },
      { id: 'rebis' as RecipeId, lines: 7 },
    ];
    expect(underParVia(S().progress, 'rebis', '8.5', 11, runs)).toBe(7);
    expect(underParVia(S().progress, 'philosophersStone', '8.5', 11, runs)).toBe(9);
    expect(underParVia(S().progress, 'inversion', '8.5', 11, runs)).toBe(9);
  });
});

describe('Opus 8 polish: the sheet', () => {
  it('a closed Rebis split folds into the Twin Retorts band, under its own head', () => {
    won(['8.2', '8.3']);
    rebis85();
    mount();
    act(() => useStore.setState({ session: { ...S().session!, fired: null } }));
    const pair = div!.querySelector('.sheet .w4closedpair.w8closedsplit')!;
    expect(pair).not.toBeNull();
    expect(pair.getAttribute('aria-label')).toMatch(/^Rebis on .*, closed: both retorts end in/);
    expect(pair.querySelector('.w8splithead')!.textContent).toContain('closed: both ended in the same thing');
    expect(pair.querySelectorAll('.w4folded')).toHaveLength(2);
    // not two plain closed seals
    expect(div!.querySelectorAll('.sheet section.closedseal:not(.w4retort)')).toHaveLength(0);
    // a band unfolds to its lines; the retort's first line names the split
    click(pair.querySelector('.w4folded'));
    expect(pair.querySelector('.w4unfolded .row[data-line="2"]')?.textContent).toContain('Retort I of the Rebis split');
  });

  it('a Stone mark pops in once when it first appears on a line (w8spread); never on a sheet drawn with it', async () => {
    S().openLevel('8.8');
    useStore.setState({ session: { ...S().session!, introCard: 'done' } });
    playSteps('8.8', 0, 7);
    mount();
    expect(div!.querySelector('.sheet .w8stoned')).toBeNull();
    // Purification (DNE) inside the seal: a drop
    act(() => playSteps('8.8', 7, 8));
    const r7 = () => div!.querySelector('.sheet .row[data-line="7"]')!;
    expect(r7().classList.contains('w8stoned')).toBe(true);
    expect(r7().classList.contains('w8spread')).toBe(true);
    await act(() => new Promise((r) => setTimeout(r, 750)));
    expect(r7().classList.contains('w8spread')).toBe(false);
    expect(r7().classList.contains('w8stoned')).toBe(true);
    // the seal closes through its last line: the new line rests on the drop and pops in; the drop does not again
    act(() => playSteps('8.8', 8, 9));
    const r8 = div!.querySelector('.sheet .row[data-line="8"]')!;
    expect(r8.classList.contains('w8stoned')).toBe(true);
    expect(r8.classList.contains('w8spread')).toBe(true);
    expect(div!.querySelectorAll('.sheet .w8spread')).toHaveLength(1);
    // undo takes it away mid-pop: nothing left popping
    act(() => S().undo());
    expect(div!.querySelector('.sheet .row[data-line="8"]')).toBeNull();
    expect(div!.querySelectorAll('.sheet .w8spread')).toHaveLength(0);
    // a sheet drawn afresh with marks on it: no pop
    unmount();
    act(() => S().redo());
    mount();
    expect(div!.querySelectorAll('.sheet .w8stoned').length).toBeGreaterThan(0);
    expect(div!.querySelectorAll('.sheet .w8spread')).toHaveLength(0);
  });
});

describe('Opus 8 polish: B.1 found', () => {
  it('once found, B.1 is the bookcase tile with a seam of light; it rises in once; it opens B.1', () => {
    won(['8.1', '8.2', '8.3', '8.4', '8.5', '8.6', '8.7', '8.8', '8.9']);
    mount('select');
    const tile = () => div!.querySelector(`.levelbtn[data-level="${SECRET_LEVEL}"]`)!;
    expect(tile().classList.contains('w8secretbtn')).toBe(true);
    expect(tile().querySelector('svg.w8secret')!.getAttribute('data-state')).toBe('found');
    expect(tile().querySelector('.w8seam')).not.toBeNull();
    expect(tile().textContent).toContain('A seam of light');
    expect(tile().classList.contains('w8foundnew')).toBe(true);
    expect(S().progress.seen?.['secret:found']).toBe(true);
    unmount();
    mount('select');
    expect(tile().classList.contains('w8foundnew')).toBe(false);
    click(tile());
    expect(S().session!.levelId).toBe(SECRET_LEVEL);
  });

  it('once won, B.1 is a level tile again, with the bookcase ajar as its badge', () => {
    won(['8.1', '8.2', '8.3', '8.4', '8.5', '8.6', '8.7', '8.8', '8.9', 'B.1']);
    mount('select');
    const tile = div!.querySelector(`.levelbtn[data-level="${SECRET_LEVEL}"]`)!;
    expect(tile.classList.contains('w8secretbtn')).toBe(false);
    expect(tile.querySelector('.w8doorbadge svg.w8secret')!.getAttribute('data-state')).toBe('ajar');
    expect(tile.querySelector('.ltitle')?.textContent).toBe(levelById(SECRET_LEVEL)!.title);
  });
});

describe('Opus 8 polish: reduced motion', () => {
  it('every new one-time animation has a reduced-motion path', async () => {
    // (read from disk: vitest hands CSS imports over empty; this project has no node types, hence the casts)
    const fs = (await import(/* @vite-ignore */ ['node', 'fs'].join(':'))) as { readFileSync: (p: string, enc: string) => string };
    const cwd = (globalThis as unknown as { process: { cwd: () => string } }).process.cwd();
    const css = fs.readFileSync(`${cwd}/src/styles.css`, 'utf8');
    const reduced = [...css.matchAll(/@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/g)].map((m) => m[1]).join('\n');
    for (const sel of ['.w5entry.door.w8open.w8fresh', '.row.w8stoned.w8spread .num .w8speck', '.levelbtn.w8foundnew', '.w8secretbtn .w8secret[data-state="found"] .w8seam']) expect(reduced, sel).toContain(sel);
  });
});

// ---------------------------------------------------------------- the two Ways (Dec 12): the dry way's mark, the wet way's
/** mount, unmounting the previous root first (a Play left mounted would outlive its session) */
function remount(what: 'play' | 'select' = 'play') {
  if (root) act(() => root!.unmount());
  div?.remove();
  mount(what);
}
describe('the two Ways: the dry way (via sicca) spreads, the wet way (via humida) is what it never reaches', () => {
  it('8.8’s model: the inner Rectification is a dry step; the seal that ends on it, and everything after, rests on it', () => {
    const L = levelById('8.8')!;
    const proof = L.solution;
    const { steps, onWay } = dryWayMarks(proof);
    expect([...steps].sort((a, b) => a - b)).toEqual([7, 11]);
    expect([...onWay].sort((a, b) => a - b)).toEqual([7, 8, 9, 10, 11]);
    // the wet way: nothing before the first Rectification carries the mark
    for (let i = 0; i < 7; i++) expect(onWay.has(i)).toBe(false);
  });
  it('8.4: one dry step at the very end (Glivenko); 8.2’s challenge is met by its model, 8.8’s is not', () => {
    const at = (id: string) => levelById(id)!.solution;
    expect([...dryWayMarks(at('8.4')).onWay]).toEqual([10]);
    expect(WET_WAY_CHALLENGE['8.2']!.met(at('8.2'))).toBe(true);
    expect(WET_WAY_CHALLENGE['8.8']!.met(at('8.8'))).toBe(false);
    expect(WET_WAY_CHALLENGE['8.2']!.text).toBe(WAYS_COPY.challenge82);
  });
  it('8.2 on screen: the challenge chip while you work; at the win the wet-way stamp, its chip, the dry-way count', () => {
    won(['8.1']);
    S().openLevel('8.2');
    remount();
    expect(div!.querySelector('.w8mutusbar .wywetchip')?.textContent).toContain(WAYS_COPY.challenge82);
    playModel('8.2');
    useStore.setState({ progress: { ...S().progress, seen: { ...S().progress.seen, 'grimoire:philosophersStone': true } } });
    remount();
    act(() => useStore.setState({ session: { ...S().session!, fired: null } }));
    expect(div!.querySelector('.winbar .wywetstamp svg.w8wet')).not.toBeNull();
    expect(div!.querySelector('.winbar .wywetchip')?.textContent).toContain('Wet way: challenge met');
    expect(div!.querySelector('.winbar .wydrychip')?.textContent).toContain('one step on the dry way');
    // the legend names the marks; no red speck anywhere
    expect(text()).toContain(WAYS_COPY.legendStep);
    expect(div!.querySelector('.w8chipstone, .w8chippure .w8purestamp')).toBeNull();
    // the level list: the wet-way stamp on 8.2
    remount('select');
    act(() => S().toLevelSelect());
    const tile = div!.querySelector('.levelbtn[data-level="8.2"]')!;
    expect(tile.querySelector('.w8wetlist')?.getAttribute('aria-label')).toBe(WAYS_COPY.wetChip);
    // and the Opus 8 heading: Via Sicca, with the Alkahest's emblem
    expect(text()).toContain('Opus 8 · The Scorching Way');
  });
  it('8.3’s card: the two Ways side by side, the wet (Brouwer) and the dry (Hilbert)', () => {
    won(['8.2']);
    playModel('8.3');
    remount();
    act(() => useStore.setState({ session: { ...S().session!, fired: null } }));
    if (!text().includes(WAYS_COPY.card83.title)) click(button('Got it'));
    click(button('Show the alchemist’s answer'));
    const ways = [...div!.querySelectorAll('.wyway')].map((w) => w.className);
    expect(ways).toEqual(['wyway wet', 'wyway dry']);
    expect(text()).toContain('via humida');
    expect(text()).toContain('via sicca');
    expect(text()).toContain('Brouwer');
    expect(button('Both ways')).toBeTruthy();
  });
  it('the Rectification card: its name, the dry way in its words, its rail icon', () => {
    expect(RECIPES.rectification.name).toBe('Rectification');
    expect(RECIPES.rectification.explain).toContain('the first step of the dry way');
    expect(RECIPES.rectification.note).toContain('dry mark');
    expect(HOWTO.rectification?.caption).toContain('Rectification');
  });
});
