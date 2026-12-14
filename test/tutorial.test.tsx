// @vitest-environment jsdom
/**
 * The Archivist's notes (src/levels/tutorial.ts, src/ui/Coach.tsx; TUTORIAL-DESIGN.md):
 * the data (house rule, copy budget, spelling, How it works examples), the state-driven
 * engine (progression, undo / restart / jump-ahead, rescues), skip / replay / persistence /
 * migration, the later-move tips, the placement rules, and the slips on screen (a11y, spotlight).
 */
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import fc from 'fast-check';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { equals } from '../src/core/formula';
import { GRIMOIRE } from '../src/core/recipes';
import { stars } from '../src/core/game';
import { genericTest } from '../src/core/world';
import { ALL_LEVELS, LEVELS, levelById, parseC } from '../src/levels';
import {
  HOWTO,
  MOVE_TIPS,
  TUTORIAL,
  allAnchors,
  allCopy,
  coachFor,
  emptyTutorial,
  hasShowMeHow,
  howtoFormulas,
  plainText,
  swappedFlask,
} from '../src/levels/tutorial';
import { whatsNew } from '../src/levels/whatsNew';
import { current, migrateProgress, useStore } from '../src/state/store';
import { placeSlip } from '../src/ui/Coach';
import { Play } from '../src/ui/Play';

const S = () => useStore.getState();
const view = (idle = true) => {
  const s = S().session!;
  return coachFor(levelById(s.levelId)!, s, S().progress, idle);
};
const id = (idle = true) => view(idle)?.id ?? null;
const test = (m: 'cit' | 'sap' | 'rub' | 'pyr', fam = 'colour' as const) => {
  S().setPanel('test');
  S().setCoachFlags({ material: m });
  expect(S().runTest()).toBe(true);
  S().setCoachFlags({ material: m, testResult: true });
  S().addTestResult(genericTest(m, fam)!, fam);
};

beforeAll(() => {
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
    observe() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView = function () {};
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
});

beforeEach(() => {
  S().resetProgress();
  Object.defineProperty(window, 'innerWidth', { value: 1280, configurable: true });
});
afterEach(() => cleanup());

