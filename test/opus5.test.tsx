// @vitest-environment jsdom
/**
 * Opus 5 (Caput Corvi): value tests and the bell jar, the ⊥ art, Putrefaction (either order), Multiplication's
 * picker, Calcination, the scaffolded seal of 5.2, the Forger's speech card (never a sheet line), the Three
 * Doors with counter-examples, the Grimoire (earn, use, under par, both ways of Precipitation), the Sealed
 * Door, the 5.3 discussion card, the ✶Ⅰ decipher in 5.8, the dark-chamber banner, and level gating.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { type Formula, equals, show } from '../src/core/formula';
import { stars, starsWhy } from '../src/core/game';
import { checkProof } from '../src/core/proof';
import { RECIPES, bind, emptyBinding, fire } from '../src/core/recipes';
import { SIGNS } from '../src/core/world';
import { layout, nodeOf, SHEET } from '../src/art/vessels';
import { ALL_LEVELS, LEVELS, UNSUPPORTED_LEVELS, WORLD_TITLE, levelById, parseC, rowToLine } from '../src/levels';
import { DOORS, SPEECH, counterExample } from '../src/levels/opus5';
import { INTROS } from '../src/levels/intros';
import { whatsNew } from '../src/levels/whatsNew';
import { current, earnedGrimoire, grimoireFor, migrateProgress, recallable, useStore } from '../src/state/store';
import { Play } from '../src/ui/Play';
import { owedScreen } from '../src/ui/Opus5Screens';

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
function mount() {
  div = document.createElement('div');
  document.body.appendChild(div);
  root = createRoot(div);
  act(() => root!.render(<Play />));
}
const click = (el: Element | null | undefined) => act(() => (el as HTMLElement).click());
const text = () => div!.textContent ?? '';
/** mark levels won (stars 3, at par), as a realistic save would */
function won(...ids: string[]) {
  const p = S().progress;
  const levels = { ...p.levels };
  for (const id of ids) levels[id] = { stars: 3, bestLines: levelById(id)!.par };
  useStore.setState({ progress: { ...p, levels } });
}
const recallF = (f: Formula) => {
  const L = levelById(S().session!.levelId)!;
  expect(recallable(L, S().progress.codex).some((g) => equals(g, f)), `recall ${show(f)}`).toBe(true);
  S().recall(f, 'colour');
};

describe('Opus 5 in the game', () => {
  it('is playable: 5.1–5.10 in the level list, titled Caput Corvi; every level loads', () => {
    expect(LEVELS.filter((l) => l.world === 5).map((l) => l.id)).toEqual(['5.1', '5.2', '5.3', '5.4', '5.5', '5.6', '5.7', '5.8', '5.9', '5.10']);
    expect(WORLD_TITLE[5]).toBe('Caput Corvi');
    expect(UNSUPPORTED_LEVELS).toEqual([]);
    // the cards arrive one per level
    expect(levelById('5.1')!.cards).not.toContain('annihilation');
    expect(levelById('5.2')!.cards).toContain('annihilation');
    expect(levelById('5.2')!.cards).not.toContain('ashes');
    expect(levelById('5.3')!.cards).toContain('ashes');
    expect(levelById('5.3')!.cards).not.toContain('calcination');
    expect(levelById('5.4')!.cards).toContain('calcination');
    // Grimoire shortcuts are never in a level's own recipe box (so par never counts them)
    for (const L of ALL_LEVELS) for (const c of L.cards) expect(RECIPES[c].grimoire, `${L.id} ${c}`).toBeFalsy();
  });

  it('every Opus 5 level has a short intro and the right spotlight', () => {
    for (const L of LEVELS.filter((l) => l.world === 5)) {
      expect(INTROS[L.id], L.id).toBeTruthy();
      expect(INTROS[L.id]!.length, L.id).toBeLessThan(160);
    }
    expect(whatsNew(levelById('5.1')!).map((s) => s.id)).toEqual(['value']);
    expect(whatsNew(levelById('5.2')!).map((s) => s.id)).toEqual(['card:annihilation']);
    expect(whatsNew(levelById('5.3')!).map((s) => s.id)).toEqual(['card:ashes']);
    expect(whatsNew(levelById('5.4')!).map((s) => s.id)).toEqual(['card:calcination']);
  });

  it('the ✶ numerals follow the new decipher order: Emerald is ✶Ⅰ', () => {
    expect(SIGNS.star2!.glyph).toBe('✶Ⅰ');
    expect(SIGNS.star3!.glyph).toBe('✶Ⅱ');
    expect(SIGNS.star1!.glyph).toBe('✶Ⅲ');
  });

  it('⊥ is drawn as the Caput Mortuum (variant E), alone and as the right flask of an alembic', () => {
    const alone = layout(nodeOf(P('#')), SHEET).draw(0, 0);
    expect(alone).toContain('data-leaf="bot"');
    expect(alone).toContain('data-variant="e"');
    expect(layout(nodeOf(P('ame.blue > #')), SHEET).draw(0, 0)).toContain('data-leaf="bot"');
  });
});

