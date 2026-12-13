// @vitest-environment jsdom
// PROTOTYPE art for predicate logic (not wired): design/quantifiers/QUANTIFIERS-DESIGN.md
import { describe, expect, it } from 'vitest';
import { BOTTLE_SHAPES, QUANT_GLYPH, quantBadge, Q_TOOL_PATHS, VAR_SHAPE, qToolIconSvg, bottleFact, bottleMarkup, bottleRelation, bottleSvg } from '../src/art/qTincture';
import { THEME } from '../src/art/svg';

const ok = (s: string) => {
  expect(s).not.toMatch(/NaN|undefined|Infinity|\sid="|url\(#|<text|<image/);
  const doc = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${s}</svg>`, 'image/svg+xml');
  expect(doc.getElementsByTagName('parsererror').length).toBe(0);
};
describe('qTincture', () => {
  it('every shape × kind × size draws, deterministically', () => {
    for (const sh of BOTTLE_SHAPES) for (const k of ['all', 'ex', 'free'] as const) for (const size of [96, 40, 28]) {
      const s = bottleSvg(sh, k, size);
      ok(s);
      expect(s).toBe(bottleSvg(sh, k, size));
    }
  });
  it('the stopper is its own group (the ∀E pop) and differs per shape', () => {
    const st = (sh: string) => /<g class="qstopper">(.*?)<\/g>/.exec(bottleSvg(sh as any, 'all', 96))![1];
    expect(new Set(BOTTLE_SHAPES.map(st)).size).toBe(5);
  });
  it('small bottles drop the detail but keep the silhouette', () => {
    expect(bottleSvg('diamond', 'all', 96).length).toBeGreaterThan(bottleSvg('diamond', 'all', 28).length * 1.8);
  });
  it('liquid colours: white for ∀, rose for ∃, none for a free bottle; never assumption wax or conclusion gold', () => {
    expect(bottleSvg('round', 'all', 48)).toContain('#F1F4FA');
    expect(bottleSvg('round', 'ex', 48)).toContain('#F29AC2');
    const free = bottleSvg('round', 'free', 48);
    expect(free).not.toContain('#F1F4FA');
    expect(free).toContain('stroke-dasharray');
    for (const k of ['all', 'ex', 'free'] as const) expect(bottleSvg('tall', k, 96).toUpperCase()).not.toMatch(new RegExp(`${THEME.WAX}|${THEME.GOLD}`.toUpperCase()));
  });
  it('variables have distinct shapes; the neck is inside the box', () => {
    expect(new Set(Object.values(VAR_SHAPE)).size).toBe(Object.keys(VAR_SHAPE).length);
    for (const sh of BOTTLE_SHAPES) {
      const { neck } = bottleMarkup(sh, 'all', 10, 20, 40, 40);
      expect(neck[0]).toBeGreaterThan(10);
      expect(neck[0]).toBeLessThan(50);
      expect(neck[1]).toBeGreaterThan(20);
    }
  });
  it('facts and relations with bottles', () => {
    ok(bottleFact({ bottle: 'diamond', kind: 'all' }, 'element', 'fire', 0, 0, 41, 34));
    ok(bottleRelation({ bottle: 'round', kind: 'ex' }, { stone: 'cit' }, 0, 0, 71, 34));
    for (const g of Object.values(QUANT_GLYPH)) expect(g).toMatch(/^M[MLHVZ0-9.\s-]+$/);
  });
  it('the four card icons', () => {
    for (const k of Object.keys(Q_TOOL_PATHS) as (keyof typeof Q_TOOL_PATHS)[]) {
      expect(Q_TOOL_PATHS[k]).toMatch(/^M[MLHVQCAZ0-9.\s-]+$/);
      ok(qToolIconSvg(k, 26));
    }
  });
  it('the quantifier badge is the red wax seal with a cream glyph; ∀’s crossbar sits mid-glyph', () => {
    for (const q of ['all', 'ex'] as const) for (const r of [5, 8, 12, 22]) {
      const b = quantBadge(q, 50, 50, r);
      expect(b).toContain('fill="#8E2B22"');
      expect(b).toContain('stroke="#F6E7C8"');
      expect(b).not.toMatch(/NaN|undefined|\bid=|Gradient/);
    }
    const ys = QUANT_GLYPH.all.match(/[\d.]+/g)!.map(Number);
    const bar = ys[7]!; // M11.5 19 …: the crossbar's y
    expect(bar).toBeGreaterThan(17);
    expect(33 - bar).toBeGreaterThanOrEqual(13);
  });
});
