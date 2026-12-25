/**
 * Glassware for formulas, laid out BOTTOM-UP: every leaf (fact, sign, shape)
 * has a fixed size, and every vessel is sized around its contents plus a
 * padding band (the "glass wall") where seals and highlights live, so they
 * never overlap the contents. Nothing is squeezed: deeper nesting makes a
 * bigger vessel, never a smaller fact. Drawing paths and styling follow the
 * design generators (geo.py, recipes.py); the layout logic is new.
 *
 *   ∧ round flask · ∨ dumbbell · → alembic · ↔ twin alembic · ¬ smoked bell jar
 */
import { type Formula, LID_MAX, WHITE_PRED, conjunctsOf, hiddenNo, isHidden, isVar, isWhiteStone } from '../core/formula';
import { type Slot, bottleFact, bottleRelation, pearlStoneMarkup } from './qTincture';
import { halo, hit, quantJar, varShape, whiteShape } from './qJar';
import { type Edge, type Ell, NEST_GAP, type Nested, SEAL_REACH, clearSeal, edgePts, ellipsePts, fitEllipse, linePts, headroom, offCircle, rectPts, rise, silhouette } from './nest';
import { blankPouchMarkup, pouchHalo } from './qHidden';
import { layoutAndN } from './w4Nary';
import { SIGNS, factParts } from '../core/world';
import type { Meta } from '../core/recipes';
import { alch, fact, relation } from './materials';
import { caputMortuumMarkup } from './caputMortuum';
import { honestyLeaf, honestyParts } from './w7Honesty';
import { type Pt, THEME, blob, circle, f1, glyphPath, pts } from './svg';

// ---------------------------------------------------------------- drawable tree
export type Node =
  /** binds (Opus 9): a bottle's binder id for each variable in reach, for the hover halo */
  | { t: 'formula'; f: Formula; binds?: Readonly<Record<string, string>>; /** Opus 11: the variables in reach that an ∃ jar binds (their bottles hold the red tincture) */ reds?: ReadonlySet<string> }
  /** Opus 9: a quantifier jar around its scope; bid: its binder id (developer, promoted from design/quantifiers qvessels.ts) */
  | { t: 'quant'; q: 'all' | 'ex'; v: string; a: Node; bid: string; /** Opus 10 (orderless binding): a shared lid's bottles and their binder ids, outermost first */ vs?: string[]; bids?: string[] }
  | { t: 'shape'; m: Meta }
  | { t: 'choose' }
  /** Opus 11, Fixation's MAKE: any statement, now about a pouch (no numeral: the ∃ step decides it) */
  | { t: 'pouched'; m: Meta }
  | { t: 'mark'; child: Node; m: Meta; ring: string }
  | { t: 'and' | 'or' | 'imp' | 'iff'; a: Node; b: Node }
  /** one round flask of 3+ facts (order-free levels, from 4.7) */
  | { t: 'andN'; items: Node[] }
  | { t: 'not'; a: Node }
  /** recipe animations (rAnim.takeApart): a box laid out elsewhere, standing in a vessel as one of its contents */
  | { t: 'box'; box: Box; /** what it draws (a vessel sizes some contents by what they are) */ of: Node };

export interface Style {
  /** glass outline colour (light on the dark sheet, ink on parchment cards) */
  glass: string;
  /** fact height in px: the innermost size, never reduced by nesting */
  unit: number;
  /** signs the player has deciphered render as their fact */
  deciphered: ReadonlySet<string>;
  /** Opus 11, Volatilisation's place picker: mark every stone's place with an invisible `.qplace` box, in reading order */
  places?: boolean;
  /** recipe animations (rAnim.takeApart): the vessel says where its working parts are as it draws (seal, neck, flame, beak…) */
  at?: (name: string, ...v: number[]) => void;
  /** recipe animations: the vessel is drawn without its wax seal (the seal is stamped on afterwards) */
  bare?: boolean;
}

export const SHEET: Style = { glass: THEME.GLASS, unit: 34, deciphered: new Set() };
export const CARD: Style = { glass: THEME.INK_GLASS, unit: 30, deciphered: new Set() };

const NO_REDS: ReadonlySet<string> = new Set();
const withRed = (reds: ReadonlySet<string>, q: 'all' | 'ex', vs: readonly string[]): ReadonlySet<string> => {
  // a jar rebinding a shape decides its colour: ∃x inside ∀x makes x red there, and the other way round
  const s = new Set(reds);
  for (const v of vs) if (q === 'ex') s.add(v); else s.delete(v);
  return s;
};

/**
 * formula → node (connectives become vessels). `flat` (order-free levels, from 4.7): every ∧ tree of
 * three or more facts, in any grouping, is one n-ary flask; two facts stay the binary flask.
 */
