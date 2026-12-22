/**
 * OPUS 9 (∀) on the sheet: the quantifier JAR around a scope and the halo that lights a bottle's binder and the places
 * it binds. Promoted by the developer from the designer's prototype (design/quantifiers/scripts/qvessels.ts, `quant`
 * node and `halo`), unchanged in look; the bottles, White Stones and badge are the designer's (qTincture.ts).
 *
 *  - quantJar(a, q, vars, st, binds): the apothecary jar (∀; the footed jar is ∃, Opus 11) around the laid-out scope `a`,
 *    the binding bottle(s) on the lid. `binds[i]`: the binder id of vars[i] (hover lights it and its places).
 *  - halo(kind, x, y, s, card, bind): the lit ring behind a bottle or White Stone (hidden until `.on`, QUANTIFIERS §3b).
 *  - hit(x, y, s, bind): the invisible target that hover / tap / focus finds (data-bind).
 *  - whiteShape(ws): the bottle a White Stone is cut like (ws1 → x's diamond, ws2 → y's globe, …).
 * Deterministic markup; no ids, gradients or <text>.
 */
import { THEME, f1, type Pt } from './svg';
import { type Edge, NEST_GAP, curvePts, offCircle, rectPts, rise, silhouette } from './nest';
import { type Quant, type BottleShape, TINCTURE, VAR_SHAPE, bottleMarkup, quantBadge } from './qTincture';

/** a layout box (vessels.ts Box) */
export interface QBox {
  w: number;
  h: number;
  draw: (x: number, y: number) => string;
  /** nest.ts: the real outline, and whether a jar stands in the drawing */
  outline?: readonly Edge[];
  jar?: boolean;
  /** nest.ts: how far a bottle's stopper rises above the box */
  over?: number;
}
/** how far a bottle's crystal stopper rises above its own slot (× the slot; qTincture's stopper()) */
const STOPPER_OVER: Partial<Record<BottleShape, number>> = { tall: 0.03, cone: 0.02 };
/** the sheet style the jar needs (vessels.ts Style) */
export interface QStyle {
  glass: string;
  unit: number;
}

interface JarStyle { neck: number; neckH: number; shoulder: number; belly: number; base: number; baseW: number; stem: number; stemW: number; foot: number; lid: number; lidStyle: 'dome' | 'step' }
const JAR_STYLES: Record<string, JarStyle> = {
  /** the shouldered apothecary jar (∀, lead decision 12 Dec) */
  apothecary: { neck: 0.5, neckH: 0.16, shoulder: 0.8, belly: 0.07, base: 0.32, baseW: 0.8, stem: 0, stemW: 0, foot: 0.84, lid: 0.34, lidStyle: 'step' },
  /** the footed apothecary jar (∃, Opus 11) */
  footed: { neck: 0.62, neckH: 0.12, shoulder: 0.7, belly: 0.1, base: 0.55, baseW: 0.2, stem: 0.24, stemW: 0.2, foot: 0.72, lid: 0.38, lidStyle: 'dome' },
};

const WS_SHAPES: readonly BottleShape[] = ['diamond', 'round', 'tall', 'cone', 'hex'];
/** the bottle a White Stone is cut like: the order of opening on the sheet (ws1 becomes x, ws2 y, …) */
export const whiteShape = (ws: string): BottleShape => WS_SHAPES[(Math.max(1, Number(ws.slice(2)) || 1) - 1) % WS_SHAPES.length]!;
export const varShape = (v: string): BottleShape => VAR_SHAPE[v] ?? 'diamond';

/**
 * The halo behind a lit bottle in a box (x, y, s): a dark separating ring, then a crisp ring in the tincture's colour
 * and a soft wide band; a White Stone ("a stone, lit") gets a thin dashed ring instead of the band. Hidden until the
 * sheet lights its binder (`.qhalo.on`).
 */
