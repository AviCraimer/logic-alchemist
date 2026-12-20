/**
 * HISTORICAL (Workbench v2): Sublimation (↔I) now cites two alembics already in the proof (A → B and B → A, either
 * order); there is no mirror pair of seals any more, and 6.3 "Forge a Bond" forges the missing alembic with an
 * ordinary Hermetic Seal. Only the Moon art below (MOON_LIT, SILVER, SILVER_D, moonPhaseMarkup) is still used, by
 * w6Lunar.ts; the rest of this file describes the old pair and is kept for reference.
 *
 * Old design: Sublimation (↔I) furniture, the MIRROR PAIR, Opus 6 "Speculum Lunae" (OPUS6-DESIGN.md §1).
 *
 * ↔I needs two seals: FORTH (assume A, reach B) and BACK (assume B, reach A). Unlike Twin Retorts, each
 * seal's goal is known in advance, and the two seals are reflections of each other: what one ASSUMES
 * (red wax) is what the other must CONCLUDE (gold wax). So every seal shows two capsules:
 *
 *   - startSealMarkup:  RED wax capsule holding the seal's assumption (its first, AS line). Red = assumption.
 *   - targetSealMarkup: GOLD capsule holding the seal's MARK (what it must reach). 'aim': a hollow recess,
 *                       dull gold dashed rim, the mark's art ghosted; 'reached': flat gold wax (the Twin
 *                       Retorts conclusion seal, conclusionSealMarkup), optionally lit / locked / a button.
 *
 * The pair reads  A(red) → B(gold)  |mirror|  B(red) → A(gold):  the B's face each other across the mirror
 * and the A's sit at the two outer ends, joined by a silver arc over the Moon ("as above, so below").
 *   - mirrorBandSvg:  wide (side-by-side seals): the four capsules sit on the two seals' top borders, the
 *                     speculum stands in the gap with the Moon on top. Same geometry contract as the
 *                     Twin Retorts balance (132 px band, −48 px overlap, capsule centres on the border).
 *   - mirrorLinkSvg:  stacked (phone): Seal forth's gold mark on its bottom border, the mirror surface,
 *                     Seal back's red start on its top border (B above the water, B below it).
 *   - startSealSvg / targetSealSvg: standalone capsules for the outer ends on phones (A red on forth's
 *                     top border, A gold on back's bottom border).
 *   - moonPhaseMarkup / moonPhaseSvg: the pair's progress as the Moon: new (no mark reached), half (one),
 *                     full (both: the mirror may close).
 *   - mirrorSideBadgeSvg: the header badge of each seal (a sealed jar with an arrow); 'back' is the exact
 *                     mirror image of 'forth'.
 *   - closedMirrorSvg: the small hand mirror (full Moon) between the two folded bands of a closed pair.
 *   - mirrorState / mirrorPhase / MIRROR_CAPTION / mirrorStatusText / mirrorFigureLabel / targetButtonLabel.
 *
 * Deterministic, THEME colours plus the silver below, no ids, no gradients, no text.
 */
import { THEME, circle, f1 } from './svg';
import {
  type FormulaArt,
  type SealButton,
  SEAL_EMPTY_IN,
  SEAL_EMPTY_RIM,
  conclusionSealMarkup,
  figureRole,
  sealFit,
  stadiumPath,
  waxCapsulePath,
} from './w4Retorts';

// ---------------------------------------------------------------- colours
/** the Moon's silver: the mirror, its arcs and the Moon disc (decorative, never a logical colour) */
export const SILVER = '#C9D3E6';
export const SILVER_D = '#4A5266';
export const MOON_LIT = '#EEF2FA';
export const MOON_DARK = '#2A2838';
/** the red wax's pressed area (darker than THEME.WAX), as SEAL_WAX_GOLD_LO is for the gold */
export const WAX_LO = '#7A241C';

export type MirrorSide = 'forth' | 'back';
export type MirrorState = 'none' | 'forth' | 'back' | 'both';
export type MoonPhase = 0 | 1 | 2;

/** state from whether each seal's last line equals its mark */
export function mirrorState(forthReached: boolean, backReached: boolean): MirrorState {
  if (forthReached && backReached) return 'both';
  if (forthReached) return 'forth';
  if (backReached) return 'back';
  return 'none';
}
export function mirrorPhase(s: MirrorState): MoonPhase {
  return s === 'both' ? 2 : s === 'none' ? 0 : 1;
}

