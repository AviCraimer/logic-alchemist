// @vitest-environment jsdom
/**
 * Opus 6 (Speculum Lunae): Cibation as one card (forth / back switch, turns round by itself), the rail icons,
 * Sublimation's mirror pair (open from the bond picker, Moon progress, close only at full moon, undo, nesting),
 * the Dark chamber, the Qualities token, the 6.8 twist and 6.9 boss screens, gating, deciphering, provisional
 * discoveries, order-free ∧ and the Grimoire in Opus 6.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { type Formula, equals, key, show } from '../src/core/formula';
import { type GameState, type MoveResult, closeMirror, cursor, factsLearned, isMirror, mirrorHit, mirrorReady, openMirror, openTwin, stars } from '../src/core/game';

const okState = (r: MoveResult): GameState => {
  expect(r.ok).toBe(true);
  return (r as { ok: true; state: GameState }).state;
};
import { checkProof } from '../src/core/proof';
import { RECIPES, shownCard } from '../src/core/recipes';
import { W6_TOOL_PATHS } from '../src/art/w6Tools';
import { LEVELS, WORLD_TITLE, levelById, parseC } from '../src/levels';
import { INTROS } from '../src/levels/intros';
import { LEVEL_INTRO } from '../src/levels/opus6';
import { whatsNew } from '../src/levels/whatsNew';
import { HOWTO, coachFor } from '../src/levels/tutorial';
import { CIBATION_FLIP, current, grimoireFor, recallable, sessionCards, useStore } from '../src/state/store';
import { owedScreen } from '../src/ui/Opus5Screens';
import { Play } from '../src/ui/Play';

const S = () => useStore.getState();
const lines = () => current(S().session!).lines;
const st = () => current(S().session!);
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
const click = (el: Element | null | undefined) => {
  expect(el, 'element to click').toBeTruthy();
  act(() => (el as HTMLElement).click());
};
const text = () => div!.textContent ?? '';
function won(...ids: string[]) {
  const p = S().progress;
  const levels = { ...p.levels };
  for (const id of ids) levels[id] = { stars: 3, bestLines: levelById(id)!.par };
  useStore.setState({ progress: { ...p, levels } });
}
const recall = (f: Formula) => {
  const L = levelById(S().session!.levelId)!;
  expect(recallable(L, S().progress.codex).some((g) => equals(g, f)), `recall ${show(f)}`).toBe(true);
  S().recall(f, 'colour');
};
const book = () => S().addBookPage(levelById(S().session!.levelId)!.book[0]!);
/** open the 6.3-style mirror for the level's goal through the card and the bond picker */
function openGoalMirror() {
  const L = levelById(S().session!.levelId)!;
  S().selectCard('bondForge');
  expect(S().session!.picked).toBeNull();
  S().openBondPicker();
  const pk = S().session!.picker!;
  expect(pk.use).toBe('bond');
  expect(pk.options.some((f) => equals(f, L.goal))).toBe(true);
  S().confirmPick(L.goal);
}
const pickCard = (id: Parameters<ReturnType<typeof S>['selectCard']>[0], ...rows: number[]) => {
  S().selectCard(id);
  rows.forEach((r, k) => {
    S().pickIngredient(k);
    S().clickRow(r);
  });
};

