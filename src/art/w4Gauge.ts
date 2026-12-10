/**
 * Twin Retorts (∨E), side-by-side (wide) layout: a hanging brass balance whose two PANS ARE THE
 * CONCLUSION SEALS of Retort I (left) and Retort II (right). The beam hangs from a hook above the gap
 * between the retorts; each seal hangs on a short chain and sits on its retort's top border.
 *
 *   empty  — both seals empty: beam level, dull metal
 *   left   — only Retort I has a conclusion: its seal is filled and the beam dips LEFT
 *   right  — mirror of left
 *   differ — both filled, not the same: the beam dips toward the side that changed last ("≠" at the pivot)
 *   match  — both the same: level, gold beam, gold seal rims, glow ("=" at the pivot)
 *
 * Also the shared state helpers: twinState(), twinTilt(), and the screen-reader / status copy.
 * Deterministic; THEME colours only; no fonts.
 */
import { THEME, circle, f1 } from './svg';
import { BRASS, BRASS_D, DIM, DIM_D, type FormulaArt, type TwinState, conclusionSealMarkup, sealRx, stadiumPath, type SealStyle, type SealButton, btnOpts, figureRole } from './w4Retorts';

export type { TwinState } from './w4Retorts';
/** @deprecated old name, kept as an alias */
export type GaugeState = TwinState;
export type Tilt = -1 | 0 | 1;

/** state from each retort's last line after its starting line (null if none) */
export function twinState<T>(a: T | null, b: T | null, equals: (x: T, y: T) => boolean): TwinState {
  if (a === null && b === null) return 'empty';
  if (b === null) return 'left';
  if (a === null) return 'right';
  return equals(a, b) ? 'match' : 'differ';
}

/** -1: left pan down, +1: right pan down. differ dips toward the retort whose last line changed last. */
export function twinTilt(state: TwinState, lastChanged: 1 | 2 = 2): Tilt {
  if (state === 'left') return -1;
  if (state === 'right') return 1;
  if (state === 'differ') return lastChanged === 1 ? -1 : 1;
  return 0;
}

/** short caption under the pivot (wide) / next to the link (phone) */
export const TWIN_CAPTION: Record<TwinState, string> = {
  empty: 'both seals empty',
  left: 'one side',
  right: 'one side',
  differ: 'not the same',
  match: 'match',
};

/**
 * Plain-text status (bar text and aria-live), with readFormula() readings.
 * r1 / r2: the readings of Retort I's / II's last lines (unused when that side is empty).
 */
export function twinStatusText(state: TwinState, r1 = '', r2 = ''): string {
  switch (state) {
    case 'empty':
      return 'Both seals are empty. Work in each retort: its last line shows in its seal.';
    case 'left':
      return `Retort I ends in ${r1} · Retort II is still empty.`;
    case 'right':
      return `Retort I is still empty · Retort II ends in ${r2}.`;
    case 'differ':
      return `Not the same yet: Retort I ends in ${r1} · Retort II ends in ${r2}.`;
    case 'match':
      return `Match: both retorts end in ${r1}. You can close both retorts.`;
  }
}

/** aria-label for the balance / link picture */
export function twinFigureLabel(state: TwinState, layout: 'balance' | 'link'): string {
  const what = layout === 'balance' ? 'Balance' : 'Gold link';
  const how =
    layout === 'balance'
      ? { empty: 'level, both seals empty', left: 'tipped toward Retort I, only its seal is filled', right: 'tipped toward Retort II, only its seal is filled', differ: 'tipped, the two seals hold different lines', match: 'level and gold, both seals hold the same line' }[state]
      : { empty: 'broken, both seals empty', left: 'broken, only Retort I’s seal is filled', right: 'broken, only Retort II’s seal is filled', differ: 'broken, the two seals hold different lines', match: 'whole and glowing, both seals hold the same line' }[state];
  return `${what}: ${how}`;
}

