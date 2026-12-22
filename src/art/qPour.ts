/**
 * OPUS 9 production motion (developer requests ART-REQUESTS.md §1–§3; design/opus9-prod/PROD-NOTES.md).
 *
 * Both animations are OVERLAYS: one absolutely positioned <svg> the game lays over the rows, in that overlay's own
 * px coordinates. They are pure decoration over lines that are already written, so a tap can remove them at any time
 * (cancel-safe), and under reduced motion the game keeps its 0.25 s fade and never mounts them.
 *
 *  ∀E Decantation · pourOverlaySvg(spec), POUR_MS (1400), POUR_CSS
 *    The law's lid bottle lifts OUT OF ITS BRONZE CUP (the cup glints, empty), the stopper pops, the bottle tips and
 *    pours a ribbon to every place in the new line; at each place a white bottle stands for a beat, melts to a pool,
 *    and the stone's crystal blooms from a flash; a ghost of the jar lifts off the new line. The law is not used up:
 *    the bottle rights itself, sinks back into its cup and the cup rings once.
 *    The places the law binds glint once (which bottles were "every bottle of its shape").
 *
 *  ∀I Distillation · distilOverlaySvg(spec), DISTIL_MS (1100), DISTIL_CSS
 *    At each bound place of the new ∀ line a pearly White Stone (cut like its bottle) softens into a pool of white
 *    elixir, 70 ms apart; the elixir rises in a thin column and the same outline is drawn in glass: the bottle, full.
 *    Then the row's own art fades in, the jar settling 8 px with its lid bottle dropping into the cup (CSS on the
 *    row's existing `.qjar` and `.qlid` groups).
 *
 *  The Alkahest seal · alkahestStopperSvg(width, o), ALKAHEST_SEAL_CSS
 *    The closed-seal stopper (clear glass, the glassblower's knot, prismatic flecks) and the prismatic frame band.
 *
 *  Boxes: pourBoxesFromMarkup(lawMarkup, bodyMarkup) reads the boxes from the game's own row markup:
 *    lid  = the law's `.qlid` (data-base, data-h); places = the law's `.qhit[data-bind=b]` except the lid's;
 *    targets = the `.qhit` of the law's BODY laid out alone with the bound variable in scope
 *              (nodeOf(body, false, { x: b })): identical geometry to the instance's stones (same leaf layout).
 *    Offset each set by its row's position in the overlay.
 * Deterministic markup; no ids, gradients, <text> or images.
 */
import { f1, type Pt } from './svg';
import { species } from './materials';
import { type BottleShape, bottleMarkup, hiddenStoneMarkup, pearlStoneMarkup, pouchBox } from './qTincture';
import { ALKAHEST } from './w8Alkahest';

export interface PBox { x: number; y: number; s: number }
export interface RBox { x: number; y: number; w: number; h: number }

export const POUR_MS = 1400;
export const DISTIL_MS = 1100;
export const DISTIL_STAGGER_MS = 70;

export interface PourSpec {
  /** overlay size (px) */
  width: number;
  height: number;
  /** the law's lid bottle box: x = data-base x − h/2, y = data-base y − h, s = data-h */
  lid: PBox;
  /** the law's bound places (they glint) */
  places: readonly PBox[];
  /** where the stone lands in the new line, one per poured place */
  targets: readonly PBox[];
  /** the new line's art box (the ghost jar lifts off it) */
  instance: RBox;
  /** optional: the law's art box; the ribbons then swing out past its side instead of crossing the jar */
  law?: RBox;
  /** what is poured onto, a material key or a pouch (hs1), and the bottle's shape */
  stone: string;
  shape: BottleShape;
}

const W = '#F4F6FB';
const rotP = (p: Pt, c: Pt, deg: number): Pt => {
  const a = (deg * Math.PI) / 180;
  const dx = p[0] - c[0];
  const dy = p[1] - c[1];
  return [c[0] + dx * Math.cos(a) - dy * Math.sin(a), c[1] + dx * Math.sin(a) + dy * Math.cos(a)];
};
const vars = (o: Record<string, string | number>) => Object.entries(o).map(([k, v]) => `--${k}:${typeof v === 'number' ? f1(v) : v}`).join(';');