export function nodeOf(f: Formula, flat: boolean | 'bind' | 'bind2' = false, scope: Readonly<Record<string, string>> = {}, path = '', reds: ReadonlySet<string> = NO_REDS): Node {
  switch (f.kind) {
    case 'not':
      return { t: 'not', a: nodeOf(f.arg, flat, scope, path + 'n', reds) };
    case 'and': {
      const xs = flat ? conjunctsOf(f) : [];
      if (xs.length >= 3) return { t: 'andN', items: xs.map((x, i) => nodeOf(x, flat, scope, `${path}${i}`, reds)) };
      return { t: 'and', a: nodeOf(f.left, flat, scope, path + 'l', reds), b: nodeOf(f.right, flat, scope, path + 'r', reds) };
    }
    case 'or':
    case 'imp':
    case 'iff':
      return { t: f.kind, a: nodeOf(f.left, flat, scope, path + 'l', reds), b: nodeOf(f.right, flat, scope, path + 'r', reds) };
    case 'all':
    case 'ex': {
      const q = f.kind;
      // Opus 9: the jar's binder id comes from its place in the formula, so two jars binding the same bottle shape
      // light separately (QUANTIFIERS-DESIGN §3b: by binder identity, never by shape)
      const bid = `q${path}`;
      if ((flat === 'bind2' || (flat === 'bind' && q === 'all')) && f.body.kind === q) {
        // Opus 10 (after 10.2): jars directly inside one another share ONE lid, up to three bottles (LIDS-DESIGN);
        // each bottle keeps its own binder id, so it lights alone
        const vs: string[] = [];
        const bids: string[] = [];
        let g: Formula = f;
        let p = path;
        const sc: Record<string, string> = { ...scope };
        while (g.kind === q && vs.length < LID_MAX) {
          vs.push(g.v);
          bids.push(`q${p}`);
          sc[g.v] = `q${p}`;
          p += 'b';
          g = g.body;
        }
        return { t: 'quant', q, v: vs[0]!, bid, vs, bids, a: nodeOf(g, flat, sc, p, withRed(reds, q, vs)) };
      }
      return { t: 'quant', q, v: f.v, bid, a: nodeOf(f.body, flat, { ...scope, [f.v]: bid }, path + 'b', withRed(reds, q, [f.v])) };
    }
    default:
      return Object.keys(scope).length ? { t: 'formula', f, binds: scope, ...(reds.size ? { reds } : {}) } : { t: 'formula', f };
  }
}

export interface Box extends Nested {
  draw: (x: number, y: number) => string;
}
/** a box that works its outline out only when something fits it */
const outlined = (b: Omit<Box, 'outline'>, pts: () => Pt[]): Box => {
  let known: readonly Edge[] | undefined;
  return Object.defineProperty({ ...b }, 'outline', { enumerable: false, get: () => (known ??= silhouette(pts(), b.w, b.h)) }) as Box;
};

// ---------------------------------------------------------------- leaves
const SHAPE_PTS = (kind: Meta, cx: number, cy: number, s: number): Pt[] => {
  if (kind === 'tri') {
    const h = s * 0.866;
    return [[cx, cy - h * 0.62], [cx + s / 2, cy + h * 0.38], [cx - s / 2, cy + h * 0.38]];
  }
  if (kind === 'sq') {
    const a = s * 0.4;
    return [[cx - a, cy - a], [cx + a, cy - a], [cx + a, cy + a], [cx - a, cy + a]];
  }
  if (kind === 'pent') {
    const r = s * 0.5;
    return Array.from({ length: 5 }, (_, k) => [
      cx + r * Math.cos(-Math.PI / 2 + (k * 2 * Math.PI) / 5),
      cy + r * Math.sin(-Math.PI / 2 + (k * 2 * Math.PI) / 5) + s * 0.04,
    ]);
  }
  const hh = s * 0.52;
  const ww = hh / ((1 + Math.sqrt(5)) / 2);
  return [[cx, cy - hh], [cx + ww, cy], [cx, cy + hh], [cx - ww, cy]];
};

/** a flat ink-stamp shape: stands for any statement */
export function shapeMarkup(kind: Meta, x: number, y: number, w: number, h: number, ink: string = THEME.INKC): string {
  const s = Math.min(w, h) * 0.86;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const p = SHAPE_PTS(kind, cx, cy, s);
  const inner = p.map(([px, py]) => [cx + (px - cx) * 0.72, cy + (py - cy) * 0.72] as const);
  return (
    `<polygon points="${pts(p)}" fill="${ink}" stroke="${ink}" stroke-width="${f1(Math.max(0.8, s * 0.03))}" stroke-linejoin="round"/>` +
    `<polygon points="${pts(inner)}" fill="none" stroke="${THEME.PARCH}" stroke-width="${f1(Math.max(0.7, s * 0.03))}" stroke-linejoin="round" opacity=".55"/>`
  );
}