describe('value tests (5.1)', () => {
  it('a tinted glass asks one exact value; a "no" gets the same discovery screen and goes under the bell jar', () => {
    S().openLevel('5.1');
    mount();
    act(() => S().setPanel('test'));
    const chips = [...div!.querySelectorAll<HTMLButtonElement>('.valuechip')];
    const blue = chips.find((b) => b.textContent === 'blue?')!;
    expect(blue).toBeTruthy();
    click(blue);
    expect(text()).toContain('No! A discovery.');
    expect(text()).toContain('Amethyst is not blue');
    expect(div!.querySelector('.discovery.fresh')).not.toBeNull();
    expect(S().progress.spotsDone).toContain('value');
    click([...div!.querySelectorAll('button')].find((b) => b.textContent?.startsWith('Add as line')));
    expect(S().session!.won).toBe(true);
    expect(equals(lines()[0]!.formula, P('~ame.blue'))).toBe(true);
    // the codex keeps the "no"
    expect(S().progress.codex).toContain('~colour(ame, blue)');
  });

  it('a "yes" through the glass is a plain fact', () => {
    S().openLevel('5.1');
    mount();
    act(() => S().setPanel('test'));
    click([...div!.querySelectorAll<HTMLButtonElement>('.valuechip')].find((b) => b.textContent === 'violet?'));
    expect(text()).toContain('Yes! A discovery.');
    expect(text()).toContain('Amethyst is violet');
  });

  it('before Opus 5 there is no tinted glass', () => {
    S().openLevel('4.2');
    mount();
    act(() => S().setPanel('test'));
    expect(div!.querySelector('.valuechip')).toBeNull();
  });
});

describe('5.2 Putrefaction: the scaffolded seal', () => {
  it('opens with the seal on "Amethyst is blue" already open; the Recall line lands above it', () => {
    won('5.1');
    S().openLevel('5.2');
    expect(lines().map((l) => [show(l.formula), l.depth, l.source.kind])).toEqual([['colour(ame, blue)', 1, 'assume']]);
    expect(current(S().session!).locked).toBe(1);
    recallF(P('~ame.blue'));
    expect(lines().map((l) => l.depth)).toEqual([0, 1]);
    expect(equals(lines()[0]!.formula, P('~ame.blue'))).toBe(true);
  });

  it('Putrefaction takes its two lines in either order, then the Alembic closes the seal: goal blue → ⊥', () => {
    S().openLevel('5.2');
    recallF(P('~ame.blue'));
    // the bell jar first, then the fact: the card still seats both
    S().selectCard('annihilation');
    S().clickRow(0);
    S().clickRow(1);
    expect(lines()).toHaveLength(3);
    expect(lines()[2]!.formula.kind).toBe('bot');
    expect(lines()[2]!.depth).toBe(1);
    S().closeSealWith('alembic');
    expect(S().session!.won).toBe(true);
    expect(checkProof(lines())).toEqual([]);
    expect(S().progress.levels['5.2']!.stars).toBe(3);
  });

  it('the fact first, then the jar, works too', () => {
    S().openLevel('5.2');
    recallF(P('~ame.blue'));
    S().selectCard('annihilation');
    S().clickRow(1);
    S().clickRow(0);
    expect(lines()[2]!.formula.kind).toBe('bot');
  });
});