export function halo(kind: string, x: number, y: number, s: number, card = false, bind = ''): string {
  const stone = kind === 'white' || kind === 'rose';
  const col = kind === 'all' || kind === 'white' ? '#F4F6FB' : kind === 'ex' || kind === 'rose' ? '#EE86B4' : '#C9D2E0';
  const cx = x + s / 2;
  const cy = y + s * (stone ? 0.58 : 0.56);
  const r = s * (stone ? 0.5 : 0.56);
  const small = s < 40;
  let o =
    `<g class="qhalo" data-bind="${bind}"><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}" fill="${col}" opacity="${small ? 0.16 : 0.12}"/>` +
    `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}" fill="none" stroke="#15121C" stroke-width="${f1(small ? 3.2 : 4)}" opacity=".7"/>` +
    `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}" fill="none" stroke="${col}" stroke-width="${f1(small ? 1.8 : 2.2)}"/>`;
  o += stone
    ? `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r + (small ? 3.4 : 4.4))}" fill="none" stroke="${col}" stroke-width="${f1(small ? 1 : 1.2)}" stroke-dasharray="${f1(small ? 2 : 3)} ${f1(small ? 2 : 2.5)}"/>`
    : `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r + (small ? 3 : 4))}" fill="none" stroke="${col}" stroke-width="${f1(small ? 2.4 : 3)}" opacity=".3"/>`;
  if (card) o += `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r + (small ? 5 : 6.5))}" fill="none" stroke="${THEME.INK_GLASS}" stroke-width="${f1(small ? 1.1 : 1.3)}"/>`;
  return o + '</g>';
}

/** the smallest tap target (px at the sheet's own scale): a bottle's box is enlarged around its centre to this */
export const HIT_MIN = 32;
/**
 * The invisible target over a bottle or White Stone: hover, tap and focus find its binder here. `.qhit` is the bottle's
 * own box (qPour reads it); a smaller one gets a `.qhitpad` around it so the target is at least HIT_MIN square.
 */
export function hit(x: number, y: number, s: number, bind: string): string {
  const S = Math.max(s, HIT_MIN);
  const d = (S - s) / 2;
  const pad = d > 0 ? `<rect class="qhitpad" data-bind="${bind}" x="${f1(x - d)}" y="${f1(y - d)}" width="${f1(S)}" height="${f1(S)}" fill="transparent"/>` : '';
  return `${pad}<rect class="qhit" data-bind="${bind}" x="${f1(x)}" y="${f1(y)}" width="${f1(s)}" height="${f1(s)}" fill="transparent"/>`;
}