function leaf(n: Node, st: Style): Box {
  const u = st.unit;
  if (n.t === 'shape') return { w: u, h: u, draw: (x, y) => shapeMarkup(n.m, x, y, u, u) };
  if (n.t === 'pouched')
    return { w: u * 1.55, h: u * 1.1, draw: (x, y) => shapeMarkup(n.m, x, y, u, u) + blankPouchMarkup(x + u * 0.75, y + u * 0.3, u * 0.8, st.glass !== THEME.GLASS) };
  if (n.t === 'choose')
    return {
      w: u,
      h: u * 1.15,
      draw: (x, y) => {
        const p = SHAPE_PTS('rho', x + u / 2, y + u * 0.48, u * 0.82);
        return (
          `<polygon points="${pts(p)}" fill="#F2C46D" fill-opacity=".12" stroke="#B8861F" stroke-width="${f1(Math.max(1.4, u * 0.05))}" stroke-dasharray="${f1(u * 0.08)} ${f1(u * 0.06)}" stroke-linejoin="round"/>` +
          `<text x="${f1(x + u / 2)}" y="${f1(y + u * 1.12)}" text-anchor="middle" font-family="Kalam, cursive" font-size="${f1(Math.max(9, u * 0.3))}" fill="#8A2E22">choose</text>`
        );
      },
    };
  if (n.t !== 'formula') throw new Error('not a leaf');
  const f = n.f;
  // ⊥, the Caput Mortuum: the designer's skull flask, variant E (src/art/caputMortuum.ts)
  if (f.kind === 'bot') return { w: u, h: u, draw: (x, y) => caputMortuumMarkup(x, y, u, u, 'e') };
  if (f.kind === 'sign') {
    const s = SIGNS[f.key]!;
    if (st.deciphered.has(f.key)) {
      const [mat, value] = s.means.split('.') as [string, string];
      const fam = value === 'sun' || value === 'moon' || value === 'stars' ? 'ruling' : value === 'water' || value === 'fire' ? 'element' : 'principle';
      return { w: u * 1.2, h: u, draw: (x, y) => fact(mat, fam, value, x, y, u * 1.2, u) };
    }
    return { w: u * 1.05, h: u * 1.05, draw: (x, y) => alch(s.alch, s.numeral, x, y, u * 1.05, u * 1.05) };
  }
  if (st.places && f.kind === 'atom' && f.args.some((t) => !isVar(t))) return placed(f, leaf(n, { ...st, places: false }), u);
  // Opus 9: a fact about a bottle (a bound variable) or a White Stone takes the stone's place in the fact
  if (f.kind === 'atom' && f.args.some((t) => isVar(t) || isWhiteStone(t) || isHidden(t))) return qLeaf(f, n.binds ?? {}, st, n.reds ?? NO_REDS);
  if (f.kind === 'atom' && f.pred === 'scratches')
    return { w: u * 2, h: u, draw: (x, y) => relation(f.args[0]!, f.args[1]!, x, y, u * 2, u) };
  // Opus 7: "the Lion speaks truly", the mask's roundel with a gold speech tag (the designer's honesty fact)
  const hp = honestyParts(f);
  if (hp) return honestyLeaf(hp.mask, u);
  const p = factParts(f);
  if (!p) return { w: u, h: u, draw: () => '' };
  return { w: u * 1.2, h: u, draw: (x, y) => fact(p.material, p.family, p.value, x, y, u * 1.2, u) };
}

/** a fact with a `.qplace` box over each stone, White Stone or pouch it names */
function placed(f: Extract<Formula, { kind: 'atom' }>, b: Box, u: number): Box {
  const rel = f.pred === 'scratches';
  const terms = rel ? f.args : f.args.slice(0, 1);
  const g = u * (rel ? 0.84 : 0.82);
  return {
    ...b,
    draw: (x, y) =>
      b.draw(x, y) +
      terms.map((t, i) => (isVar(t) ? '' : `<rect class="qplace" x="${f1(rel ? (i ? x + b.w - g : x) : x + b.w * 0.02)}" y="${f1(y + b.h - g)}" width="${f1(g)}" height="${f1(g)}" fill="none"/>`)).join(''),
  };
}

/**
 * Opus 9: a fact whose subject is a bottle (bound variable: white tincture) or a White Stone (a pearly gem cut like the
 * bottle it will become), with the halo that lights it and the target that finds its binder. The Alkahest seal's
 * first line (white(wsN)) is the White Stone alone.
 */
function qLeaf(f: Extract<Formula, { kind: 'atom' }>, binds: Readonly<Record<string, string>>, st: Style, reds: ReadonlySet<string> = NO_REDS): Box {
  const u = st.unit;
  const card = st.glass !== THEME.GLASS;
  const o = { glass: card ? st.glass : undefined };
  const slot = (t: string): Slot => (isVar(t) ? { bottle: varShape(t), kind: reds.has(t) ? 'ex' : 'all' } : isHidden(t) ? { hidden: hiddenNo(t), card } : isWhiteStone(t) ? { pearl: whiteShape(t) } : { stone: t });
  const bindOf = (t: string) => (isVar(t) ? binds[t] ?? '' : isWhiteStone(t) ? `ws:${t}` : isHidden(t) ? `hs:${t}` : '');
  const kindOf = (t: string) => (isVar(t) ? (reds.has(t) ? 'ex' : 'all') : isHidden(t) ? 'rose' : 'white');
  const mark = (t: string, x: number, y: number, s: number) => {
    const b = bindOf(t);
    return b ? { under: isHidden(t) ? (card ? '' : pouchHalo(x, y, s, b)) : halo(kindOf(t), x, y, s, card, b), over: hit(x, y, s, b) } : { under: '', over: '' };
  };
  if (f.pred === WHITE_PRED) {
    const t = f.args[0]!;
    return { w: u, h: u, draw: (x, y) => { const m = mark(t, x, y, u); return m.under + pearlStoneMarkup(whiteShape(t), x, y, u) + m.over; } };
  }
  const top = f.args.some(isHidden) ? u * 0.09 : 0;
  if (f.pred === 'scratches') {
    const [a, b] = [f.args[0]!, f.args[1]!];
    const w = u * 2.1;
    return {
      w,
      h: u + top,
      draw: (x, y0) => {
        const y = y0 + top;
        const g = u * 0.84;
        const ma = mark(a, x, y + u - g, g);
        const mb = mark(b, x + w - g, y + u - g, g);
        return ma.under + mb.under + bottleRelation(slot(a), slot(b), x, y, w, u, o) + ma.over + mb.over;
      },
    };
  }
  const p = factParts(f);
  if (!p) return { w: u, h: u, draw: () => '' };
  const w = u * 1.2;
  return {
    w,
    h: u + top,
    draw: (x, y0) => {
      const y = y0 + top;
      const g = u * 0.82;
      const m = mark(p.material, x + w * 0.02, y + u - g, g);
      return m.under + bottleFact(slot(p.material), p.family, p.value, x, y, w, u, o) + m.over;
    },
  };
}

/** a leaf holding an honesty fact, bare or under its bell jar (Opus 7) */
function isHonestyNode(n: Node): boolean {
  if (n.t === 'box') return isHonestyNode(n.of);
  if (n.t === 'not') return isHonestyNode(n.a);
  return n.t === 'formula' && !!honestyParts(n.f);
}

