// @vitest-environment jsdom
/**
 * The Library (Dec 11; LIBRARY-DESIGN.md): one old book per Opus (volumes and their leaves), the book hint,
 * progress (Tincture by distinct winning proofs, win records, feats, books found, new pages) with the migrations
 * to v6, and the Library on screen (top bar, shelf, discovery, reading view, Notebook, Grimoire, rail tabs).
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type Formula, equals, key } from '../src/core/formula';
import { factParts } from '../src/core/world';
import { ALL_LEVELS, RAW_LEVELS, levelById, parseC } from '../src/levels';
import { ACHIEVEMENTS } from '../src/levels/achievements';
import { WINS_PER_LEVEL, addAuraProof, addWin, materialsMentioned, newCount, newItems, proofKey, shelf, auraLevel, winRecord } from '../src/levels/library';
import { NOTEBOOK_CARDS, discoveredRecipes, fromCurriculum, recipeEntry } from '../src/levels/recipeBook';
import { VOLUMES, VOLUMES_PROVISIONAL, hintLeaves, hintPages, leafIndexOf, load, pageById, placeholderVolumes, premisePages, volumeFor, volumeOf } from '../src/levels/volumes';
import { type Progress, current, hintUsed, migrateProgress, useStore } from '../src/state/store';
import { LevelSelect, Play } from '../src/ui/Play';

const S = () => useStore.getState();
const lines = () => current(S().session!).lines;
let div: HTMLDivElement | null = null;
let root: Root | null = null;
const setWidth = (w: number) => Object.defineProperty(window, 'innerWidth', { value: w, configurable: true });
beforeEach(() => {
  // jsdom has neither
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView ??= () => {};
  setWidth(1024);
  S().resetProgress();
  localStorage.clear();
});
afterEach(() => {
  if (root) act(() => root!.unmount());
  div?.remove();
  div = null;
  root = null;
});
function mount(what: 'play' | 'select' = 'play') {
  if (root) act(() => root!.unmount());
  div?.remove();
  div = document.createElement('div');
  document.body.appendChild(div);
  root = createRoot(div);
  act(() => root!.render(what === 'play' ? <Play /> : <LevelSelect />));
}
const click = (el: Element | null | undefined) => {
  expect(el, 'element to click').toBeTruthy();
  act(() => (el as HTMLElement).click());
};
const $ = (sel: string) => document.querySelector(sel);
const $$ = (sel: string) => [...document.querySelectorAll(sel)];
const buttonText = (t: string) => $$('button').find((b) => b.textContent?.trim() === t);
const labelled = (re: RegExp) => $$('button').find((b) => re.test(b.getAttribute('aria-label') ?? ''));

const recall = (src: string) => {
  const f = parseC(src);
  S().recall(f, factParts(f.kind === 'not' ? f.arg : f)!.family);
};
/** 3.1 at par: its page, Recall the ruby's fire, Projection (3 lines); `extra` other Opus 3 pages first */
function win31(extra: Formula[] = []) {
  S().openLevel('3.1');
  for (const f of extra) S().addBookPage(f);
  const n = lines().length;
  S().addBookPage(parseC('rub.fire > rub.fine'));
  recall('rub.fire');
  S().selectCard('projection');
  S().pickIngredient(0);
  S().clickRow(n);
  S().clickRow(n + 1);
  expect(S().session!.won).toBe(true);
}
/**
 * 3.1 won with a test instead of Recall, after 2.5 and 6.2 were won the same way (their feat marks): this win
 * earns the feat Tabula Rasa (no Recall in 2.5, 3.1 and 6.2)
 */
function win31Feat() {
  useStore.setState({ progress: { ...S().progress, featMarks: ['tabula:2.5', 'tabula:6.2'] } });
  S().openLevel('3.1');
  S().addBookPage(parseC('rub.fire > rub.fine'));
  expect(S().runTest()).toBe(true);
  S().addTestResult(parseC('rub.fire'), 'element');
  S().selectCard('projection');
  S().pickIngredient(0);
  S().clickRow(0);
  S().clickRow(1);
  expect(S().session!.won).toBe(true);
}
const otherOpus3 = () => volumeOf(3)!.pages.map((p) => p.formula).filter((f) => !equals(f, parseC('rub.fire > rub.fine')));
const won = (...ids: string[]) => useStore.setState({ progress: { ...S().progress, levels: { ...S().progress.levels, ...Object.fromEntries(ids.map((id) => [id, { stars: 3, bestLines: levelById(id)!.par }])) } } });

