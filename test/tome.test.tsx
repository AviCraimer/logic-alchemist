// @vitest-environment jsdom
/**
 * Opus 9 M4: the tome (Liber Magistri). What may be inscribed (trusted, closed, compound, new), the twelve pages,
 * scrapping and recovering, pages on the sheet (never on the level where proved, never equal to the goal, shut on a
 * card-introducing level's first play), par untouched, the Master's stamp, the tome's feats (hidden while their page
 * is scrapped, back on recovery), the 9.6 hand-over and the save (v11).
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { key } from '../src/core/formula';
import { type Line, checkProof } from '../src/core/proof';
import { ALL_LEVELS, levelById, parseC, rowToLine } from '../src/levels';
import { ACHIEVEMENTS, featShown, judgeTome } from '../src/levels/achievements';
import {
  TOME_CAP,
  activePages,
  citeWin,
  emptyTome,
  inscribable,
  inscribe,
  inscribeWhy,
  isCodexKind,
  pageBlock,
  recover,
  scrap,
  scrappedPages,
  trustedLines,
  type TomeState,
} from '../src/levels/tome';
import { current, migrateProgress, sessionCards, useStore } from '../src/state/store';
import { searchShortest } from '../src/verify/search';
import { unlocksByLevel } from '../src/verify/validity';
import { Play } from '../src/ui/Play';

const S = () => useStore.getState();
const lines = () => current(S().session!).lines;
type Row = [number, string, string, (number | [number, number])[]?];
const P = (rows: Row[]): Line[] => rows.map(([d, f, rule, cites]) => rowToLine({ d, f, rule, cites: cites ?? [] }));
let div: HTMLDivElement | undefined;
let root: Root | undefined;

beforeAll(() => {
  Object.defineProperty(window, 'innerWidth', { value: 1280, configurable: true });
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
const model = (id: string) => levelById(id)!.solution;
/** a tome with one page of this law, proved on this level */
function tomeWith(law: string, level = '9.6'): TomeState {
  return inscribe(emptyTome(), P([[0, law, 'GIVEN']]), 0, level, '2026-12-13');
}
function won(ids: string[]) {
  const p = S().progress;
  const levels = { ...p.levels };
  for (const id of ids) levels[id] = { stars: 3, bestLines: levelById(id)!.par };
  useStore.setState({ progress: { ...p, levels } });
}

describe('what may be inscribed', () => {
  it('9.6’s law (book pages, decantations, a closed seal) is trusted and may be inscribed; the pages themselves may not', () => {
    const ls = model('9.6');
    const t = trustedLines(ls);
    expect(ls.every((_, i) => t.has(i))).toBe(true);
    const ok = inscribable(ls, emptyTome(), levelById('9.6')!.goal);
    expect(ok.map((i) => key(ls[i]!.formula))).toEqual([key(levelById('9.6')!.goal)]);
    expect(inscribeWhy(ls, 0, emptyTome())).toBe('onPage'); // a book page
    expect(inscribeWhy(ls, 3, emptyTome())).toBe('seal'); // a line about the white stone
  });
  it('anything resting on a given is not trusted, even through a closed seal; wet ink never', () => {
    const ls = P([
      [0, 'cit.fire > cit.fine', 'GIVEN'],
      [1, 'cit.fire', 'AS'],
      [1, 'cit.fine', '>E', [1, 2]],
      [0, 'cit.fire > cit.fine', '>I', [[2, 3]]],
    ]);
    expect(checkProof(ls)).toEqual([]);
    expect(inscribeWhy(ls, 3, emptyTome())).toBe('untrusted');
    // a theorem from a closed seal with nothing but its assumption is trusted
    const th = P([
      [1, 'cit.fire & cit.hot', 'AS'],
      [1, 'cit.hot', '&E', [1]],
      [0, '(cit.fire & cit.hot) > cit.hot', '>I', [[1, 2]]],
    ]);
    expect(inscribeWhy(th, 2, emptyTome())).toBeNull();
  });
  it('single facts and flasks of facts about one stone go to the codex, not to a page', () => {
    expect(isCodexKind(parseC('cit.hot'))).toBe(true);
    expect(isCodexKind(parseC('~cit.moon'))).toBe(true);
    expect(isCodexKind(parseC('cit.hot & cit.fire'))).toBe(true);
    expect(isCodexKind(parseC('cit.hot & rub.hot'))).toBe(false);
    expect(isCodexKind(parseC('cit.fire > cit.hot'))).toBe(false);
    expect(isCodexKind(parseC('A x (x.fire > x.hot)'))).toBe(false);
  });
  it('a law already in the tome is not offered again', () => {
    const ls = model('9.6');
    const t = inscribe(emptyTome(), ls, ls.length - 1, '9.6', 'd');
    expect(inscribeWhy(ls, ls.length - 1, t)).toBe('inTome');
  });
});

