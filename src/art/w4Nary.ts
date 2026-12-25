/**
 * n-ary ∧ flask (after the Bundle unlock, 4.5/4.6): one round-bottomed flask holding
 * three or more facts side by side, instead of a flask inside a flask.
 *
 * Formally the formula stays binary and nested to the LEFT, ((A ∧ B) ∧ C) ∧ D, which is
 * how Bundle builds it and how it exports. Only the drawing flattens it: flattenAnd()
 * reads the left spine; a right-nested A ∧ (B ∧ C) is a different formula and stays nested.
 *
 * Geometry follows the binary 'and' case in vessels.ts (same wall band, glass, neck and
 * seal), so a 2-item flask from layoutAndN is identical in proportions to the binary one.
 * For 3+ items the bulb gets flatter and wider (rx grows with the content, ry does not), the
 * contents are spaced evenly and the ∧ seal stays on the neck.
 *
 * Integration (vessels.ts, by the developer): add  { t: 'andN'; items: Node[] }  to Node,
 * have nodeOf() emit it when the bundle is unlocked and flattenAnd(f).length >= 3, and in
 * layout():  case 'andN': return layoutAndN(n.items.map((c) => layout(c, st)), st);
 */
import { SEAL_REACH } from './nest';
import type { Formula } from '../core/formula';
import { type Box, type Style, layout, nodeOf } from './vessels';
import { f1 } from './svg';
import { waxSealMarkup } from './w4Retorts';

/** conjuncts along the left spine: ((A ∧ B) ∧ C) → [A, B, C]; anything else → [f] */
export function flattenAnd(f: Formula): Formula[] {
  const out: Formula[] = [];
  let cur: Formula = f;
  while (cur.kind === 'and') {
    out.unshift(cur.right);
    cur = cur.left;
  }
  out.unshift(cur);
  return out;
}

/** left-nested conjunction of 2+ formulas (the shape Bundle writes) */
export function andOfList(fs: readonly Formula[]): Formula {
  if (fs.length === 0) throw new Error('andOfList: empty');
  return fs.slice(1).reduce<Formula>((acc, g) => ({ kind: 'and', left: acc, right: g }), fs[0]!);
}

const glassPath = (d: string, st: Style, sw: number) =>
  `<path d="${d}" fill="${st.glass}" fill-opacity=".09" stroke="${st.glass}" stroke-opacity=".85" stroke-width="${f1(sw)}" stroke-linejoin="round"/>`;

const wallGlint = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, sw: number) => {
  const p0 = [cx + rx * Math.cos((a0 * Math.PI) / 180), cy - ry * Math.sin((a0 * Math.PI) / 180)];
  const p1 = [cx + rx * Math.cos((a1 * Math.PI) / 180), cy - ry * Math.sin((a1 * Math.PI) / 180)];
  return `<path d="M${f1(p0[0]!)} ${f1(p0[1]!)}A${f1(rx)} ${f1(ry)} 0 0 1 ${f1(p1[0]!)} ${f1(p1[1]!)}" fill="none" stroke="#FFFFFF" stroke-width="${f1(sw)}" stroke-linecap="round" opacity=".45"/>`;
};