// ---------------------------------------------------------------- volumes
describe('volumes (the curriculum’s volumes.json: one per Opus, one leaf per page)', () => {
  it('one volume per Opus 3–9, with the designer’s ids; 63 pages, 18 of them thematic', () => {
    expect(VOLUMES.map((v) => [v.opus, v.id])).toEqual([
      [3, 'v3'],
      [4, 'v4'],
      [5, 'v5'],
      [6, 'v6'],
      [7, 'v7'],
      [8, 'v8'],
      [9, 'v9'],
    ]);
    expect(VOLUMES_PROVISIONAL).toBe(false);
    expect(volumeOf(8)!.title).toBe('Liber Mutus');
    expect(volumeOf(3)!.title).toBe('Liber de Igne Secreto');
    expect(volumeOf(1)).toBeNull();
    // (Leges Lapidum's restored chapter, Opus 10's laws, is counted apart)
    const pages = VOLUMES.flatMap((v) => v.pages).filter((p) => !p.fromOpus);
    expect(pages).toHaveLength(63);
    // (9.k and 9.l became level pages when Opus 10 came to use them)
    expect(pages.filter((p) => p.role === 'thematic')).toHaveLength(16);
  });
  it('every level’s own pages are in its Opus’s volume; page ids are unique; each page is a leaf with its text as prose', () => {
    for (const L of ALL_LEVELS) for (const b of L.book) expect(volumeFor(L)!.leaves.some((l) => l.items.some((p) => equals(p.formula, b))), `${L.id} ${key(b)}`).toBe(true);
    const ids = VOLUMES.flatMap((v) => v.pages.map((p) => p.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const v of VOLUMES) {
      // (a chapter's title leaf, Leges Lapidum's "Folia Restituta", holds no statement)
      const own = v.leaves.filter((l) => l.items.length > 0);
      expect(own.map((l) => l.items.map((p) => p.id))).toEqual(v.pages.map((p) => [p.id]));
      for (const l of v.leaves) expect(l.prose, l.items[0]?.id ?? l.chap).toBeTruthy();
      for (const l of v.leaves) if (!l.items.length) expect(l.chap && l.fromOpus).toBeTruthy();
    }
    expect(volumeOf(3)!.leaves[0]!.prose).toBe('Ruby that holds the fire is of the finest grade.');
  });
  it('Opus 7 leaves carry the copperplate of the level using them; Opus 8 leaves their Liber Mutus plate', () => {
    expect(volumeOf(7)!.leaves.map((l) => l.plate)).toEqual(['solveBis', 'materialShadow', undefined, undefined]);
    expect(volumeOf(8)!.leaves[0]!.plate).toBe('doubleJar');
    expect(volumeOf(8)!.leaves.at(-1)!.plate).toBe('title'); // the thematic plate
  });
  it('the book hints agree with the exported curriculum (hintPages) and with the levels’ own pages', () => {
    for (const raw of RAW_LEVELS) {
      // (9.1 has no book: lead, 13 Dec)
      if (raw.world < 3 || raw.id === '9.1') continue;
      const exported = (raw as unknown as { hintPages?: string[] }).hintPages;
      expect(exported, raw.id).toBeDefined();
      expect(hintPages(raw.id), raw.id).toEqual(exported);
      const L = levelById(raw.id)!;
      expect(hintPages(raw.id).map((id) => key(pageById(id)!.formula)).sort(), raw.id).toEqual(L.book.map(key).sort());
    }
    expect(hintPages('3.4')).toEqual([]);
    expect(hintPages('3.5')).toEqual(['3.g', '3.h']);
    expect(hintLeaves('3.5', volumeOf(3)!)).toEqual([6, 7]);
  });
  it('a level offers its whole volume as premises (3.2, with no page of its own, too)', () => {
    expect(premisePages(levelById('3.2')!).length).toBe(volumeOf(3)!.pages.length);
    expect(premisePages(levelById('2.1')!)).toEqual([]);
  });
  it('the loader checks the curriculum’s file', () => {
    const raw = placeholderVolumes();
    expect(() => load({ ...raw, hints: { '3.1': ['nope'] } })).toThrow(/nope/);
    expect(() => load({ volumes: [{ opus: 3, title: 'x', pages: [{ id: 'a', formula: 'rub.fire' }, { id: 'a', formula: 'rub.fine' }] }], hints: {} })).toThrow(/duplicate/);
    expect(() => load({ volumes: [{ opus: 3, title: 'x', pages: [{ id: 'a', formula: 'rub.fire' }], leaves: [{ n: 1, items: ['b'] }] }], hints: {} })).toThrow(/leaf item b/);
    const one = load({ volumes: [{ opus: 3, title: 'x', pages: [{ id: 'a', formula: 'rub.fire' }, { id: 'b', formula: 'rub.fine' }], leaves: [{ n: 4, chap: 'Of Fire', prose: 'Fire.', items: ['b', 'a'] }] }], hints: {} });
    expect(one.volumes[0]!.leaves[0]).toMatchObject({ n: 4, chap: 'Of Fire', prose: 'Fire.' });
    expect(one.volumes[0]!.leaves[0]!.items.map((p) => p.id)).toEqual(['b', 'a']);
  });
});

// ---------------------------------------------------------------- premises and the book hint
describe('the level’s volume, and the book hint counts like any hint', () => {
  it('a page from another level of the same Opus goes on the sheet; another Opus’s page does not', () => {
    S().openLevel('3.2');
    const p = volumeOf(3)!.pages[0]!.formula;
    S().addBookPage(p);
    expect(lines().some((l) => l.source.kind === 'book' && equals(l.formula, p))).toBe(true);
    const n = lines().length;
    S().addBookPage(volumeOf(4)!.pages[0]!.formula);
    expect(lines()).toHaveLength(n);
    expect(S().session!.feedback).toMatchObject({ kind: 'note' });
  });
  it('at par without a hint: 3 stars; at par with the book hint: 2 (like a tier hint); restart keeps it', () => {
    win31();
    expect(S().progress.levels['3.1']!.stars).toBe(3);
    S().resetProgress();
    S().openLevel('3.1');
    S().takeBookHint();
    expect(hintUsed(S().session!)).toBe(true);
    expect(S().session!.hintTier).toBe(0);
    S().restart();
    expect(S().session!.bookHint).toBe(true);
    S().addBookPage(parseC('rub.fire > rub.fine'));
    recall('rub.fire');
    S().selectCard('projection');
    S().pickIngredient(0);
    S().clickRow(0);
    S().clickRow(1);
    expect(S().progress.levels['3.1']!.stars).toBe(2);
    expect(S().progress.wins!['3.1']![0]!.bookHint).toBe(true);
  });
  it('one over par: 2 stars; two over: 1; both hints together still cap at 2', () => {
    const extra = otherOpus3();
    win31(extra.slice(0, 1));
    expect(S().progress.levels['3.1']).toEqual({ stars: 2, bestLines: 4 });
    S().resetProgress();
    win31(extra.slice(0, 2));
    expect(S().progress.levels['3.1']!.stars).toBe(1);
    S().resetProgress();
    S().openLevel('3.1');
    S().takeHint();
    S().takeBookHint();
    S().addBookPage(parseC('rub.fire > rub.fine'));
    recall('rub.fire');
    S().selectCard('projection');
    S().pickIngredient(0);
    S().clickRow(0);
    S().clickRow(1);
    expect(S().progress.levels['3.1']!.stars).toBe(2);
  });
});

// ---------------------------------------------------------------- progress
describe('progress: the aura (Perfection), win records, feats, books, new pages', () => {
  it('the aura: a distinct winning proof counts once per stone; the same proof again adds nothing; another way does', () => {
    win31();
    expect(S().progress.auraProofs!.rub).toHaveLength(1);
    win31();
    expect(S().progress.auraProofs!.rub).toHaveLength(1);
    win31(otherOpus3().slice(0, 1)); // another way (with a spare page)
    expect(S().progress.auraProofs!.rub).toHaveLength(2);
    expect(materialsMentioned(levelById('1.2')!.solution)).toEqual(['rub', 'sap']);
  });
  it('a proof is the same proof in another order (proofKey); a deciphered sign counts as its stone', () => {
    const sol = levelById('1.2')!.solution;
    expect(proofKey([sol[1]!, sol[0]!, sol[2]!])).toBe(proofKey(sol));
    const t = addAuraProof({}, '3.6', levelById('3.6')!.solution, ['sun1']);
    expect(Object.keys(t)).toEqual(['cit']);
  });
  it('aura levels I–V at 1, 3, 6, 10, 15 distinct proofs', () => {
    expect([0, 1, 2, 3, 5, 6, 9, 10, 14, 15, 40].map(auraLevel)).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
  });
  it('a win’s record: lines, cards and rules, Recall / test / book use, hints, the proof, the day', () => {
    win31();
    const w = S().progress.wins!['3.1']!;
    expect(w).toHaveLength(1);
    expect(w[0]).toMatchObject({ n: 3, cards: ['projection'], rules: ['impE'], tests: 0, recalls: 1, pages: 1, seals: 0, hint: 0 });
    expect(w[0]!.day).toMatch(/^\d{4}-\d\d-\d\d$/);
    win31();
    expect(S().progress.wins!['3.1']).toHaveLength(1);
    let list = w;
    for (let k = 0; k < WINS_PER_LEVEL + 2; k++) list = addWin(list, { ...w[0]!, n: 10 + k });
    expect(list).toHaveLength(WINS_PER_LEVEL);
  });
  it('a Grimoire shortcut in a winning proof is recorded as its card', () => {
    const lines5 = levelById('5.5')!.solution;
    const mt = [...lines5.slice(0, 2), { formula: parseC('~pyr.moon'), depth: 0, source: { kind: 'rule' as const, rule: 'MT' as const, lines: [0, 1], subproofs: [] } }];
    expect(winRecord(mt, { onOffer: [], hint: 1, bookHint: false }).cards).toEqual(['descension']);
  });
  it('feats: id → the day; the win card lists what the win added to the Notebook', () => {
    expect(ACHIEVEMENTS.length).toBe(34); // the curriculum's 24 and the tome's 10 (Opus 9, and the Opus 10.1 ladder)
    win31Feat();
    expect(S().progress.featMarks).toEqual(expect.arrayContaining(['tabula:2.5', 'tabula:6.2', 'tabula:3.1', 'page:3.a']));
    expect(S().progress.achievements!['tabula-rasa']).toMatch(/^\d{4}-\d\d-\d\d$/);
    expect(S().session!.libNews).toEqual(expect.arrayContaining(['Perfection Ascends: Ruby is Tinged', 'Feat: Tabula Rasa']));
  });
  it('feat events: a tinted glass held up counts on a win; a door opened in 5.7 counts at once; signs first read are marked', () => {
    S().openLevel('1.1');
    S().noteGlass('yellow');
    S().noteGlass('yellow');
    expect(S().session!.glasses).toEqual(['yellow']);
    S().runTest();
    S().addTestResult(levelById('1.1')!.goal, 'colour');
    expect(S().progress.featMarks).toContain('glass:yellow');
    S().pickDoor('5.7', 1);
    expect(S().progress.featMarks).toContain('door:5.7:1');
    // 3.6: ☉Ⅰ first read here
    const L = levelById('3.6')!;
    S().openLevel('3.6');
    S().addBookPage(L.book[0]!);
    recall('cit.fire');
    recall('cit.yellow');
    S().selectCard('conjunction');
    S().pickIngredient(0);
    S().clickRow(1);
    S().clickRow(2);
    S().selectCard('projection');
    S().pickIngredient(0);
    S().clickRow(0);
    S().clickRow(3);
    expect(S().session!.won).toBe(true);
    expect(S().progress.featMarks).toEqual(expect.arrayContaining(['read:sun1:3.6', 'page:3.i']));
  });
  it('the book hint on a level that needs no page says so and costs nothing', () => {
    S().openLevel('3.2');
    expect(hintPages('3.2')).toEqual([]);
    S().takeBookHint();
    expect(S().session!.bookHint).toBe(false);
  });
  it('books: an Opus’s volume joins the shelf when one of its levels opens, and its discovery moment is owed', () => {
    expect(shelf(S().progress)).toEqual(['notebook']);
    S().openLevel('3.2');
    expect(shelf(S().progress)).toEqual(['notebook', 'v3']);
    expect(S().progress.library!.announce).toEqual(['v3']);
    S().dismissAnnounce('v3');
    expect(S().progress.library!.announce).toEqual([]);
    // a new book is one "new page" until opened
    expect(newItems(S().progress).map((i) => [i.book, i.id])).toEqual([['v3', '@open']]);
    S().markBookRead('v3');
    expect(newCount(S().progress)).toBe(0);
  });
  it('Workbench v2: no Grimoire book; a secret recipe earned is a new page of the Notebook’s recipes', () => {
    won('5.5');
    S().openLevel('5.6');
    expect(shelf(S().progress)).toEqual(['notebook', 'v5']);
    expect(S().progress.library!.announce ?? []).not.toContain('grimoire');
    expect(newItems(S().progress).filter((i) => i.id === 'r:descension').map((i) => [i.book, i.tab, i.text])).toEqual([['notebook', 'recipes', 'A secret recipe: Descension']]);
    S().seeTab('recipes');
    expect(newItems(S().progress).filter((i) => i.id === 'r:descension')).toEqual([]);
  });
  it('new pages: a stone met, its Perfection, a recipe, a feat; a Notebook tab opened sees its own', () => {
    win31Feat();
    const ids = newItems(S().progress).map((i) => i.id);
    expect(ids).toEqual(expect.arrayContaining(['m:rub', 't:rub:1', 'a:tabula-rasa', 'r:projection']));
    S().seeTab('codex');
    const after = newItems(S().progress).map((i) => i.id);
    expect(after).not.toContain('m:rub');
    expect(after).toContain('a:tabula-rasa');
    S().seeItem('notebook', 'a:tabula-rasa');
    expect(newItems(S().progress).map((i) => i.id)).not.toContain('a:tabula-rasa');
  });
});

// ---------------------------------------------------------------- migrations
/** a realistic v4 save: Opus 1–5.6 played, Grimoire earned, tutorial done */
function v4Save(): { progress: Partial<Progress> } {
  const levels: Progress['levels'] = {};
  for (const L of ALL_LEVELS) {
    if (L.world > 5 || (L.world === 5 && Number(L.id.split('.')[1]) > 6)) continue;
    levels[L.id] = { stars: L.id === '4.5' ? 2 : 3, bestLines: L.id === '4.5' ? 11 : L.par };
  }
  return {
    progress: {
      v: 1,
      levels,
      codex: ['colour(sap, blue)', 'colour(rub, red)', 'fire(rub)', '~colour(pyr, white)'],
      deciphered: ['sun1', 'moon0', 'star2'],
      cardsUsed: ['conjunction', 'separation', 'projection', 'alembic', 'descension'],
      instrumentsUsed: ['colour', 'fire'],
      seen: { orderFree: true, 'grimoire:descension': true },
      spotsDone: ['recall', 'book', 'seal'],
      tutorial: { off: false, tips: true, acked: ['1.1/intro'], levels: ['1.1', '1.2', '1.3'], tipsSeen: [] } as never,
      underParBy: { '5.5': { descension: 4 } },
    },
  };
}
describe('migration to v6', () => {
  it('a realistic v4 save gains the Library and keeps everything else', () => {
    const old = v4Save();
    const { progress } = migrateProgress(old, 4);
    expect(progress.levels).toEqual(old.progress.levels);
    expect(progress.codex).toEqual(old.progress.codex);
    expect(progress.deciphered).toEqual(old.progress.deciphered);
    expect(progress.underParBy).toEqual(old.progress.underParBy);
    expect(progress.tutorial!.levels).toEqual(['1.1', '1.2', '1.3']);
    // books: the Notebook, Opus 3–5's volumes (v12: no Grimoire book); no discovery moments (met before the Library)
    expect(shelf(progress)).toEqual(['notebook', 'v3', 'v4', 'v5']);
    expect(progress.library!.books.grimoire).toBeUndefined();
    expect(progress.library!.announce ?? []).toEqual([]);
    // what is new: the books never opened, not what the Notebook already held
    expect(newItems(progress).map((i) => `${i.book}/${i.id}`).sort()).toEqual(['v3/@open', 'v4/@open', 'v5/@open']);
    // the aura seeded from the model proofs of the levels won (one distinct proof each)
    expect(progress.auraProofs!.rub!.length).toBeGreaterThan(0);
    expect(progress.auraProofs!.lod).toBeUndefined();
    expect(Object.keys(progress.achievements!)).toEqual([]); // none of the 21 feats is decided by these stars alone
    expect(progress.wins).toEqual({});
  });
  it('a fresh v4 save gets only the Notebook and nothing new', () => {
    const { progress } = migrateProgress({ progress: { v: 1, levels: {}, codex: [], deciphered: [], cardsUsed: [] } }, 4);
    expect(shelf(progress)).toEqual(['notebook']);
    expect(newCount(progress)).toBe(0);
    expect(progress.auraProofs).toEqual({});
  });
  it('a v5 save (the first Library): vol:N books become vN, aura counts become that many proofs, win records kept', () => {
    const w = { n: 3, cards: [], rules: [], tests: 0, recalls: 1, pages: 1, seals: 0, hint: 0, day: '2026-12-10' };
    const { progress } = migrateProgress({ progress: { ...v4Save().progress, aura: { rub: 7, sap: 2 }, library: { books: { notebook: ['m:rub'], 'vol:3': [], 'vol:6': [] } }, achievements: { 'first-proof': '2026-12-10' }, wins: { '3.1': [w] } } as never }, 5);
    expect(progress.auraProofs!.rub).toHaveLength(7);
    expect(auraLevel(progress.auraProofs!.rub!.length)).toBe(3);
    expect(shelf(progress)).toEqual(['notebook', 'v3', 'v4', 'v5', 'v6']);
    expect(progress.wins!['3.1']).toEqual([w]);
    expect(progress.achievements!['first-proof']).toBeUndefined(); // the provisional feats gave way to the curriculum's
  });
  it('a v6 save is left alone', () => {
    const lib = { books: { notebook: ['@open'], v3: ['@open'] }, last: { v3: 2 } };
    const { progress } = migrateProgress({ progress: { ...v4Save().progress, auraProofs: { rub: ['3.1#x'] }, library: lib, achievements: {}, wins: {} } }, 6);
    expect(progress.auraProofs).toEqual({ rub: ['3.1#x'] });
    expect(progress.library).toEqual(lib);
  });
  it('through the persisted store: a version 3 save in localStorage loads as v6', async () => {
    const { levels } = v4Save().progress;
    localStorage.setItem('logic-alchemist', JSON.stringify({ state: { progress: { v: 1, levels, codex: [], deciphered: [], cardsUsed: ['conjunction'] } }, version: 3 }));
    await useStore.persist.rehydrate();
    expect(shelf(S().progress)).toContain('v4');
    expect(S().progress.tutorial!.levels).toContain('1.1');
    expect(S().progress.wins).toEqual({});
  });
});

describe('migration to v7 (the curriculum’s Library: 3.6 par 3 → 5, the 21 feats)', () => {
  function v6Save() {
    const { progress: p } = v4Save();
    const levels = { ...p.levels!, '3.6': { stars: 3, bestLines: 3 }, '5.7': { stars: 3, bestLines: 7 }, '8.4': { stars: 2, bestLines: 9 } };
    const w = { n: 3, cards: ['conjunction', 'projection'], rules: ['andI', 'impE'], tests: 0, recalls: 2, pages: 1, seals: 0, hint: 0, day: '2026-12-10' };
    return {
      progress: { ...p, levels, auraProofs: { cit: ['3.6#a'] }, library: { books: { notebook: ['@open'], v3: ['@open'] } }, achievements: { 'first-proof': '2026-12-10' }, wins: { '3.6': [w] }, underParBy: { '3.6': { conjunction: 3 }, '5.5': { descension: 4 } } },
    } as never as { progress: Partial<Progress> };
  }
  it('a realistic v6 save keeps every star and win; 3.6’s best rises to the new par; stale feats go', () => {
    const old = v6Save();
    const { progress } = migrateProgress(old, 6);
    expect(progress.levels['3.6']).toEqual({ stars: 3, bestLines: 5 });
    expect(progress.levels['5.7']).toEqual({ stars: 3, bestLines: 7 });
    // (v14: the old 8.4 is 8.5 now, after 8.2 Three Jars)
    expect(progress.levels['8.5']).toEqual({ stars: 2, bestLines: 9 });
    expect(progress.levels['4.5']).toEqual(old.progress.levels!['4.5']);
    expect(progress.wins!['3.6']).toHaveLength(1);
    expect(progress.underParBy).toEqual({ '5.5': { descension: 4 } }); // 3.6’s under-par note was under the old par
    expect(progress.achievements!['first-proof']).toBeUndefined();
    expect(progress.auraProofs).toEqual({ cit: ['3.6#a'] });
  });
  it('the store migrates while it is created: a v6 save in localStorage survives a fresh load (no table read before it is defined)', async () => {
    localStorage.setItem('logic-alchemist', JSON.stringify({ state: v6Save(), version: 6 }));
    vi.resetModules();
    const fresh = await import('../src/state/store');
    expect(fresh.useStore.persist.hasHydrated()).toBe(true);
    expect(fresh.useStore.getState().progress.levels['3.6']).toEqual({ stars: 3, bestLines: 5 });
    expect(Object.keys(fresh.useStore.getState().progress.levels).length).toBeGreaterThan(40);
    localStorage.setItem('logic-alchemist', JSON.stringify({ state: { progress: { v: 1, levels: { '1.1': { stars: 3, bestLines: 1 } }, codex: [], deciphered: [], cardsUsed: ['hermeticSeal'] } }, version: 1 }));
    vi.resetModules();
    const older = await import('../src/state/store');
    expect(older.useStore.persist.hasHydrated()).toBe(true);
    expect(older.useStore.getState().progress.cardsUsed).toEqual(['alembic']);
  });
});

// ---------------------------------------------------------------- recipes in the Notebook
describe('the Notebook’s recipes', () => {
  it('one entry per card the box shows; discovered = in the box of a level won, or used; Grimoire once earned', () => {
    expect(NOTEBOOK_CARDS).not.toContain('bondCrossR');
    expect(NOTEBOOK_CARDS).not.toContain('inversionOr');
    const d = discoveredRecipes({ levels: { '3.2': { stars: 3, bestLines: 3 }, '5.5': {} }, cardsUsed: [] });
    expect(d.basic).toEqual(expect.arrayContaining(['conjunction', 'separation', 'projection', 'alembic']));
    expect(d.basic).not.toContain('rectification');
    expect(d.grimoire).toEqual(['descension']);
    expect(recipeEntry('descension')).toMatchObject({ standard: 'Modus tollens', grimoire: true });
  });
  it('Distillation, Decantation, Volatilisation and Fixation have the curriculum’s pages', () => {
    expect(recipeEntry('distillation').schema.at(-1)).toMatch(/∀I m–n$/);
    expect(recipeEntry('decantation').schema.at(-1)).toMatch(/∀E m/);
    expect(recipeEntry('distillation').mapping).not.toBe('');
    expect(recipeEntry('volatilisation').schema.at(-1)).toMatch(/∃I m$/);
    expect(recipeEntry('fixation').schema.at(-1)).toMatch(/∃E m/);
    expect(NOTEBOOK_CARDS).toEqual(expect.arrayContaining(['volatilisation', 'fixation']));
  });
  it('the curriculum’s recipes.json shape adapts to entries (folding Cibation’s two cards, leaving out non-cards)', () => {
    const json = {
      cibation: { recipeIds: ['bondCrossL', 'bondCrossR'], alchemical: 'Cibation', standard: ['Biconditional elimination', '↔E'], kind: 'basic', schema: ['m  A ↔ B', 'n  A', '   B   ↔E m, n'], explain: 'Long text.', alchemy: 'Feeding.', example: '6.1 · …' },
      hermeticSeal: { recipeIds: [], alchemical: 'Hermetic Seal', standard: ['Assumption'], kind: 'basic' },
      descension: { recipeIds: ['descension'], alchemical: 'Descension', standard: ['Modus tollens'], kind: 'grimoire', derived: ['m  A → B', '(5.5)'] },
    };
    const raw = fromCurriculum(json);
    expect(Object.keys(raw).sort()).toEqual(['bondCrossL', 'descension']);
    expect(raw.bondCrossL).toMatchObject({ standard: 'Biconditional elimination', aka: ['↔E'], schema: ['m  A ↔ B', 'n  A', '   B   ↔E m, n'], explanation: 'Long text.', mapping: 'Feeding.' });
    expect(raw.descension!.derivation).toEqual(['m  A → B', '(5.5)']);
  });
});

// ---------------------------------------------------------------- on screen
describe('the Library on screen', () => {
  it('the top bar: undo redo restart | Test Recall | Hint Library; the Library carries the desk ribbon and the new-page count', () => {
    S().openLevel('3.1');
    S().dismissAnnounce('v3');
    mount();
    const groups = [...div!.querySelectorAll('.topbar > .libgroup')].map((g) => [...g.querySelectorAll('button')].map((b) => (b.getAttribute('aria-label') ?? '').split(/[,:]/)[0]));
    expect(groups[0]).toEqual(['Undo', 'Redo', 'Restart']);
    expect(groups.at(-1)![0]).toBe('Hint');
    expect(groups.at(-1)![1]).toMatch(/^Library/);
    const lib = div!.querySelector('.libbtn')!;
    expect(lib.querySelector('.libdesk')).not.toBeNull();
    expect(lib.getAttribute('aria-label')).toBe('Library, Liber de Igne Secreto is open on the desk, 1 new page');
    expect(lib.querySelector('.libcount')?.textContent).toBe('1');
  });
  it('the discovery moment for a new book: Later leaves it on the desk; Open it opens it at page 1', () => {
    S().openLevel('3.1');
    mount();
    expect($('.libdiscover h2')?.textContent).toBe('Liber de Igne Secreto joins your shelf');
    click(buttonText('Later'));
    expect($('.libdiscover')).toBeNull();
    S().openLevel('4.1');
    mount();
    expect($('.libdiscover h2')?.textContent).toBe('Liber Trium Principiorum joins your shelf');
    click(buttonText('Open it'));
    expect(S().libraryView).toEqual({ book: 'v4', page: 0 });
    expect($('.libbook.lib-v4')).not.toBeNull();
  });
  it('the reading view in a level: whole volume, + Add as a premise, “On your sheet · line N”, back to the sheet with a toast', () => {
    S().openLevel('3.5');
    S().dismissAnnounce('v3');
    mount();
    // the level's book lies on the bench; the top bar's Library opens the shelf
    click(div!.querySelector('.topbar .libbtn'));
    expect(S().libraryView).toEqual({ book: null });
    act(() => S().closeLibrary());
    click(div!.querySelector('.benchcard.booktile'));
    expect($('.libbook.lib-v3 .libforlevel')?.textContent).toBe('for 3.5');
    const v = volumeOf(3)!;
    const leaf = leafIndexOf(v, parseC('cit.file > cit.lustrous'));
    act(() => S().openLibrary({ book: 'v3', page: leaf }));
    const pid = v.leaves[leaf]!.items[0]!.id;
    click($(`.libpassage[data-page="${pid}"] .libaddbtn`));
    expect(lines()[0]!.source.kind).toBe('book');
    expect($(`.libpassage[data-page="${pid}"] .libonsheet`)?.textContent).toBe('In your proof · step 1');
    click(buttonText('Back to the proof · 1 added'));
    expect(S().libraryView).toBeNull();
    expect(div!.querySelector('.libtoast')?.textContent).toContain('1 page from Liber de Igne Secreto');
    // the line names its page, and the page reference reopens the book there
    const just = div!.querySelector('.row[data-line="0"] > .libjust')!;
    expect(just.textContent).toBe(`Liber de Igne Secreto · p. ${v.leaves[leaf]!.n}`);
    click(just);
    expect(S().libraryView).toEqual({ book: 'v3', page: leaf });
  });
  it('the book hint: confirm (a struck star; Keep reading focused), then ribbons on the needed pages and scrubber ticks', () => {
    S().openLevel('3.5');
    S().dismissAnnounce('v3');
    mount();
    act(() => S().setPanel('book'));
    click(labelled(/^Book hint$/));
    const dlg = $('.libconfirm[role="alertdialog"]')!;
    expect(dlg.textContent).toContain('the best you can earn on this try is two stars');
    expect(dlg.querySelector('.libstars .lost')).not.toBeNull();
    expect(document.activeElement?.textContent).toBe('Keep reading');
    click(buttonText('Keep reading'));
    expect(S().session!.bookHint).toBe(false);
    click(labelled(/^Book hint$/));
    click(buttonText('Mark the pages'));
    expect(S().session!.bookHint).toBe(true);
    const marked = hintLeaves('3.5', volumeOf(3)!);
    expect($$('.libedge .libtick')).toHaveLength(marked.length);
    expect($('.libmarknote')?.textContent).toBe('for this level: 3.5');
    expect(labelled(/^Book hint, pages marked$/)).toBeTruthy();
    // the Hint panel now says a hint is used
    act(() => S().closeLibrary());
    act(() => S().setPanel('hint'));
    expect(document.body.textContent).toContain('A hint is used');
  });
  it('the book hint where no page is needed: “No page is needed here.”, no confirm, no star', () => {
    S().openLevel('3.2');
    S().dismissAnnounce('v3');
    mount();
    act(() => S().setPanel('book'));
    click(labelled(/^Book hint$/));
    expect($('.libconfirm')).toBeNull();
    expect($('.libnopage')?.textContent).toBe('No page is needed here.');
    expect(S().session!.bookHint).toBe(false);
  });
  it('the Notebook’s recipes are the curriculum’s, with the Hermetic Seal and the Caput Mortuum as entries', () => {
    won('5.2');
    mount('select');
    act(() => S().openLibrary({ book: 'notebook', section: 'recipes' }));
    expect(document.body.textContent).toContain('Conjunction elimination');
    expect(document.body.textContent).toContain('And-elimination'); // the curriculum's other names
    click($$('.librecindex button').find((b) => b.textContent?.includes('Hermetic Seal')));
    expect($('.librec[data-recipe="hermeticSeal"]')?.textContent).toContain('Assumption');
    click($$('.librecindex button').find((b) => b.textContent?.includes('Caput Mortuum')));
    expect($('.librec[data-recipe="caputMortuum"]')?.textContent).toContain('Falsum');
  });
  it('the shelf: the case with dust outlines, the trophy stone, the desk card and the New pages slips', () => {
    win31Feat();
    S().dismissAnnounce('v3');
    mount();
    act(() => S().openLibrary({ book: null }));
    expect($('.libsub')?.textContent).toBe('2 of 8 on the shelf');
    expect($$('.libspine.libghost')).toHaveLength(6); // Opus 4–9
    expect($$('.libspine.libghost').every((g) => g.getAttribute('aria-disabled') === 'true')).toBe(true);
    expect($('.libtrophy')?.textContent).toContain('Ruby, Tinged');
    expect($('.libdeskcard')?.textContent).toContain('The book for 3.1');
    const slips = $$('.libslip').map((s) => s.textContent);
    expect(slips.some((t) => t?.includes('A new book: Liber de Igne Secreto'))).toBe(true);
    expect(slips.some((t) => t?.includes('Perfection Ascends') && t.includes('Ruby is Tinged'))).toBe(true);
    // a slip opens the page it names
    click($$('.libslip').find((s) => s.textContent?.includes('A feat: Tabula Rasa')));
    expect(S().libraryView).toEqual({ book: 'notebook', section: 'feats' });
  });
  it('the level list: Library and How to play; no Grimoire book on the shelf; the Roll is in the Library', () => {
    won('5.5', '7.1');
    S().openLevel('7.2');
    S().toLevelSelect();
    for (const b of S().progress.library!.announce ?? []) S().dismissAnnounce(b);
    mount('select');
    const nav = $('.libselectnav')!;
    // (the settings gear, last in the row, has no words: ui/Settings.tsx)
    expect([...nav.querySelectorAll('button')].map((b) => b.textContent?.trim().replace(/\d+$/, '') || b.getAttribute('aria-label'))).toEqual(['Library', 'How to play', 'Settings']);
    expect(buttonText('Grimoire (shortcuts and Sealed Doors)')).toBeUndefined();
    click(nav.querySelector('.libbtn'));
    expect($('.libspine.lib-grimoire')).toBeNull();
    expect(document.body.textContent).not.toMatch(/Grimoire|Book of Secrets/);
    act(() => S().openLibrary({ book: 'notebook', section: 'roll' }));
    expect($('[role="tab"][aria-selected="true"]')?.textContent).toBe('Roll');
    expect($('.libroll')?.textContent).toContain('The Roll of the Assembly');
  });
  it('the Notebook: Codex specimens with their aura and detail, Signs, Recipes (card links; the secret recipes at the back), Feats', () => {
    win31Feat();
    win31(otherOpus3().slice(0, 2));
    won('5.5');
    useStore.setState({ progress: { ...S().progress, deciphered: ['sun1'] } });
    S().toLevelSelect();
    mount('select');
    act(() => S().openLibrary({ book: 'notebook' }));
    expect($$('[role="tab"]').map((t) => t.textContent)).toEqual(['Codex', 'Signs', 'Recipes', 'Feats']);
    const ruby = $('.libspec[aria-label^="Ruby"]')!;
    expect(ruby.getAttribute('aria-label')).toBe('Ruby, Perfection: Tinged');
    click(ruby);
    expect($$('.libspec.libunknown').length).toBeGreaterThan(0);
    click($$('[role="tab"]').find((t) => t.textContent === 'Signs'));
    expect($('.libsign[aria-label^="☉Ⅰ"]')?.getAttribute('aria-label')).toBe('☉Ⅰ: Citrine is ruled by the Sun');
    expect($$('.libsign.libunread')).toHaveLength(15);
    click($$('[role="tab"]').find((t) => t.textContent === 'Feats'));
    expect($('.libfeat[data-feat="tabula-rasa"]')?.classList.contains('libearned')).toBe(true);
    click($$('[role="tab"]').find((t) => t.textContent === 'Recipes'));
    expect(document.body.textContent).toContain('Secret recipes · 1 of 5');
    expect(document.body.textContent).not.toMatch(/Grimoire|Book of Secrets/);
    click(buttonText('Open the card'));
    expect($('.libcardread')).not.toBeNull();
    click($('.libcardread')!.closest('.modal')!.querySelector('[aria-label="Close"]'));
    // the secret recipes are a subsection at the back of the index
    const idx = $$('.librecindex > *');
    expect(idx.findIndex((e) => e.classList.contains('libsecrethead'))).toBeGreaterThan(idx.findIndex((e) => e.textContent?.startsWith('Pelican')));
    click($$('.librecindex button').find((b) => b.textContent?.startsWith('Descension')));
    expect(document.body.textContent).toContain('on the back of Projection');
    expect($('#secret-descension .libbeats')?.textContent).toBe('Where it beats par');
  });
  it('a secret recipe’s “Where it beats par” tiles open their level (and close the Library); an unearned one is not listed', () => {
    won('5.5', '5.6');
    mount('select');
    act(() => S().openLibrary({ book: 'notebook', section: 'recipes:descension' }));
    const tile = $('#secret-descension .liblevel:not(.liblocked)')!;
    const id = tile.getAttribute('aria-label')!.split(' ')[0]!;
    click(tile);
    expect(S().libraryView).toBeNull();
    expect(S().session!.levelId).toBe(id);
    act(() => S().openLibrary({ book: 'notebook', section: 'recipes' }));
    expect($$('.librecindex button').some((b) => b.textContent?.startsWith('Precipitation'))).toBe(false);
  });
  it('in a level, a basic recipe’s link picks up the card from the box', () => {
    S().openLevel('3.1');
    S().dismissAnnounce('v3');
    mount();
    act(() => S().openLibrary({ book: 'notebook', section: 'recipes' }));
    click(buttonText('Pick up the card'));
    expect(S().libraryView).toBeNull();
    expect(S().session!.card).not.toBeNull();
  });
  it('Workbench v2: the box has no Grimoire tab; a secret recipe is the back of its card, turned by its folded corner', () => {
    won('5.5');
    S().openLevel('5.6');
    S().dismissAnnounce('v5');
    for (const w of [390, 1280]) {
      setWidth(w);
      mount();
      expect(div!.querySelector('.librailtabs')).toBeNull();
      expect(div!.querySelector('.card-projection')).not.toBeNull();
      expect(div!.querySelector('.card-descension')).toBeNull();
      click(div!.querySelector('.mc[data-id="projection"] .mc-turn'));
      expect(div!.querySelector('.card-descension')).not.toBeNull();
      click(div!.querySelector('.mc[data-id="projection"] .mc-turn'));
      expect(div!.querySelector('.card-descension')).toBeNull();
    }
  });
  it('one constant names it; the levels are Tinged, Infused, Invested, Transfigured, Perfected (at 1, 3, 6, 10, 15 distinct proofs, internally)', async () => {
    const { AURA_NAME, AURA_LEVELS } = await import('../src/levels/aura');
    expect(AURA_NAME).toBe('Perfection');
    expect(AURA_LEVELS.map((l) => [l.min, l.word])).toEqual([
      [1, 'Tinged'],
      [3, 'Infused'],
      [6, 'Invested'],
      [10, 'Transfigured'],
      [15, 'Perfected'],
    ]);
  });
  it('no player-facing text or label says “tincture” or “virtue”, and Perfection is never counted (shelf, Codex, slips, feats, the win card)', () => {
    win31();
    mount();
    const words = () => [document.body.textContent ?? '', ...$$('[aria-label]').map((e) => e.getAttribute('aria-label') ?? '')].join(' ');
    /** every string that speaks of a stone's Perfection: names only (no digits, no roman numerals) */
    const perfection = () =>
      [
        ...(S().session!.libNews ?? []),
        ...$$('.libspec, .libtrophy [aria-label], .libspecdetail [aria-label]').map((e) => e.getAttribute('aria-label') ?? ''),
        ...$$('.libspecdetail, .libspec, .libwinnews, .libtrophy').map((e) => e.textContent ?? ''),
        ...$$('.libslip').map((e) => e.textContent ?? '').filter((t) => t.includes('Perfection')),
      ].filter((t) => /perfection|tinged|infused|invested|transfigured|perfected/i.test(t));
    const clean = () => {
      expect(words()).not.toMatch(/tinctur|virtue/i);
      for (const t of perfection()) expect(t, t).not.toMatch(/\d|\b[IVX]+\b/);
    };
    expect(S().session!.libNews!.some((t) => t === 'Perfection Ascends: Ruby is Tinged')).toBe(true);
    act(() => useStore.setState({ session: { ...S().session!, fired: null } }));
    expect(div!.querySelector('.libwinnews')?.textContent).toBe('Perfection Ascends · Ruby is Tinged');
    clean();
    win31(otherOpus3().slice(0, 2));
    mount();
    act(() => S().openLibrary({ book: null }));
    clean();
    for (const tab of ['codex', 'feats']) {
      act(() => S().openLibrary({ book: 'notebook', section: tab }));
      clean();
    }
    act(() => S().openLibrary({ book: 'notebook', section: 'codex' }));
    click($('.libspec[aria-label^="Ruby"]'));
    expect(words()).toContain('Perfection: Tinged');
    expect($('.libspecdetail')!.textContent).toContain('Perfection: Tinged');
    clean();
  });
});

describe('an open book: back to the shelf is the Library button, on the right beside the × (lead, 14 Dec)', () => {
  it('outside a level: the bar ends Library, then ×; the Library button goes back to the shelf; no "‹ Shelf" text button', () => {
    won('5.2');
    mount('select');
    act(() => S().openLibrary({ book: 'notebook', section: 'recipes' }));
    const bar = $('.libbar')!;
    expect(bar.querySelector('.libback')).toBeNull();
    const btns = [...bar.querySelectorAll('button')];
    const lib = bar.querySelector<HTMLButtonElement>('.libtoshelf')!;
    expect(lib.classList.contains('libbtn')).toBe(true); // the top bar's Library button
    expect(lib.getAttribute('aria-label')).toMatch(/^Library/);
    expect(lib.hasAttribute('data-coach')).toBe(false); // the top bar's coach anchor stays the top bar's
    expect(btns.slice(-2)).toEqual([lib, bar.querySelector('[aria-label="Close the book"]')]);
    click(lib);
    expect(S().libraryView).toEqual(expect.objectContaining({ book: null }));
  });
  it('in a level: Library, then "Back to the proof"', () => {
    S().openLevel('3.1');
    mount();
    act(() => S().openLibrary({ book: 'v3' }));
    const btns = [...$('.libbar')!.querySelectorAll('button')];
    expect(btns.at(-2)!.classList.contains('libtoshelf')).toBe(true);
    expect(btns.at(-1)!.textContent).toMatch(/Back to the proof|Proof/);
  });
  it('the CSS keeps 12 px or more between them (gap 10 + margin 6; phones 6 + 8)', async () => {
    const fsName = 'node:fs';
    const fs = (await import(/* @vite-ignore */ fsName)) as { readFileSync(p: string, e: string): string };
    const css = fs.readFileSync('src/styles.css', 'utf8');
    expect(css).toMatch(/\.libbar \{[^}]*gap: 10px/);
    expect(css).toMatch(/\.libbar \.libtoshelf \{[^}]*margin-right: 6px/);
    expect(css).toMatch(/\.libbar \{ padding: 6px 8px; gap: 6px; \}/);
    expect(css).toMatch(/  \.libbar \.libtoshelf \{ margin-right: 8px; \}/);
  });
});

describe('the level list header (lead, 14 Dec): Library, Courier and How to play on one line, one height', () => {
  it('no margin-top on How to play inside the nav; one height; centred', async () => {
    const fsName = 'node:fs';
    const fs = (await import(/* @vite-ignore */ fsName)) as { readFileSync(p: string, e: string): string };
    const css = fs.readFileSync('src/styles.css', 'utf8');
    expect(css).toMatch(/\.libselectnav \{ align-items: center; \}/);
    expect(css).toMatch(/\.libselectnav \.btn, \.libselectnav \.btn\.howtoplay \{ box-sizing: border-box; height: 44px; margin: 0; padding: 0 16px; line-height: 1; \}/);
    expect(css).toMatch(/@media \(max-width: 640px\) \{ \.libselectnav \.btn, \.libselectnav \.btn\.howtoplay \{ height: 40px; \} \}/);
    expect(css).not.toMatch(/\n\.libselectnav \.btn\.howtoplay \{ height: 44px; \}/);
  });
});


describe('the Opus 9 law volume is "Leges Lapidum" (lead, 14 Dec)', () => {
  it('on the shelf, its spine and cover, and in the curriculum export', async () => {
    const { BOOKS } = await import('../src/art/libShelf');
    expect(BOOKS.v9.title).toBe('Leges Lapidum');
    expect(BOOKS.v9.spine).toEqual(['Leges', 'Lapidum']);
    expect(VOLUMES.find((v) => v.opus === 9)?.title).toBe('Leges Lapidum');
    const raw = JSON.stringify(await import('../src/levels/volumes.json'));
    expect(raw).not.toMatch(/Canones/);
  });
});