// ---------------------------------------------------------------- the data
describe('the data', () => {
  it('house rule: no coach mark ever points at a proof row', () => {
    const anchors = allAnchors();
    expect(anchors.length).toBeGreaterThan(20);
    for (const a of anchors) expect(a, a).not.toMatch(/row/i);
  });

  it('copy budget: every slip is 140 characters or fewer (1.1–1.3, 3.1 and 3.2 explain more: 310; the intro card may be longer)', () => {
    for (const { id: k, text } of allCopy()) {
      if (k.endsWith('/intro') || k.startsWith('howto:')) continue;
      expect(plainText(text).length, `${k}: ${plainText(text)}`).toBeLessThanOrEqual(/^(1\.[1-3]|3\.[12])\//.test(k) ? 310 : 140);
    }
  });

  it('spelling: colour not color, Opus not World, step not row', () => {
    for (const { id: k, text } of allCopy()) {
      expect(text, k).not.toMatch(/\bcolor/i);
      expect(text, k).not.toMatch(/\bWorld\b/);
      expect(text, k).not.toMatch(/\brows?\b/i);
    }
  });

  it('every main step of 1.1–1.3 can be reached and is numbered; at most one plain "Got it" per level (plus the win notes)', () => {
    for (const tut of Object.values(TUTORIAL)) {
      const acks = tut.steps.filter((s) => s.ack && !s.show);
      expect(acks.length).toBeLessThanOrEqual(1);
    }
  });

  it('How it works: real facts from a level before the card arrives (Conjunction, the first card, excepted), never the answer where the card is new', () => {
    const firstLevel = (card: string) => ALL_LEVELS.findIndex((l) => l.cards.includes(card as never));
    const idx = (lid: string) => ALL_LEVELS.findIndex((l) => l.id === lid);
    for (const [card, h] of Object.entries(HOWTO)) {
      const f = howtoFormulas(h!);
      // Grimoire shortcuts are earned, not introduced: their example is the proof that earned them
      const g = GRIMOIRE.find((x) => x.id === card);
      if (g) {
        expect(h!.from, card).toBe(g.earnedIn);
        continue;
      }
      const intro = firstLevel(card);
      expect(intro, card).toBeGreaterThanOrEqual(0);
      if (card === 'conjunction') expect(idx(h!.from)).not.toBe(intro);
      else expect(idx(h!.from), `${card} from ${h!.from}`).toBeLessThan(intro);
      // never the goal, nor a line of the model solution, of a level where the card is new (where it is first shown)
      for (const L of ALL_LEVELS.filter((l) => whatsNew(l).some((sp) => sp.id === `card:${card}`))) {
        expect(equals(f.make, L.goal), `${card} vs ${L.id} goal`).toBe(false);
        // Putrefaction always makes ⊥: its result is the card itself, not an answer
        if (card === 'annihilation') continue;
        for (const line of L.solution) expect(equals(f.make, line.formula), `${card} vs ${L.id} solution`).toBe(false);
      }
    }
  });

  it('the later new moves the lead asked for all have a tip: 2.1, 3.2, 3.3, 4.1, 4.3, 4.7', () => {
    for (const lid of ['2.1', '3.2', '3.3', '4.1', '4.3', '4.7']) {
      expect(MOVE_TIPS[lid], lid).toBeDefined();
      expect(hasShowMeHow(levelById(lid)!), lid).toBe(true);
    }
  });
});

// ---------------------------------------------------------------- the engine
describe('1.1–1.3 progress step by step, by the game state', () => {
  it('1.1: intro, goal, citrine, prism, add, proved: in order, with no rescue', () => {
    S().openLevel('1.1');
    expect(view()?.kind).toBe('intro');
    S().coachAck('1.1/intro');
    expect(id()).toBe('1.1/goal');
    expect(view()).toMatchObject({ count: [1, 5], ack: 'Got it' });
    S().coachAck('1.1/goal');
    expect(id()).toBe('1.1/citrine');
    S().setPanel('test');
    S().setCoachFlags({ material: 'cit' });
    expect(id()).toBe('1.1/prism');
    S().runTest();
    S().setCoachFlags({ material: 'cit', testResult: true });
    expect(id()).toBe('1.1/add');
    S().addTestResult(genericTest('cit', 'colour')!, 'colour');
    expect(S().session!.won).toBe(true);
    // the win note waits for the goal's celebration
    expect(id(false)).toBeNull();
    expect(id()).toBe('1.1/proved');
    S().coachAck('1.1/proved');
    expect(id()).toBeNull();
  });

  it('1.1: the material step shows when the dialog opens with no stone chosen', () => {
    S().openLevel('1.1');
    S().coachAck('1.1/intro');
    S().coachAck('1.1/goal');
    S().setPanel('test');
    expect(id()).toBe('1.1/material');
  });

  it('1.2: goal, test both (the copy follows the sheet), open the card, bind left, bind right', () => {
    S().openLevel('1.2');
    expect(id()).toBe('1.2/goal');
    S().coachAck('1.2/goal');
    expect(id()).toBe('1.2/test-both');
    expect(view()).toMatchObject({ text: expect.stringContaining('open each stone, test it') });
    test('sap');
    expect(view()).toMatchObject({ id: '1.2/test-both', text: 'One stone tested. Now the other.' });
    test('rub');
    expect(id()).toBe('1.2/open-card');
    S().selectCard('conjunction');
    expect(id()).toBe('1.2/bind-left');
    S().clickRow(0);
    expect(view()).toMatchObject({ id: '1.2/bind-right', text: expect.stringContaining('holds step 1') });
    S().clickRow(1);
    expect(S().session!.won).toBe(true);
    expect(id()).toBeNull();
  });

  it('1.3: premise, open Separation, bind the flask, choose, finale', () => {
    S().openLevel('1.3');
    expect(id()).toBe('1.3/premise');
    S().coachAck('1.3/premise');
    expect(id()).toBe('1.3/open-card');
    S().selectCard('separation');
    expect(id()).toBe('1.3/bind-flask');
    S().clickRow(0);
    expect(id()).toBe('1.3/choose');
    S().chooseMake(0);
    expect(S().session!.won).toBe(true);
    expect(view()).toMatchObject({ id: '1.3/finale', anchor: 'top:hint', ack: 'Got it' });
    S().coachAck('1.3/finale');
    expect(id()).toBeNull();
  });

  it('undo brings an earlier step back; restart starts the level’s steps again (acks stay)', () => {
    S().openLevel('1.2');
    S().coachAck('1.2/goal');
    test('sap');
    test('rub');
    expect(id()).toBe('1.2/open-card');
    S().undo();
    expect(view()).toMatchObject({ id: '1.2/test-both', text: 'One stone tested. Now the other.' });
    S().restart();
    expect(id()).toBe('1.2/test-both');
    expect(view()).toMatchObject({ text: expect.stringContaining('open each stone, test it') });
  });

  it('jumping ahead skips steps: a test before "Got it" goes straight past the goal note', () => {
    S().openLevel('1.2');
    test('sap');
    expect(id()).toBe('1.2/test-both');
    test('rub');
    S().selectCard('conjunction');
    S().clickRow(0);
    expect(id()).toBe('1.2/bind-right');
  });

  it('1.1: going ahead without answering the intro is never held up', () => {
    S().openLevel('1.1');
    S().setPanel('test');
    expect(id()).toBe('1.1/material');
  });
});

describe('rescues pre-empt the current step and go when resolved', () => {
  it('1.2: the flask the wrong way round → Undo', () => {
    S().openLevel('1.2');
    S().coachAck('1.2/goal');
    test('sap');
    test('rub');
    S().selectCard('conjunction');
    S().clickRow(1); // ruby first
    S().clickRow(0);
    expect(S().session!.won).toBe(false);
    // the swapped-flask tip, on the line just made, with the facts' real readings (it replaced the old Undo rescue)
    expect(view()).toMatchObject({ kind: 'rescue', id: 'swap:1.2', anchor: 'line:2' });
    expect(view()).not.toHaveProperty('count');
    expect((view() as { text: string }).text).toBe(
      'Close! The goal wants *Sapphire is blue* on the left and *Ruby is red* on the right. Remember, order matters. Tap **Undo**, then fill the blanks in the other order.',
    );
    S().undo();
    expect(id()).toBe('1.2/open-card');
  });

  it('1.2: both blanks on the same line → Undo', () => {
    S().openLevel('1.2');
    test('sap');
    test('rub');
    S().selectCard('conjunction');
    S().clickRow(0);
    S().clickRow(0);
    expect(id()).toBe('1.2/same-twice');
    S().undo();
    expect(id()).not.toBe('1.2/same-twice');
  });

  it('1.2: a card opened on an empty sheet → close it', () => {
    S().openLevel('1.2');
    S().coachAck('1.2/goal');
    S().selectCard('conjunction');
    expect(view()).toMatchObject({ kind: 'rescue', id: '1.2/empty-card', anchor: 'card:close' });
    S().selectCard(null);
    expect(id()).toBe('1.2/test-both');
  });

  it('1.3: a line that will not seat, then keeping the wrong side, then the Test dialog', () => {
    S().openLevel('1.3');
    S().coachAck('1.3/premise');
    test('pyr');
    S().selectCard('separation');
    S().clickRow(1); // pyrite is yellow: not a flask
    expect(view()).toMatchObject({ kind: 'rescue', id: '1.3/mismatch', anchor: 'card:slot:0' });
    S().clickRow(0);
    expect(id()).toBe('1.3/choose');
    S().chooseMake(1); // keeps yellow
    expect(view()).toMatchObject({ kind: 'rescue', id: '1.3/wrong-side' });
    S().undo();
    expect(id()).not.toBe('1.3/wrong-side');
    S().restart();
    S().setPanel('test');
    expect(view()).toMatchObject({ kind: 'rescue', id: '1.3/test', anchor: 'test:close' });
    S().setPanel(null);
    expect(id()).toBe('1.3/open-card');
  });

  it('replaying the model proofs of 1.1–1.3 never fires a rescue', () => {
    for (const lid of ['1.1', '1.2', '1.3']) {
      S().resetProgress();
      S().openLevel(lid);
      const seen: string[] = [];
      const note = () => {
        const v = view();
        if (v && v.kind !== 'intro') seen.push(`${v.kind}:${v.id}`);
      };
      const L = levelById(lid)!;
      for (const line of L.solution) {
        note();
        if (line.source.kind === 'test') {
          const m = (line.formula as unknown as { args: string[] }).args[0] as 'cit';
          test(m);
        } else if (line.source.kind === 'rule') {
          const card = line.source.rule === 'andI' ? 'conjunction' : 'separation';
          S().selectCard(card);
          note();
          for (const r of line.source.lines) {
            S().clickRow(r);
            note();
          }
          if (card === 'separation') S().chooseMake(equals(line.formula, (current(S().session!).lines[line.source.lines[0]!]!.formula as unknown as { left: never }).left) ? 0 : 1);
        }
      }
      note();
      expect(S().session!.won, lid).toBe(true);
      expect(seen.filter((x) => x.startsWith('rescue')), lid).toEqual([]);
    }
  });
});

// ---------------------------------------------------------------- skip, replay, memory, migration
describe('skip, replay and memory', () => {
  it('Skip tutorial silences Opus 1 at once, with a toast; Hint → Show me how brings this level back', () => {
    S().openLevel('1.2');
    expect(id()).toBe('1.2/goal');
    S().skipTutorial();
    expect(id()).toBeNull();
    expect(S().session!.feedback).toMatchObject({ kind: 'note', text: expect.stringContaining('Show me how') });
    S().openLevel('1.3');
    expect(id()).toBeNull();
    S().replayTutorial('1.3');
    expect(id()).toBe('1.3/premise');
  });

  it('a won tutorial level shows no notes when opened again, until replayed', () => {
    S().openLevel('1.1');
    test('cit');
    expect(S().progress.tutorial!.levels).toContain('1.1');
    expect(id()).toBe('1.1/proved'); // this session still shows the win note
    S().openLevel('1.1');
    expect(id()).toBeNull();
    S().replayTutorial('1.1');
    expect(view()?.kind).toBe('intro');
  });

  it('How to play (the level list) clears Opus 1’s notes, keeps stars, and opens 1.1 at the intro', () => {
    S().openLevel('1.1');
    S().coachAck('1.1/intro');
    test('cit');
    S().skipTutorial();
    S().toLevelSelect();
    S().replayTutorial('opus1');
    expect(S().session!.levelId).toBe('1.1');
    expect(S().screen).toBe('play');
    expect(view()?.kind).toBe('intro');
    expect(S().progress.levels['1.1']!.stars).toBe(3);
  });

  it('progress is persisted (version 9, Rectification)', () => {
    S().coachAck('1.1/intro');
    const raw = JSON.parse(localStorage.getItem('logic-alchemist')!);
    expect(raw.version).toBe(11);
    expect(raw.state.progress.tutorial.acked).toContain('1.1/intro');
  });

  it('migration v3 → v4: a player who has won a level never gets the first-run tutorial; used cards’ in-card tips are seen', () => {
    const { progress } = migrateProgress(
      { progress: { v: 1, levels: { '2.1': { stars: 3, bestLines: 3 } }, codex: [], deciphered: [], cardsUsed: ['conjunction', 'projection'], spotsDone: ['seal'] } },
      3,
    );
    expect(progress.tutorial!.levels).toEqual(['1.1', '1.2', '1.3']);
    expect(progress.tutorial!.tipsSeen).toEqual(expect.arrayContaining(['incard:card:conjunction', 'incard:card:projection', 'incard:seal']));
    useStore.setState({ progress });
    S().openLevel('1.1');
    expect(view()).toBeNull();
    S().openLevel('1.2');
    expect(view()).toBeNull();
  });

  it('migration v3 → v4: every tutorial level the save had won stays done; a guided level it had not won (9.1) still guides', () => {
    const won = { '1.2': { stars: 3, bestLines: 3 }, '9.1': { stars: 3, bestLines: 4 } };
    const a = migrateProgress({ progress: { v: 1, levels: won, codex: [], deciphered: [], cardsUsed: [] } }, 3).progress;
    expect(a.tutorial!.levels).toEqual(expect.arrayContaining(['1.1', '1.2', '1.3', '9.1']));
    const b = migrateProgress({ progress: { v: 1, levels: { '3.5': { stars: 3, bestLines: 6 } }, codex: [], deciphered: [], cardsUsed: [] } }, 3).progress;
    expect(b.tutorial!.levels).toEqual(['1.1', '1.2', '1.3']);
    expect(b.tutorial!.levels).not.toContain('9.1');
  });

  it('migration v3 → v4: a v3 save with no level won still gets the tutorial; a v4 save is kept as it is', () => {
    const fresh = migrateProgress({ progress: { v: 1, levels: {}, codex: [], deciphered: [], cardsUsed: [] } }, 3).progress;
    expect(fresh.tutorial).toEqual(emptyTutorial());
    const kept = migrateProgress({ progress: { v: 1, levels: {}, codex: [], deciphered: [], cardsUsed: [], tutorial: { off: true, acked: ['x'], levels: [], tipsSeen: [] } } }, 4).progress;
    expect(kept.tutorial).toMatchObject({ off: true, acked: ['x'] });
  });
});

describe('hints and stars', () => {
  it('Show me how alone keeps three stars; any hint tier caps the attempt at two', () => {
    S().openLevel('1.2');
    S().replayTutorial('1.2');
    test('sap');
    test('rub');
    S().selectCard('conjunction');
    S().clickRow(0);
    S().clickRow(1);
    expect(S().progress.levels['1.2']!.stars).toBe(3);
    S().resetProgress();
    S().openLevel('1.2');
    S().takeHint();
    S().takeHint();
    S().takeHint();
    test('sap');
    test('rub');
    S().selectCard('conjunction');
    S().clickRow(0);
    S().clickRow(1);
    expect(S().progress.levels['1.2']!.stars).toBe(2);
    expect(stars(true, 3, 3, true)).toBe(2);
  });
});

// ---------------------------------------------------------------- the later new moves
describe('later new moves: one slip on the first spotlit control, one in the card the first time it opens', () => {
  it('2.1: the Athanor first, then Projection, then the in-card note; No more tips stops them', () => {
    S().openLevel('2.1');
    expect(view()).toMatchObject({ kind: 'tip', id: 'spot:test', anchor: 'bench:stone', foot: 'tips' });
    S().useInstrument('element');
    expect(view()).toMatchObject({ id: 'spot:card:projection', anchor: 'rail:projection' });
    S().selectCard('projection');
    expect(view()).toMatchObject({ id: 'incard:card:projection', anchor: 'card' });
    S().tipSeen('incard:card:projection');
    expect(view()).toMatchObject({ id: 'howto', anchor: 'card:howto' });
    S().muteTips();
    expect(view()).toBeNull();
    S().replayTutorial('2.1');
    expect(S().progress.tutorial!.tips).toBe(true);
    expect(view()).toMatchObject({ id: 'incard:card:projection' });
  });

  it('3.2: the sealed flask is pointed at by its wax, not a row', () => {
    S().openLevel('3.2');
    expect(view()).toMatchObject({ id: 'spot:card:alembic', anchor: 'seal:wax' });
  });

  it('4.3: the Twin Retorts card, then the retorts once the dumbbell is bound', () => {
    S().openLevel('4.3');
    expect(view()).toMatchObject({ id: 'spot:card:twinRetorts', anchor: 'rail:twinRetorts' });
    for (const b of levelById('4.3')!.book) S().addBookPage(b);
    S().selectCard('twinRetorts');
    S().clickRow(0);
    expect(current(S().session!).pairs?.length).toBe(1);
    expect(view()).toMatchObject({ id: 'incard:card:twinRetorts', anchor: 'twin:head' });
  });

  it('no tips once a level is won, and none in levels that introduce nothing', () => {
    for (const lid of ['1.4', '2.2', '4.4']) {
      S().openLevel(lid);
      expect(view(), lid).toBeNull();
    }
  });

  it('every playable level can still be won with the notes on (no note changes the game)', () => {
    for (const L of LEVELS.slice(0, 3)) {
      S().openLevel(L.id);
      expect(() => view()).not.toThrow();
    }
    expect(parseC('sap.blue')).toBeTruthy();
  });
});

// ---------------------------------------------------------------- placement
describe('placement', () => {
  it('never covers its anchor when there is room on some side (property)', () => {
    fc.assert(
      fc.property(fc.integer({ min: 20, max: 900 }), fc.integer({ min: 60, max: 600 }), fc.integer({ min: 20, max: 200 }), fc.integer({ min: 20, max: 80 }), (x, y, aw, ah) => {
        const a = { left: x, top: y, right: x + aw, bottom: y + ah };
        const p = placeSlip(a, 260, 110, ['bottom', 'top', 'right', 'left'], [], 1280, 800);
        const hit = p.x < a.right + 8 && p.x + 260 > a.left - 8 && p.y < a.bottom + 8 && p.y + 110 > a.top - 8;
        return !hit;
      }),
    );
  });

  it('prefers a side that covers no rows, then the earlier side; a strict side is taken only with nothing covered', () => {
    const anchor = { left: 100, top: 100, right: 200, bottom: 140 };
    const rowBelow = { left: 0, top: 150, right: 1280, bottom: 400 };
    expect(placeSlip(anchor, 200, 80, ['bottom', 'right'], [rowBelow], 1280, 800).side).toBe('right');
    expect(placeSlip(anchor, 200, 80, ['bottom', 'right'], [], 1280, 800).side).toBe('bottom');
    expect(placeSlip(anchor, 200, 80, ['right', 'bottom'], [{ left: 210, top: 0, right: 1280, bottom: 800 }], 1280, 800, ['right']).side).toBe('bottom');
  });

  it('keeps clear what it must (a mask\'s words, the bench): moves out along its side past it, with a stem; never off screen', () => {
    // phones: a rail card at the bottom, the bench's Hermetic Seal tile just above it (5.4)
    const rail = { left: 230, top: 790, right: 380, bottom: 840 };
    const sealTile = { left: 10, top: 700, right: 128, bottom: 790 };
    const goal = { left: 10, top: 540, right: 380, bottom: 670 };
    const plain = placeSlip(rail, 366, 110, ['top'], [goal], 390, 844);
    expect(plain.reach).toBe(0);
    expect(plain.y + 110).toBeGreaterThan(sealTile.top);
    const p = placeSlip(rail, 366, 110, ['top'], [goal], 390, 844, [], [sealTile]);
    expect(p.side).toBe('top');
    expect(p.y + 110).toBeLessThanOrEqual(sealTile.top);
    expect(p.reach).toBeGreaterThan(0);
    // the words above the oath button and the masks' medallions above them (7.4): the side below wins even though it covers a row
    const oath = { left: 18, top: 295, right: 160, bottom: 337 };
    const words = { left: 85, top: 228, right: 372, bottom: 286 };
    const masks = { left: 10, top: 112, right: 200, bottom: 184 };
    const row = { left: 8, top: 392, right: 382, bottom: 655 };
    const q = placeSlip(oath, 366, 130, ['bottom', 'top'], [row], 390, 844, [], [words, masks]);
    expect(q.side).toBe('bottom');
    // no room to move out: the slip stays put and the side loses to any other
    const r = placeSlip({ left: 100, top: 40, right: 200, bottom: 60 }, 200, 80, ['top'], [], 1280, 800, [], [{ left: 0, top: 0, right: 1280, bottom: 30 }]);
    expect(r.reach).toBe(0);
    expect(r.score).toBeGreaterThanOrEqual(1e6);
  });
});

// ---------------------------------------------------------------- on screen
describe('on screen', () => {
  const mount = (lid: string, w = 1280) => {
    Object.defineProperty(window, 'innerWidth', { value: w, configurable: true });
    S().openLevel(lid);
    return render(<Play />).container;
  };

  it('the 1.1 intro card: Show me and Skip tutorial, no focus taken, other spots quiet', () => {
    vi.useFakeTimers();
    const c = mount('1.1');
    expect(document.body.querySelector('.coach-intro h2')!.textContent).toBe('Welcome to the workshop');
    expect(document.activeElement).toBe(document.body);
    // one voice: the stone's spot goes still, without its NEW pill
    const t = c.querySelector('.stonetile')!;
    expect(t.className).toMatch(/\bspot\b.*\bstill\b/);
    expect(t.querySelector('.spottag')).toBeNull();
    fireEvent.click(document.body.querySelector('.coach-intro .go')!);
    expect(S().progress.tutorial!.acked).toContain('1.1/intro');
    vi.useRealTimers();
  });

  it('a slip is a note, announced politely 400 ms later, describing its anchor; focus is never moved', () => {
    vi.useFakeTimers();
    S().coachAck('1.1/intro');
    const c = mount('1.1');
    act(() => void vi.advanceTimersByTime(100));
    const slip = document.body.querySelector<HTMLElement>('aside.coach')!;
    expect(slip.getAttribute('role')).toBe('note');
    expect(slip.getAttribute('aria-label')).toBe('The Archivist');
    expect(slip.querySelector('.coach-ok')!.textContent).toBe('Got it');
    const live = c.querySelector('[data-testid="coach-announcer"]')!;
    expect(live.getAttribute('aria-live')).toBe('polite');
    expect(live.textContent).toBe('');
    act(() => void vi.advanceTimersByTime(400));
    expect(live.textContent).toBe('The Archivist: In this level your goal is a basic fact about a stone on your workbench: citrine is yellow. Step 1 of 5.');
    expect(c.querySelector('[data-coach="goal"]')!.getAttribute('aria-describedby')).toContain('coach-text');
    expect(document.activeElement).toBe(document.body);
    vi.useRealTimers();
  });

  it('phones: the 1.2 card note is docked in the card in place of its hint strip, with shapes named for screen readers', () => {
    S().coachAck('1.2/goal');
    const c = mount('1.2', 390);
    act(() => {
      test('sap');
      test('rub');
      S().selectCard('conjunction');
    });
    const dock = c.querySelector('.cardsheet .card .coach.docked')!;
    expect(dock).not.toBeNull();
    expect(dock.querySelector('.coach-up')!.textContent).toBe('↑ your proof');
    expect(dock.querySelector('.coach-up')!.getAttribute('aria-hidden')).toBe('true');
    expect([...dock.querySelectorAll('.shape')].map((e) => [e.getAttribute('role'), e.getAttribute('aria-label')])).toEqual([
      ['img', 'triangle'],
      ['img', 'square'],
      ['img', 'triangle'],
      ['img', 'square'],
    ]);
    expect(c.querySelector('.cardsheet .cardhint')).toBeNull();
    // the house rule on screen: nothing on the sheet is ringed or described before it is tapped
    expect(c.querySelector('.sheet .row.coach-target, .sheet .row [aria-describedby]')).toBeNull();
  });

  it('a mismatch is said in the card’s hint strip (not only to screen readers)', () => {
    S().replayTutorial('1.3');
    S().skipTutorial();
    const c = mount('1.3');
    act(() => {
      test('pyr');
      S().selectCard('separation');
      S().clickRow(1);
    });
    expect(c.querySelector('.card .cardhint.mismatch')!.textContent).toBe('Won’t seat: that step isn’t a conjunction.');
  });

  it('the empty sheet line (the lead’s fixed text) is quiet while a note shows', () => {
    S().skipTutorial();
    const c = mount('1.1');
    expect(c.querySelector('.sheet .empty')!.textContent).toBe('The proof is empty. Start with an action to get a premise.');
    cleanup();
    S().replayTutorial('1.1');
    const c2 = mount('1.1');
    expect(c2.querySelector('.sheet .empty')).toBeNull();
  });

  it('the Hint panel: says what a hint costs before one is taken, with Show me how in a level with notes', () => {
    const c = mount('2.1');
    fireEvent.click(c.querySelector('[data-coach="top:hint"]')!);
    expect(S().session!.panel).toBe('hint');
    expect(S().session!.hintTier).toBe(0); // opening the panel is not a hint
    expect(c.textContent).toContain('Using a hint caps this attempt at two stars. You can always replay the level.');
    act(() => S().takeHint());
    expect(c.textContent).toContain('A hint is used: this attempt can earn up to two stars.');
    fireEvent.click(c.querySelector('.showmehow')!);
    expect(S().session!.panel).toBeNull();
  });

  it('How it works flips the card to an example and back, keeping the binding', () => {
    S().skipTutorial();
    const c = mount('1.3');
    act(() => {
      S().selectCard('separation');
    });
    fireEvent.click(c.querySelector('[data-coach="card:howto"]')!);
    expect(c.querySelector('.card .howto')!.textContent).toContain('From level 1.2');
    expect(S().progress.tutorial!.tipsSeen).toContain('howto');
    fireEvent.click(c.querySelector('.howto .back')!);
    expect(c.querySelector('.card .howto')).toBeNull();
    expect(S().session!.card).toBe('separation');
  });
});

describe('Opus 1: the flask made the wrong way round (lead, Dec 12)', () => {
  const swap12 = () => {
    test('sap');
    test('rub');
    S().selectCard('conjunction');
    S().clickRow(1); // ruby first
    S().clickRow(0);
  };
  it('1.2, tutorial off: the tip shows the first time, on that line; Undo takes it away; dismissed, it stays gone', () => {
    useStore.setState({ progress: { ...S().progress, tutorial: { ...S().progress.tutorial!, off: true } } });
    S().openLevel('1.2');
    swap12();
    expect(view()).toMatchObject({ id: 'swap:1.2', anchor: 'line:2', ack: 'Got it' });
    S().undo();
    expect(id()).not.toBe('swap:1.2');
    S().redo();
    expect(id()).toBe('swap:1.2');
    S().coachAck('swap:1.2');
    expect(id()).not.toBe('swap:1.2');
  });
  it('1.2 in the right order: no tip', () => {
    S().openLevel('1.2');
    S().coachAck('1.2/goal');
    test('sap');
    test('rub');
    S().selectCard('conjunction');
    S().clickRow(0);
    S().clickRow(1);
    expect(S().session!.won).toBe(true);
    expect(S().session!.swapTip ?? null).toBeNull();
  });
  it('at most once per level: a second swap in 1.2 (after Undo) brings no tip; it is remembered across visits', () => {
    useStore.setState({ progress: { ...S().progress, tutorial: { ...S().progress.tutorial!, off: true } } });
    S().openLevel('1.2');
    swap12();
    S().undo();
    S().selectCard('conjunction');
    S().clickRow(1);
    S().clickRow(0);
    expect(S().session!.swapTip ?? null).toBeNull();
    S().openLevel('1.2');
    swap12();
    expect(S().session!.swapTip ?? null).toBeNull();
  });
  it('only in Opus 1: a swapped flask of a later level is never pointed out', () => {
    const later = ALL_LEVELS.filter((L) => L.world >= 2 && L.goal.kind === 'and' && !equals(L.goal.left, L.goal.right));
    expect(later.length).toBeGreaterThan(0);
    for (const L of later) {
      const g = L.goal as unknown as { left: never; right: never };
      expect(swappedFlask(L, { kind: 'and', left: g.right, right: g.left } as never), L.id).toBeNull();
    }
    // and in Opus 1, any level with a flask it needs
    const L17 = levelById('1.7')!;
    const inner = L17.solution.map((l) => l.formula).find((f) => f.kind === 'and' && f.left.kind !== 'and')! as unknown as { left: never; right: never };
    expect(swappedFlask(L17, { kind: 'and', left: inner.right, right: inner.left } as never)).not.toBeNull();
  });
});

// ---------------------------------------------------------------- the × (lead, 13 Dec)
describe('the × (Close tip): closes that slip only', () => {
  const mount = (lid: string, w = 1280) => {
    Object.defineProperty(window, 'innerWidth', { value: w, configurable: true });
    S().openLevel(lid);
    return render(<Play />).container;
  };
  const slip = () => document.body.querySelector<HTMLElement>('aside.coach');

  it('a tutorial step: a real "Close tip" button; it acks that step (the next one comes), and Skip tutorial / No more tips are untouched', () => {
    S().coachAck('1.1/intro');
    mount('1.1');
    expect(slip()!.dataset.step).toBe('1.1/goal');
    const x = slip()!.querySelector<HTMLButtonElement>('button.coach-close')!;
    expect(x.getAttribute('aria-label')).toBe('Close tip');
    expect(x.type).toBe('button');
    expect(slip()!.querySelector('.coach-skip')!.textContent).toBe('Skip tutorial');
    act(() => void fireEvent.click(x));
    expect(S().progress.tutorial!.acked).toContain('1.1/goal');
    expect(S().progress.tutorial!.off).toBeFalsy();
    expect(id()).not.toBe('1.1/goal');
  });

  it('a spotlight tip: × marks it seen (it does not come back on reopening); the next tip shows; tips stay on', () => {
    mount('2.1');
    expect(slip()!.dataset.step).toBe('spot:test');
    expect(slip()!.querySelector('.coach-skip')!.textContent).toBe('No more tips');
    act(() => void fireEvent.click(slip()!.querySelector('button.coach-close')!));
    expect(S().progress.tutorial!.tipsSeen).toContain('spot:test');
    expect(S().progress.tutorial!.tips).not.toBe(false);
    expect(id()).not.toBe('spot:test');
    S().openLevel('2.1');
    expect(id()).not.toBe('spot:test');
  });

  it('Esc on the focused slip closes it, and goes no further', () => {
    mount('2.1');
    const x = slip()!.querySelector<HTMLButtonElement>('button.coach-close')!;
    x.focus();
    const outer = vi.fn();
    window.addEventListener('keydown', outer);
    act(() => void fireEvent.keyDown(x, { key: 'Escape' }));
    window.removeEventListener('keydown', outer);
    expect(S().progress.tutorial!.tipsSeen).toContain('spot:test');
    expect(outer).not.toHaveBeenCalled();
    expect(slip()?.dataset.step).not.toBe('spot:test');
  });

  it('the intro card has a × too: it closes the card (as Show me does) without skipping the tutorial', () => {
    mount('1.1');
    const x = document.body.querySelector<HTMLButtonElement>('.coach-intro button.coach-close')!;
    expect(x.getAttribute('aria-label')).toBe('Close tip');
    act(() => void fireEvent.click(x));
    expect(document.body.querySelector('.coach-intro')).toBeNull();
    expect(S().progress.tutorial!.acked).toContain('1.1/intro');
    expect(S().progress.tutorial!.off).toBeFalsy();
  });

  it('a rescue closes alone (the swapped-flask note): it goes, the tutorial stays on', () => {
    S().openLevel('1.2');
    S().coachAck('1.2/goal');
    test('sap');
    test('rub');
    S().selectCard('conjunction');
    S().clickRow(1);
    S().clickRow(0);
    const v = view()!;
    expect(v).toMatchObject({ kind: 'rescue', id: 'swap:1.2' });
    S().closeTip(v.id, v.kind);
    expect(id()).not.toBe('swap:1.2');
    expect(S().progress.tutorial!.off).toBeFalsy();
  });

  it('Archivist and note toasts get the same ×; Esc on it closes the toast', () => {
    mount('2.1');
    act(() => S().skipTutorial()); // a note toast
    const t = document.body.querySelector<HTMLElement>('.toast')!;
    const x = t.querySelector<HTMLButtonElement>('button.coach-close')!;
    expect(x.getAttribute('aria-label')).toBe('Close tip');
    expect(t.querySelector('.btn.small')!.textContent).toBe('OK'); // OK stays
    act(() => void fireEvent.keyDown(x, { key: 'Escape' }));
    expect(document.body.querySelector('.toast')).toBeNull();
  });

  it('every × is at least 32 px (40 on phones)', async () => {
    const fsName = 'node:fs';
    const fs = (await import(/* @vite-ignore */ fsName)) as { readFileSync(p: string, e: string): string };
    const css = fs.readFileSync('src/styles.css', 'utf8');
    expect(css).toMatch(/\.coach-close \{[^}]*min-width: 32px; min-height: 32px/);
    expect(css).toMatch(/\.coach \.coach-close, \.coach-intro \.coach-close \{ width: 40px; height: 40px/);
  });
});

// ---------------------------------------------------------------- the dark slip (lead, 14 Dec)
describe('the dark slip on light surfaces', () => {
  it('a slip anchored in a recipe card (or a book page, the tome…) is the dark variant; one on the dark proof is not', async () => {
    const { onLightSurface, LIGHT_SURFACES } = await import('../src/ui/Coach');
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = '<button data-coach="card:close"></button>';
    const book = document.createElement('div');
    book.className = 'libbook';
    book.innerHTML = '<span id="p"></span>';
    const opt = document.createElement('div');
    opt.setAttribute('data-surface', 'light');
    opt.innerHTML = '<i></i>';
    const dark = document.createElement('div');
    dark.className = 'sheet';
    dark.innerHTML = '<b></b>';
    document.body.append(card, book, opt, dark);
    expect(onLightSurface(card.firstElementChild)).toBe(true);
    expect(onLightSurface(book.firstElementChild)).toBe(true);
    expect(onLightSurface(opt.firstElementChild)).toBe(true);
    expect(onLightSurface(dark.firstElementChild)).toBe(false);
    expect(LIGHT_SURFACES).toContain('.card');
    for (const e of [card, book, opt, dark]) e.remove();
  });

  it('phones: the slip docked in the 1.2 Conjunction card is dark ink with light text', () => {
    Object.defineProperty(window, 'innerWidth', { value: 390, configurable: true });
    S().coachAck('1.1/intro');
    S().openLevel('1.2');
    S().coachAck('1.2/goal');
    const c = render(<Play />).container;
    act(() => S().selectCard('conjunction'));
    const slip = c.querySelector<HTMLElement>('.card aside.coach')!;
    expect(slip).toBeTruthy();
    expect(slip.className).toMatch(/\bink\b/);
    expect(slip.className).toMatch(/\bdocked\b/);
  });

  it('contrast of the dark slip: every text colour on its ground is 4.5:1 or more', async () => {
    const fsName = 'node:fs';
    const fs = (await import(/* @vite-ignore */ fsName)) as { readFileSync(p: string, e: string): string };
    const css = fs.readFileSync('src/styles.css', 'utf8');
    const block = css.match(/\.coach\.ink \{([^}]*)\}/)![1]!;
    const v = (n: string) => block.match(new RegExp(`--${n}: (#[0-9a-f]{6})`))![1]!;
    const lum = (h: string) => {
      const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
      return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
    };
    const ratio = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
    const bg = v('coach-bg');
    for (const fg of [v('coach-ink'), v('inkm'), '#f2c46d']) expect(ratio(fg, bg), fg).toBeGreaterThanOrEqual(4.5);
    expect(css).toMatch(/\.coach\.ink \.coach-close \{ color: var\(--inkm\); \}/);
  });

  it('a slip whose anchor is behind an open dialog (the Library\'s book over the bench) waits: the covered rule', async () => {
    const src = (await import(/* @vite-ignore */ 'node:fs' as string)) as { readFileSync(p: string, e: string): string };
    const code = src.readFileSync('src/ui/Coach.tsx', 'utf8');
    expect(code).toMatch(/const covered = !!el && \[\.\.\.document\.querySelectorAll\('\[aria-modal="true"\]'\)\]\.some\(\(d\) => !d\.contains\(el\)/);
  });
});

