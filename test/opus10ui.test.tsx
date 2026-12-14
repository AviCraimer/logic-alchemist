// @vitest-environment jsdom
/**
 * Opus 10 M2 (UI): shared lids (1–3 bottles on one lid), the lids card after 10.2's exchange law, the Decantation
 * card's bottle choice, and 10.1 Tome Tinkering (the workbook: no goal, every found book, the workbook bar, quills,
 * the loose leaves, Close the workbook, the book switcher, page-id chips, "New tools in your workbook").
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { equals, key, lidOf } from '../src/core/formula';
import { levelById, parseC } from '../src/levels';
import { SHEET, nodeOf, svgFor } from '../src/art/vessels';
import { LID_COPY } from '../src/art/qLids';
import { WORKBOOK_COPY } from '../src/art/qTinker';
import { countedOf } from '../src/levels/tome';
import { current, useStore, workbookNew, workbookTools } from '../src/state/store';
import { Play } from '../src/ui/Play';
import { LidUnlockCard, isBindUnlock } from '../src/ui/Opus10Screens';

const S = () => useStore.getState();
const lines = () => current(S().session!).lines;
let div: HTMLDivElement | undefined;
let root: Root | undefined;

beforeAll(() => {
  Object.defineProperty(window, 'innerWidth', { value: 1280, configurable: true });
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView = () => {};
  (globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});
beforeEach(() => {
  S().resetProgress();
  localStorage.clear();
});
afterEach(() => {
  if (root) act(() => root!.unmount());
  div?.remove();
  div = root = undefined;
});
/** as the app does: Play while a level is open */
function Screen() {
  const on = useStore((s) => s.screen === 'play' && !!s.session);
  return on ? <Play /> : null;
}
function mount(el: React.ReactElement = <Screen />) {
  div = document.createElement('div');
  document.body.appendChild(div);
  root = createRoot(div);
  act(() => root!.render(el));
}
const $ = (sel: string) => document.querySelector(sel);
const $$ = (sel: string) => [...document.querySelectorAll(sel)];
const byText = (t: string) => $$('button').find((b) => b.textContent?.trim().startsWith(t)) as HTMLButtonElement | undefined;
/** a save that has played through Opus 9: every volume found, the tome handed over */
function throughOpus9() {
  const levels: Record<string, { stars: number; bestLines: number }> = {};
  for (const id of ['3.1', '4.1', '5.1', '6.1', '7.1', '8.1', '9.1', '9.2', '9.6', '9.10']) levels[id] = { stars: 1, bestLines: 9 };
  const books = Object.fromEntries(['notebook', 'v3', 'v4', 'v5', 'v6', 'v7', 'v8', 'v9'].map((b) => [b, ['@open']]));
  useStore.setState({ progress: { ...S().progress, levels, library: { ...(S().progress.library ?? { books: {} }), books } as never, tome: { pages: [], inscribed: [], clock: 0 } } });
}