describe('Opus 6 in the game', () => {
  it('is playable: 6.1–6.9 in the level list, titled Speculum Lunae, each with a short intro', () => {
    expect(LEVELS.filter((l) => l.world === 6).map((l) => l.id)).toEqual(['6.1', '6.2', '6.3', '6.4', '6.5', '6.6', '6.7', '6.8', '6.9']);
    expect(WORLD_TITLE[6]).toBe('Speculum Lunae');
    for (const L of LEVELS.filter((l) => l.world === 6)) {
      expect(INTROS[L.id], L.id).toBeTruthy();
      expect(INTROS[L.id]).not.toMatch(/\bcolor|\bWorld\b/);
    }
  });

  it('the cards arrive one per level: Cibation in 6.1 (one card), Sublimation in 6.3', () => {
    expect(levelById('6.1')!.cards).toContain('bondCrossL');
    expect(levelById('6.1')!.cards).not.toContain('bondCrossR');
    expect(levelById('6.1')!.cards).not.toContain('bondForge');
    expect(levelById('6.3')!.cards).toContain('bondForge');
    expect(whatsNew(levelById('6.1')!).map((s) => s.id)).toContain('card:bondCrossL');
    expect(whatsNew(levelById('6.3')!).map((s) => s.id)).toEqual(['card:bondForge']);
    expect(whatsNew(levelById('6.4')!).map((s) => s.id)).toContain('test');
  });

  it('the rail lists Cibation once, with the designer’s icons (not Conjunction’s or Projection’s)', () => {
    expect(RECIPES.bondForge.tool).toBe('sublime');
    expect(RECIPES.bondCrossL.tool).toBe('cibate');
    expect(RECIPES.bondCrossR.tool).toBe('cibateBack');
    expect(shownCard('bondCrossR')).toBe('bondCrossL');
    S().openLevel('6.3');
    mount();
    const rail = [...div!.querySelectorAll('.railbtn')].map((b) => b.querySelector('.grow')?.textContent);
    expect(rail.filter((n) => n === 'Cibation')).toHaveLength(1);
    expect(rail.filter((n) => n === 'Sublimation')).toHaveLength(1);
    expect(div!.querySelector('.card-bondCrossL path')!.getAttribute('d')).toBe(W6_TOOL_PATHS.cibate);
    expect(div!.querySelector('.card-bondForge path')!.getAttribute('d')).toBe(W6_TOOL_PATHS.sublime);
    expect(div!.querySelector('.card-conjunction path')!.getAttribute('d')).not.toBe(W6_TOOL_PATHS.sublime);
  });

  it('How it works exists for both new cards, with real facts from before Opus 6', () => {
    expect(HOWTO.bondCrossL?.from).toBe('4.6');
    expect(HOWTO.bondForge?.seal2).toBeTruthy();
  });
});