/** the ∀E overlay (POUR_MS long; animated by POUR_CSS) */
export function pourOverlaySvg(sp: PourSpec): string {
  const L = sp.lid;
  const base: Pt = [L.x + L.s / 2, L.y + L.s];
  const avgX = sp.targets.length ? sp.targets.reduce((a, t) => a + t.x + t.s / 2, 0) / sp.targets.length : base[0];
  const dir = avgX >= base[0] ? 1 : -1;
  const tip = 118 * dir;
  // the bottle lifts out of its cup and steps aside, clear of the lid, before it tips
  const lift = Math.max(8, L.s * 0.85);
  const side = L.s * 0.6 * dir;
  const pivot: Pt = [base[0] + side, base[1] - lift];
  const mouth = rotP([pivot[0], pivot[1] - L.s * 0.88], pivot, tip);
  let o = `<svg class="qpour-ov" width="${f1(sp.width)}" height="${f1(sp.height)}" viewBox="0 0 ${f1(sp.width)} ${f1(sp.height)}" aria-hidden="true" focusable="false" style="position:absolute;left:0;top:0;overflow:visible;pointer-events:none">`;
  // 1. the bound places in the law glint once
  sp.places.forEach((p, i) => {
    o += `<circle class="qp-glint" style="${vars({ d: `${0.3 + i * 0.04}s` })}" cx="${f1(p.x + p.s / 2)}" cy="${f1(p.y + p.s * 0.56)}" r="${f1(p.s * 0.6)}" fill="none" stroke="${W}" stroke-width="${f1(Math.max(1.4, p.s * 0.07))}"/>`;
  });
  // 2. the empty cup glints while the bottle is out, and rings when it returns
  const cupY = base[1] + L.s * 0.03;
  o += `<ellipse class="qp-cup" cx="${f1(base[0])}" cy="${f1(cupY)}" rx="${f1(L.s * 0.2)}" ry="${f1(L.s * 0.06)}" fill="#F6E3A6"/>`;
  o += `<ellipse class="qp-ring" cx="${f1(base[0])}" cy="${f1(cupY)}" rx="${f1(L.s * 0.34)}" ry="${f1(L.s * 0.11)}" fill="none" stroke="#F6E3A6" stroke-width="${f1(Math.max(1, L.s * 0.04))}"/>`;
  // 3. the lid bottle: lift → pop → tip → hold → right → sink into the cup (the game hides the law's own .qlid meanwhile)
  const b = bottleMarkup(sp.shape, 'all', L.x, L.y, L.s, L.s).markup;
  o += `<g class="qp-lid" style="${vars({ lift: `${f1(-lift)}px`, side: `${f1(side)}px`, tip: `${tip}deg`, pop: `${f1(L.s * 0.5 * dir)}px`, popy: `${f1(-L.s * 0.9)}px` })}"><g class="qp-tip">${b}</g></g>`;
  // 4. ribbons from the mouth to each target, staggered
  sp.targets.forEach((t, i) => {
    const end: Pt = [t.x + t.s / 2, t.y + t.s * 0.7];
    const edge = sp.law ? (dir < 0 ? sp.law.x : sp.law.x + sp.law.w) + dir * 18 : null;
    const c1: Pt = edge != null ? [edge, mouth[1] + 16] : [mouth[0] + (end[0] - mouth[0]) * 0.15, mouth[1] + Math.max(20, (end[1] - mouth[1]) * 0.15)];
    const c2: Pt = edge != null ? [edge, end[1] - Math.max(30, (end[1] - mouth[1]) * 0.3)] : [end[0], end[1] - Math.max(18, (end[1] - mouth[1]) * 0.45)];
    const d = `M${f1(mouth[0])} ${f1(mouth[1])}C${f1(c1[0])} ${f1(c1[1])} ${f1(c2[0])} ${f1(c2[1])} ${f1(end[0])} ${f1(end[1])}`;
    const st = vars({ d: `${0.42 + i * 0.06}s` });
    o += `<path class="qp-ribbon" style="${st}" pathLength="1" d="${d}" fill="none" stroke="${W}" stroke-width="${f1(Math.max(2, t.s * 0.13))}" stroke-linecap="round"/>`;
    o += `<path class="qp-ribbon qp-ribbon-core" style="${st}" pathLength="1" d="${d}" fill="none" stroke="#FFFFFF" stroke-width="${f1(Math.max(1, t.s * 0.05))}" stroke-linecap="round"/>`;
  });
  // 5. at each target: the white bottle stands, melts to a pool; flash; the crystal blooms
  sp.targets.forEach((t, i) => {
    const st = vars({ d: `${0.5 + i * 0.06}s` });
    const cx = t.x + t.s / 2;
    o += `<g class="qp-melt" style="${st}">${bottleMarkup(sp.shape, 'all', t.x, t.y, t.s, t.s).markup}</g>`;
    o += `<ellipse class="qp-pool" style="${st}" cx="${f1(cx)}" cy="${f1(t.y + t.s * 0.94)}" rx="${f1(t.s * 0.44)}" ry="${f1(t.s * 0.11)}" fill="#F1F4FA" stroke="#C3CDE0" stroke-width="1"/>`;
    o += `<circle class="qp-flash" style="${st}" cx="${f1(cx)}" cy="${f1(t.y + t.s * 0.6)}" r="${f1(t.s * 0.5)}" fill="#FFF3C4"/>`;
    o += `<g class="qp-bloom" style="${st}">${/^hs\d/.test(sp.stone) ? hiddenStoneMarkup(Number(sp.stone.slice(2)), ...pouchBox(t.x, t.y, t.s)) : species(sp.stone, t.x, t.y, t.s, t.s)}</g>`;
  });
  // 6. the ghost of the jar lifts off the new line
  const I = sp.instance;
  const pad = 6;
  o += `<rect class="qp-ghost" x="${f1(I.x - pad)}" y="${f1(I.y - pad)}" width="${f1(I.w + 2 * pad)}" height="${f1(I.h + 2 * pad)}" rx="${f1(Math.min(22, I.h * 0.2))}" fill="${W}" fill-opacity=".05" stroke="${W}" stroke-width="1.8"/>`;
  return o + '</svg>';
}