describe('twelve pages, scrapped pages', () => {
  it('holds twelve; a full tome inscribes only by scrapping a page; a scrapped page is recovered into a free page', () => {
    let t = emptyTome();
    for (let i = 0; i < TOME_CAP; i++) t = inscribe(t, P([[0, `cit.fire > rub.${['hot', 'cold', 'wet', 'dry', 'fire', 'water', 'sun', 'moon', 'stars', 'salt', 'sulphur', 'mercury'][i]}`, 'GIVEN']]), 0, '9.6', 'd');
    expect(activePages(t)).toHaveLength(12);
    const extra = P([[0, 'sap.water > sap.cold', 'GIVEN']]);
    expect(inscribe(t, extra, 0, '9.6', 'd')).toBe(t); // full: nothing happens without a page to scrap
    const first = activePages(t)[0]!.id;
    t = inscribe(t, extra, 0, '9.6', 'd', first);
    expect(activePages(t)).toHaveLength(12);
    expect(scrappedPages(t).map((p) => p.id)).toEqual([first]);
    expect(recover(t, first)).toBe(t); // no free page
    t = scrap(t, activePages(t)[0]!.id);
    t = recover(t, first);
    expect(activePages(t).some((p) => p.id === first)).toBe(true);
    expect(t.inscribed).toHaveLength(13); // the ladder never forgets
  });
});

describe('the tome’s feats rest on active pages', () => {
  it('Master of the Old Work: earned from Master’s-stamp wins on three Opus 1–8 levels; hidden while its page is scrapped, back on recovery', () => {
    let t = tomeWith('mer.mercury > mer.water');
    const id = activePages(t)[0]!.id;
    const cite = P([[0, 'mer.mercury > mer.water', 'BOOK']]).map((l) => ({ ...l, source: { kind: 'tome' as const, page: id } }));
    for (const lv of ['3.1', '4.2', '5.4']) t = citeWin(t, cite, lv, 'd', true);
    const earned = judgeTome({}, t, 'd');
    expect(earned['master-old-work']).toBeTruthy();
    expect(earned['liber-magistri']).toBeTruthy();
    const feat = ACHIEVEMENTS.find((a) => a.id === 'master-old-work')!;
    const lm = ACHIEVEMENTS.find((a) => a.id === 'liber-magistri')!;
    expect(featShown(feat, earned, t)).toBe(true);
    const scrapped = scrap(t, id);
    expect(featShown(feat, earned, scrapped)).toBe(false); // off view, remembered
    expect(featShown(lm, earned, scrapped)).toBe(true); // the inscription ladder is never affected
    expect(featShown(feat, earned, recover(scrapped, id))).toBe(true);
  });
});