export const MIRROR_CAPTION: Record<MirrorState, string> = {
  none: 'new moon',
  forth: 'half moon · forth reached',
  back: 'half moon · back reached',
  both: 'full moon',
};

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const inner = (c: FormulaArt) => c.markup.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');

/** status line (aria-live): ra = reading of A, rb = reading of B */
export function mirrorStatusText(s: MirrorState, ra = 'A', rb = 'B'): string {
  switch (s) {
    case 'none':
      return `Neither seal has reached its mark yet. Forth: from ${ra}, reach ${rb}. Back: from ${rb}, reach ${ra}.`;
    case 'forth':
      return `Forth has reached ${rb} · Back still has to reach ${ra}.`;
    case 'back':
      return `Forth still has to reach ${rb} · Back has reached ${ra}.`;
    default:
      return `Full moon: forth reaches ${rb} and back reaches ${ra}. You can close the mirror.`;
  }
}

/** alt text for the band (wide) or the link (stacked) */
export function mirrorFigureLabel(s: MirrorState, layout: 'band' | 'link'): string {
  const what = layout === 'band' ? 'Mirror' : 'Mirror surface';
  switch (s) {
    case 'none':
      return `${what}: new moon, neither seal has reached its mark`;
    case 'forth':
      return `${what}: half moon, the forth seal has reached its mark`;
    case 'back':
      return `${what}: half moon, the back seal has reached its mark`;
    default:
      return `${what}: full moon, both seals have reached their marks`;
  }
}

/** accessible name of a reached gold mark that is a button */
export function targetButtonLabel(side: MirrorSide, lineNo: number, reading: string): string {
  return `Seal ${side} reaches its mark in step ${lineNo}: ${reading}. Show step`;
}

// ---------------------------------------------------------------- the capsules
export interface CapsuleOpts {
  content: FormulaArt;
  ry?: number;
  maxRx?: number;
}

/** the geometry both capsules use (the gold wax fit of w4Retorts, so red and gold capsules match exactly) */
export function capsuleRx(o: CapsuleOpts): number {
  return sealFit({ content: o.content, n: 1, ry: o.ry ?? 26, maxRx: o.maxRx ?? 64 }).rx;
}

/** RED wax capsule: the seal's assumption (its AS line). Same shape and fit as the gold capsule. */
export function startSealMarkup(cx: number, cy: number, o: CapsuleOpts & { side?: MirrorSide }): { markup: string; rx: number; ry: number } {
  const ry = o.ry ?? 26;
  const g = sealFit({ content: o.content, n: 1, ry, maxRx: o.maxRx ?? 64 });
  const seed = o.side === 'back' ? 13 : 11;
  let out = `<path d="${waxCapsulePath(cx, cy + 3, g.rx - 1.2, ry - 1.2, seed, 1.4)}" fill="#000000" opacity=".4"/>`;
  out += `<path d="${waxCapsulePath(cx, cy, g.rx - 1.2, ry - 1.2, seed, 1.4)}" fill="${THEME.WAX}" stroke="${THEME.WAXD}" stroke-width="2"/>`;
  out += `<path d="${stadiumPath(cx, cy, g.irx, g.iry)}" fill="${WAX_LO}" stroke="${THEME.WAXD}" stroke-width="1.2" opacity=".85"/>`;
  if (g.box) out += `<g class="w6seal-art" transform="translate(${f1(cx + g.box.x)} ${f1(cy + g.box.y)}) scale(${g.k.toFixed(4)})">${inner(o.content)}</g>`;
  return { markup: `<g class="w6seal start" data-side="${o.side ?? 'forth'}">${out}</g>`, rx: g.rx, ry };
}

export interface TargetOpts extends CapsuleOpts {
  side?: MirrorSide;
  /** the seal's last line equals the mark */
  reached?: boolean;
  /** both marks reached: a bright gold ring */
  lit?: boolean;
  /** the pair is closed */
  locked?: boolean;
  /** a reached mark is a button: show the line that reached it */
  button?: SealButton | null;
}