/** keyframes for pourOverlaySvg (add to styles.css; the game sets `.qpour-ov` and removes it after POUR_MS) */
export const POUR_CSS = `
.qpour-ov .qp-lid, .qpour-ov .qp-tip, .qpour-ov .qp-lid .qstopper, .qpour-ov .qp-ring, .qpour-ov .qp-glint, .qpour-ov .qp-melt, .qpour-ov .qp-pool, .qpour-ov .qp-flash, .qpour-ov .qp-bloom, .qpour-ov .qp-ghost { transform-box: fill-box; }
.qpour-ov .qp-lid { animation: qp-lift 1.4s ease-in-out both; }
.qpour-ov .qp-tip { transform-origin: 50% 100%; animation: qp-tip 1.4s cubic-bezier(.45,0,.3,1) both; }
.qpour-ov .qp-lid .qstopper { transform-origin: 50% 100%; animation: qp-pop 1.4s ease-out both; }
.qpour-ov .qp-cup { opacity: 0; animation: qp-cup 1.4s linear both; }
.qpour-ov .qp-ring { opacity: 0; transform-origin: 50% 50%; animation: qp-ring 1.4s ease-out both; }
.qpour-ov .qp-glint { opacity: 0; transform-origin: 50% 50%; animation: qp-glint .5s ease-out var(--d) both; }
.qpour-ov .qp-ribbon { stroke-dasharray: 1 1; stroke-dashoffset: 1; animation: qp-ribbon .55s cubic-bezier(.4,0,.6,1) var(--d) both; }
.qpour-ov .qp-melt { transform-origin: 50% 100%; opacity: 0; animation: qp-melt .45s ease-in var(--d) both; }
.qpour-ov .qp-pool { transform-origin: 50% 50%; opacity: 0; animation: qp-pool .6s ease-out var(--d) both; }
.qpour-ov .qp-flash { transform-origin: 50% 50%; opacity: 0; animation: qp-flash .4s ease-out calc(var(--d) + .3s) both; }
.qpour-ov .qp-bloom { transform-origin: 50% 100%; opacity: 0; animation: qp-bloom .4s cubic-bezier(.2,.9,.3,1.35) calc(var(--d) + .32s) both; }
.qpour-ov .qp-ghost { transform-origin: 50% 50%; opacity: 0; animation: qp-ghost .5s ease-in .88s forwards; }
@keyframes qp-lift { 0% { transform: none; } 7% { transform: translateY(var(--lift)); } 13%, 74% { transform: translate(var(--side), var(--lift)); } 80% { transform: translateY(var(--lift)); } 88%, 100% { transform: none; } }
@keyframes qp-tip { 0%, 15% { transform: none; } 30%, 62% { transform: rotate(var(--tip)); } 74%, 100% { transform: none; } }
@keyframes qp-pop { 0%, 10% { transform: none; opacity: 1; } 24% { transform: translate(var(--pop), var(--popy)) rotate(50deg); opacity: 0; } 70% { transform: translate(var(--pop), var(--popy)); opacity: 0; } 82%, 100% { transform: none; opacity: 1; } }
@keyframes qp-cup { 0%, 8% { opacity: 0; } 14%, 78% { opacity: .9; } 86%, 100% { opacity: 0; } }
@keyframes qp-ring { 0%, 86% { opacity: 0; transform: scale(.6); } 89% { opacity: .9; transform: scale(.8); } 100% { opacity: 0; transform: scale(1.5); } }
@keyframes qp-glint { 0% { opacity: 0; transform: scale(.7); } 40% { opacity: .9; } 100% { opacity: 0; transform: scale(1.15); } }
@keyframes qp-ribbon { 0% { stroke-dashoffset: 1; opacity: 1; } 55% { stroke-dashoffset: 0; opacity: 1; } 100% { stroke-dashoffset: -1; opacity: .6; } }
@keyframes qp-melt { 0% { opacity: 0; transform: none; } 20% { opacity: 1; transform: none; } 100% { opacity: 0; transform: scale(1.15, .05); } }
@keyframes qp-pool { 0% { opacity: 0; transform: scale(.3); } 45% { opacity: 1; transform: scale(1); } 75% { opacity: 1; } 100% { opacity: 0; transform: scale(1.2, .6); } }
@keyframes qp-flash { 0% { opacity: 0; transform: scale(.3); } 35% { opacity: .85; } 100% { opacity: 0; transform: scale(1.3); } }
@keyframes qp-bloom { 0% { opacity: 0; transform: scale(.3); } 60% { opacity: 1; } 100% { opacity: 1; transform: none; } }
/* (the blooms sit exactly on the new line's stones; the game removes the overlay at POUR_MS) */
@keyframes qp-ghost { 0% { opacity: .8; transform: none; } 100% { opacity: 0; transform: translateY(-14px) scale(1.03); } }
/* the law's own lid bottle hides while the overlay's copy travels (the game adds .qpouring to the cited row) */
.row.qpouring .qlid { animation: qp-hide 1.4s step-end both; }
@keyframes qp-hide { 0% { opacity: 0; } 100% { opacity: 1; } }
/* the new line's art arrives with the blooms */
.row.qpour .formula .art { animation: qp-art 1.4s linear both; }
@keyframes qp-art { 0%, 60% { opacity: 0; } 78%, 100% { opacity: 1; } }
`;

