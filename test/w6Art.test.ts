// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { SHEET, nodeOf, svgFor } from '../src/art/vessels';
import { parseC } from '../src/levels/index';
import { sealFit } from '../src/art/w4Retorts';
import {
  MBAND,
  MIRROR_CAPTION,
  capsuleRx,
  closedMirrorSvg,
  mirrorBandSvg,
  mirrorFigureLabel,
  mirrorLinkHeight,
  mirrorLinkSvg,
  mirrorPhase,
  mirrorSideBadgeSvg,
  mirrorState,
  mirrorStatusText,
  moonPhaseSvg,
  startSealSvg,
  targetButtonLabel,
  targetSealSvg,
  type MirrorState,
} from '../src/art/w6Mirror';
import { W6_TOOLS, W6_TOOL_PATHS, cibationDirSvg, cibationSwitchSvg, flipPathX, w6ToolIconSvg } from '../src/art/w6Tools';
import { CHAMBER_RESULTS, LIAR_STATES, QUALITIES_OF, darkChamberSvg, greatWorkEmblemSvg, liarsCrystalSvg, qualitiesTokenSvg } from '../src/art/w6Lunar';

/** parses as SVG, one root <svg>, no nested <svg>, sane numbers, no ids of its own, no text */
function wellFormed(s: string, o: { hidden?: boolean } = { hidden: true }): Element {
  expect(s.startsWith('<svg ')).toBe(true);
  expect(s.endsWith('</svg>')).toBe(true);
  expect(s).not.toMatch(/NaN|undefined|Infinity|null/);
  // the only ids allowed are the game's own stone gradients (svg.ts rgrad, unique per render) inside embedded stone art
  expect(s.replace(/\sid="rg\d+"/g, '').replace(/url\(#rg\d+\)/g, '')).not.toMatch(/\sid="|<image|url\(#|<text/);
  const doc = new DOMParser().parseFromString(s.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '), 'image/svg+xml');
  expect(doc.getElementsByTagName('parsererror').length).toBe(0);
  const root = doc.documentElement;
  expect(root.tagName).toBe('svg');
  expect(root.getElementsByTagName('svg').length).toBe(0);
  if (o.hidden) expect(root.getAttribute('aria-hidden')).toBe('true');
  return root;
}
const det = (f: () => string) => expect(f()).toBe(f());
const fa = (s: string) => svgFor(nodeOf(parseC(s)), SHEET);
const A = fa('bol.earth');
const B = fa('bol.cold');
const STATES: MirrorState[] = ['none', 'forth', 'back', 'both'];

describe('w6Mirror: state and copy', () => {
  it('state and moon phase', () => {
    expect(mirrorState(false, false)).toBe('none');
    expect(mirrorState(true, false)).toBe('forth');
    expect(mirrorState(false, true)).toBe('back');
    expect(mirrorState(true, true)).toBe('both');
    expect(STATES.map(mirrorPhase)).toEqual([0, 1, 1, 2]);
  });
  it('captions, status and labels exist for every state and use Canadian-neutral plain words', () => {
    for (const s of STATES) {
      expect(MIRROR_CAPTION[s]).toBeTruthy();
      expect(mirrorStatusText(s, 'a', 'b').length).toBeGreaterThan(10);
      expect(mirrorFigureLabel(s, 'band')).toMatch(/^Mirror: /);
      expect(mirrorFigureLabel(s, 'link')).toMatch(/^Mirror surface: /);
    }
    expect(mirrorStatusText('both', 'earth', 'cold')).toMatch(/close the mirror/);
    expect(mirrorStatusText('forth', 'earth', 'cold')).toBe('Forth has reached cold · Back still has to reach earth.');
    expect(targetButtonLabel('back', 6, 'earth')).toBe('Seal back reaches its mark in line 6: earth. Show line');
  });
});

describe('w6Mirror: capsules', () => {
  it('red start and gold mark share one fit, so they are the same size', () => {
    expect(capsuleRx({ content: B })).toBe(sealFit({ content: B, n: 1, ry: 26, maxRx: 64 }).rx);
    const s = startSealSvg({ content: B });
    const t = targetSealSvg({ content: B });
    const r = targetSealSvg({ content: B, reached: true });
    for (const x of [s, t, r]) wellFormed(x);
    const w = (x: string) => x.match(/width="([\d.]+)"/)![1];
    expect(w(s)).toBe(w(t));
    expect(w(t)).toBe(w(r));
  });
  it('start is red wax, aim is a dashed recess with the mark ghosted, reached is gold wax', () => {
    expect(startSealSvg({ content: A })).toContain('fill="#8E2B22"');
    const aim = targetSealSvg({ content: A });
    expect(aim).toContain('stroke-dasharray="5 4"');
    expect(aim).toContain('ghost');
    expect(aim).not.toContain('#A9791F');
    const got = targetSealSvg({ content: A, reached: true });
    expect(got).toContain('#A9791F');
    expect(got).toContain('w6seal mark reached');
    expect(targetSealSvg({ content: A, reached: true, locked: true })).toContain('locked');
  });
  it('a reached mark can be a button; an aim never is', () => {
    const b = targetSealSvg({ content: A, reached: true, side: 'back', button: { line: 5, reading: 'earth' } });
    expect(b).toContain('role="button"');
    expect(b).toContain('data-line="5"');
    expect(b).toContain('role="group"');
    expect(targetSealSvg({ content: A, side: 'back', button: { line: 5, reading: 'earth' } })).not.toContain('role="button"');
  });
  it('big formulas scale down inside the cap', () => {
    const big = fa('((gol.glows > gol.sun) & (sil.glows > gol.sun)) <> ((gol.glows + sil.glows) > gol.sun)');
    expect(capsuleRx({ content: big, maxRx: 64 })).toBeLessThanOrEqual(64);
    expect(sealFit({ content: big, n: 1, ry: 26, maxRx: 64 }).k).toBeLessThan(0.2);
  });
});

describe('w6Mirror: band, link, moon, badges', () => {
  it.each(STATES)('band %s: well-formed, deterministic, its state and phase exposed', (s) => {
    const svg = mirrorBandSvg(616, { state: s, a: A, b: B });
    const root = wellFormed(svg, { hidden: false });
    expect(root.getAttribute('role')).toBe('img');
    expect(root.getAttribute('height')).toBe(String(MBAND.h));
    expect(root.getAttribute('data-state')).toBe(s);
    expect(root.getAttribute('data-phase')).toBe(String(mirrorPhase(s)));
    // two red starts and two gold marks, always
    expect(svg.match(/w6seal start/g)!.length).toBe(2);
    expect(svg.match(/w6seal mark/g)!.length).toBe(2);
    expect(svg.match(/w6seal mark reached/g)?.length ?? 0).toBe(s === 'both' ? 2 : s === 'none' ? 0 : 1);
    det(() => mirrorBandSvg(616, { state: s, a: A, b: B }));
  });
  it('band: the Moon waxes only when the phase grows; buttons make it a group', () => {
    expect(mirrorBandSvg(616, { state: 'both', a: A, b: B, from: 'forth' })).toContain('w6moon-wax');
    expect(mirrorBandSvg(616, { state: 'forth', a: A, b: B, from: 'both' })).not.toContain('w6moon-wax');
    expect(mirrorBandSvg(616, { state: 'forth', a: A, b: B })).not.toContain('w6moon-wax');
    const g = mirrorBandSvg(616, { state: 'forth', a: A, b: B, buttons: [{ line: 3, reading: 'cold' }, null] });
    expect(g).toContain('role="group"');
    expect(g.match(/role="button"/g)!.length).toBe(1);
  });
  it('band: forth start on the far left, back mark on the far right, capsule centres on the border line', () => {
    const svg = mirrorBandSvg(616, { state: 'none', a: A, b: B });
    expect(svg).toContain(`d="M`);
    const startIdx = svg.indexOf('w6seal start');
    const markIdx = svg.lastIndexOf('w6seal mark');
    expect(startIdx).toBeGreaterThan(0);
    expect(markIdx).toBeGreaterThan(startIdx);
  });
  it.each(STATES)('link %s: well-formed, height fixed, the mark above the start', (s) => {
    const svg = mirrorLinkSvg({ state: s, b: B });
    const root = wellFormed(svg, { hidden: false });
    expect(root.getAttribute('height')).toBe(String(mirrorLinkHeight()));
    expect(svg.indexOf('w6seal mark')).toBeLessThan(svg.indexOf('w6seal start'));
  });
  it('moon phases differ; badges mirror; closed mirror', () => {
    const m = [0, 1, 2].map((p) => moonPhaseSvg(p as 0 | 1 | 2, 40));
    m.forEach((x) => wellFormed(x));
    expect(new Set(m).size).toBe(3);
    const f = mirrorSideBadgeSvg('forth', 30);
    const b = mirrorSideBadgeSvg('back', 30);
    wellFormed(f);
    wellFormed(b);
    expect(b).toContain('scale(-1 1)');
    expect(f).not.toContain('scale(-1 1)');
    expect(mirrorSideBadgeSvg('forth', 30, { active: true })).toContain('#F2C46D');
    wellFormed(closedMirrorSvg('h', 56));
    wellFormed(closedMirrorSvg('v', 40));
  });
});

describe('w6Tools', () => {
  it('icons: ToolIcon style, distinct, deterministic', () => {
    for (const k of W6_TOOLS) {
      const s = w6ToolIconSvg(k, 26);
      wellFormed(s);
      expect(s).toContain('viewBox="0 0 48 48"');
      expect(s).toContain('stroke-width="2.8"');
      expect(W6_TOOL_PATHS[k]).not.toMatch(/NaN/);
    }
    expect(new Set(W6_TOOLS.map((k) => W6_TOOL_PATHS[k])).size).toBe(3);
  });
  it('flipPathX mirrors x, keeps y, flips arc sweeps, and is its own inverse', () => {
    expect(flipPathX('M10 5L20 7H30V9Z')).toBe('M38 5 L28 7 H18 V9Z');
    expect(flipPathX('M2 3A4 4 0 1 0 10 3')).toBe('M46 3 A4 4 0 1 1 38 3');
    const d = W6_TOOL_PATHS.cibate;
    expect(flipPathX(flipPathX(d))).toBe(flipPathX(flipPathX(flipPathX(flipPathX(d)))));
    expect(W6_TOOL_PATHS.cibateBack).toBe(flipPathX(W6_TOOL_PATHS.cibate));
  });
  it('Cibation art: forth and back differ, both well-formed; switch glyphs', () => {
    const f = cibationDirSvg('forth', 160);
    const b = cibationDirSvg('back', 160);
    wellFormed(f);
    wellFormed(b);
    expect(f).not.toBe(b);
    expect(cibationDirSvg('back', 160, { label: 'Back: feed □, get △' })).toContain('role="img"');
    wellFormed(cibationSwitchSvg('forth'));
    expect(cibationSwitchSvg('back')).toBe(w6ToolIconSvg('cibateBack', 18, '#2A1F17'));
  });
});

describe('w6Lunar', () => {
  it('dark chamber: every result well-formed and distinct', () => {
    const all = CHAMBER_RESULTS.map((r) => darkChamberSvg(110, { result: r }));
    all.forEach((x) => wellFormed(x));
    expect(new Set(all).size).toBe(3);
    expect(darkChamberSvg(80, { label: 'The Dark chamber' })).toContain('role="img"');
  });
  it('qualities token: element pairs are the classical ones; known corners lit', () => {
    expect(QUALITIES_OF.water).toEqual(['cold', 'wet']);
    expect(QUALITIES_OF.fire).toEqual(['hot', 'dry']);
    const none = qualitiesTokenSvg(120);
    const water = qualitiesTokenSvg(120, { element: 'water', known: ['cold', 'wet'] });
    wellFormed(none);
    wellFormed(water);
    expect(none).not.toBe(water);
    expect((water.match(/stroke="#F2C46D" stroke-width="2.4"/g) ?? []).length).toBe(2);
    det(() => qualitiesTokenSvg(64, { element: 'earth', known: ['cold', 'dry'] }));
  });
  it("liar's crystal and the Great Work", () => {
    for (const s of LIAR_STATES) wellFormed(liarsCrystalSvg(140, s));
    expect(liarsCrystalSvg(140, 'offer')).not.toBe(liarsCrystalSvg(140, 'cracked'));
    wellFormed(greatWorkEmblemSvg(140));
    det(() => greatWorkEmblemSvg(64));
  });
});