describe('shared lids (after 10.2)', () => {
  it('nested jars draw as one jar with 2 or 3 bottles on its lid; each bottle keeps its own binder id', () => {
    const f = parseC('A x A y A z ((x.fire & y.hot) > rel.x.scr.z)');
    const n = nodeOf(f, 'bind');
    expect(n.t).toBe('quant');
    if (n.t !== 'quant') return;
    expect(n.vs).toEqual(['x', 'y', 'z']);
    expect(new Set(n.bids).size).toBe(3);
    expect(nodeOf(f, true).t === 'quant' && (nodeOf(f, true) as { vs?: string[] }).vs).toBeFalsy(); // before the unlock: nested
    const one = svgFor(n, SHEET).markup;
    const nested = svgFor(nodeOf(f, true), SHEET);
    expect(one).toContain('<svg');
    expect(svgFor(n, SHEET).h).toBeLessThan(nested.h + 1);
    // a single bottle stays a plain jar
    const g = nodeOf(parseC('A x x.fire'), 'bind');
    expect(g.t === 'quant' && (g.vs ?? [g.v])).toEqual(['x']);
  });
  it('10.2 unlocks orderless binding (the export token orderlessBind); later levels draw and compare with lids', () => {
    expect(levelById('10.2')!.unlockAfter.some(isBindUnlock)).toBe(true);
    expect(levelById('10.2')!.orderFree).not.toBe('bind');
    expect(levelById('10.3')!.orderFree).toBe('bind');
  });
  it('the lids card: kick, title, Show me plays the moment; Got it closes', () => {
    let done = 0;
    mount(<LidUnlockCard onDone={() => done++} />);
    expect($('.q10lids .w4kick')?.textContent).toBe(LID_COPY.unlockKick);
    expect($('#q10lids-title')?.textContent).toBe(LID_COPY.unlockTitle);
    act(() => byText(LID_COPY.unlockAct)!.click());
    expect($('.q10lids-stage.run')).not.toBeNull();
    act(() => byText('Got it')!.click());
    expect(done).toBe(1);
  });
  it('Decantation from a lid: the card asks which bottle pours, and pours only that one', () => {
    S().openLevel('10.3');
    mount();
    const law = parseC('A x A y (y.hard > ~rel.x.scr.y)');
    act(() => S().addBookPage(law));
    expect(lidOf(lines()[0]!.formula)!.vars).toEqual(['x', 'y']);
    // the row draws one jar with both bottles
    expect($('.row[data-line="0"]')).not.toBeNull();
    act(() => {
      S().selectCard('decantation');
      S().pickIngredient(0);
      S().clickRow(0);
    });
    expect(S().session!.panel).toBe('pour');
    const bottles = $$('.q10bottle').map((b) => (b as HTMLElement).dataset.bottle);
    expect(bottles).toEqual(['x', 'y']);
    expect($('.q10bottle.on')?.getAttribute('data-bottle')).toBe('x');
    act(() => ($('.q10bottle[data-bottle="y"]') as HTMLElement).click());
    expect($('.q10bottle.on')?.getAttribute('data-bottle')).toBe('y');
    act(() => ($('.q9pouropt[data-term="sap"]') as HTMLElement).click());
    expect(equals(lines()[1]!.formula, parseC('A x (sap.hard > ~rel.x.scr.sap)'))).toBe(true);
    expect(S().session!.bottle).toBeNull();
  });
  it('before the unlock (10.2) a nested law has no bottle choice', () => {
    S().openLevel('10.2');
    mount();
    act(() => S().openSealWith(parseC('A x A y (x.fire & y.hot)')));
    act(() => S().openAlkahestSeal());
    act(() => {
      S().selectCard('decantation');
      S().pickIngredient(0);
      S().clickRow(0);
    });
    expect(S().session!.panel).toBe('pour');
    expect($$('.q10bottle')).toHaveLength(0);
  });
});

