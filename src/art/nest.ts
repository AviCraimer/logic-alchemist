/**
 * Tight nesting (lead, 21 Dec: jars may nest tightly, as long as nothing overlaps; docs/design-rules.md).
 *
 * A proof picture never shrinks, so a vessel should take no more room than its contents need. Every vessel knows its real
 * outline; a quantifier jar, and whatever holds one, fits that outline instead of the empty corners of a box:
 *  - silhouette(): a drawing's left and right edges, band by band, from points along its lines;
 *  - fitEllipse(): the smallest bulb around outlines (its contents may sit off its centre);
 *  - rise(): how far contents may rise into the empty top of a jar or a bell jar.
 * Statements without a jar never come here, so their drawings are unchanged (`Nested.jar`).
 * scripts/overlap.py (design/opus11) checks every drawing: nothing touches anything.
 */
import type { Pt } from './svg';

/** the drawing's left and right edges at height y: x from the box's centre line (l ≤ r), y from its top */
export type Edge = readonly [l: number, r: number, y: number];
export interface Nested {
  w: number;
  h: number;
  /** the real outline, top to bottom; absent: the drawing fills its box (a fact) */
  outline?: readonly Edge[];
  /** a quantifier jar stands in it: what holds it fits outlines */
  jar?: boolean;
  /** how far its wax seal rises above the box (a big seal over a short neck, or on a beak) */
  over?: number;
}
/** a wax seal's own reach from its centre, edge included (× its radius) */
export const SEAL_REACH = 1.08;
/** the room a picture on its own needs above its box, so that its row does not cut its seal off */
export const headroom = (b: Nested): number => Math.ceil(Math.max(0, b.over ?? 0));

/** the room kept between a vessel's glass and what stands in it, and between a wax seal and what stands by it (× unit) */
export const NEST_GAP = 0.2;

export const ellipsePts = (cx: number, cy: number, rx: number, ry: number, n = 96): Pt[] =>
  Array.from({ length: n }, (_, i) => [cx + rx * Math.cos((i / n) * 2 * Math.PI), cy + ry * Math.sin((i / n) * 2 * Math.PI)] as Pt);
export const linePts = (p: Pt, q: Pt, n = 48): Pt[] => Array.from({ length: n + 1 }, (_, i) => [p[0] + ((q[0] - p[0]) * i) / n, p[1] + ((q[1] - p[1]) * i) / n] as Pt);
export const rectPts = (x0: number, y0: number, x1: number, y1: number): Pt[] => [...linePts([x0, y0], [x0, y1]), ...linePts([x1, y0], [x1, y1])];
export const curvePts = (a: Pt, b: Pt, c: Pt, d: Pt, n = 48): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const s = 1 - t;
    const k = (j: 0 | 1) => s * s * s * a[j] + 3 * s * s * t * b[j] + 3 * s * t * t * c[j] + t * t * t * d[j];
    return [k(0), k(1)] as Pt;
  });

/** the outline of a w × h drawing from points along its lines (box coordinates): each band takes in its neighbours' points */
export function silhouette(pts: readonly Pt[], w: number, h: number, bands = 40): Edge[] {
  const L = new Array<number>(bands + 1).fill(Infinity);
  const R = new Array<number>(bands + 1).fill(-Infinity);
  for (const [x, y] of pts) {
    const at = (y / h) * bands;
    for (const i of [Math.floor(at), Math.ceil(at)]) {
      if (i < 0 || i > bands) continue;
      L[i] = Math.min(L[i]!, x - w / 2);
      R[i] = Math.max(R[i]!, x - w / 2);
    }
  }
  const out: Edge[] = [];
  for (let i = 0; i <= bands; i++) if (L[i]! <= R[i]!) out.push([L[i]!, R[i]!, (i / bands) * h]);
  return out;
}

export const edgesOf = (b: Nested): readonly Edge[] => b.outline ?? [[-b.w / 2, b.w / 2, 0], [-b.w / 2, b.w / 2, b.h]];
/** the outline's points with the box centred on (cx, cy) */
export const edgePts = (b: Nested, cx = 0, cy = 0): Pt[] => edgesOf(b).flatMap(([l, r, y]) => [[cx + l, cy + y - b.h / 2], [cx + r, cy + y - b.h / 2]] as Pt[]);

export interface Ell {
  rx: number;
  ry: number;
  /** where the contents' centre sits from the bulb's */
  dx?: number;
  dy?: number;
}
/** the half-width an ellipse of half-height ry needs to hold the points moved by (dx, dy) */
const needRx = (ps: readonly Pt[], dx: number, dy: number, ry: number): number => {
  let rx = 0;
  for (const [x, y] of ps) {
    const k = 1 - ((y + dy) / ry) ** 2;
    if (k <= 0) return Infinity;
    rx = Math.max(rx, Math.abs(x + dx) / Math.sqrt(k));
  }
  return rx;
};
/** the smallest ellipse around the points, `pad` clear of them, its contents free to sit off its centre */
export function fitEllipse(ps: readonly Pt[], pad: number): Required<Ell> {
  const xs = ps.map((p) => p[0]);
  const ys = ps.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const best = { rx: 0, ry: 0, dx: -(x0 + x1) / 2, dy: -(y0 + y1) / 2 };
  let area = Infinity;
  const tryAt = (dx: number, dy: number) => {
    const half = Math.max(Math.abs(y0 + dy), Math.abs(y1 + dy));
    for (let k = 1.03; k <= 1.7; k += 0.045) {
      const rx = needRx(ps, dx, dy, half * k);
      if (rx * half * k < area - 0.01) {
        area = rx * half * k;
        Object.assign(best, { rx, ry: half * k, dx, dy });
      }
    }
  };
  let sx = (x1 - x0) * 0.08;
  let sy = (y1 - y0) * 0.08;
  tryAt(best.dx, best.dy);
  // a pattern search: the area falls smoothly toward one best place
  for (let n = 0; n < 60 && Math.max(sx, sy) > 0.4; n++) {
    const before = area;
    const { dx, dy } = best;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]] as const) tryAt(dx + a * sx, dy + b * sy);
    if (area >= before) (sx /= 2), (sy /= 2);
  }
  return { rx: best.rx + pad, ry: best.ry + pad, dx: best.dx, dy: best.dy };
}
/** the bulb made taller at its top until its contents stand `clear` of a round seal of radius r on its crown */
export function clearSeal(ps: readonly Pt[], e: Required<Ell>, pad: number, r: number, clear: number): Required<Ell> {
  const E = { ...e };
  const near = () => ps.some(([x, y]) => Math.hypot(x + E.dx, y + E.dy + E.ry * 0.985) < r + clear);
  for (let i = 0; i < 400 && near(); i++) {
    E.ry += 1;
    E.dy += 1;
    E.rx = needRx(ps, E.dx, E.dy, E.ry - pad) + pad;
  }
  return E;
}

/**
 * How far contents may rise: the most, up to `max`, for which `clear` holds at every edge (y still measured from the
 * contents' top, before they rise). It stops at the first height that would touch.
 */
export function rise(edges: readonly Edge[], max: number, clear: (l: number, r: number, y: number) => boolean): number {
  let t = 0;
  while (t + 1 <= max && edges.every(([l, r, y]) => clear(l, r, y - t - 1))) t += 1;
  return t;
}
/** is a run from l to r at height y clear of a circle? */
export const offCircle = (l: number, r: number, y: number, cx: number, cy: number, rad: number): boolean => Math.hypot(Math.max(0, l - cx, cx - r), y - cy) >= rad;
