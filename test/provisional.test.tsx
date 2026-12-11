// @vitest-environment jsdom
/**
 * Discoveries are provisional until the level is won: a test result (or a fact deduced at the top
 * level, or a deciphered sign) joins the codex only on a win. Recall never offers this attempt's own
 * results, so Restart or Undo cannot buy back a spent test (the 4.4 loophole).
 */
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { type Formula, equals, key } from '../src/core/formula';
import { genericTest } from '../src/core/world';
import { levelById } from '../src/levels';
import { coachFor } from '../src/levels/tutorial';
import { current, decipheredNow, liveTested, migrateProgress, recallable, unwrittenResults, useStore } from '../src/state/store';
import { Play } from '../src/ui/Play';

const S = () => useStore.getState();
const L44 = () => levelById('4.4')!;
const canRecall = (f: Formula) => recallable(levelById(S().session!.levelId)!, S().progress.codex).some((g) => equals(g, f));
/** a fact of Gold the 4.4 bench can test (the Library, Dec 11: 4.4's instruments are the Touchstone and the Agate burnisher) */
const goldFire = () => genericTest('gol', 'fineness')!;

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

describe('discoveries are provisional until the level is won', () => {
  it('4.4 has one test and two testable properties of Gold (fineness, lustre), neither known at the start', () => {
    const L = L44();
    expect(L.supply).toBe(1);
    expect(L.tests).toEqual(['fineness', 'lustre']);
    expect(L.knownAtStart.some((f) => equals(f, goldFire()))).toBe(false);
  });

  it('test → Restart: the result is not offered by Recall, and the fresh test is the only one', () => {
    S().openLevel('4.4');
    expect(S().runTest()).toBe(true);
    S().recordFact(goldFire(), 'fineness'); // the dialog records the result; "Keep testing" / close leaves it unwritten
    expect(S().progress.codex).not.toContain(key(goldFire()));
    expect(canRecall(goldFire())).toBe(false);
    S().restart();
    expect(canRecall(goldFire())).toBe(false);
    expect(S().session!.tested).toEqual([]);
    expect(unwrittenResults(S().session!)).toEqual([]);
  });

  it('test written as a line → Undo: not offered by Recall, and the unwritten result goes once the test is undone', () => {
    S().openLevel('4.4');
    S().runTest();
    S().addTestResult(goldFire(), 'fineness');
    expect(current(S().session!).lines).toHaveLength(2); // the given dumbbell, then the test
    S().undo(); // the line
    expect(canRecall(goldFire())).toBe(false);
    expect(unwrittenResults(S().session!)).toHaveLength(1); // still tested in this history: addable as a Test line
    S().undo(); // the test itself
    expect(current(S().session!).supplyUsed).toBe(0);
    expect(liveTested(S().session!)).toEqual([]);
    expect(canRecall(goldFire())).toBe(false);
    // a new move from here drops the undone result for good (redo is gone)
    S().setPanel('seal');
    S().confirmPick(goldFire());
    expect(S().session!.tested).toEqual([]);
    expect(S().progress.codex).not.toContain(key(goldFire()));
  });

  it('a won level commits its discoveries: the test result, Keep-testing results and top-level facts', () => {
    S().openLevel('4.4');
    S().runTest();
    S().recordFact(goldFire(), 'fineness'); // Keep testing: no line
    const L = L44();
    // (the dumbbell is a given now: line 1)
    // win through the model proof's moves (Twin Retorts): use the store-level walk-through helper's shortcut
    S().selectCard('twinRetorts');
    S().pickIngredient(0);
    S().clickRow(0);
    for (const side of [0, 1] as const) {
      S().setActiveRetort(0, side);
      const row = current(S().session!).lines.findIndex((l, i) => i > 0 && l.depth === 1 && current(S().session!).pairs![0]!.starts[side] === i);
      S().selectCard('separation');
      S().clickRow(row);
      S().chooseMake(0);
    }
    S().closeRetorts(0);
    expect(S().session!.won).toBe(true);
    expect(S().progress.codex).toContain(key(goldFire()));
    expect(S().progress.codex).toContain(key(L.goal));
  });

  it('1.1: win → the fact is in the codex; a replay of the won level can recall it', () => {
    S().openLevel('1.1');
    S().runTest();
    const f = genericTest('cit', 'colour')!;
    S().addTestResult(f, 'colour');
    expect(S().session!.won).toBe(true);
    expect(S().progress.codex).toContain(key(f));
    S().openLevel('1.1');
    expect(canRecall(f)).toBe(true);
    S().recall(f, 'colour');
    expect(S().session!.won).toBe(true);
  });

  it('abandoning the level (back to the levels, or another level) leaves the codex alone', () => {
    S().openLevel('4.4');
    S().runTest();
    S().addTestResult(goldFire(), 'fineness');
    S().toLevelSelect();
    S().openLevel('4.5');
    expect(S().progress.codex).not.toContain(key(goldFire()));
    S().openLevel('4.4');
    expect(canRecall(goldFire())).toBe(false);
  });

  it('deciphered signs read as deciphered in the attempt, and join the notebook on the win', () => {
    const L = levelById('3.6')!;
    S().openLevel('3.6');
    // the Library (Dec 11): 3.6's page needs two facts (fire ∧ yellow → ☉Ⅰ), par 5
    S().addBookPage(L.book[0]!);
    S().recall(recallable(L, S().progress.codex).find((f) => equals(f, { kind: 'atom', pred: 'element', args: ['cit', 'fire'] } as never))!, 'element');
    S().recall(recallable(L, S().progress.codex).find((f) => equals(f, { kind: 'atom', pred: 'colour', args: ['cit', 'yellow'] } as never))!, 'colour');
    expect(S().progress.deciphered).not.toContain('sun1');
    S().selectCard('conjunction');
    S().pickIngredient(0);
    S().clickRow(1);
    S().clickRow(2);
    S().selectCard('projection');
    S().pickIngredient(0);
    S().clickRow(0);
    S().clickRow(3);
    expect(S().session!.won).toBe(true);
    expect(S().session!.feedback).toMatchObject({ kind: 'decipher', sign: 'sun1' });
    expect(S().progress.deciphered).toContain('sun1');
    S().undo();
    expect(S().progress.deciphered).toContain('sun1'); // committed: Undo after a win keeps it
  });

  it('decipheredNow adds the signs on the sheet to the notebook without writing them', () => {
    const p = { ...S().progress, deciphered: ['moon0'] };
    const s = { ...(S().openLevel('3.6'), S().session!) };
    const st = current(s);
    const withSign = { ...s, history: [{ ...st, lines: [{ formula: { kind: 'sign', key: 'sun1' }, depth: 0, source: { kind: 'premise' } }] }] } as never;
    expect(decipheredNow(p, withSign)).toEqual(['moon0', 'sun1']);
    expect(decipheredNow(p, null)).toEqual(['moon0']);
  });

  it('only progress is persisted (the session, with its provisional facts, never is); old saves still load', () => {
    const part = useStore.persist.getOptions().partialize!(S()) as Record<string, unknown>;
    expect(Object.keys(part)).toEqual(['progress']);
    const m = migrateProgress({ progress: { v: 1, levels: { '1.1': { stars: 3, bestLines: 1 } }, codex: ['colour(cit, yellow)'], deciphered: [], cardsUsed: [] } }, 4).progress;
    expect(m.codex).toEqual(['colour(cit, yellow)']);
  });
});