describe('10.1 Tome Tinkering, the workbook', () => {
  it('no goal: the workbook bar in place of the goal; "no goal" in the step count; the Books tile; the loose leaves', () => {
    throughOpus9();
    S().openLevel('10.1');
    mount();
    expect($('.goaldivider, .goalrow')).toBeNull();
    expect($('.q10wbbar')?.textContent).toContain(WORKBOOK_COPY.close);
    expect($('.linecount')?.textContent).toContain('no goal');
    expect($('.benchcard.booktile')?.textContent).toContain('Books');
    expect($('.q10tray')?.textContent).toContain(WORKBOOK_COPY.tray);
    expect($('.q10tray')?.textContent).toContain(WORKBOOK_COPY.trayEmpty);
  });
  it('the book switcher: a spine per found volume and the tome; switching books; a page from another book carries its chip', () => {
    throughOpus9();
    S().openLevel('10.1');
    mount();
    act(() => ($('.benchcard.booktile') as HTMLElement).click());
    expect($('.libbook.lib-v9')).not.toBeNull();
    const spines = $$('.q10strip .q10spine').map((b) => b.getAttribute('aria-label'));
    expect(spines.length).toBe(8); // v3–v9 and the tome
    act(() => ($('.q10strip .q10spine.lib-v3') as HTMLElement).click());
    expect($('.libbook.lib-v3')).not.toBeNull();
    // no book hint in the workbook
    expect($('.libhintbtn')).toBeNull();
    const add = $('.libbook.lib-v3 .libaddbtn') as HTMLElement;
    act(() => add.click());
    expect(lines()[0]!.source).toMatchObject({ kind: 'book', book: 'v3' });
    act(() => S().closeLibrary());
    expect($('.row[data-line="0"] .q10chip')?.textContent).toMatch(/^III·/);
    // book steps keep an empty quill gutter
    expect($('.row[data-line="0"] .q10quillgap')).not.toBeNull();
  });
  it('quills: a proved statement can be set aside, struck steps say why; Close the workbook inscribes; the session counts, and it can be played again', () => {
    throughOpus9();
    S().openLevel('10.1');
    mount();
    act(() => S().addBookPage(parseC('A x (x.fire > x.hot)'), 'v9'));
    act(() => {
      S().selectCard('decantation');
      S().pickIngredient(0);
      S().clickRow(0);
    });
    act(() => S().chooseTerm('cit'));
    expect(equals(lines()[1]!.formula, parseC('cit.fire > cit.hot'))).toBe(true);
    const q = $('.row[data-line="1"] .q10quill.ready') as HTMLElement;
    expect(q).not.toBeNull();
    act(() => q.click());
    expect(S().session!.drafts).toEqual([key(lines()[1]!.formula)]);
    expect($('.row[data-line="1"] .q10quill.drafted')).not.toBeNull();
    expect($$('.q10leaf')).toHaveLength(1);
    expect($('.q10wbclose .q10pill')?.textContent).toBe('1');
    // the first inscription's margin note (once)
    expect(S().progress.seen?.['wb:first']).toBe(true);
    // Close the workbook
    act(() => ($('.q10wbclose') as HTMLElement).click());
    expect(S().session!.panel).toBe('workbook');
    expect($('.q10closeitem input:checked')).not.toBeNull();
    act(() => byText('Inscribe 1 page')!.click());
    expect(S().session).toBeNull();
    expect(S().progress.tome!.pages.map((p) => p.law)).toEqual([key(parseC('cit.fire > cit.hot'))]);
    // an instance of a page is padding: inscribed, but not counted
    expect(countedOf(S().progress.tome)).toEqual([]);
    expect(S().progress.workbook!.closes).toBe(1);
    // workbook sessions do not count toward Ex Libris (no page marks), and there are no stars
    expect((S().progress.featMarks ?? []).some((m) => m.startsWith('page:'))).toBe(false);
    expect(S().progress.levels['10.1']!.stars).toBe(0);
    // replayable: it opens again, empty
    S().openLevel('10.1');
    expect(lines()).toHaveLength(0);
  });
  it('leaving with steps on the proof asks first (nothing is kept)', () => {
    throughOpus9();
    S().openLevel('10.1');
    mount();
    act(() => S().addBookPage(parseC('A x (x.fire > x.hot)'), 'v9'));
    act(() => ($('.levelsback') as HTMLElement).click());
    expect(S().session!.panel).toBe('leave');
    expect(document.body.textContent).toContain(WORKBOOK_COPY.leaveWarn);
  });
  it('"New tools in your workbook": a later card or volume changes the workbook’s tools; opening it clears the badge', () => {
    throughOpus9();
    const L = levelById('10.1')!;
    S().openLevel('10.1');
    S().toLevelSelect();
    expect(workbookNew(L, S().progress)).toBe(false);
    const tools = workbookTools(L, S().progress);
    // a new volume found later
    useStore.setState({ progress: { ...S().progress, workbook: { closes: 0, tools: tools.replace(/\|.*$/, '|3,4') } } });
    expect(workbookNew(L, S().progress)).toBe(true);
    S().openLevel('10.1');
    expect(workbookNew(L, S().progress)).toBe(false);
  });
});