/** GOLD capsule: the seal's MARK. 'aim' = hollow recess with the mark ghosted; reached = gold wax. */
export function targetSealMarkup(cx: number, cy: number, o: TargetOpts): { markup: string; rx: number; ry: number } {
  const ry = o.ry ?? 26;
  const maxRx = o.maxRx ?? 64;
  const n = o.side === 'back' ? 2 : 1;
  if (o.reached) {
    const b = o.button;
    const m = conclusionSealMarkup(cx, cy, {
      content: o.content,
      n,
      ry,
      maxRx,
      lit: o.lit,
      locked: o.locked,
      ...(b ? { button: targetButtonLabel(o.side ?? 'forth', b.line + 1, b.reading), line: b.line, reading: b.reading } : {}),
    });
    return { markup: m.markup.replace('class="w4seal full', `data-side="${o.side ?? 'forth'}" class="w6seal mark reached w4seal full`), rx: m.rx, ry };
  }
  const g = sealFit({ content: o.content, n, ry, maxRx });
  let out = `<path d="${stadiumPath(cx, cy + 3, g.rx, ry)}" fill="#000000" opacity=".4"/>`;
  out += `<path d="${stadiumPath(cx, cy, g.rx, ry)}" fill="#1A1622" stroke="${SEAL_EMPTY_RIM}" stroke-width="2.4" stroke-dasharray="5 4"/>`;
  out += `<path d="${stadiumPath(cx, cy, g.irx, g.iry)}" fill="none" stroke="${SEAL_EMPTY_IN}" stroke-width="1.4"/>`;
  if (g.box) out += `<g class="w6seal-art ghost" opacity=".55" transform="translate(${f1(cx + g.box.x)} ${f1(cy + g.box.y)}) scale(${g.k.toFixed(4)})">${inner(o.content)}</g>`;
  return { markup: `<g class="w6seal mark aim" data-side="${o.side ?? 'forth'}">${out}</g>`, rx: g.rx, ry };
}

const wrap = (W: number, H: number, body: string, label?: string, cls = '') =>
  `<svg width="${f1(W)}" height="${f1(H)}" viewBox="0 0 ${f1(W)} ${f1(H)}" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'}${cls ? ` class="${cls}"` : ''} focusable="false" style="display:block;overflow:visible">${body}</svg>`;

export function startSealSvg(o: CapsuleOpts & { side?: MirrorSide; label?: string }): string {
  const ry = o.ry ?? 26;
  const rx = capsuleRx(o);
  return wrap(2 * rx + 6, 2 * ry + 8, startSealMarkup(rx + 3, ry + 3, o).markup, o.label);
}
export function targetSealSvg(o: TargetOpts & { label?: string }): string {
  const ry = o.ry ?? 26;
  const rx = capsuleRx(o);
  const m = targetSealMarkup(rx + 3, ry + 3, o).markup;
  const btn = !!(o.reached && o.button);
  const lab = btn ? figureRole(o.label ?? 'Mark', true) : o.label ? `role="img" aria-label="${esc(o.label)}"` : 'aria-hidden="true"';
  return `<svg width="${f1(2 * rx + 6)}" height="${f1(2 * ry + 8)}" viewBox="0 0 ${f1(2 * rx + 6)} ${f1(2 * ry + 8)}" ${lab} focusable="false" style="display:block;overflow:visible">${m}</svg>`;
}

// ---------------------------------------------------------------- the Moon
/** the Moon disc: 0 new (dark, silver rim), 1 half (right half lit), 2 full (lit, with a soft halo) */
export function moonPhaseMarkup(cx: number, cy: number, r: number, phase: MoonPhase): string {
  let out = '';
  if (phase === 2) out += circle(cx, cy, r * 1.75, SILVER, ' class="w6moon-glow" opacity=".1"') + circle(cx, cy, r * 1.35, SILVER, ' class="w6moon-glow" opacity=".16"');
  out += circle(cx, cy, r, phase === 2 ? MOON_LIT : MOON_DARK, ` stroke="${SILVER}" stroke-width="${f1(Math.max(1.2, r * 0.12))}"`);
  if (phase === 1) out += `<path d="M${f1(cx)} ${f1(cy - r)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(cx)} ${f1(cy + r)}Z" fill="${MOON_LIT}"/>`;
  // maria: two faint craters, on the lit part only
  if (phase >= 1) out += circle(cx + r * 0.38, cy - r * 0.22, r * 0.2, SILVER, ' opacity=".55"') + circle(cx + r * 0.2, cy + r * 0.42, r * 0.13, SILVER, ' opacity=".5"');
  if (phase === 2) out += circle(cx - r * 0.35, cy + r * 0.05, r * 0.16, SILVER, ' opacity=".45"');
  return out;
}
export function moonPhaseSvg(phase: MoonPhase, size: number, label?: string): string {
  return wrap(size, size, moonPhaseMarkup(size / 2, size / 2, size * 0.3, phase), label);
}

