/**
 * OPUS 11 motion: ∃E Fixation and ∃I Volatilisation in the proof (design/opus11, boards 7a–7c).
 *
 * The twins of qPour.ts, and built the same way: one absolutely positioned <svg> over the rows, in the overlay's own px,
 * pure decoration over steps that are already written. A tap removes it (cancel-safe). Under reduced motion it is not
 * mounted: the new row's art fades in over 0.25 s.
 *
 *  ∃E Fixation · fixOverlaySvg(spec), FIX_MS (1500)
 *    The ∃ step's lid bottle lifts out of its cup, pops, tips and pours ONE ribbon of red tincture per place of the new
 *    step. Each pool rises into velvet, the gold rope cinches it, and the numeral is stitched on. The bottle rights itself
 *    and sinks back: the ∃ step is not used up. At the end the small pouch drops under the ∃ step's number (.q11tag, styles.css).
 *    `again`: the step already gave this pouch: no pour, the pouch just swells once at every place (600 ms).
 *
 *  ∃I Volatilisation · volOverlaySvg(spec), VOL_MS (1300)
 *    At each chosen place the stone warms, thins and goes UP as red vapour; the vapour gathers above its place and
 *    condenses into a bottle, half full. Then the footed jar settles over the step and its lid bottle drops into the cup.
 *
 * Boxes are PBox slots (a stone's slot in a fact), read from `.qhit` / `.qlid` as for Decantation.
 * Deterministic markup; no ids, gradients, <text> or images.
 */
import { f1, type Pt } from './svg';
import { species } from './materials';
import type { PBox, RBox } from './qPour';
import { type BottleShape, bottleMarkup, hiddenStoneMarkup, pearlStoneMarkup, pouchBox } from './qTincture';

export const FIX_MS = 1500;
export const FIX_AGAIN_MS = 600;
export const VOL_MS = 1300;
export const ARRIVE_STAGGER_MS = 70;

const RED = { hi: '#FBC6DE', body: '#F29AC2', deep: '#C4548C', gold: '#F3D88E' } as const;
const vars = (o: Record<string, string | number>) => Object.entries(o).map(([k, v]) => `--${k}:${typeof v === 'number' ? f1(v) : v}`).join(';');
const open = (cls: string, w: number, h: number) =>
  `<svg class="${cls}" width="${f1(w)}" height="${f1(h)}" viewBox="0 0 ${f1(w)} ${f1(h)}" aria-hidden="true" focusable="false" style="position:absolute;left:0;top:0;overflow:visible;pointer-events:none">`;
const glint = (x: number, y: number, r: number, st: string) => `<path class="qf-glint" style="${st}" d="M${f1(x)} ${f1(y - r)}Q${f1(x)} ${f1(y)} ${f1(x + r)} ${f1(y)}Q${f1(x)} ${f1(y)} ${f1(x)} ${f1(y + r)}Q${f1(x)} ${f1(y)} ${f1(x - r)} ${f1(y)}Q${f1(x)} ${f1(y)} ${f1(x)} ${f1(y - r)}Z" fill="${RED.gold}"/>`;

export interface FixSpec {
  width: number;
  height: number;
  /** the ∃ step's bottle that pours (its `.qlid`) */
  lid: PBox;
  /** the pouch's places in the new step (their slots) */
  targets: readonly PBox[];
  /** the ∃ step's art box: the ribbons swing out past its side */
  source?: RBox;
  shape: BottleShape;
  /** the pouch's numeral */
  n: number;
  /** the ∃ step gave this pouch before */
  again?: boolean;
}

/** one pouch, drawn at 40+ px and scaled down, so the art shown while it moves is the one that stays */
const pouch = (t: PBox, n: number) => hiddenStoneMarkup(n, ...pouchBox(t.x, t.y, t.s));