describe('5.3 Multiplication: anything from ⊥, through the proposition picker', () => {
  it('binding the ⊥ line opens the picker with the needed proposition among five; cancelling lets the line go', () => {
    S().openLevel('5.3');
    recallF(P('~ame.blue'));
    S().setPanel('seal');
    S().confirmPick(P('ame.blue'));
    S().selectCard('annihilation');
    S().clickRow(1);
    S().clickRow(0);
    S().selectCard('ashes');
    S().clickRow(2);
    const pk = S().session!.picker!;
    expect(pk.use).toBe('multiply');
    expect(pk.options).toHaveLength(5);
    expect(pk.options.some((f) => equals(f, P('ame.sun')))).toBe(true);
    S().setPanel(null);
    expect(S().session!.binding!.bound[0]).toBeNull();
    S().clickRow(2);
    S().confirmPick(P('ame.sun'));
    expect(equals(lines()[3]!.formula, P('ame.sun'))).toBe(true);
    expect(lines()[3]!.source).toMatchObject({ kind: 'rule', rule: 'X', lines: [2] });
    S().closeSealWith('alembic');
    expect(S().session!.won).toBe(true);
  });

  it('after the first win, the discussion card is owed once', () => {
    const L = levelById('5.3')!;
    expect(owedScreen(L, S().progress)).toBe('talk:5.3');
    S().markSeenKey('talk:5.3');
    expect(owedScreen(L, S().progress)).toBeNull();
  });
});

describe('5.4 the Forger’s speech card', () => {
  it('shows the masked speaker and his words beside the sheet, and adds nothing to the sheet', () => {
    S().openLevel('5.4');
    mount();
    const card = div!.querySelector('.speechcard')!;
    expect(card).not.toBeNull();
    expect(card.textContent).toContain('The masked Forger');
    expect(card.textContent).toContain('Amethyst is ruled by the Sun');
    // only the given premise is on the sheet
    expect(lines()).toHaveLength(1);
    expect(lines()[0]!.source.kind).toBe('premise');
  });

  it('the seal picker lists the Forger’s words first, labelled; sealing them, rotting them and Calcination win at par', () => {
    won('3.8');
    S().openLevel('5.4');
    S().setPanel('seal');
    const pk = S().session!.picker!;
    expect(equals(pk.options[0]!, SPEECH['5.4']!.claim)).toBe(true);
    expect(pk.speech).toEqual({ index: 0, label: 'The Forger’s words' });
    S().setPanel(null);
    recallF(P('ame.moon'));
    S().setPanel('seal');
    S().confirmPick(P('ame.sun'));
    S().selectCard('conjunction');
    S().clickRow(1);
    S().clickRow(2);
    S().selectCard('annihilation');
    S().clickRow(3);
    S().clickRow(0);
    expect(lines()[4]!.formula.kind).toBe('bot');
    S().closeSealWith('calcination');
    expect(S().session!.won).toBe(true);
    expect(lines()).toHaveLength(6);
    expect(S().progress.levels['5.4']!.stars).toBe(3);
  });
});

describe('5.7 Three Doors', () => {
  it('a counter-example exists exactly for the wrong doors', () => {
    const L = levelById('5.7')!;
    const doors = DOORS['5.7']!;
    expect(doors.filter((d) => equals(d, L.goal))).toHaveLength(1);
    for (const d of doors) {
      const ce = counterExample(L.book, d);
      if (equals(d, L.goal)) expect(ce).toBeNull();
      else expect(ce).not.toBeNull();
    }
  });

  it('opens on the doors; a wrong door shows an imagined stone; the valid door starts the level', () => {
    S().openLevel('5.7');
    expect(S().session!.doors).toBe('pending');
    mount();
    const doors = () => [...div!.querySelectorAll<HTMLButtonElement>('.door')];
    expect(doors()).toHaveLength(3);
    const go = () => [...div!.querySelectorAll<HTMLButtonElement>('.doors button')].find((b) => b.textContent === 'Go through')!;
    expect(go().disabled).toBe(true);
    click(doors()[0]);
    expect(text()).toContain('opens onto an imagined stone');
    expect(text()).toContain('Your door fails for this stone');
    expect(go().disabled).toBe(true);
    click(doors()[2]);
    expect(text()).toContain('Door III holds');
    click(go());
    expect(S().session!.doors).toBe('done');
    expect(div!.querySelector('.doors')).toBeNull();
    // Restart keeps the doors passed
    act(() => S().restart());
    expect(S().session!.doors).toBe('done');
  });
});