describe('Cibation: one card, forth and back', () => {
  it('6.1 forth: book, test, the bond and its left side give the Qualities (at par, three stars)', () => {
    S().openLevel('6.1');
    book();
    expect(S().runTest()).toBe(true);
    S().addTestResult(P('roc.water'), 'element');
    pickCard('bondCrossL', 0, 1);
    expect(S().session!.won).toBe(true);
    expect(lines()).toHaveLength(3);
    expect(S().progress.levels['6.1']!.stars).toBe(3);
    expect(checkProof(lines(), { orderFree: true })).toEqual([]);
  });

  it('6.2 back: a line that fits only the right side turns the card round by itself, with a note', () => {
    S().openLevel('6.2');
    book();
    recall(P('sel.white'));
    S().selectCard('bondCrossL');
    S().clickRow(0);
    expect(S().session!.card).toBe('bondCrossL');
    S().clickRow(1);
    expect(S().session!.won).toBe(true);
    expect(equals(lines()[2]!.formula, P('@moon1'))).toBe(true);
    expect(lines()[2]!.source).toMatchObject({ kind: 'rule', rule: 'iffE', lines: [0, 1] });
    expect(S().progress.deciphered).toContain('moon1');
    expect(S().progress.cardsUsed).toContain('bondCrossL');
    expect(S().progress.cardsUsed).not.toContain('bondCrossR');
  });

  it('the side first, then the bond: the card still turns round', () => {
    S().openLevel('6.2');
    book();
    recall(P('sel.white'));
    S().selectCard('bondCrossL');
    S().pickIngredient(1);
    S().clickRow(1); // the side first: it fits either way so far
    expect(S().session!.card).toBe('bondCrossL');
    S().clickRow(0); // the bond: sel.white is its right side, so the card runs back
    expect(S().session!.won).toBe(true);
    expect(lines()[2]!.source).toMatchObject({ rule: 'iffE' });
  });

  it('the switch: back keeps the bond bound and asks for the right side; a left-side line then turns it forth again', () => {
    S().openLevel('6.6');
    book();
    recall(P('sel.moon'));
    S().selectCard('bondCrossL');
    S().clickRow(0);
    S().setCibationDir('back');
    expect(S().session!.card).toBe('bondCrossR');
    expect(S().session!.binding!.bound[0]).toEqual({ kind: 'line', index: 0 });
    expect(S().session!.picked).toBe(1);
    S().clickRow(1);
    expect(S().session!.won).toBe(true);
    expect(equals(lines()[2]!.formula, P('@moon2'))).toBe(true);
  });

  it('the card shows the switch as a radiogroup; the back card says what to tap', () => {
    S().openLevel('6.2');
    book();
    recall(P('sel.white'));
    S().selectCard('bondCrossL');
    S().clickRow(0);
    S().tipSeen('howto');
    mount();
    const sw = div!.querySelector('.w6switch[role="radiogroup"]')!;
    expect(sw.getAttribute('aria-label')).toBe('Which side do you feed?');
    const [forth, back] = [...sw.querySelectorAll('button[role="radio"]')];
    expect(forth!.getAttribute('aria-checked')).toBe('true');
    expect(text()).toContain('Forth: now tap the step that fits');
    click(back);
    expect(S().session!.card).toBe('bondCrossR');
    expect(div!.querySelector('.w6switch button[aria-checked="true"]')!.textContent).toContain('back');
    expect(text()).toContain('Back: now tap the step that fits');
    expect(text()).toContain('the right-hand side');
    // the card header and rail stay "Cibation", and the rail button stays lit
    expect(div!.querySelector('.card .name')!.textContent).toBe('Cibation');
    expect(div!.querySelector('.railbtn.card-bondCrossL')!.getAttribute('aria-pressed')).toBe('true');
  });

  it('turning round says so: the note names the direction (6.8, where the turn does not finish the level)', () => {
    expect(CIBATION_FLIP.back).toBe('Cibation back: feeding the right flask.');
    S().openLevel('6.8');
    S().setIntroCard('done');
    S().openSealWith(P('bol.lustrous <> ~bol.lustrous'));
    S().openSealWith(P('bol.lustrous'));
    S().selectCard('bondCrossL');
    S().clickRow(0);
    S().setCibationDir('back');
    S().clickRow(1); // bol.lustrous is the bond's LEFT side: back turns forth again
    expect(S().session!.feedback).toMatchObject({ kind: 'note', text: CIBATION_FLIP.forth });
    expect(equals(lines()[2]!.formula, P('~bol.lustrous'))).toBe(true);
  });
});