describe('pages on the sheet', () => {
  it('a page may not be cited on the level where it was proved, nor where it is the goal', () => {
    const page = activePages(tomeWith('A x (x.sulphur > x.hot)', '9.6'))[0]!;
    expect(pageBlock(page, levelById('9.6')!)).toBe('here');
    const elsewhere = { ...page, level: '9.3' };
    expect(pageBlock(elsewhere, levelById('9.6')!)).toBe('goal');
    expect(pageBlock(elsewhere, levelById('9.9')!)).toBeNull();
  });

  it('the tome stays shut on the first play of 9.1 and 9.2, open on replays and on later levels', () => {
    useStore.setState({ progress: { ...S().progress, tome: tomeWith('A x (x.sulphur > x.hot)') } });
    S().openLevel('9.2');
    expect(S().session!.tomeOpen).toBe(false);
    won(['9.2']);
    S().openLevel('9.2');
    expect(S().session!.tomeOpen).toBe(true);
    S().openLevel('9.8');
    expect(S().session!.tomeOpen).toBe(true);
    // a replay of an earlier Opus may pour a law page: Decantation is offered there
    S().openLevel('5.4');
    expect(sessionCards(levelById('5.4')!, S().session!)).toContain('decantation');
  });

  it('a tome-assisted win under par earns the Master’s stamp; par itself never counts on the tome', () => {
    useStore.setState({ progress: { ...S().progress, tome: tomeWith('mer.mercury > mer.water', '9.6') } });
    won(['9.2']);
    S().openLevel('9.2');
    mount();
    expect(div!.querySelector('[data-coach="bench:tome"]')).toBeTruthy();
    const id = activePages(S().progress.tome)[0]!.id;
    act(() => S().addTomePage(id));
    expect(lines()[0]!.source).toEqual({ kind: 'tome', page: id });
    act(() => S().recall(parseC('mer.mercury'), 'principle'));
    act(() => {
      S().selectCard('projection');
      S().pickIngredient(0);
      S().clickRow(0);
      S().pickIngredient(1);
      S().clickRow(1);
    });
    expect(S().session!.won).toBe(true);
    expect(lines()).toHaveLength(3); // par 4
    expect(S().progress.masterStamp).toContain('9.2');
    expect(activePages(S().progress.tome)[0]!.cited).toEqual([expect.objectContaining({ level: '9.2', underPar: true })]);
    // the par search never makes a tome line
    const r = searchShortest(levelById('9.2')!, unlocksByLevel().get('9.2')!, 5000, undefined, { book: levelById('9.2')!.book });
    expect(r.kind).toBe('optimal');
  });
});

describe('the hand-over (9.6) and the save', () => {
  it('9.6’s first win hands over the blank tome; the gift inscribes its law as page I', async () => {
    const { owedScreen, AfterWinScreen } = await import('../src/ui/Opus5Screens');
    S().openLevel('9.6');
    const L = levelById('9.6')!;
    for (const t of L.solution) {
      const src = t.source;
      if (src.kind === 'book') S().addBookPage(t.formula);
      else if (src.kind === 'assume' && src.white) S().openAlkahestSeal();
      else if (src.kind === 'assume') {
        S().setPanel('seal');
        S().confirmPick(t.formula);
      } else if (src.kind === 'rule' && src.rule === 'allE') {
        S().selectCard('decantation');
        S().pickIngredient(0);
        S().clickRow(src.lines[0]!);
        S().chooseTerm('ws1');
      } else if (src.kind === 'rule' && src.rule === 'impE') {
        S().selectCard('projection');
        src.lines.forEach((row, k) => {
          S().pickIngredient(k);
          S().clickRow(row);
        });
      } else if (src.kind === 'rule' && src.rule === 'impI') S().closeSealWith('alembic');
      else if (src.kind === 'rule' && src.rule === 'allI') S().closeSealWith('distillation');
    }
    expect(S().session!.won).toBe(true);
    expect(S().progress.tome).toEqual(emptyTome());
    expect(owedScreen(L, S().progress)).toBe('tome:9.6');
    div = document.createElement('div');
    document.body.appendChild(div);
    root = createRoot(div);
    act(() => root!.render(<AfterWinScreen k="tome:9.6" onDone={() => {}} />));
    expect(div.textContent).toContain('This one is yours. Write it down.');
    act(() => [...div!.querySelectorAll('button')].find((b) => b.textContent === 'Inscribe as page I')!.click());
    const pages = activePages(S().progress.tome);
    expect(pages).toHaveLength(1);
    expect(pages[0]!.law).toBe(key(parseC('A x (x.sulphur > x.hot)')));
    expect(pages[0]!.level).toBe('9.6');
    expect(S().progress.achievements?.['liber-magistri']).toBeTruthy();
  });

  it('v11: a save that won 9.6 before the tome existed gets its blank tome', () => {
    const { progress } = migrateProgress({ progress: { levels: { '9.6': { stars: 3, bestLines: 10 } }, codex: [], deciphered: [], cardsUsed: [] } }, 10);
    expect(progress.tome).toEqual(emptyTome());
    const { progress: p2 } = migrateProgress({ progress: { levels: {}, codex: [], deciphered: [], cardsUsed: [] } }, 10);
    expect(p2.tome).toBeUndefined();
    expect(ALL_LEVELS.find((l) => l.id === '9.6')!.unlocksTome).toBe(true);
    expect(levelById('9.1')!.tomeOpen).toBe(false);
  });
});