describe('the Grimoire', () => {
  it('Descension is earned by winning 5.5 and offered from then on in Opus 5, never before Opus 5', () => {
    expect(earnedGrimoire(S().progress)).toEqual([]);
    won('5.5');
    expect(earnedGrimoire(S().progress)).toEqual(['descension']);
    expect(grimoireFor(levelById('5.7')!, S().progress)).toEqual(['descension']);
    expect(grimoireFor(levelById('5.5')!, S().progress)).toEqual(['descension']); // on replay
    expect(grimoireFor(levelById('4.5')!, S().progress)).toEqual([]);
    expect(owedScreen(levelById('5.5')!, S().progress)).toBe('grimoire:descension');
  });

  it('5.7 in four lines with Descension: won under par, three stars, the under-par stamp in the win bar', () => {
    won('5.5');
    S().openLevel('5.7');
    S().setDoors('done');
    expect(S().session!.grimoire).toEqual(['descension']);
    S().addBookPage(levelById('5.7')!.book[0]!);
    S().setPanel('seal');
    S().confirmPick(P('~@star2'));
    S().selectCard('descension');
    S().clickRow(0);
    S().clickRow(1);
    expect(equals(lines()[2]!.formula, P('~eme.salt'))).toBe(true);
    expect(lines()[2]!.source).toMatchObject({ kind: 'rule', rule: 'MT' });
    S().closeSealWith('alembic');
    expect(S().session!.won).toBe(true);
    expect(lines()).toHaveLength(4);
    expect(checkProof(lines())).toEqual([]);
    expect(S().progress.levels['5.7']).toEqual({ stars: 3, bestLines: 4 });
    expect(S().progress.cardsUsed).toContain('descension');
    expect(starsWhy(4, 7, false)).toBe('under par');
    mount();
    act(() => useStore.setState({ session: { ...S().session!, fired: null } }));
    expect(div!.querySelector('.winbar .underparstamp')).not.toBeNull();
    // the Grimoire card has its own border in the recipe box (on phones, under the Grimoire tab)
    expect(div!.querySelector('.railbtn.card-descension')).toBeNull();
    click(div!.querySelector('.librailtab.libgrimtab'));
    expect(div!.querySelector('.railbtn.card-descension.grimoirecard')).not.toBeNull();
  });

  it('Precipitation (earned in 5.8) settles 5.8 in three lines on replay, deciphering ✶Ⅰ', () => {
    won('5.8');
    S().openLevel('5.8');
    expect(S().session!.grimoire).toEqual(['precipitation']);
    S().addBookPage(levelById('5.8')!.book[0]!);
    expect(S().runTest()).toBe(true);
    S().addTestResult(P('~eme.blue'), 'colour');
    S().selectCard('precipitation');
    S().clickRow(0);
    S().clickRow(1);
    expect(S().session!.won).toBe(true);
    expect(lines()).toHaveLength(3);
    expect(S().progress.deciphered).toContain('star2');
    expect(stars(true, 3, 8)).toBe(3);
  });

  it('Precipitation also works with the right bulb jarred (the card turns round)', () => {
    const lns = [
      { d: 0, f: 'eme.blue + @star2', rule: 'BOOK', cites: [] },
      { d: 0, f: '~@star2', rule: 'RECALL', cites: [] },
    ].map(rowToLine);
    let b = emptyBinding('precipitation');
    const r0 = bind(lns, 0, b, 0, 0);
    expect(r0.ok).toBe(true);
    b = (r0 as { binding: typeof b }).binding;
    expect(bind(lns, 0, b, 1, 1).ok).toBe(false);
    const r1 = bind(lns, 0, { recipe: 'precipitationR', bound: b.bound }, 1, 1);
    expect(r1.ok).toBe(true);
    const f = fire(lns, 0, (r1 as { binding: typeof b }).binding, { makeIndex: 0, free: {} });
    expect(f.ok && equals(f.line.formula, P('eme.blue'))).toBe(true);
    expect(checkProof([...lns, (f as { line: (typeof lns)[number] }).line])).toEqual([]);
  });

  it('the checker knows MT and DS, and rejects their misuses', () => {
    const mk = (rows: { d: number; f: string; rule: string; cites: number[] }[]) => rows.map(rowToLine);
    const base = mk([
      { d: 0, f: 'pyr.moon > pyr.white', rule: 'BOOK', cites: [] },
      { d: 0, f: '~pyr.white', rule: 'VTEST', cites: [] },
    ]);
    const mt = (f: string) => [...base, { formula: P(f), depth: 0, source: { kind: 'rule' as const, rule: 'MT' as const, lines: [0, 1], subproofs: [] } }];
    expect(checkProof(mt('~pyr.moon'))).toEqual([]);
    expect(checkProof(mt('~pyr.white'))).not.toEqual([]);
    const ds = (f: string) => [
      ...mk([
        { d: 0, f: 'eme.blue + @star2', rule: 'BOOK', cites: [] },
        { d: 0, f: '~eme.blue', rule: 'VTEST', cites: [] },
      ]),
      { formula: P(f), depth: 0, source: { kind: 'rule' as const, rule: 'DS' as const, lines: [1, 0], subproofs: [] } },
    ];
    expect(checkProof(ds('@star2'))).toEqual([]);
    expect(checkProof(ds('eme.blue'))).not.toEqual([]);
  });

  it('the Grimoire page lists earned shortcuts and the Sealed Door', () => {
    won('5.5', '5.6');
    S().openLevel('5.7');
    S().setDoors('done');
    mount();
    click(div!.querySelector('.librailtab.libgrimtab'));
    const link = div!.querySelector<HTMLButtonElement>('.grimoirelink');
    expect(link).not.toBeNull();
    click(link);
    // the Grimoire is a book in the Library now: its first spread, Descension and Precipitation's page not yet written
    const page = () => div!.querySelector('.lib-grimoire')!;
    expect(page().textContent).toContain('Descension');
    click(page().querySelector('[aria-label="A page not yet written"]'));
    expect(page().textContent).toContain('? ? ?'); // Precipitation not earned yet
    click(page().querySelector('[aria-label="The Sealed Doors"]'));
    expect(page().textContent).toContain('¬¬A ⊢ A');
  });
});