describe('1.1 rescue: a spent test whose result was not written down', () => {
  it('the rescue points at the citrine; tapping it reopens the result, which adds as a Test line', () => {
    S().openLevel('1.1');
    const L = levelById('1.1')!;
    const { container } = render(<Play />);
    act(() => S().setPanel('test'));
    act(() => {
      S().runTest();
      S().recordFact(genericTest('cit', 'colour')!, 'colour');
    });
    act(() => S().setPanel(null)); // closed on the result
    const v = coachFor(L, S().session!, S().progress, true);
    expect(v?.id).toBe('1.1/recall');
    expect(container.textContent).toContain('isn’t on your sheet yet');
    const cit = container.querySelector<HTMLButtonElement>('[data-coach="bench:cit"]')!;
    act(() => fireEvent.click(cit));
    expect(S().session!.panel).toBe('test');
    expect(document.body.textContent).toContain('Your test result');
    const add = document.querySelector<HTMLButtonElement>('[data-coach="test:add"]')!;
    act(() => fireEvent.click(add));
    expect(current(S().session!).lines[0]!.source).toMatchObject({ kind: 'test' });
    expect(current(S().session!).supplyUsed).toBe(1);
    expect(S().session!.won).toBe(true);
  });

  it('the stone shows this attempt’s result first; its known facts never list it', () => {
    S().openLevel('1.1');
    render(<Play />);
    act(() => {
      S().runTest();
      S().recordFact(genericTest('cit', 'colour')!, 'colour');
    });
    act(() => S().setPanel('recall'));
    expect(document.body.textContent).toContain('Your test result');
    const back = [...document.querySelectorAll('button')].find((b) => b.textContent === 'Back')!;
    act(() => fireEvent.click(back));
    // back on the stone: its tests are listed, and the result waits under "Tested, not yet on your sheet"
    expect(document.body.textContent).toContain('Tested, not yet on your sheet');
    expect(document.querySelector('.stonetests')).not.toBeNull();
    expect(document.querySelector('.stonefacts')?.textContent ?? '').not.toContain('Citrine is yellow');
  });
});