/** an n-ary round flask around already laid-out item boxes (n >= 2) */
export function layoutAndN(items: readonly Box[], st: Style): Box {
  if (items.length < 2) throw new Error('layoutAndN needs at least two items');
  const u = st.unit;
  const pad = u * 0.28;
  const sw = Math.max(1.3, u * 0.05);
  const gap = u * (items.length > 2 ? 0.3 : 0.22);
  const cw = items.reduce((s, b) => s + b.w, 0) + gap * (items.length - 1);
  const ch = Math.max(...items.map((b) => b.h));
  const sealR = Math.min(u * 1.1, Math.max(u * 0.42, 0.16 * Math.min(cw, ch)));
  // binary: rx = cw/2 * 1.38 + pad. n-ary: a flatter, wider bulb, so the factor eases toward 1.18
  const k = items.length > 2 ? 1.18 : 1.38;
  let rx = (cw / 2) * k + pad;
  let ry = Math.max((ch / 2) * 1.6 + pad, ch / 2 + sealR + pad * 0.6);
  // the half-width that holds the corners of what stands in it, with room to spare
  let lift = 0.12;
  const need = (half: number): number => {
    let left = -cw / 2;
    let out = 0;
    items.forEach((b, i) => {
      const t = (i / (items.length - 1)) * 2 - 1;
      const low = ch / 2 - (items.length > 2 ? t * t * ch * lift : 0);
      for (const y of [low, low - b.h]) for (const x of [left, left + b.w]) out = Math.max(out, Math.abs(x) / Math.sqrt(Math.max(0.02, 1 - (y / (half - pad)) ** 2)) + pad);
      left += b.w + gap;
    });
    return out;
  };
  // (tall things at both ends, as 9.4's three bell jars: the smallest bulb that clears them; facts never come near it)
  if (ch > u * 1.3 && need(ry) > rx) {
    lift = 0; // no smile: the end jars' tops would meet the glass first
    const from = ry;
    let area = Infinity;
    for (let q = from; q <= from * 1.3; q += 2) {
      const p = Math.max(rx, need(q));
      if (p * q < area) (area = p * q), (ry = q);
    }
    rx = Math.max(rx, need(ry));
  }
  const nw = Math.min(rx * 0.22, u * 0.42);
  const neckH = u * 0.42;
  const w = 2 * rx + 2 * sw;
  const h = neckH + 2 * ry + sw;
  return {
    w,
    h,
    over: sealR * SEAL_REACH - neckH - ry * (1 - Math.sqrt(Math.max(0, 1 - (nw / rx) ** 2))),
    draw: (x, y) => {
      const cx = x + w / 2;
      const cy = y + neckH + ry;
      const ytop = y + sw;
      const yj = cy - ry * Math.sqrt(Math.max(0, 1 - (nw / rx) ** 2));
      const d =
        `M${f1(cx - nw * 1.4)} ${f1(ytop)}H${f1(cx + nw * 1.4)}V${f1(ytop + u * 0.1)}H${f1(cx + nw)}V${f1(yj)}` +
        `A${f1(rx)} ${f1(ry)} 0 1 1 ${f1(cx - nw)} ${f1(yj)}V${f1(ytop + u * 0.1)}H${f1(cx - nw * 1.4)}Z`;
      let out = glassPath(d, st, sw);
      // contents sit on a gentle smile so the outer items follow the curve of the bulb
      let xi = cx - cw / 2;
      const n = items.length;
      items.forEach((b, i) => {
        const t = n === 1 ? 0 : (i / (n - 1)) * 2 - 1; // -1 … 1
        const up = n > 2 ? t * t * ch * lift : 0;
        out += b.draw(xi, cy - ch / 2 + (ch - b.h) - up);
        xi += b.w + gap;
      });
      out += wallGlint(cx, cy, rx * 0.93, ry * 0.93, 162, 128, Math.max(1, u * 0.07));
      st.at?.('neck', cx, ytop, nw * 1.4);
      st.at?.('bulb', cx, cy, rx, ry);
      st.at?.('seal', cx, yj, sealR);
      if (!st.bare) out += waxSealMarkup('and', cx, yj, sealR);
      return out;
    },
  };
}

/** standalone svg for an n-ary flask of formulas (convenience for previews and tests) */
export function andNSvg(fs: readonly Formula[], st: Style, label = ''): { markup: string; w: number; h: number } {
  const b = layoutAndN(
    fs.map((f) => layout(nodeOf(f), st)),
    st,
  );
  const W = Math.ceil(b.w);
  const H = Math.ceil(b.h);
  const a = label ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"';
  return { markup: `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" ${a} style="display:block;overflow:visible">${b.draw(0, 0)}</svg>`, w: W, h: H };
}

// ---------------------------------------------------------------- order-free ∧ (after level 4.6)
/**
 * Every conjunct of an ∧ tree, in reading order, through ANY grouping:
 * (A ∧ B) ∧ C, A ∧ (B ∧ C) and ((A ∧ B) ∧ C) all give [A, B, C]. Only ∧ is opened;
 * an ∨, → or ¬ conjunct stays whole. After the order-free unlock the sheet draws every
 * ∧ tree as one flask of these (flattenAnd, the left spine only, is the pre-unlock rule).
 */
export function flattenAndAll(f: Formula): Formula[] {
  if (f.kind !== 'and') return [f];
  return [...flattenAndAll(f.left), ...flattenAndAll(f.right)];
}

/**
 * Reference for the engine: a key that is equal exactly when two formulas match under
 * order-free ∧ (same conjuncts as a multiset, any order, any grouping, at every depth).
 * ∨, →, ↔ keep their order; A ∧ A does not match A (nothing is merged or dropped).
 */