/** the quantifier jar around the scope `a` (laid out at the sheet unit), the binding bottle(s) on its lid */
export function quantJar(a: QBox, q: Quant, vars: readonly string[], st: QStyle, binds: readonly string[] = [], gone: readonly string[] = []): QBox {
  const n = { q, v: vars.join(','), gone, binds };
  const u = st.unit;
  const pad = u * 0.28;
  const sw = Math.max(1.3, u * 0.05);
  const sealFor = (w: number, h: number) => Math.min(u * 1.1, Math.max(u * 0.42, 0.16 * Math.min(w, h)));
  // a glass apothecary jar (JAR_STYLE): lid with a knob seat for the binding bottle, a rolled lip, a neck,
  // rounded shoulders, a bellied body around the (rectangular) contents box, a curved base and a thick foot.
  const V = JAR_STYLES[n.q === 'all' ? 'apothecary' : 'footed']!;
  // (a jar in a jar: its round belly needs less room at the side than a fact's corners)
  const side = a.outline && a.jar ? u * 0.24 : pad + u * 0.12;
  const sealR = Math.max(u * 0.3, Math.min(u * 0.46, sealFor(a.w, a.h) * 0.75));
  const wall = Math.max(2, u * 0.09);
  const bottleH = u * 1.05;
  const R0 = a.w / 2 + side;
  const bulge = V.belly * R0;
  const R = bulge < 0 ? R0 - bulge : R0; // a waist never squeezes the contents
  // several binding bottles (order-free binding: "x,y" or "x,y,z") widen the lid's flat top and the neck
  const K = vars.length;
  // the lid family: one crown whose flat top stretches by the bottle span (0 for one bottle), so the
  // single lid is the 1-bottle member; the neck widens just enough to carry the stretched crown
  const span0 = (K - 1) * bottleH * 0.9;
  const crownQ = u * 0.66;
  const minLidHalf = K > 1 ? span0 / 2 + crownQ + u * 0.22 : 0;
  const nw = Math.max(u * 0.55, R * V.neck, minLidHalf / 0.96 - u * 0.14);
  const lw = nw + u * 0.14;
  const flare = u * 0.12;
  const lipH = u * 0.2;
  const neckH = u * V.neckH;
  const sh = Math.max(u * V.shoulder, sealR * 2.9);
  const bodyH = a.h + pad * 1.1;
  const baseH = u * V.base;
  const stemH = u * V.stem;
  const footH = u * 0.3;
  const lidH = u * V.lid;
  const halfW = Math.max(R + Math.max(0, bulge), lw + flare, R * V.foot) + sw;
  const w = 2 * halfW;
  // what stands in the jar rises into its shoulder, which is empty but for the wax seal: up to the glass, never touching it
  const gap = u * NEST_GAP;
  const shoulder = curvePts([nw, 0], [nw + (R - nw) * 0.08, sh * 0.62], [V.stem ? R * 0.88 : R, sh * 0.3], [R, sh]);
  const glassAt = (y: number): number => {
    if (y <= 0) return nw;
    let i = shoulder.findIndex((p) => p[1] >= y);
    if (i < 0) return R;
    i = Math.max(1, i);
    const [p, q] = [shoulder[i - 1]!, shoulder[i]!];
    return p[0] + ((q[0] - p[0]) * (y - p[1])) / Math.max(0.01, q[1] - p[1]);
  };
  const tuck = !a.outline
    ? 0
    : rise(a.outline, sh + neckH, (l, r, y0) => {
        const y = y0 + sh + pad * 0.45; // from the shoulder's top
        if (y < -neckH * 0.4) return false;
        // the glass is slanted here: look a gap's height above and below as well
        const wall = Math.min(glassAt(y - gap * 0.7), glassAt(y), glassAt(y + gap * 0.7));
        return Math.max(-l, r) + gap <= Math.max(wall, 0) && offCircle(l, r, y, -R * 0.6, sh - sealR, sealR + gap);
      });
  const h = bottleH + lidH + lipH + neckH + sh + bodyH - tuck + baseH + stemH + footH + sw;
  const rim = n.q === 'all' ? '#F4F6FB' : TINCTURE.rose;
  const tint = n.q === 'all' ? TINCTURE.whiteGlass : TINCTURE.roseGlass;
  // the outline: bottles, lid, lip, neck, shoulder, belly, base, stem and foot
  const edges = (): Edge[] => {
    const c = w / 2;
    const y1 = bottleH + lidH;
    const y2 = y1 + lipH + neckH;
    const y3 = y2 + sh;
    const y4 = y3 + bodyH - tuck;
    const b = Math.max(0, bulge) * 1.05;
    const half = (d: number, y0: number, yy: number) => rectPts(c - d, y0, c + d, yy);
    return silhouette(
      [
        ...half(span0 / 2 + bottleH * 0.16, 0, bottleH * 0.42),
        ...half(span0 / 2 + bottleH * 0.5, bottleH * 0.36, bottleH),
        ...half(lw * 0.96, bottleH, y1),
        ...half(lw + flare, y1, y1 + lipH),
        ...half(nw + sw, y1 + lipH, y2),
        ...shoulder.flatMap(([x, y]) => [[c - x - sw, y2 + y], [c + x + sw, y2 + y]] as Pt[]),
        ...half(R + b, y3, y4),
        ...half(R + b * 0.5, y4, y4 + baseH * 0.6),
        ...half(R * 0.9, y4 + baseH * 0.6, y4 + baseH),
        ...half(R * V.foot + sw, y4 + baseH, h),
      ],
      w,
      h,
    );
  };
  let known: Edge[] | undefined;
  return {
    w,
    h,
    jar: true,
    over: Math.max(0, ...vars.map((v) => STOPPER_OVER[varShape(v)] ?? 0)) * bottleH,
    get outline() {
      return (known ??= edges());
    },
    draw: (x, y) => {
      const cx = x + w / 2;
      const yLip = y + bottleH + lidH;
      const yN0 = yLip + lipH;
      const yN1 = yN0 + neckH;
      const yS = yN1 + sh;
      const yB = yS + bodyH - tuck;
      const yBase = yB + baseH;
      const yStem = yBase + stemH;
      const yBot = yStem + footH;
      const card = st.glass !== THEME.GLASS;
      type C = [Pt, Pt, Pt, Pt];
      const L = (p: Pt, q: Pt): C => [p, p, q, q];
      const build = (k: number): C[] => {
        // the right side, top to bottom (k < 1 builds the inner wall line)
        const r = R - (1 - k) * wall * 6;
        const b = bulge * k;
        const n2 = nw - (1 - k) * wall * 4;
        const bw = R * (V.stem ? V.stemW : V.baseW);
        const fw = R * V.foot;
        // Opus 11: on the footed jar the shoulder and the base run on into the belly's curve (the ∀ jar is unchanged)
        const soft = (dy: number, bb: number) => (V.stem ? Math.min(r * 0.12, (bb * 1.33 * dy) / Math.max(1, (bodyH - tuck) * 0.3)) : 0);
        const segs: C[] = [];
        const P0: Pt = [cx + lw, yLip];
        const P1: Pt = [cx + n2, yN0];
        if (k === 1) segs.push([P0, [cx + lw + flare, yLip], [cx + lw + flare, yN0], P1]);
        else segs.push(L([cx + n2, yN0 + 2], P1));
        segs.push(L(segs[segs.length - 1]![3], [cx + n2, yN1]));
        segs.push([[cx + n2, yN1], [cx + n2 + (r - n2) * 0.08, yN1 + sh * 0.62], [cx + r - soft(sh * 0.7, b), yN1 + sh * 0.3], [cx + r, yS]]);
        segs.push([[cx + r, yS], [cx + r + b * 1.33, yS + (bodyH - tuck) * 0.3], [cx + r + b * 1.33, yS + (bodyH - tuck) * 0.7], [cx + r, yB]]);
        segs.push([[cx + r, yB], [cx + r - soft(baseH * 0.75, b), yB + baseH * 0.75], [cx + bw + (r - bw) * 0.35, yBase], [cx + bw, yBase]]);
        if (k < 1) return segs;
        if (stemH > 0) segs.push(L([cx + bw, yBase], [cx + bw, yStem]));
        segs.push([[cx + bw, yStem], [cx + fw * 0.9, yStem], [cx + fw, yStem + footH * 0.2], [cx + fw, yStem + footH * 0.55]]);
        segs.push([[cx + fw, yStem + footH * 0.55], [cx + fw, yBot], [cx + fw, yBot], [cx + fw * 0.9, yBot]]);
        segs.push(L([cx + fw * 0.9, yBot], [cx, yBot]));
        return segs;
      };
      const mir = (p: Pt): Pt => [2 * cx - p[0], p[1]];
      const P = (p: Pt) => `${f1(p[0])} ${f1(p[1])}`;
      const outline = (segs: C[], closed: boolean) => {
        let d = `M${P(mir(segs[0]![0]))}H${f1(segs[0]![0][0])}`;
        if (!closed) d = `M${P(segs[0]![0])}`;
        for (const c of segs) d += `C${P(c[1])} ${P(c[2])} ${P(c[3])}`;
        const back = [...segs].reverse();
        if (closed) for (const c of back) d += `C${P(mir(c[2]))} ${P(mir(c[1]))} ${P(mir(c[0]))}`;
        return closed ? d + 'Z' : d;
      };
      const outer = build(1);
      const d = outline(outer, true);
      const inner = build(0.82);
      const half = (segs: C[], sgn: 1 | -1) => {
        const f = (p: Pt): Pt => (sgn === 1 ? p : mir(p));
        let dd = `M${P(f(segs[0]![0]))}`;
        for (const c of segs) dd += `C${P(f(c[1]))} ${P(f(c[2]))} ${P(f(c[3]))}`;
        return dd;
      };
      // 1. the tinted glass and its refraction at the walls (behind the contents)
      let out = `<g class="qjar"><path d="${d}" fill="${tint}" fill-opacity="${n.q === 'all' ? 0.09 : 0.11}"/>`;
      out += `<path d="${half(inner, 1)}" fill="none" stroke="${tint}" stroke-opacity=".16" stroke-width="${f1(wall * 3)}"/>`;
      out += `<path d="${half(inner, -1)}" fill="none" stroke="#FFFFFF" stroke-opacity=".07" stroke-width="${f1(wall * 3)}"/>`;
      // thick glass in the foot
      const fw = R * V.foot;
      out += `<path d="M${P([cx - fw, yStem + footH * 0.5])}Q${P([cx, yStem - footH * 0.2])} ${P([cx + fw, yStem + footH * 0.5])}V${f1(yBot - 1)}H${f1(cx - fw)}Z" fill="${rim}" opacity=".18"/></g>`;
      // 2. the contents, crisp
      out += a.draw(cx - a.w / 2, yS + pad * 0.45 - tuck);
      out += '<g class="qjar">';
      // 3. the glass: ink edge on cards, the rim colour, the inner wall line (its thickness)
      if (card) out += `<path d="${d}" fill="none" stroke="${st.glass}" stroke-width="${f1(sw * 2.8)}" stroke-linejoin="round"/>`;
      out += `<path d="${d}" fill="none" stroke="${rim}" stroke-width="${f1(sw * 1.5)}" stroke-linejoin="round"/>`;
      out += `<path d="${half(inner, 1)}" fill="none" stroke="${rim}" stroke-width="${f1(Math.max(0.6, u * 0.022))}" opacity=".45"/>`;
      out += `<path d="${half(inner, -1)}" fill="none" stroke="${rim}" stroke-width="${f1(Math.max(0.6, u * 0.022))}" opacity=".45"/>`;
      // the foot's top edge and the base curve's lens line
      out += `<path d="M${P([cx - R * V.foot * 0.92, yStem + footH * 0.25])}Q${P([cx, yStem - footH * 0.25])} ${P([cx + R * V.foot * 0.92, yStem + footH * 0.25])}" fill="none" stroke="#FFFFFF" stroke-width="${f1(Math.max(0.8, u * 0.03))}" opacity=".55"/>`;
      // highlights running down the curve: a long one on the left belly, a short one on the right shoulder
      const hb = bulge;
      const hx = cx - R - hb + wall * 2.2;
      out += `<path d="M${P([cx - R + wall * 2.2, yS + (bodyH - tuck) * 0.08])}C${P([hx - hb * 0.33, yS + (bodyH - tuck) * 0.35])} ${P([hx - hb * 0.33, yS + (bodyH - tuck) * 0.6])} ${P([cx - R + wall * 2.6, yS + (bodyH - tuck) * 0.86])}" fill="none" stroke="#FFFFFF" stroke-width="${f1(Math.max(1.4, u * 0.07))}" stroke-linecap="round" opacity=".5"/>`;
      out += `<path d="M${P([cx + nw + (R - nw) * 0.45, yN1 + sh * 0.35])}Q${P([cx + R * 0.92, yN1 + sh * 0.45])} ${P([cx + R - wall * 1.6, yS + (bodyH - tuck) * 0.12])}" fill="none" stroke="#FFFFFF" stroke-width="${f1(Math.max(1, u * 0.05))}" stroke-linecap="round" opacity=".45"/>`;
      out += `<path d="M${P([cx - lw + 2, yLip + lipH * 0.3])}H${f1(cx - lw * 0.2)}" stroke="#FFFFFF" stroke-width="${f1(Math.max(0.8, u * 0.03))}" opacity=".7" stroke-linecap="round"/>`;
      // 4. the lid on the lip: a stepped or domed glass lid, and a bronze seat ring for the bottle
      const lidW = lw * 0.96;
      const t = span0 / 2; // half the flat top of the crown: 0 for one bottle
      const q = K === 1 ? lidW * 0.6 : Math.min(crownQ, lidW - t - u * 0.12); // the crown's shoulder
      const yT = yLip - lidH;
      let lid = '';
      if (V.lidStyle === 'step') {
        lid = `M${P([cx - lidW, yLip])}V${f1(yLip - lidH * 0.35)}H${f1(cx - t - q)}Q${P([cx - t - q, yT])} ${P([cx - t, yT])}H${f1(cx + t)}Q${P([cx + t + q, yT])} ${P([cx + t + q, yLip - lidH * 0.35])}H${f1(cx + lidW)}V${f1(yLip)}Z`;
      } else {
        const dq = (lidW - t) * 0.4;
        lid = `M${P([cx - lidW, yLip])}C${P([cx - lidW, yLip - lidH * 0.9])} ${P([cx - t - dq, yT])} ${P([cx - t, yT])}H${f1(cx + t)}C${P([cx + t + dq, yT])} ${P([cx + lidW, yLip - lidH * 0.9])} ${P([cx + lidW, yLip])}Z`;
      }
      if (card) out += `<path d="${lid}" fill="none" stroke="${st.glass}" stroke-width="${f1(sw * 2.6)}" stroke-linejoin="round"/>`;
      out += `<path d="${lid}" fill="${tint}" fill-opacity=".2" stroke="${rim}" stroke-width="${f1(sw)}" stroke-linejoin="round"/>`;
      out += `<path d="M${P([cx - lidW * 0.55, yLip - lidH * 0.55])}Q${P([cx - lidW * 0.4, yLip - lidH * 0.85])} ${P([cx - lidW * 0.1, yLip - lidH * 0.9])}" fill="none" stroke="#FFFFFF" stroke-width="${f1(Math.max(0.8, u * 0.035))}" opacity=".6" stroke-linecap="round"/>`;
      // the bronze seat: one band stretched by the same span (an ellipse for one bottle, a pill for more),
      // with a lighter cup sunk in it under each bottle
      const srx = u * 0.24, sry = u * 0.07;
      out += `<path d="M${f1(cx - t)} ${f1(yT - sry)}H${f1(cx + t)}A${f1(srx)} ${f1(sry)} 0 0 1 ${f1(cx + t)} ${f1(yT + sry)}H${f1(cx - t)}A${f1(srx)} ${f1(sry)} 0 0 1 ${f1(cx - t)} ${f1(yT - sry)}Z" fill="#C29A6B" stroke="#6E4E2C" stroke-width="${f1(Math.max(0.6, u * 0.02))}"/>`;
      for (let i = 0; i < K; i++) out += `<ellipse cx="${f1(cx - t + i * bottleH * 0.9)}" cy="${f1(yT + sry * 0.15)}" rx="${f1(srx * 0.62)}" ry="${f1(sry * 0.55)}" fill="#E0BC88" opacity=".9"/>`;
      // 5. the badge on the shoulder
      out += quantBadge(n.q, cx - R * 0.6, yS - sealR * 1.0, sealR);
      out += '</g>';
      // 6. the binding bottle(s), seated in the ring(s); a poured one leaves its seat empty
      const bs = bottleH;
      const by = yLip - lidH * 0.97 - bs;
      const span = (K - 1) * bs * 0.9;
      vars.forEach((v, i) => {
        if (n.gone?.includes(v)) return;
        const bx = cx - span / 2 + i * bs * 0.9;
        const shape = VAR_SHAPE[v] ?? 'diamond';
        const bind = n.binds?.[i];
        if (bind) out += halo(n.q, bx - bs / 2, by, bs, card, bind);
        out += `<g class="qlid" data-var="${v}" data-base="${f1(bx)},${f1(by + bs)}" data-h="${f1(bs)}">${bottleMarkup(shape, n.q, bx - bs / 2, by, bs, bs, { glass: card ? st.glass : undefined }).markup}</g>`;
        if (bind) out += hit(bx - bs / 2, by, bs, bind);
      });
      return out;
    },
  };
}