describe('the Sealed Door after 5.6', () => {
  it('appears once, after the first win, and says it opens later', () => {
    S().openLevel('5.6');
    S().recall(P('cit.sun'), 'ruling');
    S().setPanel('seal');
    S().confirmPick(P('~cit.sun'));
    S().selectCard('annihilation');
    S().clickRow(0);
    S().clickRow(1);
    S().closeSealWith('calcination');
    expect(S().session!.won).toBe(true);
    mount();
    act(() => useStore.setState({ session: { ...S().session!, fired: null } }));
    expect(text()).toContain('A Sealed Door');
    expect(text()).toContain('Beyond your art for now');
    click([...div!.querySelectorAll('button')].find((b) => b.textContent === 'Leave it sealed'));
    expect(S().progress.seen?.['door:door1']).toBe(true);
    expect(text()).not.toContain('Beyond your art for now');
    expect(div!.querySelector('.winbar')).not.toBeNull();
  });
});

describe('after 5.10', () => {
  it('the dark-chamber banner rises with the win bar', () => {
    const L = levelById('5.10')!;
    expect(L.unlockAfter).toContain('light');
    S().openLevel('5.10');
    useStore.setState({ session: { ...S().session!, won: true, fired: null } });
    mount();
    expect(text()).toContain('The Dark chamber: test inner light');
  });
});

describe('saves', () => {
  it('an Opus 1–4 save needs no migration: ids are unchanged and Opus 5 opens', () => {
    const { progress } = migrateProgress({ progress: { v: 1, levels: { '4.9': { stars: 3, bestLines: 11 } }, codex: [], deciphered: [], cardsUsed: [], instrumentsUsed: [] } }, 3);
    expect(progress.levels['4.9']).toEqual({ stars: 3, bestLines: 11 });
    useStore.setState({ progress });
    S().openLevel('5.1');
    expect(S().session!.levelId).toBe('5.1');
  });
});
