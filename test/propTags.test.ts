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
  it('element: the top of every shape, where the hexagon’s top vertex was (air: the middle of its hexagon’s top edge)', () => {
    for (const v of ['fire', 'water', 'earth']) near(tag('element', v, CX, CY, S)[1], [CX, CY - S * 0.5]);
    near(tag('element', 'air', CX, CY, S)[1], [CX, CY - S * 0.5 * 0.866]);
  });
  it('air: the eye is on the hexagon’s top edge, so the cord ties onto the tag’s edge', () => {
    const [m, eye] = tag('element', 'air', CX, CY, S);
    const pts = /<polygon points="([^"]+)"/.exec(m)![1]!.trim().split(/\s+/).map((p) => p.split(',').map(Number));
    const topY = Math.min(...pts.map((q) => q[1]!));
    expect(eye[1]).toBeCloseTo(topY, 1);
    expect(pts.filter((q) => Math.abs(q[1]! - topY) < 0.06).length).toBe(2); // flat top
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

// WCAG relative luminance contrast
const lum = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
};
const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };

describe('property tags: fineness on royal purple, quality on a light field', () => {
  it('fields: purple shield; a light quality field a shade darker than the old parchment', () => {
    for (const v of FAMILY_VALUES.fineness) {
      const m = tag('fineness', v, CX, CY, S)[0];
      expect(m).toContain('fill="#55298F"');
      expect(m).not.toContain('#F3E9D4');
    }
    for (const v of FAMILY_VALUES.quality) {
      const m = tag('quality', v, CX, CY, S)[0];
      expect(m).toContain('fill="#E6D8BC"');
      expect(lum('#E6D8BC')).toBeLessThan(lum('#F3E9D4'));
      expect(lum('#E6D8BC')).toBeGreaterThan(0.6); // still a light field
    }
  });
  it('pictures contrast with their field (chevrons ≥ 4.5:1, quality pictures ≥ 3:1); cold and wet differ in hue', () => {
    expect(contrast('#EADFFF', '#55298F')).toBeGreaterThanOrEqual(4.5);
    for (const c of ['#D8432B', '#C0392B', '#8E2B22', '#2340C8', '#8A5424']) expect(contrast(c, '#E6D8BC')).toBeGreaterThanOrEqual(3);
    // the ice snowflake (#00F0FF) is too light for the field on its own: its navy outline carries the contrast
    expect(contrast('#0B2A4A', '#E6D8BC')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#00F0FF', '#0B2A4A')).toBeGreaterThanOrEqual(4.5);
    for (const size of [18, 40, 60]) {
      const cold = tag('quality', 'cold', CX, CY, size)[0];
      const outline = /stroke="#0B2A4A" stroke-width="([\d.]+)"/.exec(cold)!;
      const fill = /stroke="#00F0FF" stroke-width="([\d.]+)"/.exec(cold)!;
      expect(cold.indexOf('#0B2A4A')).toBeLessThan(cold.indexOf('#00F0FF')); // outline under the fill
      expect(Number(outline[1]) - Number(fill[1])).toBeGreaterThanOrEqual(1.4); // ≥ ~0.7 px each side
    }
    const hue = (hex: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return Math.atan2(Math.sqrt(3) * (g! - b!), 2 * r! - g! - b!) * 180 / Math.PI; };
    expect(Math.abs(hue('#00F0FF') - hue('#2340C8'))).toBeGreaterThan(20);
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
  it('elements: up triangle, down triangle, square, flat-top hexagon on one umber field (no red)', () => {
    const shape = (v: string) => polys(tag('element', v, CX, CY, S)[0])[0];
    expect([shape('fire'), shape('water'), shape('earth'), shape('air')]).toEqual([3, 3, 4, 6]);
    for (const v of FAMILY_VALUES.element) {
      const m = tag('element', v, CX, CY, S)[0];
      expect(m).toContain('#5A4330');
      expect(m).not.toMatch(/#7A1F22|#962A2C/);
    }
    // fire points up, water points down
    const ys = (v: string) => /<polygon points="([^"]+)"/.exec(tag('element', v, CX, CY, S)[0])![1]!.trim().split(/\s+/).map((p) => Number(p.split(',')[1]));
    expect(ys('fire').filter((y) => y < CY).length).toBe(1);
    expect(ys('water').filter((y) => y < CY).length).toBe(2);
    // the air hexagon is wide (flat top), not the old pointy-top hexagon
    const air = /<polygon points="([^"]+)"/.exec(tag('element', 'air', CX, CY, S)[0])![1]!.trim().split(/\s+/).map((p) => p.split(',').map(Number));
    const w = Math.max(...air.map((q) => q[0]!)) - Math.min(...air.map((q) => q[0]!));
    const h = Math.max(...air.map((q) => q[1]!)) - Math.min(...air.map((q) => q[1]!));
    expect(w / h).toBeCloseTo(2 / Math.sqrt(3), 2);
  });
  it('fineness: only filled chevrons, one per grade, pointing up', () => {
    const count = { base: 1, middling: 2, fine: 3 } as Record<string, number>;
    for (const v of FAMILY_VALUES.fineness) {
      const m = tag('fineness', v, CX, CY, S)[0];
      expect((m.match(/#EADFFF/g) ?? []).length).toBe(count[v]);
      expect(m).not.toContain('#C9BFAE');
      expect(m).toContain(`stroke-width="${(S * 0.09).toFixed(1).replace(/\.0$/, '')}"`); // the original weight
      // up: the middle point of each chevron is higher than its ends
      for (const d of [...m.matchAll(/M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)L[\d.]+ [\d.]+" fill="none" stroke="#EADFFF"/g)]) expect(Number(d[4])).toBeLessThan(Number(d[2]));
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
    // bold below s = 48: six spokes with one V each (open gaps); larger: an inner pair of branches too
    const arms = (size: number) => (/d="([^"]+)" fill="none" stroke="#00F0FF"/.exec(tag('quality', 'cold', CX, CY, size)[0])![1]!.match(/M/g) ?? []).length;
    expect(arms(22)).toBe(6 * 3);
    expect(arms(40)).toBe(6 * 3);
    expect(arms(60)).toBe(6 * 5);
    expect(Number(/stroke="#00F0FF" stroke-width="([\d.]+)"/.exec(tag('quality', 'cold', CX, CY, 40)[0])![1])).toBeGreaterThanOrEqual(1.6); // bold spokes
    expect((tag('quality', 'wet', CX, CY, 40)[0].match(/fill="#2340C8"/g) ?? []).length).toBe(4);
    expect((tag('quality', 'wet', CX, CY, 18)[0].match(/fill="#2340C8"/g) ?? []).length).toBe(2);
  });
});