// ---------------------------------------------------------------- ∀I Distillation
export interface DistilSpec {
  width: number;
  height: number;
  /** the new ∀ line's bound places (its `.qhit[data-bind]` boxes, the lid's excluded), in order */
  places: readonly PBox[];
  /** the bottle shape of the bound variable (the White Stone is cut like it) */
  shape: BottleShape;
}

export function distilOverlaySvg(sp: DistilSpec): string {
  let o = `<svg class="qdistil-ov" width="${f1(sp.width)}" height="${f1(sp.height)}" viewBox="0 0 ${f1(sp.width)} ${f1(sp.height)}" aria-hidden="true" focusable="false" style="position:absolute;left:0;top:0;overflow:visible;pointer-events:none">`;
  sp.places.forEach((p, i) => {
    const st = vars({ d: `${(i * DISTIL_STAGGER_MS) / 1000}s` });
    const cx = p.x + p.s / 2;
    o += `<g class="qd-stone" style="${st}">${pearlStoneMarkup(sp.shape, p.x, p.y, p.s)}</g>`;
    o += `<ellipse class="qd-pool" style="${st}" cx="${f1(cx)}" cy="${f1(p.y + p.s * 0.94)}" rx="${f1(p.s * 0.42)}" ry="${f1(p.s * 0.1)}" fill="#F1F4FA" stroke="#C3CDE0" stroke-width="1"/>`;
    o += `<path class="qd-rise" style="${st}" pathLength="1" d="M${f1(cx)} ${f1(p.y + p.s * 0.92)}C${f1(cx - p.s * 0.08)} ${f1(p.y + p.s * 0.7)} ${f1(cx + p.s * 0.08)} ${f1(p.y + p.s * 0.5)} ${f1(cx)} ${f1(p.y + p.s * 0.3)}" fill="none" stroke="${W}" stroke-width="${f1(Math.max(2, p.s * 0.14))}" stroke-linecap="round"/>`;
    o += `<g class="qd-glass" style="${st}">${bottleMarkup(sp.shape, 'all', p.x, p.y, p.s, p.s).markup}</g>`;
  });
  return o + '</svg>';
}