describe('Sublimation: the mirror pair', () => {
  it('the bond picker offers only bonds, the goal among them', () => {
    S().openLevel('6.3');
    S().selectCard('bondForge');
    S().openBondPicker();
    const opts = S().session!.picker!.options;
    expect(opts.length).toBeGreaterThanOrEqual(3);
    for (const o of opts) expect(o.kind, show(o)).toBe('iff');
  });

  it('opens both seals at once (forth active), goes new → half → full moon, and closes only at full moon (6.3 at par)', () => {
    S().openLevel('6.3');
    openGoalMirror();
    expect(S().session!.card).toBeNull();
    expect(lines().map((l) => [l.depth, l.source.kind])).toEqual([
      [0, 'premise'],
      [0, 'premise'],
      [1, 'assume'],
      [1, 'assume'],
    ]);
    const p0 = st().pairs![0]!;
    expect(isMirror(p0)).toBe(true);
    expect(p0.active).toBe(0);
    expect(cursor(st()).at).toBe(3); // the end of seal forth
    expect(mirrorReady(st(), 0)).toBe(false);
    // closing too early is refused
    S().closeMirrorPair(0);
    expect(S().session!.feedback).toMatchObject({ kind: 'note', text: expect.stringContaining('reach its mark') });
    expect(lines()).toHaveLength(4);
    // forth reaches its mark: half moon, and the work moves to seal back
    pickCard('projection', 0, 2);
    expect(mirrorHit(st(), st().pairs![0]!, 0)).toBe(3);
    expect(st().pairs![0]!.active).toBe(1);
    expect(S().session!.switched).toMatchObject({ pair: 0, side: 1 });
    pickCard('projection', 1, 4);
    expect(mirrorReady(st(), 0)).toBe(true);
    S().closeMirrorPair(0);
    expect(S().session!.won).toBe(true);
    expect(lines()).toHaveLength(7);
    expect(lines()[6]!.source).toEqual({ kind: 'rule', rule: 'iffI', lines: [], subproofs: [[2, 3], [4, 5]] });
    expect(st().pairs).toBeUndefined();
    expect(S().progress.levels['6.3']!.stars).toBe(3);
    expect(S().progress.cardsUsed).toContain('bondForge');
  });

  it('undo takes back the close (the pair is open again) and then the opening itself', () => {
    S().openLevel('6.3');
    openGoalMirror();
    pickCard('projection', 0, 2);
    pickCard('projection', 1, 4);
    S().closeMirrorPair(0);
    S().undo();
    expect(S().session!.won).toBe(false);
    expect(st().pairs?.length).toBe(1);
    expect(mirrorReady(st(), 0)).toBe(true);
    S().undo();
    S().undo();
    S().undo();
    expect(lines()).toHaveLength(2);
    expect(st().pairs ?? []).toHaveLength(0);
  });

  it('a mirror seal breaks only with its twin: the Alembic is refused with a note', () => {
    S().openLevel('6.3');
    openGoalMirror();
    pickCard('projection', 0, 2);
    S().setActiveRetort(0, 0);
    S().closeSealWith('alembic');
    expect(S().session!.feedback).toMatchObject({ kind: 'note', text: expect.stringContaining('mirror seal breaks only with its twin') });
    expect(lines()).toHaveLength(5);
  });

  it('a seal that runs past its mark loses it (the current last line counts)', () => {
    const s0: GameState = { lines: [], depth: 0, supplyUsed: 0, locked: 0, orderFree: true };
    let s = okState(openMirror(s0, P('bol.earth <> bol.earth')));
    // seal forth's start is already its mark only once a line repeats it; then a later line drops it again
    s = { ...s, lines: [...s.lines.slice(0, 1), { formula: P('bol.earth'), depth: 1, source: { kind: 'rule', rule: 'R', lines: [0], subproofs: [] } }, ...s.lines.slice(1)], pairs: [{ ...s.pairs![0]!, starts: [0, 2] }] } as never;
    expect(mirrorHit(s, s.pairs![0]!, 0)).toBe(1);
    s = { ...s, lines: [...s.lines.slice(0, 2), { formula: P('bol.earth & bol.earth'), depth: 1, source: { kind: 'rule', rule: 'andI', lines: [0, 1], subproofs: [] } }, ...s.lines.slice(2)], pairs: [{ ...s.pairs![0]!, starts: [0, 3] }] } as never;
    expect(mirrorHit(s, s.pairs![0]!, 0)).toBeNull();
    expect(closeMirror(s, 0).ok).toBe(false);
  });

  it('nested: 6.7 puts a Caput Mortuum seal inside each mirror seal (at par)', () => {
    S().openLevel('6.7');
    book();
    openGoalMirror();
    S().openSealWith(P('gol.cold'));
    expect(lines().map((l) => l.depth)).toEqual([0, 1, 2, 1]);
    pickCard('bondCrossL', 0, 2); // turns round: gol.cold is the bond's right side
    pickCard('annihilation', 3, 1);
    S().closeSealWith('calcination');
    expect(equals(lines()[5]!.formula, P('~gol.cold'))).toBe(true);
    expect(st().pairs![0]!.active).toBe(1);
    S().openSealWith(P('gol.water'));
    pickCard('bondCrossL', 0, 7);
    pickCard('annihilation', 8, 6);
    S().closeSealWith('calcination');
    S().closeMirrorPair(0);
    expect(S().session!.won).toBe(true);
    expect(lines()).toHaveLength(12);
  });

  it('nested: Twin Retorts inside seal forth (6.9) and a mirror inside a mirror seal keep the cursor inside', () => {
    const s0: GameState = { lines: [], depth: 0, supplyUsed: 0, locked: 0, orderFree: true };
    let s = okState(openMirror(s0, P('(gol.glows + sil.glows) <> sil.glows')));
    const t = openTwin(s, 0);
    expect(t.ok).toBe(true);
    s = okState(t);
    expect(s.pairs).toHaveLength(2);
    expect(cursor(s).scope).toEqual([0, 1]); // inside seal forth, in Retort I
    // a mirror opened inside seal forth: its own seal forth takes the new lines, two seals deep
    const m = okState(openMirror(s0, P('gol.glows <> sil.glows')));
    const inner = openMirror(m, P('gol.glows <> gol.glows'));
    expect(inner.ok).toBe(true);
    const s2 = okState(inner);
    expect(s2.pairs!.map((p) => p.starts)).toEqual([[0, 3], [1, 2]]);
    expect(cursor(s2).scope).toEqual([0, 1]);
    // the inner mirror closes (its seals reach their marks: each repeats the other's start, here the same fact)
    const r = closeMirror(
      {
        ...s2,
        lines: [
          ...s2.lines.slice(0, 2),
          { formula: P('gol.glows'), depth: 2, source: { kind: 'rule', rule: 'R', lines: [1], subproofs: [] } },
          s2.lines[2]!,
          { formula: P('gol.glows'), depth: 2, source: { kind: 'rule', rule: 'R', lines: [3], subproofs: [] } },
          ...s2.lines.slice(3),
        ],
        pairs: [{ ...s2.pairs![0]!, starts: [0, 5] }, { ...s2.pairs![1]!, starts: [1, 3] }],
      } as never,
      1,
    );
    expect(r.ok).toBe(true);
    const s3 = okState(r);
    expect(s3.pairs).toHaveLength(1);
    expect(s3.lines[5]!.source).toMatchObject({ rule: 'iffI', subproofs: [[1, 2], [3, 4]] });
    expect(s3.lines[5]!.depth).toBe(1);
    expect(cursor(s3).scope).toEqual([0]);
  });

  it('draws the open pair (head, both frames, Moon caption, status) and the closed pair; the close button wins', () => {
    S().openLevel('6.3');
    openGoalMirror();
    mount();
    expect(div!.querySelector('.w6mirror')).toBeTruthy();
    expect(text()).toContain('Sublimation toward the goal');
    expect(text()).toContain('Seal forth');
    expect(text()).toContain('Seal back');
    expect(text()).toContain('new moon');
    expect(text()).toContain('Seal forth starts here');
    expect(div!.querySelector('.w6side[data-mirror="forth"]')!.className).toMatch(/\bactive\b/);
    act(() => pickCard('projection', 0, 2));
    expect(text()).toContain('half moon · forth reached');
    expect(div!.querySelector('.row.w6hit[data-line="3"]')).toBeTruthy();
    expect(div!.querySelector('.w6side[data-mirror="back"]')!.className).toMatch(/\bactive\b/);
    act(() => pickCard('projection', 1, 4));
    expect(text()).toContain('full moon');
    const btn = [...div!.querySelectorAll('button')].find((b) => b.textContent?.includes('Close the mirror → step 7') && b.closest('.w4close'));
    click(btn);
    expect(S().session!.won).toBe(true);
    expect(div!.querySelector('.w6closed')).toBeTruthy();
    expect(text()).toContain('closed: each seal reached the other’s start');
  });

  it('hints point at the Sublimation card for a mirror start, and the spotlight tip opens on it', () => {
    S().openLevel('6.3');
    S().takeHint();
    S().takeHint();
    S().setPanel(null);
    mount();
    expect(div!.querySelector('.railbtn.card-bondForge')!.className).toMatch(/\bpointed\b/);
    expect(div!.querySelector('.sealtile')!.className).not.toMatch(/\bpointed\b/);
  });

  it('the in-card tip for Sublimation points at MAKE', () => {
    S().openLevel('6.3');
    S().selectCard('bondForge');
    const v = coachFor(levelById('6.3')!, S().session!, S().progress);
    expect(v).toMatchObject({ kind: 'tip', id: 'incard:card:bondForge', anchor: 'card:make' });
  });
});