export function fixOverlaySvg(sp: FixSpec): string {
  let o = open(`q11fix-ov${sp.again ? ' again' : ''}`, sp.width, sp.height);
  if (sp.again) {
    sp.targets.forEach((t, i) => {
      const st = vars({ d: `${(i * ARRIVE_STAGGER_MS) / 1000}s` });
      o += `<g class="qf-swell" style="${st}">${pouch(t, sp.n)}</g>` + glint(t.x + t.s, t.y + t.s * 0.1, t.s * 0.2, st);
    });
    return o + '</svg>';
  }
  const L = sp.lid;
  const base: Pt = [L.x + L.s / 2, L.y + L.s];
  const dir = 1; // always out past the jar's right side, clear of the step numbers
  // (never above the overlay's top edge: the ∃ step is often the proof's first)
  const lift = Math.max(L.s * 0.45, Math.min(L.s * 0.85, L.y - 2));
  const side = L.s * 0.6 * dir;
  const tip = 118 * dir;
  const a = (tip * Math.PI) / 180;
  const pv: Pt = [base[0] + side, base[1] - lift];
  const mouth: Pt = [pv[0] + L.s * 0.88 * Math.sin(a), pv[1] - L.s * 0.88 * Math.cos(a)];
  const cupY = base[1] + L.s * 0.03;
  o += `<ellipse class="qf-cup" cx="${f1(base[0])}" cy="${f1(cupY)}" rx="${f1(L.s * 0.2)}" ry="${f1(L.s * 0.06)}" fill="#F6E3A6"/>`;
  sp.targets.forEach((t, i) => {
    const end: Pt = [t.x + t.s / 2, t.y + t.s * 0.92];
    const edge = sp.source ? sp.source.x + sp.source.w + 16 : Math.max(mouth[0], end[0]) + 16;
    const d = `M${f1(mouth[0])} ${f1(mouth[1])}C${f1(edge)} ${f1(mouth[1] + 16)} ${f1(edge)} ${f1(end[1] - Math.max(30, (end[1] - mouth[1]) * 0.3))} ${f1(end[0])} ${f1(end[1])}`;
    const st = vars({ d: `${(420 + i * ARRIVE_STAGGER_MS) / 1000}s` });
    const w = Math.max(2.4, t.s * 0.14);
    o += `<path class="qf-ribbon" style="${st}" pathLength="1" d="${d}" fill="none" stroke="${RED.deep}" stroke-width="${f1(w + 1.6)}" stroke-linecap="round"/>`;
    o += `<path class="qf-ribbon" style="${st}" pathLength="1" d="${d}" fill="none" stroke="${RED.body}" stroke-width="${f1(w)}" stroke-linecap="round"/>`;
    o += `<path class="qf-ribbon" style="${st}" pathLength="1" d="${d}" fill="none" stroke="${RED.hi}" stroke-width="${f1(w * 0.35)}" stroke-linecap="round"/>`;
  });
  const b = bottleMarkup(sp.shape, 'ex', L.x, L.y, L.s, L.s).markup;
  o += `<g class="qf-lid" style="${vars({ lift: `${f1(-lift)}px`, side: `${f1(side)}px`, tip: `${tip}deg`, pop: `${f1(L.s * 0.5)}px`, popy: `${f1(-L.s * 0.9)}px` })}"><g class="qf-tip">${b}</g></g>`;
  sp.targets.forEach((t, i) => {
    const st = vars({ d: `${(620 + i * ARRIVE_STAGGER_MS) / 1000}s` });
    const cx = t.x + t.s / 2;
    const y = t.y + t.s * 0.95;
    o += `<ellipse class="qf-pool" style="${st}" cx="${f1(cx)}" cy="${f1(y)}" rx="${f1(t.s * 0.5)}" ry="${f1(t.s * 0.12)}" fill="${RED.body}" stroke="${RED.deep}" stroke-width="1.2"/>`;
    o += `<g class="qf-rise" style="${st}">${pouch(t, sp.n)}</g>`;
    o += `<ellipse class="qf-cinch" style="${st}" cx="${f1(cx)}" cy="${f1(t.y + t.s * 0.17)}" rx="${f1(t.s * 0.3)}" ry="${f1(t.s * 0.09)}" fill="none" stroke="${RED.gold}" stroke-width="${f1(Math.max(1.4, t.s * 0.06))}"/>`;
    o += glint(t.x - t.s * 0.02, t.y + t.s * 0.25, t.s * 0.16, st) + glint(t.x + t.s * 0.98, t.y + t.s * 0.62, t.s * 0.2, st);
  });
  return o + '</svg>';
}

export interface VolSpec {
  width: number;
  height: number;
  /** the bottle's places in the new ∃ step, the lid's own left out */
  places: readonly PBox[];
  shape: BottleShape;
  /** what goes up: a stone's key, a White Stone's shape, or a pouch's numeral */
  subject: { stone: string } | { pearl: BottleShape } | { hidden: number };
}

export function volOverlaySvg(sp: VolSpec): string {
  let o = open('q11vol-ov', sp.width, sp.height);
  const s = sp.subject;
  sp.places.forEach((p, i) => {
    const st = vars({ d: `${(i * ARRIVE_STAGGER_MS) / 1000}s` });
    const X = (k: number) => f1(p.x + p.s * k);
    const Y = (k: number) => f1(p.y + p.s * k);
    const art = 'stone' in s ? species(s.stone, p.x, p.y, p.s, p.s) : 'pearl' in s ? pearlStoneMarkup(s.pearl, p.x, p.y, p.s) : pouch(p, s.hidden);
    o += `<ellipse class="qv-warm" style="${st}" cx="${X(0.5)}" cy="${Y(0.62)}" rx="${f1(p.s * 0.62)}" ry="${f1(p.s * 0.54)}" fill="${RED.body}"/>`;
    o += `<g class="qv-stone" style="${st}">${art}</g>`;
    for (const [k, w, top] of [[0.32, 0.09, -0.42], [0.54, 0.12, -0.55], [0.74, 0.08, -0.36]] as const)
      o += `<path class="qv-curl" style="${st}" pathLength="1" d="M${X(k)} ${Y(0.8)}C${X(k - 0.2)} ${Y(0.55)} ${X(k + 0.2)} ${Y(0.35)} ${X(k)} ${Y(0.08)}S${X(k - 0.14)} ${Y(top + 0.2)} ${X(0.5 + (k - 0.5) * 0.4)} ${Y(top)}" fill="none" stroke="${RED.hi}" stroke-width="${f1(Math.max(1.6, p.s * w))}" stroke-linecap="round"/>`;
    o += `<g class="qv-cloud" style="${st}"><circle cx="${X(0.32)}" cy="${Y(-0.32)}" r="${f1(p.s * 0.17)}" fill="${RED.body}"/><circle cx="${X(0.52)}" cy="${Y(-0.44)}" r="${f1(p.s * 0.23)}" fill="${RED.hi}"/><circle cx="${X(0.72)}" cy="${Y(-0.33)}" r="${f1(p.s * 0.17)}" fill="${RED.body}"/></g>`;
    o += `<g class="qv-glass" style="${st}">${bottleMarkup(sp.shape, 'ex', p.x, p.y, p.s, p.s).markup}</g>`;
  });
  return o + '</svg>';
}