export const DISTIL_CSS = `
.qdistil-ov .qd-stone, .qdistil-ov .qd-pool, .qdistil-ov .qd-glass { transform-box: fill-box; }
.qdistil-ov .qd-stone { transform-origin: 50% 100%; animation: qd-stone .5s ease-in var(--d) both; }
.qdistil-ov .qd-pool { transform-origin: 50% 50%; opacity: 0; animation: qd-pool .6s ease-out calc(var(--d) + .25s) both; }
.qdistil-ov .qd-rise { stroke-dasharray: 1 1; stroke-dashoffset: 1; opacity: 0; animation: qd-rise .4s ease-out calc(var(--d) + .4s) both; }
.qdistil-ov .qd-glass { transform-origin: 50% 100%; opacity: 0; animation: qd-glass .45s ease-out calc(var(--d) + .55s) both; }
@keyframes qd-stone { 0% { opacity: 1; transform: none; filter: none; } 50% { opacity: 1; transform: scale(1.06, .8); filter: blur(.4px); } 100% { opacity: 0; transform: scale(1.2, .1); } }
@keyframes qd-pool { 0% { opacity: 0; transform: scale(.4); } 30% { opacity: 1; transform: none; } 70% { opacity: 1; } 100% { opacity: 0; transform: scale(.6, .4); } }
@keyframes qd-rise { 0% { opacity: 1; stroke-dashoffset: 1; } 60% { stroke-dashoffset: 0; opacity: 1; } 100% { stroke-dashoffset: -1; opacity: 0; } }
@keyframes qd-glass { 0% { opacity: 0; transform: scale(.85, .6); } 60% { opacity: 1; transform: scale(1.04); } 100% { opacity: 1; transform: none; } }
/* the row's own art: hidden while the stones distil, then the jar settles and its lid bottle drops into the cup */
.row.qdistil .formula .art { animation: qd-art 1.1s linear both; }
.row.qdistil .qjar { transform-box: fill-box; animation: qd-jar 1.1s cubic-bezier(.2,.8,.3,1) both; }
.row.qdistil .qlid { transform-box: fill-box; animation: qd-lid 1.1s cubic-bezier(.3,0,.3,1.3) both; }
@keyframes qd-art { 0%, 62% { opacity: .3; } 80%, 100% { opacity: 1; } }
@keyframes qd-jar { 0%, 62% { transform: translateY(-8px); } 92%, 100% { transform: none; } }
@keyframes qd-lid { 0%, 74% { transform: translateY(-12px); } 96%, 100% { transform: none; } }
`;

// ---------------------------------------------------------------- the Alkahest seal: stopper and frame
/**
 * The closed Alkahest seal's stopper, in place of the Hermetic Seal's brown one (46 × 26 at width 46): a clear
 * glass plug with the glassblower's knot on top, a faint alkahest sheen and two prismatic flecks.
 */