describe('the Dark chamber, Qualities and discoveries', () => {
  it('after 5.10 the banner shows the dark chamber and its new copy', () => {
    S().openLevel('5.10');
    useStore.setState({ session: { ...S().session!, won: true, fired: null } });
    mount();
    expect(text()).toContain('The Dark chamber: test inner light');
    expect(text()).toContain('Sun a stone, then shut it in the dark chamber');
    expect(text()).toContain('shines in the dark');
  });

  it('6.4 deciphers ☉Ⅲ through the dark chamber; the test dialog shows the cabinet', () => {
    S().openLevel('6.4');
    book();
    S().setPanel('test');
    mount();
    expect(div!.querySelector('.instbtn .art svg')).toBeTruthy();
    act(() => S().setPanel(null));
    expect(S().runTest()).toBe(true);
    S().addTestResult(P('bol.glows'), 'light');
    pickCard('bondCrossL', 0, 1);
    expect(S().session!.won).toBe(true);
    expect(S().progress.deciphered).toContain('sun4');
  });

  it('6.5: a fresh test is provisional (not recallable in the attempt), the colour is remembered; order-free ∧ either way; at par', () => {
    S().openLevel('6.5');
    const L = levelById('6.5')!;
    book();
    expect(S().runTest()).toBe(true);
    S().recordFact(P('sal.glows'), 'light');
    expect(recallable(L, S().progress.codex).some((f) => equals(f, P('sal.glows')))).toBe(false);
    S().addTestResult(P('sal.glows'), 'light');
    recall(P('sal.red'));
    // the flask in the other order still feeds the bond (order-free ∧ from 4.7)
    pickCard('conjunction', 2, 1);
    expect(equals(lines()[3]!.formula, P('sal.red & sal.glows'))).toBe(true);
    pickCard('bondCrossL', 0, 3);
    expect(S().session!.won).toBe(true);
    expect(lines()).toHaveLength(5);
    expect(S().progress.deciphered).toContain('sulphur0');
    expect(S().progress.codex).toContain(key(P('sal.glows')));
  });

  it('6.1 teaches the Qualities: the codex learns them, and Recall shows the Qualities token only then', () => {
    S().openLevel('6.6');
    S().setPanel('recall');
    mount();
    expect(div!.querySelector('[data-testid="qualities"]')).toBeNull();
    act(() => root!.unmount());
    root = undefined;
    S().openLevel('6.1');
    book();
    S().runTest();
    S().addTestResult(P('roc.water'), 'element');
    pickCard('bondCrossL', 0, 1);
    expect(factsLearned(st()).map((f) => show(f))).toEqual(expect.arrayContaining([show(P('roc.cold')), show(P('roc.wet'))]));
    expect(S().progress.codex).toEqual(expect.arrayContaining(['roc.cold', 'roc.wet', 'roc.water'].map((k) => key(P(k)))));
    S().openLevel('6.6');
    S().setPanel('recall');
    root = createRoot(div!);
    act(() => root!.render(<Play />));
    const tab = [...div!.querySelectorAll('.modal .matbtn')].find((b) => b.textContent?.includes('Rock crystal'));
    click(tab);
    expect(div!.querySelector('[data-testid="qualities"]')).toBeTruthy();
    expect(text()).toContain('Water is cold and wet.');
    expect(text()).toContain('deduce only');
  });

  it('the Grimoire shortcuts are on offer in Opus 6 once earned', () => {
    won('5.5', '5.8');
    expect(grimoireFor(levelById('6.7')!, S().progress)).toEqual(['descension', 'precipitation']);
    S().openLevel('6.7');
    expect(sessionCards(levelById('6.7')!, S().session!)).toEqual(expect.arrayContaining(['bondCrossL', 'bondForge', 'descension', 'precipitation']));
  });
});