// ---------------------------------------------------------------- wide: the mirror band
/** geometry: same contract as the Twin Retorts balance (w4Gauge BAL): capsule centres at sealY sit on the frames' top border */
export const MBAND = { h: 132, sealY: 84, ry: 26, moonY: 22, moonR: 13 } as const;

export interface PairArt {
  /** A and B as svgFor() results */
  a: FormulaArt;
  b: FormulaArt;
}

/**
 * The wide band. xl / xr: the two seals' column centres as fractions of w (as twinBalanceSvg).
 * from: the previous state, so the Moon can wax (class w6moon-wax) when the phase grows.
 * buttons: reached marks as buttons [forth, back].
 */
export function mirrorBandSvg(
  w: number,
  o: PairArt & { state: MirrorState; xl?: number; xr?: number; from?: MirrorState; label?: string; locked?: boolean; buttons?: [SealButton | null, SealButton | null] },
): string {
  const xl = (o.xl ?? (w - 24) / 4 / w) * w;
  const xr = (o.xr ?? 1 - (w - 24) / 4 / w) * w;
  const colW = xr - xl - 24;
  const q = Math.max(30, colW / 4); // capsule centres sit a quarter column either side of the column centre
  const maxRx = Math.max(26, Math.min(84, q - 10));
  const ry = MBAND.ry;
  const y = MBAND.sealY;
  const ph = mirrorPhase(o.state);
  const fr = o.state === 'forth' || o.state === 'both';
  const bk = o.state === 'back' || o.state === 'both';
  const lit = o.state === 'both';
  const xs = [xl - q, xl + q, xr - q, xr + q];
  const mx = w / 2;
  let out = '';
  // the silver arc over the Moon, joining the two A's (forth's start, back's mark)
  const arcCol = lit ? MOON_LIT : SILVER;
  const top = MBAND.moonY;
  out += `<path class="w6arc" d="M${f1(xs[0]!)} ${f1(y - ry - 2)}C${f1(xs[0]!)} ${f1(top - 4)} ${f1(mx - 40)} ${f1(top)} ${f1(mx)} ${f1(top)}C${f1(mx + 40)} ${f1(top)} ${f1(xs[3]!)} ${f1(top - 4)} ${f1(xs[3]!)} ${f1(y - ry - 2)}" fill="none" stroke="${arcCol}" stroke-width="1.6" stroke-dasharray="${lit ? 'none' : '2 5'}" stroke-linecap="round" opacity="${lit ? 0.8 : 0.55}"/>`;
  // the speculum: a tall oval of polished metal standing in the gap, on a small foot
  const sy0 = top + MBAND.moonR + 6;
  const sy1 = y + 34;
  const sry = (sy1 - sy0) / 2;
  const scy = (sy0 + sy1) / 2;
  out += `<ellipse cx="${f1(mx)}" cy="${f1(scy)}" rx="9" ry="${f1(sry)}" fill="${lit ? '#3A4256' : '#2A2F3C'}" stroke="${SILVER}" stroke-width="2"/>`;
  out += `<path d="M${f1(mx - 4)} ${f1(scy - sry * 0.6)}Q${f1(mx - 5.5)} ${f1(scy)} ${f1(mx - 4)} ${f1(scy + sry * 0.3)}" fill="none" stroke="#FFFFFF" stroke-width="1.4" stroke-linecap="round" opacity="${lit ? 0.7 : 0.35}"/>`;
  out += `<path d="M${f1(mx - 8)} ${f1(sy1 + 4)}H${f1(mx + 8)}M${f1(mx)} ${f1(sy1)}V${f1(sy1 + 4)}" stroke="${SILVER_D}" stroke-width="2.4" stroke-linecap="round"/>`;
  // reflection rays: forth's mark (B) and back's start (B) face each other across the glass
  const rays = (x0: number, x1: number) => `<path d="M${f1(x0)} ${f1(y - 6)}H${f1(x1)}M${f1(x0)} ${f1(y + 6)}H${f1(x1)}" stroke="${SILVER}" stroke-width="1.4" stroke-dasharray="2 4" stroke-linecap="round" opacity=".6"/>`;
  const rB1 = capsuleRx({ content: o.b, ry, maxRx });
  out += rays(xs[1]! + rB1 + 4, mx - 12) + rays(mx + 12, xs[2]! - rB1 - 4);
  // a short silver arrow from start to mark inside each seal (forth: A→B, back: B→A)
  const arrow = (x0: number, x1: number) =>
    x1 - x0 > 14
      ? `<path d="M${f1(x0)} ${f1(y)}H${f1(x1)}M${f1(x1 - 5)} ${f1(y - 4.5)}L${f1(x1)} ${f1(y)}L${f1(x1 - 5)} ${f1(y + 4.5)}" fill="none" stroke="${SILVER}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>`
      : '';
  const rA = capsuleRx({ content: o.a, ry, maxRx });
  out += arrow(xs[0]! + rA + 4, xs[1]! - rB1 - 4) + arrow(xs[2]! + rB1 + 4, xs[3]! - rA - 4);
  // the Moon
  const wax = o.from !== undefined && mirrorPhase(o.from) < ph ? ' w6moon-wax' : '';
  out += `<g class="w6moon${wax}" data-phase="${ph}" style="transform-origin:${f1(mx)}px ${f1(top)}px">${moonPhaseMarkup(mx, top, MBAND.moonR, ph)}</g>`;
  // the four capsules
  const bt = o.buttons ?? [null, null];
  out += startSealMarkup(xs[0]!, y, { content: o.a, ry, maxRx, side: 'forth' }).markup;
  out += targetSealMarkup(xs[1]!, y, { content: o.b, ry, maxRx, side: 'forth', reached: fr, lit, locked: o.locked, button: fr ? bt[0] : null }).markup;
  out += startSealMarkup(xs[2]!, y, { content: o.b, ry, maxRx, side: 'back' }).markup;
  out += targetSealMarkup(xs[3]!, y, { content: o.a, ry, maxRx, side: 'back', reached: bk, lit, locked: o.locked, button: bk ? bt[1] : null }).markup;
  const hasBtn = !!((fr && bt[0]) || (bk && bt[1]));
  const lab = figureRole(o.label ?? mirrorFigureLabel(o.state, 'band'), hasBtn);
  return `<svg width="${f1(w)}" height="${MBAND.h}" viewBox="0 0 ${f1(w)} ${MBAND.h}" ${lab} class="w6-band" data-state="${o.state}" data-phase="${ph}" focusable="false" style="display:block;overflow:visible">${out}</svg>`;
}

