// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { atomFromKey } from '../src/core/world';
import { CARD, SHEET, layout, nodeOf, svgFor } from '../src/art/vessels';
import { BAL, TWIN_CAPTION, type TwinState, twinBalanceSvg, twinFigureLabel, twinState, twinStatusText, twinTilt } from '../src/art/w4Gauge';
import { LINK, OLD_BRASS, SEAL_EMPTY_RIM, SEAL_FIELD, SEAL_GOLD, SEAL_INSET, SEAL_PAD, SEAL_STYLE_DEFAULT, SEAL_WAX_GOLD, type SealStyle, inStadium, lineMarkDataUri, lineMarkSvg, sealButtonLabel, sealFit, closedPairChainSvg, goldLockBadge, conclusionSealSvg, dumbbellBulbs, linkHeight, linkStateFor, lockBadge, retortSvg, retortTagSvg, sealRx, taggedOrSvg, twinLinkSvg, twinSourceBracketSvg, waxSealSvg } from '../src/art/w4Retorts';
import { pickTickSvg, pickerHeadSvg } from '../src/art/w4Picker';
import { BUNDLE_ICON_PATH, bundleIconSvg, jewellersFileSvg, touchstoneSvg, unlockRaysSvg } from '../src/art/w4Instruments';
import { andNSvg, andOfList, andParts, flattenAnd, flattenAndAll, layoutAndN, orderFreeKey, partsSvg } from '../src/art/w4Nary';
import type { Formula } from '../src/core/formula';