export function alkahestStopperSvg(width = 46, o: { label?: string } = {}): string {
  const s = width / 46;
  const h = 26 * s;
  const T = (x: number, y: number) => `${f1(x * s)} ${f1(y * s)}`;
  const sw = (k: number) => f1(Math.max(0.6, k * s));
  const lab = o.label ? `role="img" aria-label="${o.label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"';
  let m = `<path d="M${T(6, 12)}H${T(40, 12).split(' ')[0]}Q${T(42, 12)} ${T(41, 15)}L${T(37, 25)}H${T(9, 25).split(' ')[0]}L${T(5, 15)}Q${T(4, 12)} ${T(6, 12)}Z" fill="${ALKAHEST.body}" fill-opacity=".35" stroke="${ALKAHEST.glass}" stroke-width="${sw(1.6)}" stroke-linejoin="round"/>`;
  m += `<path d="M${T(9, 15)}L${T(12, 23)}" stroke="#FFFFFF" stroke-width="${sw(1.6)}" stroke-linecap="round" opacity=".7"/>`;
  m += `<path d="M${T(14, 18.5)}H${T(34, 18.5).split(' ')[0]}" stroke="${ALKAHEST.prism[0]}" stroke-width="${sw(1.2)}" opacity=".7"/><path d="M${T(16, 21)}H${T(32, 21).split(' ')[0]}" stroke="${ALKAHEST.prism[3]}" stroke-width="${sw(1.2)}" opacity=".7"/>`;
  // the knot
  m += `<path d="M${T(20, 12)}C${T(14, 4)} ${T(24, 0)} ${T(23, 6)}C${T(22, 11)} ${T(30, 9)} ${T(28, 3.5)}C${T(26, -1)} ${T(19, 2)} ${T(23, 12)}" fill="none" stroke="${ALKAHEST.glass}" stroke-width="${sw(2.2)}" stroke-linecap="round"/>`;
  m += `<circle cx="${f1(30 * s)}" cy="${f1(15.5 * s)}" r="${f1(1.2 * s)}" fill="${ALKAHEST.prism[1]}"/><circle cx="${f1(27 * s)}" cy="${f1(16.5 * s)}" r="${f1(0.9 * s)}" fill="${ALKAHEST.prism[2]}"/>`;
  return `<svg width="${f1(width)}" height="${f1(h)}" viewBox="0 ${f1(-2 * s)} ${f1(width)} ${f1(h + 2 * s)}" ${lab} focusable="false" style="display:block;overflow:visible">${m}</svg>`;
}

/** production look of the Alkahest seal frame (replaces the border/background of `.seal.wyakseal`) */
export const ALKAHEST_SEAL_CSS = `
.seal.wyakseal {
  border: 2px solid transparent;
  background:
    linear-gradient(rgba(21, 18, 28, .92), rgba(21, 18, 28, .92)) padding-box,
    linear-gradient(100deg, rgba(207, 239, 247, .05), rgba(244, 185, 203, .04) 35%, rgba(169, 203, 242, .05) 75%) padding-box,
    linear-gradient(115deg, #cfeff7 0%, #f29ac2 20%, #cfeff7 38%, #f2c46d 56%, #cfeff7 72%, #8fb8f0 88%, #cfeff7 100%) border-box;
  box-shadow: 0 0 0 1px rgba(207, 239, 247, .12), 0 0 18px rgba(207, 239, 247, .1);
}
.seal.wyakseal.closedseal { filter: saturate(.7); }
.seal.wyakseal .stopper { background: none; border: none; width: 46px; height: 26px; }
`;

/** read the pour boxes from the game's markup strings (DOM getBBox works the same way) */
export function pourBoxesFromMarkup(lawMarkup: string, bodyMarkup: string, bind: string): { lid: PBox | null; places: PBox[]; targets: PBox[] } {
  const hits = (m: string) => [...m.matchAll(/<rect class="qhit" data-bind="([^"]*)" x="([\d.-]+)" y="([\d.-]+)" width="([\d.]+)"/g)].filter((q) => q[1] === bind).map((q) => ({ x: +q[2]!, y: +q[3]!, s: +q[4]! }));
  const lm = /class="qlid" data-var="[^"]*" data-base="([\d.-]+),([\d.-]+)" data-h="([\d.]+)"/.exec(lawMarkup);
  const lid = lm ? { x: +lm[1]! - +lm[3]! / 2, y: +lm[2]! - +lm[3]!, s: +lm[3]! } : null;
  const near = (a: PBox, b: PBox) => Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2;
  const places = hits(lawMarkup).filter((h) => !lid || !near(h, lid));
  return { lid, places, targets: hits(bodyMarkup) };
}