// ---------------------------------------------------------------- stacked: the mirror surface
export const MLINK = { ry: 26, gap: 58, pad: 3 } as const;
export function mirrorLinkHeight(): number {
  return 4 * MLINK.ry + MLINK.gap + 2 * MLINK.pad;
}

/**
 * Stacked layout: forth's mark B (gold) above the mirror surface, back's start B (red) below it.
 * The surface is a silver line with two ripples and the Moon resting on it, offset to the right of the
 * capsules. Width = 2 × the capsule + 64 (room for the Moon).
 */
export function mirrorLinkSvg(o: { state: MirrorState; b: FormulaArt; from?: MirrorState; maxRx?: number; label?: string; button?: SealButton | null }): string {
  const ry = MLINK.ry;
  const maxRx = o.maxRx ?? 84;
  const rx = Math.max(capsuleRx({ content: o.b, ry, maxRx }), 36);
  const W = 2 * rx + 70;
  const H = mirrorLinkHeight();
  const cx = rx + 4;
  const y1 = MLINK.pad + ry;
  const y2 = H - MLINK.pad - ry;
  const mid = H / 2;
  const ph = mirrorPhase(o.state);
  const lit = o.state === 'both';
  let out = '';
  // the surface: a polished silver bar, faint reflection ripples
  out += `<path d="M2 ${f1(mid)}H${f1(W - 4)}" stroke="${SILVER_D}" stroke-width="6" stroke-linecap="round"/>`;
  out += `<path d="M2 ${f1(mid)}H${f1(W - 4)}" stroke="${lit ? MOON_LIT : SILVER}" stroke-width="2.4" stroke-linecap="round"/>`;
  for (const k of [1, -1])
    out += `<path d="M${f1(cx - rx * 0.6)} ${f1(mid + k * 9)}Q${f1(cx - rx * 0.3)} ${f1(mid + k * 12)} ${f1(cx)} ${f1(mid + k * 9)}T${f1(cx + rx * 0.6)} ${f1(mid + k * 9)}" fill="none" stroke="${SILVER}" stroke-width="1.2" stroke-linecap="round" opacity=".45"/>`;
  const wax = o.from !== undefined && mirrorPhase(o.from) < ph ? ' w6moon-wax' : '';
  const mxx = W - 20;
  out += `<g class="w6moon${wax}" data-phase="${ph}" style="transform-origin:${f1(mxx)}px ${f1(mid)}px">${moonPhaseMarkup(mxx, mid, 12, ph)}</g>`;
  const fr = o.state === 'forth' || o.state === 'both';
  out += targetSealMarkup(cx, y1, { content: o.b, ry, maxRx, side: 'forth', reached: fr, lit, button: fr ? o.button : null }).markup;
  out += startSealMarkup(cx, y2, { content: o.b, ry, maxRx, side: 'back' }).markup;
  const lab = figureRole(o.label ?? mirrorFigureLabel(o.state, 'link'), !!(fr && o.button));
  return `<svg width="${f1(W)}" height="${f1(H)}" viewBox="0 0 ${f1(W)} ${f1(H)}" ${lab} class="w6-link" data-state="${o.state}" data-phase="${ph}" focusable="false" style="display:block;overflow:visible">${out}</svg>`;
}