// ---------------------------------------------------------------- vessel helpers
const glass = (d: string, st: Style, sw: number) =>
  `<path d="${d}" fill="${st.glass}" fill-opacity=".09" stroke="${st.glass}" stroke-opacity=".85" stroke-width="${f1(sw)}" stroke-linejoin="round"/>`;

function seal(kind: string, cx: number, cy: number, r: number): string {
  const d = blob(cx, cy, r, r * 0.96, Math.round(r * 7) + 3, 11, 0.07);
  const s = (r * 1.15) / 40;
  return (
    `<path d="${d}" fill="${THEME.WAX}" stroke="${THEME.WAXD}" stroke-width="${f1(Math.max(1, r * 0.08))}"/>` +
    circle(cx, cy, r * 0.78, 'none', ` stroke="${THEME.WAXD}" stroke-width="${f1(Math.max(0.8, r * 0.05))}" opacity=".7"`) +
    `<path d="${glyphPath(kind, cx - 20 * s, cy - 20 * s, s)}" fill="none" stroke="${THEME.WAXINK}" stroke-width="${f1(Math.max(1.6, r * 0.2))}" stroke-linecap="round" stroke-linejoin="round"/>`
  );
}

/** highlight arc on the glass wall band (outside the contents) */
const wallGlint = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, sw: number) => {
  const p0: Pt = [cx + rx * Math.cos((a0 * Math.PI) / 180), cy - ry * Math.sin((a0 * Math.PI) / 180)];
  const p1: Pt = [cx + rx * Math.cos((a1 * Math.PI) / 180), cy - ry * Math.sin((a1 * Math.PI) / 180)];
  return `<path d="M${f1(p0[0])} ${f1(p0[1])}A${f1(rx)} ${f1(ry)} 0 0 1 ${f1(p1[0])} ${f1(p1[1])}" fill="none" stroke="#FFFFFF" stroke-width="${f1(sw)}" stroke-linecap="round" opacity=".45"/>`;
};

function flame(cx: number, by: number, hh: number): string {
  const w = hh * 0.55;
  return (
    `<path d="M${f1(cx)} ${f1(by - hh)}C${f1(cx + w)} ${f1(by - hh * 0.45)} ${f1(cx + w * 0.7)} ${f1(by)} ${f1(cx)} ${f1(by)}C${f1(cx - w * 0.7)} ${f1(by)} ${f1(cx - w)} ${f1(by - hh * 0.45)} ${f1(cx)} ${f1(by - hh)}Z" fill="#FF8A2C"/>` +
    `<path d="M${f1(cx)} ${f1(by - hh * 0.55)}C${f1(cx + w * 0.4)} ${f1(by - hh * 0.25)} ${f1(cx + w * 0.3)} ${f1(by)} ${f1(cx)} ${f1(by)}C${f1(cx - w * 0.3)} ${f1(by)} ${f1(cx - w * 0.4)} ${f1(by - hh * 0.25)} ${f1(cx)} ${f1(by - hh * 0.55)}Z" fill="#FFE27A"/>` +
    `<path d="M${f1(cx - w * 1.6)} ${f1(by + hh * 0.08)}H${f1(cx + w * 1.6)}" stroke="#6B5A4A" stroke-width="${f1(Math.max(1.2, hh * 0.12))}" stroke-linecap="round"/>`
  );
}

const vapour = (cx: number, cy: number, r: number) =>
  [-0.18, 0.05, 0.28]
    .map(
      (dx) =>
        `<path d="M${f1(cx + r * dx)} ${f1(cy + r * 0.15)}q${f1(r * 0.08)} ${f1(-r * 0.12)} 0 ${f1(-r * 0.24)}t0 ${f1(-r * 0.24)}" fill="none" stroke="#FFFFFF" stroke-width="${f1(Math.max(1, r * 0.05))}" stroke-linecap="round" opacity=".55"/>`,
    )
    .join('');

/** an elliptical bulb that encloses both boxes (corners inside), plus the wall band */
export const bulb = (a: Box, b: Box, pad: number): Ell => {
  if (a.jar || b.jar) return fitEllipse([...edgePts(a), ...(a === b ? [] : edgePts(b))], pad);
  const w = Math.max(a.w, b.w);
  const h = Math.max(a.h, b.h);
  return { rx: (w / 2) * 1.35 + pad, ry: (h / 2) * 1.5 + pad };
};

