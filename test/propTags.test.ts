// @vitest-environment jsdom
// The property tags redrawn (lead's spec, 11 Dec): same signatures, sizes and eye points; new pictures.
import { describe, expect, it } from 'vitest';
import { tag, tagSvg, fact } from '../src/art/materials';
import { FAMILY_VALUES } from '../src/core/world';

const S = 40;
const CX = 50;
const CY = 60;
const near = (a: readonly number[], b: readonly number[]) => {
  expect(a[0]).toBeCloseTo(b[0]!, 5);
  expect(a[1]).toBeCloseTo(b[1]!, 5);
};
const polys = (m: string) => [...m.matchAll(/<polygon points="([^"]+)"/g)].map((x) => x[1]!.trim().split(/\s+/).length);

describe('property tags: eye points unchanged (facts still tie on)', () => {
  it('element: the top of every shape, where the hexagon’s top vertex was (air: its rhombus’s upper vertex)', () => {
    for (const v of ['fire', 'water', 'earth']) near(tag('element', v, CX, CY, S)[1], [CX, CY - S * 0.5]);
    near(tag('element', 'air', CX, CY, S)[1], [CX, CY - (S * 0.5) / 1.618]);
  });
  it('air: the eye is a vertex of the rhombus, so the cord ties onto the tag’s edge', () => {
    const [m, eye] = tag('element', 'air', CX, CY, S);
    const pts = /<polygon points="([^"]+)"/.exec(m)![1]!.trim().split(/\s+/).map((p) => p.split(',').map(Number));
    expect(pts.some(([x, y]) => Math.abs(x! - eye[0]) < 0.06 && Math.abs(y! - eye[1]) < 0.06)).toBe(true);
    // in a fact the eye stays inside the fact's box (the cord never runs off the tile)
    const f = fact('cit', 'element', 'air', 0, 0, 66, 55);
    const cord = /<path d="M([\d.]+) ([\d.]+)Q[\d.]+ [\d.]+ ([\d.]+) ([\d.]+)" fill="none" stroke="#D9CBA8"/.exec(f)!;
    expect(Number(cord[3])).toBeLessThan(66);
    expect(Number(cord[4])).toBeGreaterThan(0);
  });
  it('ruling: upper left, as before', () => {
    for (const v of FAMILY_VALUES.ruling) near(tag('ruling', v, CX, CY, S)[1], [CX - S * 0.33, CY - S * 0.33]);
  });
  it('fineness, hardness, quality: as before', () => {
    for (const v of FAMILY_VALUES.fineness) near(tag('fineness', v, CX, CY, S)[1], [CX - S * 0.39 + S * 0.78 * 0.2, CY - S * 0.5 + S * 0.12]);
    for (const v of FAMILY_VALUES.hardness) near(tag('hardness', v, CX, CY, S)[1], [CX, CY - S * 0.43]);
    for (const v of FAMILY_VALUES.quality) near(tag('quality', v, CX, CY, S)[1], [CX, CY - S * 0.46]);
  });
});