// ---------------------------------------------------------------- badges
/**
 * The header badge of each seal: a sealed jar (red wax on the neck: it holds an assumption) with a silver
 * arrow leaving it. 'back' is drawn as the exact horizontal mirror image of 'forth'. Local viewBox 0 0 64 48.
 */
export function mirrorSideBadgeSvg(side: MirrorSide, size: number, opts: { active?: boolean; closed?: boolean; label?: string } = {}): string {
  const glass = opts.closed ? '#8C8698' : THEME.GLASS;
  const ink = opts.active ? THEME.GOLD : opts.closed ? '#7A7088' : SILVER;
  let g = `<path d="M15 8H27V16Q37 20 37 30A16 14 0 1 1 5 30Q5 20 15 16Z" fill="${opts.active ? THEME.GOLD : glass}" fill-opacity="${opts.active ? 0.12 : 0.08}" stroke="${glass}" stroke-width="2.2" stroke-linejoin="round"/>`;
  g += `<path d="M9 28Q10 22 15 20" fill="none" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" opacity=".45"/>`;
  g += circle(21, 9, 6, opts.closed ? '#6B3A34' : THEME.WAX, ` stroke="${THEME.WAXD}" stroke-width="1.4"`);
  g += `<path d="M36 30H58M52 24L58 30L52 36" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  if (opts.closed) g += `<path d="M27 16V20" stroke="#8A6A3A" stroke-width="4"/>`;
  const body = side === 'back' ? `<g transform="translate(64 0) scale(-1 1)">${g}</g>` : g;
  const a = opts.label ? `role="img" aria-label="${esc(opts.label)}"` : 'aria-hidden="true"';
  return `<svg width="${f1(size)}" height="${f1((size * 48) / 64)}" viewBox="0 0 64 48" ${a} focusable="false" class="w6badge ${side}" style="display:block;overflow:visible">${body}</svg>`;
}

/** the small hand mirror (full Moon in the glass) between the folded bands of a closed pair. 'h' wide, 'v' stacked. */
export function closedMirrorSvg(orient: 'h' | 'v', len: number): string {
  const W = orient === 'h' ? len : 40;
  const H = orient === 'h' ? 40 : len;
  const cx = W / 2;
  const cy = H / 2;
  let out = '';
  // a dull silver rod either side, as the closed Twin Retorts chain
  out += orient === 'h' ? `<path d="M2 ${f1(cy)}H${f1(W - 2)}" stroke="#7D8699" stroke-width="3" stroke-linecap="round" opacity=".8"/>` : `<path d="M${f1(cx)} 2V${f1(H - 2)}" stroke="#7D8699" stroke-width="3" stroke-linecap="round" opacity=".8"/>`;
  out += circle(cx, cy, 14, '#2A2F3C', ` stroke="${SILVER}" stroke-width="2.4"`);
  out += moonPhaseMarkup(cx, cy, 7, 2).replace(/class="w6moon-glow"/g, 'class="w6moon-glow still"');
  return wrap(W, H, out);
}