/** @deprecated labels of the old gauge; use twinFigureLabel */
export const GAUGE_LABEL: Record<TwinState, string> = {
  empty: twinFigureLabel('empty', 'balance'),
  left: twinFigureLabel('left', 'balance'),
  right: twinFigureLabel('right', 'balance'),
  differ: twinFigureLabel('differ', 'balance'),
  match: twinFigureLabel('match', 'balance'),
};

/** geometry of the balance, so the CSS can pin the seals on the retort borders */
export const BAL = { h: 132, pivotY: 30, sealY: 84, ry: 32, drop: 13 } as const;

/**
 * w: the width of the twin group; xl / xr: the pan centres as fractions of w (the retort column centres).
 * left / right: the conclusion art of Retort I / II (null = empty seal).
 * tilt: override (default twinTilt(state, lastChanged)); from: the previous tilt, to animate the swing
 * (the beam rotates and the pans move from the `from` pose to the new one: classes w4b-swing).
 */
export function twinBalanceSvg(
  w: number,
  o: { state: TwinState; left?: FormulaArt | null; right?: FormulaArt | null; xl?: number; xr?: number; lastChanged?: 1 | 2; tilt?: Tilt; from?: Tilt; maxRx?: number; sealStyle?: SealStyle; buttons?: [SealButton | null, SealButton | null] },
): string {
  const st = o.state;
  const H = BAL.h;
  const cx = w / 2;
  const py = BAL.pivotY;
  const xl = w * (o.xl ?? 0.25);
  const xr = w * (o.xr ?? 0.75);
  const arm = Math.max(1, Math.min(cx - xl, xr - cx));
  const tilt = o.tilt ?? twinTilt(st, o.lastChanged);
  const deg = (t: number) => (Math.atan2(BAL.drop * t, arm) * 180) / Math.PI;
  const ang = deg(tilt);
  const lit = st !== 'empty';
  const gold = st === 'match';
  const metal = gold ? THEME.GOLD : lit ? BRASS : DIM;
  const metalD = gold ? BRASS_D : lit ? BRASS_D : DIM_D;
  const maxRx = o.maxRx ?? Math.min(88, arm - 16);

  // offset of a beam end from its level position for a tilt t, on the side s (-1 left, +1 right)
  const pan = (t: number, s: -1 | 1): [number, number] => {
    const a = (deg(t) * Math.PI) / 180;
    return [s * arm * (Math.cos(a) - 1), s * arm * Math.sin(a)];
  };
  const swing = o.from !== undefined && o.from !== tilt;
  let out = '';

  // glow behind everything
  if (gold) {
    out += `<g class="w4b-glow"><path d="M${f1(xl)} ${py}H${f1(xr)}" stroke="${THEME.GOLD}" stroke-width="16" stroke-linecap="round" opacity=".1"/>`;
    for (const [x, c, n] of [[xl, o.left, 1], [xr, o.right, 2]] as const) {
      const rx = sealRx({ content: c ?? null, n, ry: BAL.ry, maxRx, style: o.sealStyle });
      out += `<path d="${stadiumPath(x, BAL.sealY, rx + 14, BAL.ry + 14)}" fill="${THEME.GOLD}" opacity=".08"/><path d="${stadiumPath(x, BAL.sealY, rx + 7, BAL.ry + 7)}" fill="${THEME.GOLD}" opacity=".08"/>`;
    }
    out += `</g>`;
  }
  // hook and bracket (fixed)
  out += `<path d="M${f1(cx)} 0V${py - 16}" stroke="${metal}" stroke-width="2.4" stroke-linecap="round"/>`;
  out += `<path d="M${f1(cx - 9)} ${py + 2}V${py - 14}Q${f1(cx)} ${py - 20} ${f1(cx + 9)} ${py - 14}V${py + 2}" fill="none" stroke="${metal}" stroke-width="2.4" stroke-linejoin="round"/>`;

  // beam (rotates about the pivot), with the indicator needle
  const beamStyle = `transform-origin:${f1(cx)}px ${py}px;transform:rotate(${f1(ang)}deg)${swing ? `;--a0:${f1(deg(o.from!))}deg` : ''}`;
  out += `<g class="w4b-beam${swing ? ' w4b-swing' : ''}" data-angle="${f1(ang)}" style="${beamStyle}">`;
  out += `<path d="M${f1(xl)} ${py}L${f1(cx - 10)} ${py - 3.6}L${f1(cx + 10)} ${py - 3.6}L${f1(xr)} ${py}L${f1(cx + 10)} ${py + 3.6}L${f1(cx - 10)} ${py + 3.6}Z" fill="${metal}" stroke="${metalD}" stroke-width="1.2" stroke-linejoin="round"/>`;
  out += `<path d="M${f1(xl + 4)} ${py - 0.6}H${f1(xr - 4)}" stroke="#FFFFFF" stroke-width="1" opacity="${lit ? 0.35 : 0.12}"/>`;
  out += `<path d="M${f1(cx)} ${py}V${py - 12}" stroke="${metal}" stroke-width="2.2" stroke-linecap="round"/>`;
  for (const x of [xl, xr]) out += circle(x, py, 3.4, metal, ` stroke="${metalD}" stroke-width="1"`);
  out += `</g>`;
  // pivot boss with = / ≠
  out += circle(cx, py, 7, gold ? THEME.GOLD : metal, ` stroke="${metalD}" stroke-width="1.4"`);
  if (gold) out += `<path d="M${f1(cx - 3.4)} ${py - 1.7}H${f1(cx + 3.4)}M${f1(cx - 3.4)} ${py + 1.7}H${f1(cx + 3.4)}" stroke="${THEME.INKC}" stroke-width="1.6" stroke-linecap="round"/>`;
  if (st === 'differ') out += `<path d="M${f1(cx - 3.4)} ${py - 1.7}H${f1(cx + 3.4)}M${f1(cx - 3.4)} ${py + 1.7}H${f1(cx + 3.4)}M${f1(cx + 1.6)} ${py - 4.6}L${f1(cx - 1.6)} ${py + 4.6}" stroke="${THEME.INKC}" stroke-width="1.4" stroke-linecap="round"/>`;

  // pans = seals, each on a chain; they translate (stay plumb) as the beam tilts
  const seals: [number, FormulaArt | null, 1 | 2, -1 | 1][] = [
    [xl, o.left ?? null, 1, -1],
    [xr, o.right ?? null, 2, 1],
  ];
  for (const [x, c, n, side] of seals) {
    const m = conclusionSealMarkup(x, BAL.sealY, { content: c, n, ry: BAL.ry, maxRx, lit: gold, style: o.sealStyle, ...btnOpts(c, o.buttons?.[n - 1], n) });
    const [dx, dy] = pan(tilt, side);
    const [fx, fy] = swing ? pan(o.from!, side) : [0, 0];
    const style = `transform:translate(${f1(dx)}px,${f1(dy)}px)${swing ? `;--x0:${f1(fx)}px;--y0:${f1(fy)}px` : ''}`;
    const top = BAL.sealY - BAL.ry + 4;
    const sh = Math.min(m.rx * 0.55, 30);
    const chainCol = c ? metal : DIM;
    out += `<g class="w4b-pan${swing ? ' w4b-swing' : ''}" data-retort="${n}" style="${style}">`;
    out += `<path d="M${f1(x)} ${py + 3}V${py + 14}M${f1(x)} ${py + 14}L${f1(x - sh)} ${f1(top + 2)}M${f1(x)} ${py + 14}L${f1(x + sh)} ${f1(top + 2)}" fill="none" stroke="${chainCol}" stroke-width="2.2" stroke-dasharray="3.2 1.6" stroke-linecap="round"/>`;
    out += circle(x, py + 14, 2.6, 'none', ` stroke="${chainCol}" stroke-width="1.6"`);
    out += m.markup + `</g>`;
  }
  return `<svg width="${f1(w)}" height="${H}" viewBox="0 0 ${f1(w)} ${H}" ${figureRole(twinFigureLabel(st, 'balance'), !!(o.buttons && ((o.left && o.buttons[0]) || (o.right && o.buttons[1]))))} data-state="${st}" data-tilt="${tilt}" class="w4-balance" focusable="false" style="display:block;overflow:visible">${out}</svg>`;
}