describe('6.8 The Liar’s Crystal and 6.9 The Great Work', () => {
  it('6.8 opens on the twist card until it is first won; To the bench starts the level', () => {
    S().openLevel('6.8');
    expect(S().session!.introCard).toBe('pending');
    expect(coachFor(levelById('6.8')!, S().session!, S().progress)).toBeNull();
    mount();
    expect(text()).toContain('A twist · 6.8');
    expect(text()).toContain('The Liar’s Crystal');
    expect(text()).toContain('It gleams exactly when it does not');
    const go = [...div!.querySelectorAll('.w6intro button')].find((b) => b.textContent === 'To the bench');
    click(go);
    expect(S().session!.introCard).toBe('done');
    expect(div!.querySelector('.w6intro')).toBeNull();
    // Restart keeps it answered
    act(() => S().restart());
    expect(S().session!.introCard).toBe('done');
  });

  it('6.8 won at par: the mirror cracks, then the Turba foreshadowing as its own card, then the win bar; once only', () => {
    S().openLevel('6.8');
    S().setIntroCard('done');
    S().openSealWith(P('bol.lustrous <> ~bol.lustrous'));
    S().openSealWith(P('bol.lustrous'));
    pickCard('bondCrossL', 0, 1);
    pickCard('annihilation', 1, 2);
    S().closeSealWith('calcination');
    pickCard('bondCrossL', 0, 4); // turns round: the jar is the bond's right side
    pickCard('annihilation', 5, 4);
    S().closeSealWith('calcination');
    expect(S().session!.won).toBe(true);
    expect(lines()).toHaveLength(8);
    expect(stars(true, 8, 8)).toBe(3);
    const L = levelById('6.8')!;
    expect(owedScreen(L, S().progress)).toBe('twist:6.8');
    useStore.setState({ session: { ...S().session!, fired: null } });
    mount();
    expect(text()).toContain('The mirror cracks');
    click([...div!.querySelectorAll('.w6intro button')].find((b) => b.textContent === 'Next'));
    expect(text()).toContain('no mask can truly say');
    click([...div!.querySelectorAll('.w6intro button')].find((b) => b.textContent === 'Got it'));
    expect(div!.querySelector('.winbar')).toBeTruthy();
    expect(owedScreen(L, S().progress)).toBeNull();
    // a replay skips the intro card
    S().openLevel('6.8');
    expect(S().session!.introCard).toBeNull();
  });

  it('6.9 opens on the boss card; Not yet goes back to the level list', () => {
    expect(LEVEL_INTRO['6.9']!.chips).toEqual(['par 21', 'seals 3 deep', 'a mirror pair', '★ no hints']);
    S().openLevel('6.9');
    mount();
    expect(text()).toContain('Opus 6 · the last work');
    expect(text()).toContain('The Great Work');
    click([...div!.querySelectorAll('.w6intro button')].find((b) => b.textContent === 'Not yet'));
    expect(S().screen).toBe('select');
  });

  it('6.9’s goal is scaled to the sheet (its reading under it), every other goal keeps its size', () => {
    S().openLevel('6.9');
    S().setIntroCard('done');
    mount();
    const g = div!.querySelector('.goalrow')!;
    expect(g.className).toMatch(/\bwidegoal\b/);
    const svg = g.querySelector('.formula svg')!;
    expect(Number(svg.getAttribute('width'))).toBeLessThanOrEqual(390);
    act(() => root!.unmount());
    root = undefined;
    // (hotfix 13 Dec: a goal is capped whenever it is wider than its row; one that fits keeps its size)
    S().openLevel('6.4');
    root = createRoot(div!);
    act(() => root!.render(<Play />));
    expect(div!.querySelector('.goalrow')!.className).not.toMatch(/\bwidegoal\b/);
  });
});
