// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import {
  BOOKS, BOOK_IDS, LIB_COPY, LIB_ICON_PATH, OLD_VOLUMES, SPINE_STATES, VOLUME_OF_OPUS,
  coverSvg, libraryIconSvg, slipSvg, spineLabelBox, spineSvg, volumeOfLevel,
} from '../src/art/libShelf';
import {
  FEAT_ICONS, FEAT_ICON_PATHS, FEAT_KINDS, FEAT_STATES, NACRE, NOTEBOOK_TABS, SIGN_ART, SIGN_ORDER,
  TINCTURE_LEVELS, TINCTURE_NAME, TINCTURE_NAMES, blankCardSvg, featMedalSvg, signRoundelSvg, tapeSvg,
  tinctureLevel, tinctureMarkup, tinctureNext, tincturePipsSvg, tinctureSvg,
} from '../src/art/libNotebook';
import { HINT_TEAL, RAIL_TAB_PATHS, deskRibbonSvg, headpieceSvg, hintRibbonSvg, initialSvg, maniculeSvg, railTabIconSvg, tailpieceSvg } from '../src/art/libOrnaments';
import { SIGNS } from '../src/core/world';
import { GLOW, GLOW_CORE } from '../src/art/w5Glow';
import { THEME } from '../src/art/svg';