describe('property tags: the new pictures', () => {
  it('every value draws at 64, 22 and on the sheet, deterministically and with no NaN', () => {
    for (const [fam, vals] of Object.entries(FAMILY_VALUES))
      for (const v of vals)
        for (const size of [64, 22]) {
          const s = tagSvg(fam, v, size);
          expect(s).not.toMatch(/NaN|undefined|Infinity/);
          if (fam !== 'colour' && fam !== 'lustre') expect(s).toBe(tagSvg(fam, v, size));
          const doc = new DOMParser().parseFromString(s.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '), 'image/svg+xml');
          expect(doc.getElementsByTagName('parsererror').length).toBe(0);
          expect(fact('cit', fam, v, 0, 0, 66, 55)).not.toMatch(/NaN/);
        }
  });
  it('black has a light grey edge; other colours keep the ink edge', () => {
    expect(tag('colour', 'black', CX, CY, S)[0]).toContain('stroke="#9A93A8"');
    expect(tag('colour', 'yellow', CX, CY, S)[0]).not.toContain('#9A93A8');
  });
  it('elements: up triangle, down triangle, square, rhombus on one umber field (no red)', () => {
    const shape = (v: string) => polys(tag('element', v, CX, CY, S)[0])[0];
    expect([shape('fire'), shape('water'), shape('earth'), shape('air')]).toEqual([3, 3, 4, 4]);
    for (const v of FAMILY_VALUES.element) {
      const m = tag('element', v, CX, CY, S)[0];
      expect(m).toContain('#5A4330');
      expect(m).not.toMatch(/#7A1F22|#962A2C/);
    }
    // fire points up, water points down
    const ys = (v: string) => /<polygon points="([^"]+)"/.exec(tag('element', v, CX, CY, S)[0])![1]!.trim().split(/\s+/).map((p) => Number(p.split(',')[1]));
    expect(ys('fire').filter((y) => y < CY).length).toBe(1);
    expect(ys('water').filter((y) => y < CY).length).toBe(2);
    // the air rhombus is golden and horizontal: width / height = φ
    const air = /<polygon points="([^"]+)"/.exec(tag('element', 'air', CX, CY, S)[0])![1]!.trim().split(/\s+/).map((p) => p.split(',').map(Number));
    const w = air[2]![0]! - air[0]![0]!;
    const h = air[3]![1]! - air[1]![1]!;
    expect(w / h).toBeCloseTo(1.618, 1);
  });
  it('fineness: only filled chevrons, one per grade, pointing up', () => {
    const count = { base: 1, middling: 2, fine: 3 } as Record<string, number>;
    for (const v of FAMILY_VALUES.fineness) {
      const m = tag('fineness', v, CX, CY, S)[0];
      expect((m.match(/#2F8CFF/g) ?? []).length).toBe(count[v]);
      expect(m).not.toContain('#C9BFAE');
      expect(m).toContain(`stroke-width="${(S * 0.09).toFixed(1).replace(/\.0$/, '')}"`); // the original weight
      // up: the middle point of each chevron is higher than its ends
      for (const d of [...m.matchAll(/M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)L[\d.]+ [\d.]+" fill="none" stroke="#2F8CFF"/g)]) expect(Number(d[4])).toBeLessThan(Number(d[2]));
    }
  });
  it('hardness: lighter plate, only filled bars', () => {
    const count = { nail: 1, file: 2, hard: 3 } as Record<string, number>;
    for (const v of FAMILY_VALUES.hardness) {
      const m = tag('hardness', v, CX, CY, S)[0];
      expect(m).toContain('#CDD3DC');
      expect(m).not.toContain('#B7BFCB');
      expect((m.match(/stroke="#1B1E25"/g) ?? []).length).toBe(count[v]);
    }
  });
  it('ruling: a cobalt dodecagon, never the old sun-disc', () => {
    for (const v of FAMILY_VALUES.ruling) {
      const m = tag('ruling', v, CX, CY, S)[0];
      expect(polys(m)[0]).toBe(12);
      expect(m).toContain('#1F4FB8');
      expect(m).not.toMatch(/#D9AE52|#B68A3A/);
    }
    expect(polys(tag('ruling', 'stars', CX, CY, S)[0])[1]).toBe(16); // eight points
    // small: the short points are longer (not a cross)
    const shortR = (size: number) => {
      const p = /<polygon[^>]*points="([^"]+)"[^>]*fill="#FFFFFF"/.exec(tag('ruling', 'stars', CX, CY, size)[0])![1]!.trim().split(/\s+/).map((q) => q.split(',').map(Number));
      return Math.hypot(p[2]![0]! - CX, p[2]![1]! - CY) / (size * 0.48);
    };
    expect(shortR(18)).toBeGreaterThan(shortR(40) + 0.1);
    expect(tag('ruling', 'sun', CX, CY, 40)[0]).toMatch(/Q/); // curly rays at full size
  });
  it('quality: heat lines over coals, a branched snowflake, several droplets', () => {
    const hot = tag('quality', 'hot', CX, CY, S)[0];
    expect((hot.match(/T/g) ?? []).length).toBe(3);
    expect(hot).toContain('#C0392B');
    const cold = tag('quality', 'cold', CX, CY, S)[0];
    expect((/d="([^"]+)" fill="none" stroke="#3F86D6"/.exec(cold)![1]!.match(/M/g) ?? []).length).toBe(6 * 5);
    expect((tag('quality', 'wet', CX, CY, 40)[0].match(/fill="#2E78E0"/g) ?? []).length).toBe(4);
    expect((tag('quality', 'wet', CX, CY, 18)[0].match(/fill="#2E78E0"/g) ?? []).length).toBe(2);
  });
});