export function orderFreeKey(f: Formula): string {
  switch (f.kind) {
    case 'atom':
      return `${f.pred}(${f.args.join(',')})`;
    case 'sign':
      return `@${f.key}`;
    case 'bot':
      return '#';
    case 'not':
      return `~${orderFreeKey(f.arg)}`;
    case 'and':
      return `&[${flattenAndAll(f).map(orderFreeKey).sort().join(';')}]`;
    case 'all':
    case 'ex':
      // (developer, Opus 9: the engine's Formula gained ∀; the engine's own key is α-canonical, core/formula.ts)
      return `A${f.v}(${orderFreeKey(f.body)})`;
    default:
      return `${f.kind}(${orderFreeKey(f.left)},${orderFreeKey(f.right)})`;
  }
}

/** one piece of a flask drawn on its own, so a page can move it (markup drawn at 0,0; place it at x,y) */
export interface Placed {
  markup: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** a flask split into layers for animation: the outer glass, inner flasks' glass, and each conjunct */
export interface FlaskParts {
  w: number;
  h: number;
  /** the outer flask's glass, glint and ∧ seal, without contents */
  shell: string;
  /** inner ∧ flasks (nested mode only), outermost first, each without contents */
  inner: Placed[];
  /** each conjunct, in reading order, with an id: orderFreeKey plus '#n' for repeats */
  items: (Placed & { id: string })[];
}

/** a Box that draws nothing in place and records where it would have drawn */
function tracked(b: Box, rec: (x: number, y: number) => void): Box {
  return { w: b.w, h: b.h, draw: (x, y) => (rec(x, y), '') };
}

/**
 * Splits an ∧ formula's flask into movable layers (the order-free tutorial uses this).
 * mode 'flat': one n-ary flask of flattenAndAll(f) (the drawing after the unlock).
 * mode 'nested': flasks inside flasks, as the binary drawing before the unlock (each
 * level a 2-item layoutAndN, which has the binary proportions).
 * Composing the layers (shell, inner shells at their x/y, items at their x/y) gives the
 * same picture as the one-piece drawing.
 */
export function andParts(f: Formula, st: Style, mode: 'flat' | 'nested'): FlaskParts {
  const items: (Placed & { id: string })[] = [];
  const inner: Placed[] = [];
  const seen = new Map<string, number>();
  const leaf = (g: Formula): Box => {
    const b = layout(nodeOf(g), st);
    const k = orderFreeKey(g);
    const n = (seen.get(k) ?? 0) + 1;
    seen.set(k, n);
    const slot: Placed & { id: string } = { id: n > 1 ? `${k}#${n}` : k, markup: b.draw(0, 0), x: 0, y: 0, w: b.w, h: b.h };
    items.push(slot);
    return tracked(b, (x, y) => ((slot.x = x), (slot.y = y)));
  };
  let shell = '';
  let w = 0;
  let h = 0;
  if (mode === 'flat') {
    const b = layoutAndN(flattenAndAll(f).map(leaf), st);
    shell = b.draw(0, 0);
    w = b.w;
    h = b.h;
  } else {
    if (f.kind !== 'and') throw new Error('andParts: not a conjunction');
    // inner flasks draw their own glass into a layer; the leaves are tracked separately
    const build = (g: Formula, top: boolean): Box => {
      if (g.kind !== 'and') return leaf(g);
      const b = layoutAndN([build(g.left, false), build(g.right, false)], st);
      if (top) return b;
      const layer: Placed = { markup: '', x: 0, y: 0, w: b.w, h: b.h };
      inner.push(layer);
      return {
        w: b.w,
        h: b.h,
        draw: (x, y) => {
          layer.markup = b.draw(0, 0); // the glass at its own origin
          b.draw(x, y); // again in place, so the leaves (and deeper flasks) record page positions
          layer.x = x;
          layer.y = y;
          return '';
        },
      };
    };
    const b = build(f, true);
    shell = b.draw(0, 0);
    w = b.w;
    h = b.h;
  }
  return { w, h, shell, inner, items };
}

/** composes FlaskParts back into one svg; each layer is a <g> with a class and data-id so CSS can move it */
export function partsSvg(p: FlaskParts, label = ''): string {
  const W = Math.ceil(p.w);
  const H = Math.ceil(p.h);
  const a = label ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"';
  const g = (cls: string, q: Placed, extra = '') =>
    `<g class="${cls}" transform="translate(${f1(q.x)} ${f1(q.y)})"${extra}>${q.markup}</g>`;
  return (
    `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" ${a} style="display:block;overflow:visible">` +
    `<g class="w4f-shell">${p.shell}</g>` +
    p.inner.map((q, i) => g('w4f-inner', q, ` data-depth="${i + 1}"`)).join('') +
    p.items.map((q) => g('w4f-item', q, ` data-id="${q.id}"`)).join('') +
    `</svg>`
  );
}