/** parses as SVG, one root <svg>, no nested <svg>, sane numbers, no ids, no text, no images */
function wellFormed(s: string, o: { hidden?: boolean; allowGradient?: boolean } = { hidden: true }): Element {
  expect(s.startsWith('<svg ')).toBe(true);
  expect(s.endsWith('</svg>')).toBe(true);
  expect(s).not.toMatch(/NaN|undefined|Infinity|null/);
  if (!o.allowGradient) expect(s).not.toMatch(/\sid="|url\(#/);
  expect(s).not.toMatch(/<image|<text|clip-path|<script/);
  const doc = new DOMParser().parseFromString(s.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '), 'image/svg+xml');
  expect(doc.getElementsByTagName('parsererror').length).toBe(0);
  const root = doc.documentElement;
  expect(root.tagName).toBe('svg');
  expect(root.getElementsByTagName('svg').length).toBe(0);
  if (o.hidden !== false) expect(root.getAttribute('aria-hidden')).toBe('true');
  return root;
}
const det = (f: () => string) => expect(f()).toBe(f());
const pathOk = (d: string) => {
  expect(d).toMatch(/^M/);
  expect(d).toMatch(/^[MLHVQCAZ0-9.\s-]+$/);
};
const hex = /^#[0-9A-F]{6}$/i;

describe('libShelf', () => {
  it('has every book with a full look', () => {
    expect(BOOK_IDS.length).toBe(9); // Opus 9's law volume (v9) joined; Opus 10 restores a chapter of it
    for (const id of BOOK_IDS) {
      const b = BOOKS[id];
      expect(b.id).toBe(id);
      for (const c of [b.cover, b.coverD, b.coverHi, b.tool, b.paper, b.ink, b.inkSoft, b.accent]) expect(c).toMatch(hex);
      expect(b.title.length).toBeGreaterThan(3);
      expect(b.blurb).not.toMatch(/colou?r\b.*color|center/); // Canadian spelling in player text
    }
    // each volume looks different: no two share a cover or a paper
    expect(new Set(BOOK_IDS.map((i) => BOOKS[i].cover)).size).toBe(BOOK_IDS.length);
    expect(new Set(BOOK_IDS.map((i) => BOOKS[i].face)).size).toBe(BOOK_IDS.length);
  });
  it('maps levels to volumes', () => {
    expect(OLD_VOLUMES).toEqual(['v3', 'v4', 'v5', 'v6', 'v7', 'v8', 'v9']);
    expect(volumeOfLevel('3.1')).toBe('v3');
    expect(volumeOfLevel('4.10')).toBe('v4');
    expect(volumeOfLevel('B.1')).toBe('v8');
    expect(volumeOfLevel('2.4')).toBeNull();
    expect(Object.keys(VOLUME_OF_OPUS).length).toBe(8);
    // no Opus 10 volume: its laws are the restored chapter of Leges Lapidum
    expect(volumeOfLevel('10.3')).toBe('v9');
  });
  it('icon and slips are well formed', () => {
    pathOk(LIB_ICON_PATH);
    wellFormed(libraryIconSvg(22));
    expect(wellFormed(libraryIconSvg(22, '#fff', 'Library'), { hidden: false }).getAttribute('aria-label')).toBe('Library');
    wellFormed(slipSvg(24));
  });
  it('draws every spine in every state, deterministic, scaled to height', () => {
    for (const id of BOOK_IDS)
      for (const state of SPINE_STATES) {
        const s = spineSvg(id, 180, { state, slips: 2 });
        wellFormed(s);
        det(() => spineSvg(id, 180, { state, slips: 2 }));
        const w = Number(/width="([\d.]+)"/.exec(s)![1]);
        expect(w).toBeCloseTo((BOOKS[id].w * 180) / BOOKS[id].h, 0);
      }
    // a ghost shows nothing of the book: no binding colour
    expect(spineSvg('v5', 180, { state: 'ghost' })).not.toContain(BOOKS.v5.cover);
    // slips only when asked, and not on a ghost
    expect(spineSvg('notebook', 180, { slips: 2 })).toContain('#FBF5E6');
    expect(spineSvg('notebook', 180)).not.toContain('#FBF5E6');
    expect(spineSvg('notebook', 180, { state: 'ghost', slips: 2 })).not.toContain('#FBF5E6');
    expect(spineSvg('v3', 180, { state: 'new' })).toContain('libnewglint');
  });
  it('gives a title box to every spine but the silent book', () => {
    for (const id of BOOK_IDS) {
      const box = spineLabelBox(id);
      if (id === 'v8') expect(box).toBeNull();
      else expect(box!.top + box!.bottom).toBeLessThan(0.7);
    }
  });
  it('draws every cover', () => {
    for (const id of BOOK_IDS) {
      wellFormed(coverSvg(id, 120));
      det(() => coverSvg(id, 120));
    }
  });
  it('copy', () => {
    expect(LIB_COPY.hintCost).toMatch(/third star/);
    expect(LIB_COPY.buttonAria(2, 'Liber Corvi')).toBe('Library, Liber Corvi is open on the desk, 2 new pages');
    expect(LIB_COPY.backToSheet(0)).toBe('Back to the proof');
    expect(JSON.stringify(LIB_COPY)).not.toMatch(/\bcolor|center|favorite/i);
  });
});

describe('libNotebook: the Tincture', () => {
  it('names and levels', () => {
    expect(TINCTURE_NAMES.length).toBe(3);
    expect(TINCTURE_NAMES.map((n) => n.name)).toContain(TINCTURE_NAME);
    expect(TINCTURE_LEVELS.map((t) => t.level)).toEqual([1, 2, 3, 4, 5]);
    expect([0, 1, 2, 3, 5, 6, 9, 10, 14, 15, 40].map(tinctureLevel)).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
    expect(tinctureNext(0)).toBe(1);
    expect(tinctureNext(4)).toBe(2);
    expect(tinctureNext(15)).toBeNull();
  });
  it('never uses the glow green or the conclusion gold', () => {
    const all = [0, 1, 2, 3, 4, 5].map((l) => tinctureMarkup(50, 50, 40, l)).join('') + tincturePipsSvg(3);
    for (const c of [GLOW, GLOW_CORE, '#7FE08A', THEME.GOLD, '#D2A03C', THEME.WAX]) expect(all.toUpperCase()).not.toContain(c.toUpperCase());
    for (const c of NACRE) expect(c).toMatch(hex);
  });
  it('levels differ in form (more marks per level), at codex and thumbnail size', () => {
    for (const r of [40, 18]) {
      const n = [0, 1, 2, 3, 4, 5].map((l) => (tinctureMarkup(50, 50, r, l).match(/<(path|circle)/g) ?? []).length);
      for (let i = 1; i < n.length; i++) expect(n[i]).toBeGreaterThan(n[i - 1]!);
    }
    expect(tinctureMarkup(50, 50, 40, 0)).toBe('');
    expect(tinctureMarkup(50, 50, 40, 4)).toContain('libtinctring');
    expect(tinctureMarkup(50, 50, 40, 3)).not.toContain('libtinctring');
  });
  it('wraps a stone', () => {
    for (const l of [0, 1, 2, 3, 4, 5]) {
      wellFormed(tinctureSvg('cit', 56, l));
      det(() => tinctureSvg('eme', 40, l));
    }
    expect(tinctureSvg('rub', 56, 3)).toContain('data-tincture="3"');
    wellFormed(tincturePipsSvg(2, 10));
  });
});

describe('libNotebook: feats, signs, recipes', () => {
  it('feat icons are clean paths', () => {
    expect(FEAT_ICONS.length).toBeGreaterThanOrEqual(14);
    for (const k of FEAT_ICONS) pathOk(FEAT_ICON_PATHS[k]);
  });
  it('every kind in every state at board and list sizes', () => {
    for (const k of FEAT_KINDS)
      for (const s of FEAT_STATES)
        for (const size of [96, 56, 32]) {
          wellFormed(featMedalSvg(k, 'underPar', size, { state: s }));
          det(() => featMedalSvg(k, 'twoWays', size, { state: s }));
        }
    // a hidden feat shows nothing of its icon until earned
    expect(featMedalSvg('hidden', 'moon', 56, { state: 'secret' })).toBe(featMedalSvg('hidden', 'stone', 56, { state: 'secret' }));
    expect(featMedalSvg('craft', 'underPar', 56, { state: 'locked', progress: 0.5 })).toContain('A49 49');
    expect(featMedalSvg('craft', 'underPar', 56, { state: 'new' })).toContain('libfeatshine');
    // kinds are told apart by shape: the outlines differ
    const outline = (k: (typeof FEAT_KINDS)[number]) => /<path d="([^"]+)"/.exec(featMedalSvg(k, 'codex', 56, { state: 'locked' }))![1];
    expect(new Set(FEAT_KINDS.map(outline)).size).toBe(5);
  });
  it('covers all 16 signs, in order, read and unread', () => {
    expect(SIGN_ORDER.length).toBe(16);
    expect(new Set(SIGN_ORDER).size).toBe(16);
    expect([...SIGN_ORDER].sort()).toEqual(Object.keys(SIGNS).sort());
    for (const k of SIGN_ORDER) {
      // the HTML numeral matches the game's (ASCII for Ⅰ–Ⅳ)
      const roman = ({ Ⅰ: 'I', Ⅱ: 'II', Ⅲ: 'III', Ⅳ: 'IV' } as Record<string, string>)[SIGNS[k]!.numeral] ?? '';
      expect(SIGN_ART[k]!.numeral).toBe(roman);
      wellFormed(signRoundelSvg(k, 56, { read: true }));
      wellFormed(signRoundelSvg(k, 56, { read: false }));
    }
  });
  it('blank card, tape, tabs', () => {
    wellFormed(blankCardSvg(64));
    wellFormed(tapeSvg(54));
    expect(NOTEBOOK_TABS.map((t) => t.id)).toEqual(['codex', 'signs', 'recipes', 'feats', 'roll']);
  });
});

describe('libOrnaments', () => {
  it('every book has a headpiece, tailpiece and initial frame', () => {
    for (const id of BOOK_IDS) {
      wellFormed(headpieceSvg(id, 300));
      wellFormed(headpieceSvg(id, 150));
      wellFormed(tailpieceSvg(id));
      wellFormed(initialSvg(id, 44));
      det(() => headpieceSvg(id, 300));
    }
    expect(headpieceSvg('v3', 300)).not.toBe(headpieceSvg('v4', 300));
  });
  it('the hint ribbon is teal, not gold or wax', () => {
    const r = hintRibbonSvg(54);
    wellFormed(r);
    expect(r).toContain(HINT_TEAL);
    expect(r).not.toContain(THEME.GOLD);
    wellFormed(deskRibbonSvg(16));
    wellFormed(maniculeSvg(28));
  });
  it('rail tab icons', () => {
    for (const k of ['box', 'grimoire'] as const) {
      pathOk(RAIL_TAB_PATHS[k]);
      wellFormed(railTabIconSvg(k));
    }
  });
});