/** parses as SVG (no parsererror), one root <svg>, sane numbers */
function wellFormed(s: string): SVGSVGElement {
  expect(s.startsWith('<svg ')).toBe(true);
  expect(s.endsWith('</svg>')).toBe(true);
  expect(s).not.toMatch(/NaN|undefined|Infinity/);
  const doc = new DOMParser().parseFromString(s.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '), 'image/svg+xml');
  expect(doc.getElementsByTagName('parsererror').length).toBe(0);
  const root = doc.documentElement as unknown as SVGSVGElement;
  expect(root.tagName).toBe('svg');
  expect(root.getElementsByTagName('svg').length).toBe(0);
  expect(root.getAttribute('viewBox')).toMatch(/^0 0 [\d.]+ [\d.]+$/);
  return root;
}

const f = atomFromKey;

const STATES: TwinState[] = ['empty', 'left', 'right', 'differ', 'match'];
const art = (k: string) => svgFor(nodeOf(f(k)), SHEET);
const wide = svgFor(nodeOf({ kind: 'or', left: f('eme.earth'), right: f('eme.water') }), SHEET);
/** the art for each side in a state */
const sides = (st: TwinState) => ({
  l: st === 'left' || st === 'differ' || st === 'match' ? art('eme.earth') : null,
  r: st === 'right' || st === 'match' ? art('eme.earth') : st === 'differ' ? art('eme.water') : null,
});

describe('twin state helpers', () => {
  it('derives the state from the two last lines', () => {
    const eq = (a: string, b: string) => a === b;
    expect(twinState<string>(null, null, eq)).toBe('empty');
    expect(twinState<string>('a', null, eq)).toBe('left');
    expect(twinState<string>(null, 'a', eq)).toBe('right');
    expect(twinState<string>('a', 'b', eq)).toBe('differ');
    expect(twinState<string>('a', 'a', eq)).toBe('match');
  });
  it('tilts toward the full side, toward the last change on differ, level otherwise', () => {
    expect(twinTilt('left')).toBe(-1);
    expect(twinTilt('right')).toBe(1);
    expect(twinTilt('differ', 1)).toBe(-1);
    expect(twinTilt('differ', 2)).toBe(1);
    expect(twinTilt('empty')).toBe(0);
    expect(twinTilt('match')).toBe(0);
  });
  it('status and screen-reader copy for every state', () => {
    for (const st of STATES) {
      expect(TWIN_CAPTION[st].length).toBeGreaterThan(0);
      expect(twinFigureLabel(st, 'balance')).toMatch(/^Balance: /);
      expect(twinFigureLabel(st, 'link')).toMatch(/^Gold link: /);
    }
    expect(twinStatusText('left', 'Emerald is earth-aligned')).toBe('Retort I ends in Emerald is earth-aligned · Retort II is still empty.');
    expect(twinStatusText('match', 'X')).toContain('close both');
    expect(twinFigureLabel('match', 'link')).toContain('whole');
    expect(twinFigureLabel('differ', 'link')).toContain('broken');
  });
});

describe('conclusion seal', () => {
  it('is empty (numeral, no art) without content and shows the art with it', () => {
    const empty = conclusionSealSvg({ n: 2 });
    wellFormed(empty);
    expect(empty).toContain('w4seal empty');
    expect(empty).not.toContain('scale(');
    const full = conclusionSealSvg({ n: 1, content: art('eme.earth'), label: 'Retort I ends in Emerald' });
    const root = wellFormed(full);
    expect(root.getAttribute('aria-label')).toBe('Retort I ends in Emerald');
    expect(full).toContain('w4seal full');
    expect(full).toMatch(/scale\(/);
    expect(conclusionSealSvg({ n: 1, content: art('eme.earth'), lit: true })).toContain(' lit');
  });
  it('is GOLD (conclusion), never red wax (assumption): face, empty rim, lit ring, locked', () => {
    const WAX = '#8E2B22';
    expect(SEAL_STYLE_DEFAULT).toBe('wax');
    const full = conclusionSealSvg({ n: 1, content: art('eme.earth') });
    const root = wellFormed(full);
    const g = root.getElementsByTagName('g')[0]!;
    expect(g.getAttribute('class')).toContain('w4seal-wax');
    // never the bare class 'wax': the live game's .seal .wax rule (the red jar medallion) would move it
    expect(g.getAttribute('class')!.split(' ')).not.toContain('wax');
    // flat gold wax: a gold wax blob, no milled ticks, no highlight
    expect([...g.children].some((e) => e.getAttribute('fill') === SEAL_WAX_GOLD)).toBe(true);
    expect(full).not.toContain(SEAL_FIELD);
    expect(full).not.toContain('#F6DC94');
    expect(full).not.toContain(WAX);
    const med = conclusionSealSvg({ n: 1, content: art('eme.earth'), style: 'medallion' });
    expect(med).toContain(SEAL_GOLD);
    expect(med).toContain(SEAL_FIELD);
    expect(med).not.toContain(WAX);
    const empty = conclusionSealSvg({ n: 2 });
    expect(empty).toContain(SEAL_EMPTY_RIM);
    expect(empty).not.toContain(WAX);
    expect(empty).not.toContain(SEAL_GOLD);
    const lit = conclusionSealSvg({ n: 1, content: art('eme.earth'), lit: true });
    expect(lit).toContain('#F2C46D');
    expect(full).not.toContain('#F2C46D');
    const shut = conclusionSealSvg({ n: 1, content: art('eme.earth'), locked: true });
    expect(shut).not.toContain(WAX);
    expect(shut).toContain(goldLockBadge(0, 0, 8).slice(0, 10));
    for (const st of STATES) {
      const { l, r } = sides(st);
      expect(twinBalanceSvg(616, { state: st, left: l, right: r })).not.toContain(WAX);
      expect(twinLinkSvg({ state: st, top: l, bottom: r })).not.toContain(WAX);
    }
  });
  it('grows with a wide formula, up to its cap; never narrower than a circle', () => {
    expect(sealRx({ n: 1 })).toBe(32);
    expect(sealRx({ n: 1, content: wide })).toBeGreaterThan(sealRx({ n: 1, content: art('eme.earth') }));
    expect(sealRx({ n: 1, content: wide, maxRx: 50 })).toBeLessThanOrEqual(50);
    expect(sealRx({ n: 1, content: art('eme.earth') })).toBeGreaterThanOrEqual(32);
  });
});

describe('conclusion seal: the formula stays inside, with padding', () => {
  const or = (a: Formula, b: Formula): Formula => ({ kind: 'or', left: a, right: b }) as Formula;
  const and = (a: Formula, b: Formula): Formula => ({ kind: 'and', left: a, right: b }) as Formula;
  const CASES: [string, { markup: string; w: number; h: number }][] = [
    ['small (one stone)', art('eme.base')],
    ['medium (∧ flask)', svgFor(nodeOf(and(f('gol.lustrous'), f('gol.fire'))), SHEET)],
    ['large (dumbbell)', wide],
    ['4.8 nested dumbbell', svgFor(nodeOf(or(f('sal.glows'), or(f('sal.glows'), f('eme.base')))), SHEET)],
    ['dumbbell of flasks', svgFor(nodeOf(or(and(f('gol.lustrous'), f('gol.fire')), and(f('gol.lustrous'), f('gol.water')))), SHEET)],
  ];
  const SIZES = [{ ry: 30, maxRx: 84 }, { ry: 32, maxRx: 88 }, { ry: 22, maxRx: 52 }, { ry: 32, maxRx: 50 }];
  for (const style of ['wax', 'medallion'] as SealStyle[])
    for (const [name, c] of CASES)
      it(`${style}: ${name} — box + ${SEAL_PAD}px padding inside the inner area, at every seal size`, () => {
        for (const sz of SIZES) {
          const g = sealFit({ n: 1, content: c, style, ...sz });
          const b = g.box!;
          expect(g.k).toBeGreaterThan(0);
          expect(g.k).toBeLessThanOrEqual(1);
          expect(g.rx).toBeLessThanOrEqual(sz.maxRx + 1e-6);
          expect(g.irx).toBeCloseTo(g.rx - SEAL_INSET[style], 6);
          expect(g.iry).toBe(sz.ry - SEAL_INSET[style]);
          // all four padded corners inside the inner capsule (so no art can reach the rim)
          for (const x of [b.x - SEAL_PAD, b.x + b.w + SEAL_PAD]) for (const y of [b.y - SEAL_PAD, b.y + b.h + SEAL_PAD]) expect(inStadium(x, y, g.irx, g.iry)).toBe(true);
          // and the markup draws the art exactly in that box
          const svg = conclusionSealSvg({ n: 1, content: c, style, ...sz });
          const m = svg.match(/class="w4seal-art" transform="translate\(([\d.-]+) ([\d.-]+)\) scale\(([\d.]+)\)"/)!;
          const W = 2 * g.rx + 6;
          expect(Number(m[1])).toBeCloseTo(W / 2 + b.x, 0);
          expect(Number(m[2])).toBeCloseTo(sz.ry + 3 + b.y, 0);
          expect(Number(m[3])).toBeCloseTo(g.k, 3);
        }
      });
  it('small formulas are not shrunk; big ones shrink as a whole (no leaf minimum inside the seal)', () => {
    expect(sealFit({ n: 1, content: art('eme.base'), ry: 32 }).k).toBe(1);
    const nested = CASES[3]![1];
    const g = sealFit({ n: 1, content: nested, ry: 30, maxRx: 84 });
    expect(g.k).toBeLessThan(0.5);
    expect(g.rx).toBeCloseTo(84, 3);
  });
  it('a filled seal can be a button that names its retort, line and reading; an empty one never is', () => {
    const lab = sealButtonLabel(1, 6, 'Emerald is earth-aligned');
    expect(lab).toBe('Retort I ends in line 6: Emerald is earth-aligned. Show line');
    const b = conclusionSealSvg({ n: 1, content: art('eme.earth'), button: lab, line: 5 });
    wellFormed(b);
    expect(b).toContain('role="button" tabindex="0"');
    expect(b).toContain('data-line="5"');
    expect(b).toContain('w4seal-focus');
    expect(conclusionSealSvg({ n: 1, button: lab })).not.toContain('role="button"');
    const link = twinLinkSvg({ state: 'differ', top: art('eme.earth'), bottom: wide, label: 'x', buttons: [{ line: 5, reading: 'A' }, { line: 7, reading: 'B' }] });
    expect(link).toContain('role="group"');
    expect(link.match(/role="button"/g)!.length).toBe(2);
    expect(link).toContain('Retort II ends in line 8: B. Show line');
    const bal = twinBalanceSvg(616, { state: 'left', left: art('eme.earth'), right: null, buttons: [{ line: 5, reading: 'A' }, { line: 7, reading: 'B' }] });
    expect(bal.match(/role="button"/g)!.length).toBe(1);
    expect(bal).toContain('role="group"');
    expect(twinBalanceSvg(616, { state: 'left', left: art('eme.earth') })).toContain('role="img"');
  });
});

describe('line markers (mini wax seals by the line number)', () => {
  it('red = assumption, gold = the retort’s last line; decorative, well-formed, data URI escapes', () => {
    const r = lineMarkSvg('as', 14);
    const g = lineMarkSvg('last', 14);
    wellFormed(r);
    wellFormed(g);
    expect(r).toContain('#8E2B22');
    expect(r).toContain('#5A1712');
    expect(g).toContain(SEAL_GOLD);
    expect(g).not.toContain('#8E2B22');
    expect(r).toContain('aria-hidden="true"');
    for (const k of ['as', 'last'] as const) {
      const u = lineMarkDataUri(k);
      expect(u.startsWith('url("data:image/svg+xml,%3Csvg xmlns=')).toBe(true);
      expect(u.slice(5, -2)).not.toMatch(/[<>#"]/);
    }
  });
});

describe('balance (wide)', () => {
  it.each(STATES)('state %s: well-formed, labelled, deterministic, seals empty or filled', (st) => {
    const { l, r } = sides(st);
    const s = twinBalanceSvg(616, { state: st, left: l, right: r, xl: 0.24, xr: 0.76 });
    const root = wellFormed(s);
    expect(root.getAttribute('aria-label')).toBe(twinFigureLabel(st, 'balance'));
    expect(root.getAttribute('data-state')).toBe(st);
    expect(root.getAttribute('height')).toBe(String(BAL.h));
    expect((s.match(/w4seal empty/g) ?? []).length).toBe((l ? 0 : 1) + (r ? 0 : 1));
    expect(s).toBe(twinBalanceSvg(616, { state: st, left: l, right: r, xl: 0.24, xr: 0.76 }));
    expect(s.includes('w4b-glow')).toBe(st === 'match');
  });
  it('the beam angle follows the tilt, and the heavier pan hangs lower', () => {
    const ang = (s: string) => Number(/data-angle="(-?[\d.]+)"/.exec(s)![1]);
    const panY = (s: string, n: 1 | 2) => Number(new RegExp(`data-retort="${n}" style="transform:translate\\(-?[\\d.]+px,(-?[\\d.]+)px`).exec(s)![1]);
    const left = twinBalanceSvg(600, { state: 'left', left: art('eme.earth') });
    expect(ang(left)).toBeLessThan(0);
    expect(panY(left, 1)).toBeGreaterThan(panY(left, 2));
    const differ = twinBalanceSvg(600, { state: 'differ', left: art('eme.earth'), right: art('eme.water'), lastChanged: 2 });
    expect(ang(differ)).toBeGreaterThan(0);
    expect(panY(differ, 2)).toBeGreaterThan(panY(differ, 1));
    for (const st of ['empty', 'match'] as const) expect(ang(twinBalanceSvg(600, { state: st }))).toBe(0);
  });
  it('animates the swing only when the previous tilt differs', () => {
    expect(twinBalanceSvg(600, { state: 'left', from: 0 })).toContain('w4b-swing');
    expect(twinBalanceSvg(600, { state: 'left', from: -1 })).not.toContain('w4b-swing');
    expect(twinBalanceSvg(600, { state: 'left' })).not.toContain('w4b-swing');
  });
});

describe('gold link (stacked)', () => {
  it.each(STATES)('state %s: broken unless matched, well-formed', (st) => {
    const { l, r } = sides(st);
    const s = twinLinkSvg({ state: st, top: l, bottom: r, label: twinFigureLabel(st, 'link') });
    const root = wellFormed(s);
    expect(root.getAttribute('data-link')).toBe(linkStateFor(st));
    expect(root.getAttribute('height')).toBe(String(linkHeight()));
    expect(s.includes('w4l-half')).toBe(st !== 'match');
    expect(s.includes('w4l-glow')).toBe(st === 'match');
  });
  it('whole without glow; snap and heal only on a change', () => {
    expect(linkStateFor('match', false)).toBe('whole');
    const whole = twinLinkSvg({ state: 'match', top: art('eme.earth'), bottom: art('eme.earth'), glow: false });
    expect(whole).toContain('w4l-chain');
    expect(whole).not.toContain('w4l-glow');
    expect(twinLinkSvg({ state: 'match', from: 'broken' })).toContain('w4l-heal');
    expect(twinLinkSvg({ state: 'differ', from: 'glowing' })).toContain('w4l-snap');
    expect(twinLinkSvg({ state: 'differ', from: 'broken' })).not.toContain('w4l-snap');
  });
  it('seal centres sit LINK.ry + pad from each end (the CSS pins them on the borders)', () => {
    expect(linkHeight()).toBe(4 * LINK.ry + LINK.len + 2 * LINK.pad);
  });
});

describe('w4Retorts', () => {
  it('retort badges', () => {
    for (const n of [1, 2] as const)
      for (const o of [{}, { active: true }, { done: true, label: 'Retort II "done"' }]) {
        const root = wellFormed(retortSvg(n, 40, o));
        expect(root.getAttribute('width')).toBe('40');
      }
    expect(retortSvg(1, 40, { label: 'Retort I' })).toContain('aria-label="Retort I"');
    expect(retortSvg(2, 40)).toBe(retortSvg(2, 40));
  });
  it('wax seal', () => {
    for (const k of ['and', 'or', 'imp', 'iff', 'not'] as const) wellFormed(waxSealSvg(k, 30));
  });
});

describe('Twin Retorts in context', () => {
  const OR = { kind: 'or' as const, left: f('eme.earth'), right: f('eme.water') };
  const WIDE_OR = { kind: 'or' as const, left: { kind: 'imp' as const, left: f('eme.earth'), right: f('eme.base') }, right: f('cit.yellow') };
  it('dumbbellBulbs matches the dumbbell layout() draws, for plain and nested sides', () => {
    for (const fo of [OR, WIDE_OR])
      for (const st of [SHEET, CARD]) {
        const n = nodeOf(fo);
        const g = dumbbellBulbs(n, st);
        const b = layout(n, st);
        expect(g.w).toBeCloseTo(b.w, 6);
        expect(g.h).toBeCloseTo(b.h, 6);
        // the bulbs are mirror images about the centre, inside the art
        expect(g.c1 + g.c2).toBeCloseTo(g.w, 6);
        expect(g.c1 - g.rx).toBeGreaterThan(0);
        expect(g.c2 + g.rx).toBeLessThan(g.w);
        // the glass path passes through the bulbs' outer extremes
        expect(svgFor(n, st).markup).toContain(`A${g.rx.toFixed(1)} ${g.ry.toFixed(1)}`.replace('.0 ', ' ').replace(/\.0$/, ''));
      }
    expect(() => dumbbellBulbs(nodeOf(f('eme.earth')), SHEET)).toThrow();
  });
  it('tags: one numeral per retort, gold when active, dim when closed', () => {
    for (const n of [1, 2] as const)
      for (const tone of ['active', 'idle', 'closed'] as const) wellFormed(retortTagSvg(n, 16, tone));
    expect(retortTagSvg(1, 16, 'active')).toContain('#F2C46D');
    expect(retortTagSvg(1, 16, 'idle')).not.toContain('#F2C46D');
    expect(retortTagSvg(2, 16, 'idle', 'bulb II')).toContain('aria-label="bulb II"');
    // II has two uprights, I one
    const up = (s: string) => (s.match(/V/g) ?? []).length;
    expect(up(retortTagSvg(2, 16))).toBe(up(retortTagSvg(1, 16)) + 1);
  });
  it('taggedOrSvg: the same art plus a tag on each bulb, on the bulb walls, the active one gold', () => {
    const A = svgFor(nodeOf(OR), SHEET);
    const g = dumbbellBulbs(nodeOf(OR), SHEET);
    const s = taggedOrSvg(A, g, { active: 2 });
    const root = wellFormed(s);
    expect(root.getAttribute('width')).toBe(String(A.w));
    expect(s).toContain(A.markup.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, ''));
    const all = [...root.getElementsByTagName('g')].filter((e) => e.getAttribute('class') === 'w4bulbtags');
    expect(all).toHaveLength(1);
    const tags = all[0]!;
    const discs = [...tags.getElementsByTagName('circle')].filter((c) => c.getAttribute('fill') !== '#000000');
    expect(discs).toHaveLength(2);
    const [d1, d2] = discs.map((c) => [Number(c.getAttribute('cx')), Number(c.getAttribute('cy'))]);
    expect(d1![0]).toBeLessThan(g.c1);
    expect(d2![0]).toBeGreaterThan(g.c1 + g.rx);
    expect(d2![0]).toBeLessThan(g.c2);
    expect(d1![1]).toBeLessThan(g.cy);
    expect(discs[1]!.getAttribute('stroke')).toBe('#F2C46D');
    expect(discs[0]!.getAttribute('stroke')).not.toBe('#F2C46D');
    // closed: no gold at all; a mini copy scales the box but keeps the viewBox
    expect(taggedOrSvg(A, g, { active: 1, closed: true }).match(/#F2C46D/g)).toBeNull();
    const mini = wellFormed(taggedOrSvg(A, g, { scale: 0.25 }));
    expect(Number(mini.getAttribute('height'))).toBeCloseTo(A.h * 0.25, 0);
    expect(mini.getAttribute('viewBox')).toBe(`0 0 ${A.w} ${A.h}`);
  });
  it('gutter connector: from the ∨ row to the pair header, dim once closed', () => {
    const s = twinSourceBracketSvg(400, { y0: 40, y1: 390, w: 20 });
    const root = wellFormed(s);
    expect(root.getAttribute('height')).toBe('400');
    expect(s).toContain('stroke-dasharray');
    expect(s).toContain('#F2C46D');
    expect(twinSourceBracketSvg(400, { y0: 40, y1: 390, closed: true })).not.toContain('#F2C46D');
    wellFormed(twinSourceBracketSvg(300, { y0: 50, y1: 290, w: 8 }));
  });
  it('closed pair: corked retort badge, locked seal, a short chain either way', () => {
    const c = retortSvg(1, 30, { closed: true });
    wellFormed(c);
    expect(c).toContain('#8A6A3A');
    expect(c).not.toContain('#F2C46D');
    const sealOpen = conclusionSealSvg({ content: art('eme.earth'), n: 1 });
    const sealShut = conclusionSealSvg({ content: art('eme.earth'), n: 1, locked: true });
    wellFormed(sealShut);
    expect(sealShut).toMatch(/w4seal full w4seal-wax locked/);
    expect(sealShut.length).toBeGreaterThan(sealOpen.length);
    expect(lockBadge(10, 10, 8)).toContain('#8E2B22'); // the corked retort badge keeps the game's wax lock
    expect(goldLockBadge(10, 10, 8)).toContain(SEAL_GOLD);
    expect(closedPairChainSvg('v', 60)).toContain(OLD_BRASS);
    expect(closedPairChainSvg('v', 60)).not.toContain(SEAL_GOLD);
    const h = wellFormed(closedPairChainSvg('h', 48));
    const v = wellFormed(closedPairChainSvg('v', 60));
    expect([h.getAttribute('width'), h.getAttribute('height')]).toEqual(['48', '24']);
    expect([v.getAttribute('width'), v.getAttribute('height')]).toEqual(['24', '60']);
    expect(closedPairChainSvg('v', 10)).toContain('height="30"');
  });
});

describe('w4Picker', () => {
  it('heads for both uses', () => {
    wellFormed(pickerHeadSvg('seal', 64));
    wellFormed(pickerHeadSvg('dissolve', 64));
    wellFormed(pickerHeadSvg('dissolve', 64, { free: 'left' }));
    expect(pickerHeadSvg('dissolve', 64, { free: 'left' })).not.toBe(pickerHeadSvg('dissolve', 64));
    expect(pickerHeadSvg('seal', 64)).toBe(pickerHeadSvg('seal', 64));
  });
  it('tick', () => {
    wellFormed(pickTickSvg(true));
    wellFormed(pickTickSvg(false, 20));
  });
});

describe('w4Instruments', () => {
  it('touchstone, idle and every grade', () => {
    for (const streak of [null, 'base', 'middling', 'fine'] as const) wellFormed(touchstoneSvg(80, { streak }));
    expect(touchstoneSvg(80, { streak: 'fine' })).not.toBe(touchstoneSvg(80, { streak: 'base' }));
    expect(touchstoneSvg(80, { label: 'Touchstone' })).toContain('role="img"');
  });
  it("jeweller's file, idle and every mark", () => {
    for (const mark of [null, 'nail', 'file', 'hard'] as const) wellFormed(jewellersFileSvg(80, { mark }));
    expect(jewellersFileSvg(80)).toBe(jewellersFileSvg(80));
  });
  it('recalled-facts icon (internal name bundle) and rays', () => {
    wellFormed(bundleIconSvg(26));
    expect(BUNDLE_ICON_PATH).not.toMatch(/NaN/);
    wellFormed(unlockRaysSvg(72));
  });
});

describe('w4Nary', () => {
  const A = f('cit.yellow');
  const B = f('cit.sun');
  const C = f('cit.fire');
  const D = f('cit.fine');
  it('flattens the left spine only', () => {
    expect(flattenAnd(andOfList([A, B, C, D]))).toEqual([A, B, C, D]);
    expect(flattenAnd(A)).toEqual([A]);
    const right = { kind: 'and', left: A, right: { kind: 'and', left: B, right: C } } as const;
    expect(flattenAnd(right)).toHaveLength(2);
  });
  it('a 2-item flask has the binary proportions; more items widen it, never shrink the facts', () => {
    const bin = layout(nodeOf(andOfList([A, B])), SHEET);
    const two = layoutAndN([A, B].map((x) => layout(nodeOf(x), SHEET)), SHEET);
    expect(two.w).toBeCloseTo(bin.w, 5);
    expect(two.h).toBeCloseTo(bin.h, 5);
    const three = layoutAndN([A, B, C].map((x) => layout(nodeOf(x), SHEET)), SHEET);
    const four = layoutAndN([A, B, C, D].map((x) => layout(nodeOf(x), SHEET)), SHEET);
    expect(three.w).toBeGreaterThan(two.w);
    expect(four.w).toBeGreaterThan(three.w);
    expect(three.h).toBeCloseTo(two.h, 5);
    // narrower than the old nested drawing of the same formula
    expect(three.w).toBeLessThan(layout(nodeOf(andOfList([A, B, C])), SHEET).w);
  });
  it('renders well-formed svg on the sheet and on cards', () => {
    for (const st of [SHEET, CARD]) {
      const r = andNSvg([A, B, C], st, 'Citrine is yellow, ruled by the Sun and fire-aligned');
      wellFormed(r.markup);
      expect(r.w).toBeGreaterThan(0);
    }
    expect(() => layoutAndN([], SHEET)).toThrow();
  });
});

describe('order-free ∧ (after 4.6)', () => {
  const A = f('rub.red');
  const B = f('rub.fire');
  const C = f('rub.hard');
  const and = (l: Formula, r: Formula): Formula => ({ kind: 'and', left: l, right: r });
  const or = (l: Formula, r: Formula): Formula => ({ kind: 'or', left: l, right: r });
  it('flattenAndAll opens any grouping, and only ∧', () => {
    expect(flattenAndAll(and(and(A, B), C))).toEqual([A, B, C]);
    expect(flattenAndAll(and(A, and(B, C)))).toEqual([A, B, C]);
    expect(flattenAndAll(and(or(A, B), C))).toEqual([or(A, B), C]);
    expect(flattenAndAll(A)).toEqual([A]);
  });
  it('orderFreeKey: any order and grouping of ∧ match; ∨ stays ordered; nothing merges', () => {
    const k = orderFreeKey;
    expect(k(and(A, B))).toBe(k(and(B, A)));
    expect(k(and(and(A, B), C))).toBe(k(and(and(C, B), A)));
    expect(k(and(and(A, B), C))).toBe(k(and(C, and(B, A))));
    expect(k(or(and(A, B), C))).toBe(k(or(and(B, A), C)));
    expect(k({ kind: 'imp', left: and(A, B), right: C })).toBe(k({ kind: 'imp', left: and(B, A), right: C }));
    expect(k(or(A, B))).not.toBe(k(or(B, A)));
    expect(k(and(A, A))).not.toBe(k(A));
    expect(k(and(and(A, B), C))).not.toBe(k(and(A, B)));
  });
  it('andParts: flat and nested layers; nested has the binary size and puts A, B inside the inner flask', () => {
    const P = and(and(A, B), C);
    const flat = andParts(P, SHEET, 'flat');
    const nest = andParts(P, SHEET, 'nested');
    expect(flat.inner).toHaveLength(0);
    expect(flat.w).toBeCloseTo(layoutAndN([A, B, C].map((x) => layout(nodeOf(x), SHEET)), SHEET).w, 5);
    expect(nest.w).toBeCloseTo(layout(nodeOf(P), SHEET).w, 5);
    expect(nest.inner).toHaveLength(1);
    const inn = nest.inner[0]!;
    const [a, b, c] = nest.items;
    for (const it of [a!, b!]) {
      expect(it.x).toBeGreaterThanOrEqual(inn.x);
      expect(it.x + it.w).toBeLessThanOrEqual(inn.x + inn.w + 1e-6);
    }
    expect(c!.x).toBeGreaterThan(inn.x + inn.w);
    expect(flat.items.map((i) => i.id)).toEqual(nest.items.map((i) => i.id));
    // reading order left to right; the reordered goal has the same ids in another order
    expect(flat.items[0]!.x).toBeLessThan(flat.items[1]!.x);
    const goal = andParts(and(and(C, B), A), SHEET, 'flat');
    expect(goal.items.map((i) => i.id)).toEqual([...flat.items.map((i) => i.id)].reverse());
    for (const p of [flat, nest, goal]) {
      const s = partsSvg(p, 'Ruby');
      wellFormed(s);
      expect(s.match(/class="w4f-item"/g)).toHaveLength(3);
    }
    expect(() => andParts(A, SHEET, 'nested')).toThrow();
  });
});
