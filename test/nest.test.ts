/**
 * Tight nesting (docs/design-rules.md, src/art/nest.ts). What touches what is measured in a real browser by
 * tools/check-overlap.py; this checks the geometry behind it, and that only what holds a jar (or 9.4's three bell jars) moved.
 */
import { describe, expect, it } from 'vitest';
import type { Formula } from '../src/core/formula';
import { type Nested, edgePts, edgesOf, fitEllipse, offCircle, rise, silhouette, rectPts } from '../src/art/nest';
import { SHEET, layout, nodeOf } from '../src/art/vessels';
import { ALL_LEVELS } from '../src/levels';

const hasJar = (f: Formula): boolean => /"kind":"(all|ex)"/.test(JSON.stringify(f));
const statements = ALL_LEVELS.flatMap((L) => [...L.solution.map((l) => l.formula), ...(L.workbook ? [] : [L.goal]), ...L.givens, ...L.book].map((f) => ({ id: L.id, f, b: layout(nodeOf(f, L.orderFree), SHEET) })));
const level = (id: string) => ALL_LEVELS.find((l) => l.id === id)!;
const size = (id: string, f: Formula) => {
  const b = layout(nodeOf(f, level(id).orderFree), SHEET);
  return [Math.ceil(b.w), Math.ceil(b.h)];
};

describe('nest.ts', () => {
  it('silhouette follows the drawing, band by band', () => {
    const e = silhouette([...rectPts(40, 0, 60, 50), ...rectPts(0, 50, 100, 100)], 100, 100);
    expect(e[0]!.slice(0, 2)).toEqual([-10, 10]);
    expect(e[e.length - 1]!.slice(0, 2)).toEqual([-50, 50]);
  });
  it('fitEllipse holds every point, `pad` clear', () => {
    const b: Nested = { w: 80, h: 60 };
    const ps = edgePts(b);
    const e = fitEllipse(ps, 5);
    for (const [x, y] of ps) expect(((x + e.dx) / (e.rx - 5)) ** 2 + ((y + e.dy) / (e.ry - 5)) ** 2).toBeLessThanOrEqual(1.0001);
  });
  it('rise stops at the first height that would touch', () => {
    const e = edgesOf({ w: 20, h: 20 });
    expect(rise(e, 50, (_l, _r, y) => y >= -7)).toBe(7);
    expect(rise(e, 4, () => true)).toBe(4);
    expect(offCircle(-5, 5, 0, 20, 0, 14)).toBe(true);
    expect(offCircle(-5, 5, 0, 20, 0, 16)).toBe(false);
  });
});

describe('jars nest tightly', () => {
  it('every vessel around a jar knows its outline, and it lies inside its box', () => {
    const jars = statements.filter((s) => hasJar(s.f));
    expect(jars.length).toBeGreaterThan(50);
    for (const { id, b } of jars) {
      expect(b.jar, id).toBe(true);
      for (const [l, r, y] of edgesOf(b)) {
        expect(l, id).toBeLessThanOrEqual(r);
        expect(y, id).toBeGreaterThanOrEqual(0);
        expect(y, id).toBeLessThanOrEqual(b.h + 0.01);
      }
    }
  });
  it('the sizes the lead approved (design/opus11, board 2)', () => {
    expect(size('10.2', level('10.2').solution[0]!.formula)).toEqual([223, 298]);
    expect(size('9.9', level('9.9').goal)).toEqual([284, 323]);
    expect(size('10.8', level('10.8').solution[0]!.formula)).toEqual([607, 379]);
  });
  it('a statement without a jar never takes the jar path', () => {
    for (const { id, f, b } of statements) if (!hasJar(f)) expect(b.jar ?? false, id).toBe(false);
  });
});