// ---------------------------------------------------------------- layout
export function layout(n: Node, st: Style): Box {
  const u = st.unit;
  const pad = u * 0.28; // glass wall band
  const sw = Math.max(1.3, u * 0.05);
  // seals scale with the vessel they label: never below a legible minimum tied to the leaf size,
  // never so large that they dominate an outer vessel
  let sealR = u * 0.42;
  /** the vessel's own wax seal (left off when st.bare; its place is reported either way) */
  const stamp = (kind: string, cx: number, cy: number, r: number): string => (st.at?.('seal', cx, cy, r), st.bare ? '' : seal(kind, cx, cy, r));
  const sealFor = (w: number, h: number) => Math.min(u * 1.1, Math.max(u * 0.42, 0.16 * Math.min(w, h)));

  switch (n.t) {
    case 'formula':
    case 'shape':
    case 'choose':
    case 'pouched':
      return leaf(n, st);

    case 'box':
      return n.box;

    case 'quant':
      return quantJar(layout(n.a, st), n.q, n.vs ?? [n.v], st, n.bids ?? [n.bid]);

    case 'mark': {
      const c = layout(n.child, st);
      const p = Math.max(3, u * 0.12);
      const br = Math.max(8, u * 0.26);
      const w = c.w + 2 * p + br * 0.6;
      const h = c.h + 2 * p + br * 0.6;
      return {
        w,
        h,
        draw: (x, y) => {
          const ox = x + br * 0.6;
          const oy = y + br * 0.6;
          const rx = Math.min(c.w, c.h) * 0.18;
          let out = c.draw(ox + p, oy + p);
          out += `<rect x="${f1(ox)}" y="${f1(oy)}" width="${f1(c.w + 2 * p)}" height="${f1(c.h + 2 * p)}" rx="${f1(rx)}" fill="none" stroke="${n.ring}" stroke-width="${f1(Math.max(2.5, u * 0.14))}" opacity=".3"/>`;
          out += `<rect x="${f1(ox)}" y="${f1(oy)}" width="${f1(c.w + 2 * p)}" height="${f1(c.h + 2 * p)}" rx="${f1(rx)}" fill="none" stroke="${n.ring}" stroke-width="${f1(Math.max(1.4, u * 0.05))}"/>`;
          out += circle(ox, oy, br, n.ring, ` stroke="${THEME.INKC}" stroke-width="1"`);
          out += shapeMarkup(n.m, ox - br * 0.8, oy - br * 0.8, br * 1.6, br * 1.6);
          return out;
        },
      };
    }

    case 'andN':
      {
        const items = n.items.map((c) => layout(c, st));
        const box = layoutAndN(items, st);
        return items.some((c) => c.jar) ? { ...box, jar: true } : box;
      }

    case 'and': {
      // round-bottomed flask: contents side by side in the bulb, seal on the shoulder
      const a = layout(n.a, st);
      const b = layout(n.b, st);
      const gap = u * 0.22;
      const cw = a.w + gap + b.w;
      const ch = Math.max(a.h, b.h);
      sealR = sealFor(cw, ch);
      let rx = (cw / 2) * 1.38 + pad;
      let ry = Math.max((ch / 2) * 1.6 + pad, ch / 2 + sealR + pad * 0.6);
      let [dx, dy] = [0, 0];
      const jar = a.jar || b.jar;
      if (jar) {
        // the bulb fits its jars' outlines, and its seal hangs down between their lids where there is room
        const ps = [...edgePts(a, (a.w - cw) / 2, (ch - a.h) / 2), ...edgePts(b, (cw - b.w) / 2, (ch - b.h) / 2)];
        ({ rx, ry, dx, dy } = clearSeal(ps, fitEllipse(ps, pad), pad, sealR, u * NEST_GAP));
      }
      const nw = Math.min(rx * 0.22, u * 0.42);
      // (a big seal on a flask of jars stands above a short neck, and the row would cut it off)
      const neckH = jar ? Math.max(u * 0.42, sealR * 0.98) : u * 0.42;
      const w = 2 * rx + 2 * sw;
      const h = neckH + 2 * ry + sw;
      return outlined({
        w,
        h,
        jar,
        over: sealR * SEAL_REACH - neckH - ry * (1 - Math.sqrt(Math.max(0, 1 - (nw / rx) ** 2))),
        draw: (x, y) => {
          const cx = x + w / 2;
          const cy = y + neckH + ry;
          const ytop = y + sw;
          const yj = cy - ry * Math.sqrt(Math.max(0, 1 - (nw / rx) ** 2));
          const d =
            `M${f1(cx - nw * 1.4)} ${f1(ytop)}H${f1(cx + nw * 1.4)}V${f1(ytop + u * 0.1)}H${f1(cx + nw)}V${f1(yj)}` +
            `A${f1(rx)} ${f1(ry)} 0 1 1 ${f1(cx - nw)} ${f1(yj)}V${f1(ytop + u * 0.1)}H${f1(cx - nw * 1.4)}Z`;
          let out = glass(d, st, sw);
          const x0 = cx - cw / 2 + dx;
          const cyc = cy;
          out += a.draw(x0, cyc - ch / 2 + (ch - a.h) + dy);
          out += b.draw(x0 + a.w + gap, cyc - ch / 2 + (ch - b.h) + dy);
          out += wallGlint(cx, cy, rx * 0.93, ry * 0.93, 162, 128, Math.max(1, u * 0.07));
          st.at?.('neck', cx, ytop, nw * 1.4);
          st.at?.('bulb', cx, cy, rx, ry);
          out += stamp('and', cx, yj, sealR);
          return out;
        },
      }, () => [...rectPts(w / 2 - nw * 1.4 - sw, 0, w / 2 + nw * 1.4 + sw, u * 0.14), ...rectPts(w / 2 - nw - sw, 0, w / 2 + nw + sw, neckH + ry * 0.2), ...ellipsePts(w / 2, neckH + ry, rx + sw, ry + sw), ...ellipsePts(w / 2, neckH + ry * (1 - Math.sqrt(Math.max(0, 1 - (nw / rx) ** 2))), sealR * 1.05, sealR * 1.05)]);
    }

    case 'or': {
      // dumbbell: two equal bulbs joined by a tube, seal in the middle
      const a = layout(n.a, st);
      const b = layout(n.b, st);
      const E = bulb(a, b, pad);
      sealR = sealFor(Math.max(a.w, b.w), Math.max(a.h, b.h));
      const tube = sealR * 2 + u * 0.3;
      const w = 4 * E.rx + tube + 2 * sw;
      const h = 2 * E.ry + 2 * sw;
      return outlined({
        w,
        h,
        jar: a.jar || b.jar,
        draw: (x, y) => {
          const cy = y + h / 2;
          const c1 = x + sw + E.rx;
          const c2 = c1 + 2 * E.rx + tube;
          const t = Math.min(E.ry * 0.1, u * 0.12);
          const dx = E.rx * Math.sqrt(1 - (t / E.ry) ** 2);
          const d =
            `M${f1(c1 + dx)} ${f1(cy - t)}H${f1(c2 - dx)}A${f1(E.rx)} ${f1(E.ry)} 0 1 1 ${f1(c2 - dx)} ${f1(cy + t)}` +
            `H${f1(c1 + dx)}A${f1(E.rx)} ${f1(E.ry)} 0 1 1 ${f1(c1 + dx)} ${f1(cy - t)}Z`;
          let out = glass(d, st, sw);
          out += a.draw(c1 - a.w / 2 + (E.dx ?? 0), cy - a.h / 2 + (E.dy ?? 0)) + b.draw(c2 - b.w / 2 + (E.dx ?? 0), cy - b.h / 2 + (E.dy ?? 0));
          out += wallGlint(c1, cy, E.rx - pad * 0.45, E.ry - pad * 0.45, 165, 110, Math.max(1, u * 0.06));
          out += wallGlint(c2, cy, E.rx - pad * 0.45, E.ry - pad * 0.45, 165, 110, Math.max(1, u * 0.06));
          st.at?.('bulbs', c1, c2, cy, E.rx, E.ry);
          out += stamp('or', (c1 + c2) / 2, cy, sealR);
          return out;
        },
      }, () => [...ellipsePts(sw + E.rx, h / 2, E.rx + sw, E.ry + sw), ...ellipsePts(w - sw - E.rx, h / 2, E.rx + sw, E.ry + sw), ...ellipsePts(w / 2, h / 2, sealR, sealR)]);
    }

    case 'imp':
    case 'iff': {
      // alembic: heated cucurbit (left) → head → beak → receiver (right).
      // twin alembic: both flasks heated, joined by an arch with the seal at its top.
      const a = layout(n.a, st);
      const b = layout(n.b, st);
      const twin = n.t === 'iff';
      let E1 = bulb(a, a, pad);
      let E2 = bulb(b, b, pad);
      // Opus 7 testimony lines ("the Lion speaks truly ↔ words"): each bulb is sized to its own contents, so a small
      // medallion does not swell to the size of the words (decision 4, provisional; other twin alembics keep equal bulbs)
      const own = twin && (isHonestyNode(n.a) || isHonestyNode(n.b));
      if (twin && !own) E1 = E2 = bulb(a, b, pad);
      const headH = Math.max(u * 0.5, E1.ry * 0.38);
      const neck = u * 0.3;
      sealR = sealFor(Math.max(a.w, b.w), Math.max(a.h, b.h));
      // the flame scales with the flask it heats
      const flameH = Math.max(u * 0.42, E1.ry * 0.3);
      const gap = Math.max(sealR * 2 + u * 0.5, (E1.rx + E2.rx) * 0.15);
      const archH = twin ? sealR * 2 + u * 0.2 : 0;
      const c1x = sw + E1.rx;
      // unequal twin bulbs stand on one bench: their bottoms line up, under the taller one's head
      const headH2 = own ? Math.max(u * 0.5, E2.ry * 0.38) : headH;
      const bottom = own ? archH + Math.max(headH + neck + 2 * E1.ry, headH2 + neck + 2 * E2.ry) : archH + headH + neck + 2 * E1.ry;
      const c1y = bottom - E1.ry;
      const c2x = c1x + E1.rx + gap + E2.rx;
      const c2y = twin && !own ? c1y : bottom - E2.ry;
      const rec2Top = twin ? c2y - E2.ry - neck - headH2 : c2y - E2.ry - E2.ry * 0.6;
      const shift = Math.max(0, -Math.min(0, rec2Top));
      const w = c2x + E2.rx + sw;
      const h = shift + Math.max(bottom + flameH + sw, c2y + E2.ry + (twin ? flameH : 0) + sw);
      // the seal's height in the box: on the beak, or at the top of the arch
      const beakY = shift + c1y - E1.ry - neck - headH * 0.55;
      const sealY = twin ? (shift + sealR * 0.2 + beakY) / 2 + sealR * 0.3 : (beakY + shift + c2y - E2.ry - Math.max(E2.ry * 0.5, u * 0.5) + u * 0.12) / 2 - sealR * 0.15;
      const pts = (): Pt[] => {
        // both flasks, the first one's head (both heads of a twin alembic), the beak or arch, the seal and the flames
        const still = (cx: number, cy: number, e: Ell, hh: number): Pt[] => {
          const hw = Math.max(Math.min(e.rx * 0.26, u * 0.38) * 2.2, Math.min(e.rx * 0.55, u * 1.6)) * 1.05 + sw;
          const top = cy - e.ry - neck;
          return [...ellipsePts(cx, cy, e.rx + sw, e.ry + sw), ...rectPts(cx - hw, top - hh, cx + hw, top + 2), ...rectPts(cx - hw / 2, top, cx + hw / 2, cy - e.ry * 0.9)];
        };
        const fire = (cx: number, by: number, k: number): Pt[] => rectPts(cx - k, by - flameH, cx + k, by + sw);
        const hw1 = Math.max(Math.min(E1.rx * 0.26, u * 0.38) * 2.2, Math.min(E1.rx * 0.55, u * 1.6));
        const y1 = c1y - E1.ry - neck - headH * 0.55;
        const out = [...still(c1x, c1y, E1, headH), ...fire(c1x, bottom + flameH, flameH)];
        if (twin) {
          const top = sealR * 0.2;
          out.push(...still(c2x, c2y, E2, headH2), ...fire(c2x, c2y + E2.ry + flameH, flameH), ...linePts([c1x, y1 - 4], [(c1x + c2x) / 2, top - 4]), ...linePts([(c1x + c2x) / 2, top - 4], [c2x, y1 - 4]), ...ellipsePts((c1x + c2x) / 2, (top + y1) / 2 + sealR * 0.3, sealR, sealR));
        } else {
          const nw = Math.min(E2.rx * 0.24, u * 0.34) + sw;
          const mouth = c2y - E2.ry - Math.max(E2.ry * 0.5, u * 0.5);
          const from: Pt = [c1x + hw1 * 0.8, y1];
          const to: Pt = [c2x - nw * 0.3, mouth + u * 0.12];
          out.push(...ellipsePts(c2x, c2y, E2.rx + sw, E2.ry + sw), ...rectPts(c2x - nw, mouth - sw, c2x + nw, c2y - E2.ry * 0.9), ...linePts([from[0], from[1] - 5], [to[0], to[1] - 5]), ...linePts([from[0], from[1] + 5], [to[0], to[1] + 5]), ...ellipsePts((from[0] + to[0]) / 2, (from[1] + to[1]) / 2 - sealR * 0.15, sealR, sealR));
        }
        return out.map(([px, py]) => [px, py + shift]);
      };
      return outlined({
        w,
        h,
        jar: a.jar || b.jar,
        over: sealR * SEAL_REACH - sealY,
        draw: (x, y) => {
          const X = (v: number) => x + v;
          const Y = (v: number) => y + shift + v;
          const sws = sw * 0.8;
          let out = '';
          const flask = (cx: number, cy: number, e: Ell, headH: number) => {
            const nw = Math.min(e.rx * 0.26, u * 0.38);
            const yj = cy - e.ry * Math.sqrt(1 - (nw / e.rx) ** 2);
            const neckTop = cy - e.ry - neck;
            const body = `M${f1(cx + nw)} ${f1(neckTop)}V${f1(yj)}A${f1(e.rx)} ${f1(e.ry)} 0 1 1 ${f1(cx - nw)} ${f1(yj)}V${f1(neckTop)}Z`;
            const hw = Math.max(nw * 2.2, Math.min(e.rx * 0.55, u * 1.6));
            const head = `M${f1(cx - hw)} ${f1(neckTop + 1)}Q${f1(cx - hw * 1.1)} ${f1(neckTop - headH)} ${f1(cx)} ${f1(neckTop - headH)}Q${f1(cx + hw * 1.1)} ${f1(neckTop - headH)} ${f1(cx + hw)} ${f1(neckTop + 1)}Z`;
            return { markup: glass(body, st, sw) + glass(head, st, sw), headY: neckTop - headH * 0.55, hw };
          };
          const L = flask(X(c1x), Y(c1y), E1, headH);
          out += L.markup;
          let sealAt: Pt;
          if (twin) {
            const R = flask(X(c2x), Y(c2y), E2, headH2);
            out += R.markup;
            const p1: Pt = [X(c1x) + L.hw * 0.7, L.headY];
            const p2: Pt = [X(c2x) - R.hw * 0.7, R.headY];
            const top = Y(0) + sealR * 0.2;
            const bt = Math.max(2, u * 0.08);
            const mx = (p1[0] + p2[0]) / 2;
            out += glass(
              `M${f1(p1[0])} ${f1(p1[1] - bt)}Q${f1(mx)} ${f1(top - bt)} ${f1(p2[0])} ${f1(p2[1] - bt)}L${f1(p2[0])} ${f1(p2[1] + bt)}Q${f1(mx)} ${f1(top + bt * 2)} ${f1(p1[0])} ${f1(p1[1] + bt)}Z`,
              st,
              sws,
            );
            sealAt = [mx, (top + p1[1]) / 2 + sealR * 0.3];
            out += vapour(X(c2x), R.headY + headH2 * 0.3, Math.min(E2.rx, u * 1.5) * 0.6);
            out += flame(X(c2x), Y(c2y + E2.ry + flameH), Math.max(u * 0.42, E2.ry * 0.3) * 0.85);
          } else {
            // receiver: round flask, neck tilted up toward the beak
            const cx = X(c2x);
            const cy = Y(c2y);
            const nw = Math.min(E2.rx * 0.24, u * 0.34);
            const yj = cy - E2.ry * Math.sqrt(1 - (nw / E2.rx) ** 2);
            const mouthY = cy - E2.ry - Math.max(E2.ry * 0.5, u * 0.5);
            const rec = `M${f1(cx + nw)} ${f1(mouthY)}V${f1(yj)}A${f1(E2.rx)} ${f1(E2.ry)} 0 1 1 ${f1(cx - nw)} ${f1(yj)}V${f1(mouthY)}Z`;
            const tilt = 0;
            void tilt;
            out += glass(rec, st, sw);
            const mx = cx - nw * 0.3;
            const my = mouthY + u * 0.12;
            const bs: Pt = [X(c1x) + L.hw * 0.8, L.headY];
            const bt = Math.max(2, u * 0.08);
            out += glass(`M${f1(bs[0])} ${f1(bs[1] - bt)}L${f1(mx)} ${f1(my - bt)}L${f1(mx)} ${f1(my + bt)}L${f1(bs[0])} ${f1(bs[1] + bt)}Z`, st, sws);
            sealAt = [(bs[0] + mx) / 2, (bs[1] + my) / 2 - sealR * 0.15];
            st.at?.('beak', bs[0], bs[1], mx, my);
          }
          out += a.draw(X(c1x) - a.w / 2 + (E1.dx ?? 0), Y(c1y) - a.h / 2 + (E1.dy ?? 0));
          out += b.draw(X(c2x) - b.w / 2 + (E2.dx ?? 0), Y(c2y) - b.h / 2 + (E2.dy ?? 0));
          out += vapour(X(c1x), L.headY + headH * 0.3, Math.min(E1.rx, u * 1.5) * 0.6);
          out += wallGlint(X(c1x), Y(c1y), E1.rx - pad * 0.45, E1.ry - pad * 0.45, 170, 120, Math.max(1, u * 0.06));
          out += wallGlint(X(c2x), Y(c2y), E2.rx - pad * 0.45, E2.ry - pad * 0.45, 170, 120, Math.max(1, u * 0.06));
          out += flame(X(c1x), Y(bottom + flameH), flameH * 0.85);
          st.at?.('flame', X(c1x), Y(bottom + flameH), flameH * 0.85);
          st.at?.('flask1', X(c1x), Y(c1y), E1.rx, E1.ry);
          st.at?.('flask2', X(c2x), Y(c2y), E2.rx, E2.ry);
          st.at?.('head', X(c1x), L.headY, L.hw);
          out += stamp(twin ? 'iff' : 'imp', sealAt[0], sealAt[1], sealR);
          return out;
        },
      }, pts);
    }

    case 'not': {
      // smoked bell jar over the contents; seal in the top band, never over the contents
      const a = layout(n.a, st);
      const side = pad + u * 0.08;
      const knob = u * 0.3;
      sealR = sealFor(a.w, a.h);
      const band = sealR * 2 + pad * 0.6;
      const base = u * 0.22;
      // under its contents; on a card a jar's foot has a wide ink edge, so it stands a little higher
      const under = pad * 0.6 + (a.jar && st.glass !== THEME.GLASS ? u * 0.035 : 0);
      const w = a.w + 2 * side + 2 * sw;
      // a jar's bottle and lid (or anything that holds a jar) rise into the band beside the seal, up to the dome
      const W = w - 2 * sw;
      const dome = Math.min(band * 0.8, W * 0.3);
      // the dome's half-width at height y (its quadratic curve)
      const domeAt = (y: number) => (y >= dome ? W / 2 : y <= 0 ? 0 : (W / 2) * (1 - (1 - Math.sqrt(y / dome)) ** 2));
      const g = u * NEST_GAP;
      const tuck = !a.jar || !a.outline ? 0 : rise(a.outline, band, (l, r, y0) => {
        const y = y0 + band;
        return y >= g && Math.max(-l, r) + g <= domeAt(y - g * 0.7) && offCircle(l, r, y, -W / 2 + side + sealR, band * 0.55, sealR + g);
      });
      const h = knob + band - tuck + a.h + under + base;
      return outlined({
        w,
        h,
        jar: a.jar,
        draw: (x, y) => {
          const jx0 = x + sw;
          const jx1 = x + w - sw;
          const jtop = y + knob;
          const jbot = y + h - base;
          const sh = jtop + Math.min(band * 0.8, (jx1 - jx0) * 0.3);
          const d = `M${f1(jx0)} ${f1(jbot)}V${f1(sh)}Q${f1(jx0)} ${f1(jtop)} ${f1(x + w / 2)} ${f1(jtop)}Q${f1(jx1)} ${f1(jtop)} ${f1(jx1)} ${f1(sh)}V${f1(jbot)}Z`;
          // smoke behind the contents: nested jars darken the background only
          let out = `<path d="${d}" fill="#07060C" fill-opacity=".38"/>`;
          out += a.draw(x + (w - a.w) / 2, jbot - under - a.h);
          out += `<path d="${d}" fill="none" stroke="${st.glass === THEME.GLASS ? '#8C7FA8' : st.glass}" stroke-width="${f1(sw * 1.3)}" stroke-linejoin="round"/>`;
          out += `<path d="M${f1(jx0 + side * 0.4)} ${f1(jbot - pad)}V${f1(sh + pad * 0.3)}" stroke="#FFFFFF" stroke-width="${f1(Math.max(1, u * 0.05))}" opacity=".25" stroke-linecap="round"/>`;
          out += `<rect x="${f1(x + w / 2 - knob * 0.5)}" y="${f1(y + sw)}" width="${f1(knob)}" height="${f1(knob)}" rx="${f1(knob * 0.3)}" fill="#3A3346" stroke="#8C7FA8" stroke-width="${f1(sw)}"/>`;
          out += `<rect x="${f1(x)}" y="${f1(jbot)}" width="${f1(w)}" height="${f1(base)}" rx="${f1(base * 0.3)}" fill="#4A3A2A" stroke="#2A1F17" stroke-width="${f1(sw * 0.7)}"/>`;
          out += stamp('not', jx0 + side + sealR, jtop + band * 0.55, sealR);
          return out;
        },
      }, () => [...rectPts(w / 2 - knob * 0.5 - sw, 0, w / 2 + knob * 0.5 + sw, knob), ...Array.from({ length: 41 }, (_, i) => (i / 40) * dome).flatMap((y) => [[w / 2 - domeAt(y) - sw, knob + y], [w / 2 + domeAt(y) + sw, knob + y]] as Pt[]), ...rectPts(0, knob + dome, w, h)]);
    }
  }
}

/** standalone inline SVG markup for a node */
export function svgFor(n: Node, st: Style, label = ''): { markup: string; w: number; h: number } {
  const b = layout(n, st);
  const top = headroom(b);
  const a = label ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"';
  const W = Math.ceil(b.w);
  const H = Math.ceil(b.h) + top;
  return {
    markup: `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" ${a} style="display:block;overflow:visible">${b.draw(0, top)}</svg>`,
    w: W,
    h: H,
  };
}
