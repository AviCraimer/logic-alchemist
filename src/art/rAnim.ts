/**
 * RECIPE ANIMATIONS, first batch (design/recipe-anim; the lead's wording, 22 Dec):
 * Conjunction, Separation, Projection, Pelican, Dissolution, and closing the Twin Retorts.
 *
 * Built like qPour.ts and q11Arrive.ts: each animation is ONE absolutely positioned <svg> laid over the proof, in the
 * overlay's own px. It is decoration over a step that is already written, so a tap can remove it at any time. Under
 * reduced motion it is never mounted. Every function returns its markup and how long it plays (`ms`).
 *
 * The thread through all six is gravity: the result FALLS into the space of the new step.
 *  - The argument steps never move: what shakes, slides or falls is a copy drawn over them.
 *  - Everything is drawn where it ENDS. The keyframes only say where a thing comes from (`from { … }`), so the last
 *    frame is the plain markup, and it sits exactly on the new step's own picture. The game hides that picture while
 *    the overlay plays (`.row.ra-wait`) and shows it as the overlay is removed.
 *  - Only transforms and opacity are animated. No ids, gradients, <text> or images.
 *
 * The shared parts (reusable for the cards still to come): takeApart (a vessel's glass, contents and seal apart),
 * faller (a thing that drops into place, with its squash), stampSeal, landingRing, bringDown (an argument that is
 * out of view comes in from the top of the proof).
 */
import { headroom } from './nest';
import { THEME, f1, sparkle } from './svg';
import { type Box, type Node, type Style, layout } from './vessels';

// ---------------------------------------------------------------- times (ms)
/** how long each animation plays when its arguments are in view */
export const RA_MS = { conjunction: 1300, separation: 1260, projection: 1720, pelican: 880, dissolution: 1340, twinRetorts: 1400 } as const;
export type RecipeAnim = keyof typeof RA_MS;
/** extra time when an argument's vessel is out of view and its copy slides in first (Separation, Projection) */
export const RA_BRING_MS = 220;
/** how long Projection's plate takes to slide away again (it is put away gently, once the contents are well on their way down) */
export const RA_PUT_AWAY_MS = 400;
/** the shared beats: a fall, the squash as a thing lands, a seal stamped on, and the short glow everything ends with */
export const RA_FALL_MS = 500;
/** (the squash and the stamp are impacts: they stay quick at any speed of the rest) */
export const RA_SQUASH_MS = 160;
/** a seal's slot: a short beat after the landing (RA_STAMP_BEAT_MS), then it comes down fast */
export const RA_STAMP_MS = 220;
export const RA_STAMP_BEAT_MS = 70;
export const RA_TAIL_MS = 260;
/** the card is put down as the animation starts; this is the length of that put-down
 *  (putdown / sheetdown in styles.css, .26s), after which the card is taken away */
export const RA_CARD_MS = 260;

// ---------------------------------------------------------------- geometry
export interface RBox { x: number; y: number; w: number; h: number }
/** a picture's place in the overlay: where its own (0, 0) is drawn, and its scale against its viewBox */
export interface Frame { x: number; y: number; k: number }
/** what the animation plays on: the overlay's size, the part of the proof in view, and the new step */
export interface Stage {
  width: number;
  height: number;
  /** the proof's visible band, top and bottom, once the new step has come into view */
  band: readonly [number, number];
  /** the new step's row (its landing ring); the goal box when the step is the goal */
  row: RBox;
  /** the new step's picture window: a wide picture is cut here, as its row cuts it (a picture that fits: open to the proof's right edge) */
  port: RBox;
  /** the step is the goal: the goal box already shows the picture, faded, and celebrates afterwards */
  goal?: boolean;
}

/** a vessel taken apart: its glass alone, the things in it, and its seal */
export interface Apart {
  kind: Node['t'];
  w: number;
  h: number;
  /** the room above the vessel's box in its picture (svgFor's headroom) */
  top: number;
  /** the whole picture, as the row draws it */
  whole: string;
  /** the glass alone: no contents and no seal (for a fact: the fact) */
  shell: string;
  /** what stands in it, in reading order, drawn at its place in the picture */
  parts: { x: number; y: number; w: number; h: number; markup: string; node: Node }[];
  seal: { cx: number; cy: number; r: number; markup: string } | null;
  /** the vessel's working parts by name: seal, neck, bulb, bulbs, flame, flask1, flask2, head, beak (see vessels.ts) */
  at: Record<string, number[]>;
}

const kidsOf = (n: Node): Node[] => (n.t === 'and' || n.t === 'or' || n.t === 'imp' || n.t === 'iff' ? [n.a, n.b] : n.t === 'andN' ? n.items : n.t === 'not' ? [n.a] : []);
const withKids = (n: Node, k: Node[]): Node =>
  n.t === 'and' || n.t === 'or' || n.t === 'imp' || n.t === 'iff' ? { ...n, a: k[0]!, b: k[1]! } : n.t === 'andN' ? { ...n, items: k } : n.t === 'not' ? { ...n, a: k[0]! } : n;

/**
 * Takes the TOP vessel of a picture apart. The pieces put back together are the picture svgFor(n, st) draws, to the
 * pixel: the contents are laid out once and stand in the vessel as ready-made boxes that only record their place.
 */
/**
 * A copy must not answer to the game: the hover halos and the invisible hit boxes of the row's own picture are taken out,
 * so that a halo never lights in the overlay and nothing in it can be found by `.qhit`. What is left looks the same.
 */
export const plain = (markup: string): string => markup.replace(/<g class="qhalo"[\s\S]*?<\/g>/g, '').replace(/<rect class="(?:qhit|qhitpad|qplace)"[^>]*\/>/g, '');

export function takeApart(n: Node, st: Style): Apart {
  const full = layout(n, st);
  const top = headroom(full);
  const whole = plain(full.draw(0, top));
  const base = { kind: n.t, w: Math.ceil(full.w), h: Math.ceil(full.h) + top, top, whole };
  const kids = kidsOf(n);
  if (!kids.length) return { ...base, shell: whole, parts: [], seal: null, at: {} };
  const boxes = kids.map((k) => layout(k, st));
  const parts = boxes.map((b, i) => ({ x: 0, y: 0, w: b.w, h: b.h, markup: '', node: kids[i]! }));
  // (Object.create keeps the box's outline, jar and seal reach, which the vessel around it reads)
  const stand = (b: Box, i: number): Box =>
    Object.create(b, { draw: { value: (x: number, y: number) => ((parts[i]!.x = x), (parts[i]!.y = y), (parts[i]!.markup = plain(b.draw(x, y))), '') } }) as Box;
  const probe = withKids(n, boxes.map((b, i): Node => ({ t: 'box', box: stand(b, i), of: kids[i]! })));
  const at: Record<string, number[]> = {};
  const shell = plain(layout(probe, { ...st, bare: true, at: (name, ...v) => void (at[name] = v) }).draw(0, top));
  // the seal is the last thing a vessel draws: what the sealed drawing has more than the bare one
  const sealed = plain(layout(probe, st).draw(0, top));
  const s = at.seal;
  const seal = s && sealed.startsWith(shell) ? { cx: s[0]!, cy: s[1]!, r: s[2]!, markup: sealed.slice(shell.length) } : null;
  return { ...base, shell, parts, seal, at };
}

// ---------------------------------------------------------------- shared parts
const GOLD = THEME.GOLD;
const GLASS = '#DCE8F5';
const ms = (v: number) => `${Math.round(v)}ms`;
const px = (v: number) => `${f1(v)}px`;
const css = (o: Record<string, string>) => Object.entries(o).map(([k, v]) => `--${k}:${v}`).join(';');
/** a picture's markup placed at its frame */
export const placed = (markup: string, f: Frame) => `<g transform="translate(${f1(f.x)} ${f1(f.y)})${f.k === 1 ? '' : ` scale(${f.k.toFixed(4)})`}">${markup}</g>`;
/** a box of a picture (its own coordinates) in the overlay */
export const boxIn = (f: Frame, b: { x: number; y: number; w: number; h: number }): RBox => ({ x: f.x + b.x * f.k, y: f.y + b.y * f.k, w: b.w * f.k, h: b.h * f.k });
const centre = (b: RBox): [number, number] => [b.x + b.w / 2, b.y + b.h / 2];
/**
 * The overlay. Nothing is drawn above the top of the proof's visible band (under a sticky header, or over the bar above the
 * proof): the inner <svg> clips there, as nested <svg> elements do, with no id.
 */
const open = (cls: string, st: Stage) => {
  const y = Math.max(0, Math.min(st.height, st.band[0]));
  return (
    `<svg class="ra-ov ${cls}${st.goal ? ' ra-goal' : ''}" width="${f1(st.width)}" height="${f1(st.height)}" viewBox="0 0 ${f1(st.width)} ${f1(st.height)}" aria-hidden="true" focusable="false" style="position:absolute;left:0;top:0;overflow:visible;pointer-events:none">` +
    `<svg x="0" y="${f1(y)}" width="${f1(st.width)}" height="${f1(Math.max(1, st.height - y))}" viewBox="0 ${f1(y)} ${f1(st.width)} ${f1(Math.max(1, st.height - y))}">`
  );
};
const CLOSE = '</svg></svg>';

/**
 * Cuts markup to a window, as a row cuts a wide picture: a nested <svg> (it clips to its own box, no id needed).
 * `box` is what is drawn, `port` the window it must stay in sideways; where the window does not cut it, it keeps `pad` px
 * of room for its strokes and its squash.
 */
export function cut(markup: string, box: RBox, port: RBox | null, pad = 10): string {
  if (!port) return markup;
  const x0 = Math.max(box.x - pad, port.x);
  const x1 = Math.min(box.x + box.w + pad, port.x + port.w);
  if (x0 <= box.x - pad + 0.5 && x1 >= box.x + box.w + pad - 0.5) return markup; // nothing is cut
  if (x1 <= x0) return '';
  const y0 = box.y - 40;
  const h = box.h + 80;
  return `<svg x="${f1(x0)}" y="${f1(y0)}" width="${f1(x1 - x0)}" height="${f1(h)}" viewBox="${f1(x0)} ${f1(y0)} ${f1(x1 - x0)} ${f1(h)}">${markup}</svg>`;
}

/** where a thing that starts at `from` is first seen: one out of view above the proof comes in at its top edge */
export function entry(from: readonly [number, number], h: number, st: Stage): [number, number] {
  return [from[0], Math.max(from[1], st.band[0] - h - 6)];
}

export interface Fall {
  /** drawn at its last place (overlay px) */
  markup: string;
  /** its box there */
  box: RBox;
  /** the top left corner it starts from */
  from: readonly [number, number];
  /** when it lets go, and how long it falls */
  at: number;
  t?: number;
  /** what it does before it lets go: 'shake' (Conjunction), 'hop' (a small lift), or nothing */
  first?: 'shake' | 'hop';
  /** its size at the start against its size at the end (the retorts' small seals), grown about its centre as it falls */
  grow?: number;
  /** no squash on landing (a second copy that lands on the first) */
  soft?: boolean;
  /** when its shake or hop starts (0 unless the animation waits for the proof to settle) */
  firstAt?: number;
}

/**
 * A thing that falls into its place. Two nested groups carry it, sideways at an even pace and down with gravity, so it
 * drops in an arc; a third squashes it once as it lands.
 */
export function faller(f: Fall, st: Stage): string {
  const t = f.t ?? RA_FALL_MS;
  const [sx, sy] = entry(f.from, f.box.h, st);
  const [cx, cy] = centre(f.box);
  const v = css({ dx: px(sx - f.box.x), dy: px(sy - f.box.y), d: ms(f.at), t: ms(t) });
  let m = f.markup;
  if (f.first) m = `<g class="ra-${f.first}" style="${f.firstAt ? `--h:${ms(f.firstAt)};` : ''}transform-origin:${px(cx)} ${px(cy)}">${m}</g>`;
  if (f.grow && f.grow !== 1) m = `<g class="ra-grow" style="transform-origin:${px(cx)} ${px(cy)};--s:${f.grow.toFixed(3)}">${m}</g>`;
  if (!f.soft) m = `<g class="ra-sq" style="transform-origin:${px(cx)} ${px(f.box.y + f.box.h)}">${m}</g>`;
  return chute(`<g class="ra-fx" style="${v}"><g class="ra-fy">${m}</g></g>`, Math.min(sx, f.box.x), st);
}

/**
 * What falls into the new step is never drawn to the right of the step's picture window: a thing that lands in a part of a
 * wide picture that is scrolled out of view drops out of sight at the window's edge, as the row cuts the picture itself.
 * (`left`: how far left it starts; that side stays open, so an argument further out in the proof is seen leaving its row.)
 */
export function chute(markup: string, left: number, st: Stage): string {
  const x0 = Math.min(st.port.x, left) - 16;
  const w = st.port.x + st.port.w - x0;
  if (w <= 0) return '';
  return `<svg x="${f1(x0)}" y="0" width="${f1(w)}" height="${f1(st.height)}" viewBox="${f1(x0)} 0 ${f1(w)} ${f1(st.height)}">${markup}</svg>`;
}

/** the new step's row answers the landing: one gold ring that fades (not on the goal box: it celebrates itself) */
export function landingRing(st: Stage, at: number): string {
  if (st.goal) return '';
  const r = st.row;
  return `<rect class="ra-ring" style="${css({ d: ms(at) })};transform-origin:${px(r.x + r.w / 2)} ${px(r.y + r.h / 2)}" x="${f1(r.x)}" y="${f1(r.y)}" width="${f1(r.w)}" height="${f1(r.h)}" rx="14" fill="${GOLD}" fill-opacity=".07" stroke="${GOLD}" stroke-width="2.5"/>`;
}

/** two small puffs of dust thrown out sideways where a thing lands */
export function dust(box: RBox, at: number, st: Stage): string {
  const y = box.y + box.h - 2;
  const puff = (x: number, dir: 1 | -1) =>
    `<path class="ra-dust" style="${css({ d: ms(at), x: px(dir * 12) })}" d="M${f1(x)} ${f1(y)}q${f1(dir * 5)} -5 ${f1(dir * 10)} 0" fill="none" stroke="${GLASS}" stroke-width="2" stroke-linecap="round"/>`;
  return cut(puff(box.x + 2, -1) + puff(box.x + box.w - 2, 1), { x: box.x - 16, y: box.y, w: box.w + 32, h: box.h }, st.port, 0);
}

/** a wax seal stamped on: it comes down large and fast, and the wax throws one ring */
export function stampSeal(a: Apart, f: Frame, at: number, st: Stage): string {
  if (!a.seal) return '';
  const s = a.seal;
  const [cx, cy, r] = [f.x + s.cx * f.k, f.y + s.cy * f.k, s.r * f.k];
  if (cx - r > st.port.x + st.port.w) return ''; // scrolled right out of the row's window
  const o = `transform-origin:${px(cx)} ${px(cy)}`;
  // (a seal at the window's edge is cut there, as the row cuts it)
  return chute(
    `<circle class="ra-stampring" style="${css({ d: ms(at + RA_STAMP_MS) })};${o}" cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r * 1.15)}" fill="none" stroke="${THEME.WAX}" stroke-width="${f1(Math.max(2, r * 0.22))}"/>` +
      `<g class="ra-stamp" style="${css({ d: ms(at), up: px(-r * 1.6) })};${o}">${placed(s.markup, f)}</g>`,
    cx - r * 3,
    st,
  );
}

/**
 * An argument whose vessel is out of view comes to the player: its picture slides in under the top edge of the proof on a
 * plate (so it reads as a step, not as loose glass), stays while the animation needs it, and slides away again.
 * Returns the frame it stands at, to play the animation on.
 */
export function bringDown(a: Apart, f: Frame, st: Stage, leave: number, room = 0, draw?: (frame: Frame) => string, gentle = false): { frame: Frame; markup: string; plate: NonNullable<Played['plate']> } {
  // `gentle`: it is put away slowly (RA_PUT_AWAY_MS, eased) instead of whisked off
  // `room`: clear space the animation needs above the picture (Separation's part comes out over the neck)
  const frame: Frame = { x: f.x, y: st.band[0] + 16 + room, k: f.k };
  const GUT = 34; // the step number's gutter, as in a row
  const b: RBox = { x: frame.x - GUT - 8, y: frame.y - 8, w: a.w * f.k + GUT + 18, h: a.h * f.k + 16 };
  const dy = -(b.h + room + 28);
  const plate =
    `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" rx="12" fill="#1E1A27" stroke="${GOLD}" stroke-opacity=".75" stroke-width="1.5"/>` +
    `<path d="M${f1(frame.x - 8)} ${f1(b.y + 8)}V${f1(b.y + b.h - 8)}" stroke="#5E536B" stroke-width="1.5"/>`;
  // The proof behind the plate dims while the plate is out, down to the new step (which stays lit: the result lands
  // there). The plate then reads as one step brought forward, not as one more vessel among the ones it happens to cover.
  const dimTo = Math.min(st.band[1], st.row.y - 8);
  const dim = dimTo > st.band[0] ? `<rect class="ra-dim${gentle ? ' ra-put' : ''}" style="${css({ d: ms(leave) })}" x="0" y="${f1(st.band[0])}" width="${f1(st.width)}" height="${f1(dimTo - st.band[0])}" fill="#0F0C15"/>` : '';
  return { frame, markup: `${dim}<g class="ra-bring${gentle ? ' ra-put' : ''}" style="${css({ dy: px(dy), d: ms(leave) })}">${plate}${draw ? draw(frame) : placed(a.whole, frame)}</g>`, plate: { x: b.x, y: b.y, h: b.h, dy, leave, gentle } };
}
/**
 * Is this picture in view, to play on where it stands? Only if ALL of it is inside the part of the proof in view once
 * the proof has settled (`st.band`): a vessel half under the top of the proof is not in view, because the head, the
 * beak or the neck the animation plays on is the half that is hidden. (It then plays on a plate: bringDown.)
 */
export const inView = (a: Apart, f: Frame, st: Stage): boolean => f.y >= st.band[0] && f.y + a.h * f.k <= st.band[1];

/**
 * Where the proof settles for an animation. All heights are on screen, before any scrolling; `by` is how far the proof
 * then scrolls (positive: its contents move up).
 *  - `band`: the part of the proof in view once everything has settled: under the bar above it and any sticky header,
 *    above the dock as it stands once the card is put down, margins taken off;
 *  - `step`: the new step's row, which must end up in view;
 *  - `wants`: what the animation plays on (top, bottom), most wanted first: e.g. Separation's flask with the room above
 *    its neck, then the flask alone. The first that fits in the band together with the new step is shown;
 *  - `lim`: how far the proof can scroll, up (≤ 0) and down (≥ 0);
 *  - `plate`: if nothing fits, a plate this tall will stand under the top of the band: the new step keeps clear of it.
 * Returns the scroll, and which of `wants` is in view after it (-1: none; the animation then uses its plate).
 * The proof moves as little as it can: not at all if everything is already in view.
 */
export function settle(q: { band: readonly [number, number]; step: readonly [number, number]; wants: readonly (readonly [number, number])[]; lim: readonly [number, number]; plate?: number }): { by: number; shown: number } {
  const [T, B] = q.band;
  const [n0, n1] = q.step;
  const clamp = (v: number) => Math.max(q.lim[0], Math.min(q.lim[1], v));
  for (let i = 0; i < q.wants.length; i++) {
    const s0 = Math.min(n0, q.wants[i]![0]);
    const s1 = Math.max(n1, q.wants[i]![1]);
    if (s1 - s0 > B - T) continue;
    const by = clamp(s1 > B ? s1 - B : s0 < T ? s0 - T : 0);
    if (s0 - by >= T - 0.5 && s1 - by <= B + 0.5) return { by, shown: i };
  }
  // the step alone (one taller than the band shows its top: a flask's neck and seal are there, and things fall in from above)
  let by = clamp(n1 - n0 > B - T ? n0 - T : n1 > B ? n1 - B : n0 < T ? n0 - T : 0);
  if (q.plate && n1 - n0 <= B - T && n0 - by < T + q.plate) by = clamp(n1 - B);
  return { by, shown: -1 };
}

// ---------------------------------------------------------------- the six
/** an argument step: its picture taken apart, where it is drawn, and its row's picture window */
export interface Src { apart: Apart; frame: Frame; port?: RBox }
/** the new step: its picture taken apart and where it is drawn */
export interface Dst { apart: Apart; frame: Frame }
export interface Played {
  markup: string;
  ms: number;
  /** when the result lets go and starts to fall (for the tests) */
  fallAt?: number;
  /** an argument was brought down on a plate: where its step number goes (the game writes it: the art has no text) */
  plate?: { x: number; y: number; h: number; dy: number; leave: number; /** it leaves gently (the step number beside it too) */ gentle?: boolean };
  /** the first argument's picture is drawn in the overlay, taken apart: the game hides the row's own while this plays */
  apart?: boolean;
  /** Separation: the way the part takes (for the tests) */
  path?: SepPath;
}

const wholeBox = (s: { apart: Apart; frame: Frame }): RBox => boxIn(s.frame, { x: 0, y: s.apart.top, w: s.apart.w, h: s.apart.h - s.apart.top });
const isFlask = (a: Apart) => a.kind === 'and' || a.kind === 'andN';
/** the new vessel's glass, standing empty in the new row (the goal box already shows its own) */
const emptyVessel = (made: Dst, st: Stage, cls = 'ra-shell', v = '') => (st.goal ? '' : `<g class="${cls}" style="${v}">${cut(placed(made.apart.shell, made.frame), wholeBox(made), st.port, 14)}</g>`);

/**
 * Conjunction (∧I): the two steps shake a bit and fall down into the empty flask. Then the ∧ seal stamps on.
 * On the order-free levels an argument that is itself a flask gives up its facts one by one: the new flask holds them all.
 */
/** `order`: for each thing in the new flask, which of the arguments' loose things it is (the goal box may hold them in another order) */
export function conjunctionOverlay(sp: { stage: Stage; args: readonly Src[]; made: Dst; order?: readonly number[] }): Played {
  const { stage: st, made } = sp;
  // each argument is one thing in the new flask, unless the new flask holds the arguments' own facts side by side
  const loose = sp.args.flatMap((a) => (isFlask(a.apart) ? a.apart.parts.map((p) => boxIn(a.frame, p)) : [wholeBox(a)]));
  const srcs = loose.length === made.apart.parts.length ? loose : sp.args.map(wholeBox);
  const n = made.apart.parts.length;
  const SHAKE = 220;
  const gap = n > 1 ? Math.min(100, 200 / (n - 1)) : 0;
  let o = open('ra-conj', st) + emptyVessel(made, st);
  let last = 0;
  made.apart.parts.forEach((p, i) => {
    const s = srcs[sp.order?.[i] ?? i] ?? srcs[srcs.length - 1]!;
    const at = SHAKE + i * gap;
    last = at + RA_FALL_MS;
    o += faller({ markup: placed(p.markup, made.frame), box: boxIn(made.frame, p), from: [s.x, s.y], at, first: 'shake' }, st);
  });
  o += stampSeal(made.apart, made.frame, last, st) + landingRing(st, last + RA_STAMP_MS);
  return { markup: o + CLOSE, ms: last + RA_STAMP_MS + RA_TAIL_MS };
}

/** a CSS cubic-bezier(x1, y1, x2, y2) as a function of time 0…1 (the paths below are worked out with the curves the keyframes use) */
export function bezier(x1: number, y1: number, x2: number, y2: number): (s: number) => number {
  const at = (a: number, b: number, u: number) => 3 * a * u * (1 - u) ** 2 + 3 * b * u * u * (1 - u) + u ** 3;
  return (s) => {
    if (s <= 0) return 0;
    if (s >= 1) return 1;
    let [lo, hi] = [0, 1];
    for (let i = 0; i < 30; i++) {
      const u = (lo + hi) / 2;
      if (at(x1, x2, u) < s) lo = u;
      else hi = u;
    }
    return at(y1, y2, (lo + hi) / 2);
  };
}
/** the curves of a fall: down with gravity, sideways at an even pace (ra-fy, ra-fx), and Separation's two sideways legs */
const FALL_Y = [0.5, 0, 0.95, 0.55] as const;
const OVER_X = [0.2, 0.7, 0.4, 1] as const;
const TUCK_X = [0.45, 0, 0.55, 1] as const;

/** the way a separated part takes from the flask's neck to the new step: over one shoulder, down past the outside of the glass, and in */
export interface SepPath {
  /** where the copy stands once it is out of the neck, where it falls past the glass (its left edge), and where it lands (top left corners) */
  up: readonly [number, number];
  outX: number;
  dest: readonly [number, number];
  /** which shoulder it goes over: -1 left, 1 right; 0: no room on either side, so it drops behind the flask and is seen again under it */
  side: -1 | 0 | 1;
  /** when it lets go, how long it falls, how long it takes over the shoulder, and when and for how long it comes in under the flask */
  at: number;
  t: number;
  over: number;
  tuckAt: number;
  tuck: number;
}
/** where the copy's top left corner is at time `ms` (side ≠ 0) */
export function sepAt(p: SepPath, ms: number): [number, number] {
  const part = (c: readonly [number, number, number, number], from: number, len: number) => bezier(...c)((ms - from) / Math.max(1, len));
  const x = p.up[0] + (p.outX - p.up[0]) * part(OVER_X, p.at, p.over) + (p.dest[0] - p.outX) * part(TUCK_X, p.tuckAt, p.tuck);
  return [x, p.up[1] + (p.dest[1] - p.up[1]) * part(FALL_Y, p.at, p.t)];
}

/** Separation's beats, from the moment the flask is ready (ms) */
const SEP = { lift: 200, glowAt: 60, riseAt: 150, rise: 350, out: 500, settle: 880, settleEarly: 620 } as const;

/**
 * Separation (∧E): the flask opens at the neck, and the part you chose slides out and then falls into the space of the
 * new step. The ∧ seal lifts off the neck like a stopper and hovers; the chosen fact glows, and a copy of it comes up
 * out of the neck at full size, goes over the shoulder of the flask and falls past the OUTSIDE of the glass into the new
 * step; the seal settles back as it lands. The flask is drawn here, taken apart, for as long as this plays
 * (`Played.apart`: the game hides the row's own picture meanwhile, which is the same pixels).
 * A flask out of view comes down from the top of the proof first.
 */
/** `hold`: wait this long first (the proof is settling, to bring the flask into view) */
export function separationOverlay(sp: { stage: Stage; flask: Src; pick: number; made: Dst; hold?: number }): Played {
  const { stage: st, made } = sp;
  const a = sp.flask.apart;
  let o = open('ra-sep', st);
  let f = sp.flask.frame;
  const box = wholeBox(made);
  const part = a.parts[sp.pick] ?? a.parts[0];
  const { neck, bulb } = a.at;
  if (!part || !neck || !bulb || !a.seal) {
    // not a flask after all: the step simply falls
    o += faller({ markup: placed(made.apart.whole, made.frame), box, from: [f.x, f.y + a.top * f.k], at: 120, first: 'hop' }, st) + landingRing(st, 120 + RA_FALL_MS);
    return { markup: o + CLOSE, ms: 120 + RA_FALL_MS + RA_TAIL_MS };
  }
  const far = !inView(a, f, st);
  const t0 = (sp.hold ?? 0) + (far ? RA_BRING_MS : 0);
  const port = far ? null : (sp.flask.port ?? null);
  if (far) f = { x: f.x, y: st.band[0] + 16 + box.h + 6, k: f.k }; // where bringDown stands it (room above for the part)
  const at = t0 + SEP.out;
  const T = RA_FALL_MS;
  const land = at + T;

  // ---- the flask, open: its glass, what is in it, and the seal lifted off like a stopper
  const [nx, ny] = [f.x + neck[0]! * f.k, f.y + neck[1]! * f.k];
  const [bx, by, brx, bry] = [f.x + bulb[0]! * f.k, f.y + bulb[1]! * f.k, bulb[2]! * f.k, bulb[3]! * f.k];
  const p0 = boxIn(f, part);
  const up: [number, number] = [nx - box.w / 2, Math.max(ny - box.h - 2, st.band[0] + 2)];
  // which shoulder: the one on the new step's side, if the copy has room to fall past the glass there; else the other
  const GAP = 6;
  const outL = bx - brx - GAP - box.w;
  const outR = bx + brx + GAP;
  const roomL = outL >= Math.max(2, (port?.x ?? f.x) - 46);
  const roomR = outR + box.w <= st.port.x + st.port.w;
  const want = box.x + box.w / 2 <= bx ? -1 : 1;
  const side: -1 | 0 | 1 = (want < 0 ? roomL : roomR) ? want : (want < 0 ? roomR : roomL) ? (-want as -1 | 1) : 0;
  const s = a.seal;
  const [sx, sy, sr] = [f.x + s.cx * f.k, f.y + s.cy * f.k, s.r * f.k];
  const away = side < 0 ? 1 : -1; // the stopper waits on the other side
  const lift = css({ lx: px(away * Math.min(sr * 2.6, box.w / 2 + sr * 0.9 + 2)), ly: px(-sr * 1.2), a: `${away * 16}deg`, d: ms(t0), d2: ms(t0 + (far ? SEP.settleEarly : SEP.settle)) });
  const g = boxIn(f, { x: part.x - 3, y: part.y - 3, w: part.w + 6, h: part.h + 6 });
  const flask = (fr: Frame) =>
    placed(a.shell, fr) +
    a.parts.map((q) => placed(q.markup, fr)).join('') +
    `<rect class="ra-pick" style="${css({ d: ms(t0 + SEP.glowAt) })};transform-origin:${px(g.x + g.w / 2)} ${px(g.y + g.h / 2)}" x="${f1(g.x)}" y="${f1(g.y)}" width="${f1(g.w)}" height="${f1(g.h)}" rx="${f1(Math.min(12, g.h / 2))}" fill="${GOLD}" fill-opacity=".16" stroke="${GOLD}" stroke-width="2"/>` +
    `<g class="ra-lift" style="${lift};transform-origin:${px(sx)} ${px(sy)}">${placed(s.markup, fr)}</g>`;
  let plate: Played['plate'];
  if (far) {
    const b = bringDown(a, sp.flask.frame, st, t0 + SEP.settleEarly + 160, box.h + 6, flask);
    o += b.markup;
    plate = b.plate;
  } else o += cut(flask(f), boxIn(f, { x: 0, y: 0, w: a.w, h: a.h }), port, 14);

  // ---- the copy: sideways under the neck and up through it (it narrows a little to pass), then out
  const copy =
    `<g class="ra-show" style="${css({ d: ms(t0 + SEP.riseAt) })}">` +
    `<g class="ra-rise" style="${css({ rx: px(p0.x - up[0]), ry: '0px', d: ms(t0 + SEP.riseAt), t: ms(SEP.rise * 0.6) })}">` +
    `<g class="ra-rise" style="${css({ rx: '0px', ry: px(p0.y - up[1]), d: ms(t0 + SEP.riseAt + SEP.rise * 0.25), t: ms(SEP.rise * 0.75) })}">` +
    `<g class="ra-narrow" style="${css({ d: ms(t0 + SEP.riseAt + SEP.rise * 0.25), t: ms(SEP.rise * 0.75) })};transform-origin:${px(box.x + box.w / 2)} ${px(box.y + box.h / 2)}">${placed(made.apart.whole, made.frame)}</g></g></g></g>`;
  const squash = (m: string) => `<g class="ra-sq" style="transform-origin:${px(box.x + box.w / 2)} ${px(box.y + box.h)}">${m}</g>`;
  let path: SepPath;
  if (side) {
    // over the shoulder (sideways first: the fall is slow to start), down past the glass, and in under the flask once it is past
    const outX = side < 0 ? outL : outR;
    const dy = box.y - up[1];
    // it comes in under the flask as early as it can without touching the glass (a new step right under the flask leaves
    // it little room: then it comes in late and fast)
    const fy = bezier(...FALL_Y);
    const touches = (q: SepPath): boolean => {
      for (let ms2 = q.at; ms2 <= q.at + q.t; ms2 += 4) {
        const [x, y] = sepAt(q, ms2);
        const nx2 = Math.min(Math.max(bx, x - 1), x + box.w + 1);
        const ny2 = Math.min(Math.max(by, y - 1), y + box.h + 1);
        if (((nx2 - bx) / brx) ** 2 + ((ny2 - by) / bry) ** 2 < 1) return true;
      }
      return false;
    };
    // (not before its top is level with the middle of the bulb, where the glass is widest)
    const clear = Math.min(0.9, Math.max(0, (by - up[1]) / Math.max(1, dy)));
    let s0 = 0;
    while (s0 < 0.9 && fy(s0) < clear) s0 += 0.01;
    path = { up, outX, dest: [box.x, box.y], side, at, t: T, over: T * 0.5, tuckAt: land - 60, tuck: 60 };
    for (let s2 = Math.max(s0, 0.3); s2 <= 0.88; s2 += 0.02) {
      const tuck = (1 - s2) * T;
      const q = { ...path, tuckAt: land - tuck, tuck };
      if (!touches(q)) {
        path = q;
        break;
      }
    }
    const tuck = path.tuck;
    o += chute(
      `<g class="ra-tuck" style="${css({ dx: px(outX - box.x), d: ms(path.tuckAt), t: ms(tuck) })}">` +
        `<g class="ra-over" style="${css({ dx: px(up[0] - outX), d: ms(at), t: ms(path.over) })}">` +
        `<g class="ra-fy" style="${css({ dy: px(up[1] - box.y), d: ms(at), t: ms(T) })}">${squash(copy)}</g></g></g>`,
      Math.min(outX, up[0], box.x, p0.x),
      st,
    );
  } else {
    // no room beside the glass (a flask wider than the screen): the copy comes out, tips over and is gone behind the flask;
    // it is seen again under the flask, falling into the new step
    path = { up, outX: up[0], dest: [box.x, box.y], side, at, t: T, over: 0, tuckAt: land, tuck: 0 };
    const floor = by + bry + 3;
    const out = `<g class="ra-gone" style="${css({ d: ms(at) })}"><g transform="translate(${f1(up[0] - box.x)} ${f1(up[1] - box.y)})">${copy}</g></g>`;
    o += cut(out, { x: Math.min(up[0], p0.x), y: up[1], w: Math.abs(up[0] - p0.x) + box.w, h: p0.y + box.h - up[1] }, port, 6);
    const under = faller({ markup: placed(made.apart.whole, made.frame), box, from: [box.x + (up[0] - box.x) * 0.12, floor - box.h], at: at + 120, t: T - 120 }, st);
    o += `<svg x="0" y="${f1(floor)}" width="${f1(st.width)}" height="${f1(Math.max(1, st.height - floor))}" viewBox="0 ${f1(floor)} ${f1(st.width)} ${f1(Math.max(1, st.height - floor))}">${under}</svg>`;
  }
  o += dust(box, land, st) + landingRing(st, land);
  return { markup: o + CLOSE, ms: land + RA_TAIL_MS, fallAt: at, plate, apart: !far, path };
}

/** Projection's beats, from the moment the alembic is ready (ms): the flame is up first, then the steam has a run of its own */
export const PROJ = { steamAt: 260, run: 560 } as const;

/**
 * Projection (→E): the alembic's flame flares and steam shoots through the tube to the other side. This pushes the
 * contents out and they fall into the new step. An alembic out of view comes down from the top of the proof first, and stays until the contents are well on their way.
 * The second argument does not travel: its picture answers with one ring as the flame flares.
 *
 * The steam is the main event, and it reads in order: the flame goes up and stays up; steam gathers in the head; a soft
 * white front runs the length of the beak, the tube lit white behind it, wisps left along the way; it passes under the
 * → seal (which hops) and bursts in the receiver; only then do the contents move.
 */
/** `hold`: wait this long first (the proof is settling, to bring the alembic into view) */
export function projectionOverlay(sp: { stage: Stage; alembic: Src; fact?: RBox | null; made: Dst; hold?: number }): Played {
  const { stage: st, made } = sp;
  const a = sp.alembic.apart;
  let o = open('ra-proj', st);
  let f = sp.alembic.frame;
  let t0 = sp.hold ?? 0;
  const T = RA_FALL_MS;
  let port = sp.alembic.port ?? null;
  const PUSH = PROJ.steamAt + PROJ.run; // the steam arrives: the contents move
  const far0 = !inView(a, f, st);
  if (far0) {
    f = { x: f.x, y: st.band[0] + 16, k: f.k }; // where bringDown stands it
    t0 += RA_BRING_MS;
    port = null;
  }
  let acts = ''; // what plays on the alembic and after it (the plate, if there is one, goes under all of it)
  const box = wholeBox(made);
  const out = a.parts[1];
  const { flame, beak, flask2, head } = a.at;
  if (!out || !flame || !beak || !flask2 || !head) {
    o += faller({ markup: placed(made.apart.whole, made.frame), box, from: [f.x, f.y + a.top * f.k], at: 120, first: 'hop' }, st) + landingRing(st, 120 + RA_FALL_MS);
    return { markup: o + CLOSE, ms: 120 + RA_FALL_MS + RA_TAIL_MS };
  }
  const P = (x: number, y: number): [number, number] => [f.x + x * f.k, f.y + y * f.k];
  if (sp.fact) {
    const r = sp.fact;
    acts += `<rect class="ra-pulse" style="${css({ d: ms(t0) })};transform-origin:${px(r.x + r.w / 2)} ${px(r.y + r.h / 2)}" x="${f1(r.x - 5)}" y="${f1(r.y - 5)}" width="${f1(r.w + 10)}" height="${f1(r.h + 10)}" rx="10" fill="none" stroke="#FFB45C" stroke-width="2.5"/>`;
  }
  // the flame flares, and burns high for as long as the steam runs: a larger flame over the alembic's own, a glow on the bench
  const [fx, fy] = P(flame[0]!, flame[1]!);
  const hh = flame[2]! * f.k * 1.15;
  const w = hh * 0.55;
  const tongue = (k: number, col: string) =>
    `<path d="M${f1(fx)} ${f1(fy - hh * k)}C${f1(fx + w * k)} ${f1(fy - hh * k * 0.45)} ${f1(fx + w * k * 0.7)} ${f1(fy)} ${f1(fx)} ${f1(fy)}C${f1(fx - w * k * 0.7)} ${f1(fy)} ${f1(fx - w * k)} ${f1(fy - hh * k * 0.45)} ${f1(fx)} ${f1(fy - hh * k)}Z" fill="${col}"/>`;
  let fire = `<ellipse class="ra-glow" style="${css({ d: ms(t0) })};transform-origin:${px(fx)} ${px(fy)}" cx="${f1(fx)}" cy="${f1(fy)}" rx="${f1(hh * 1.5)}" ry="${f1(hh * 0.7)}" fill="#FF8A2C"/>`;
  fire += `<g class="ra-flare" style="${css({ d: ms(t0) })};transform-origin:${px(fx)} ${px(fy)}">${tongue(1, '#FF8A2C')}${tongue(0.55, '#FFE27A')}</g>`;

  // ---- the steam
  const [bx, by] = P(beak[0]!, beak[1]!);
  const [mx, my] = P(beak[2]!, beak[3]!);
  const [hx, hy] = P(head[0]!, head[1]!);
  const hw = head[2]! * f.k;
  const [qx, qy] = P(flask2[0]!, flask2[1]!);
  const qr = flask2[2]! * f.k;
  const len = Math.hypot(mx - bx, my - by);
  const deg = (Math.atan2(my - by, mx - bx) * 180) / Math.PI;
  const u = Math.max(1, f.k);
  const sAt = t0 + PROJ.steamAt;
  const WHITE = '#FFFFFF';
  // it gathers in the head: a white cloud swells under the dome just before it leaves
  let steam = `<ellipse class="ra-gather" style="${css({ d: ms(sAt - 160) })};transform-origin:${px(hx)} ${px(hy + 2 * u)}" cx="${f1(hx)}" cy="${f1(hy + 2 * u)}" rx="${f1(hw * 0.8)}" ry="${f1(Math.min(10 * u, Math.max(6 * u, hw * 0.34)))}" fill="${WHITE}"/>`;
  // the tube fills white from the head to the receiver's mouth, a little wider than the glass, and stays lit until the burst
  const tw = 9 * u;
  steam +=
    `<g transform="translate(${f1(bx)} ${f1(by)}) rotate(${deg.toFixed(2)})">` +
    `<rect class="ra-run" style="${css({ d: ms(sAt), t: ms(PROJ.run), d2: ms(sAt + PROJ.run) })}" x="0" y="${f1(-tw / 2)}" width="${f1(len)}" height="${f1(tw)}" rx="${f1(tw / 2)}" fill="${WHITE}"/></g>`;
  // wisps left behind along the beak as the front passes (clear of the seal in the middle): the same curl as the vapour
  // marks in the alembic's head, rising off the tube and fading
  [0.12, 0.28, 0.72, 0.9].forEach((k, i) => {
    const [wx, wy] = [bx + (mx - bx) * k, by + (my - by) * k - tw * 0.5];
    const c = 2.6 * u;
    steam += `<path class="ra-wisp" style="${css({ d: ms(sAt + PROJ.run * k + 30), x: px(i % 2 ? 3 : -3) })};transform-origin:${px(wx)} ${px(wy)}" d="M${f1(wx)} ${f1(wy)}q${f1(c)} ${f1(-c)} 0 ${f1(-2 * c)}q${f1(-c)} ${f1(-c)} 0 ${f1(-2 * c)}q${f1(c)} ${f1(-c)} 0 ${f1(-2 * c)}" fill="none" stroke="${WHITE}" stroke-width="${f1(2 * u)}" stroke-linecap="round"/>`;
  });
  // the front: a soft white head of steam, wider than the tube, that runs its whole length
  const front =
    `<circle cx="${f1(mx)}" cy="${f1(my)}" r="${f1(13 * u)}" fill="${WHITE}" fill-opacity=".2"/>` +
    `<circle cx="${f1(mx)}" cy="${f1(my)}" r="${f1(9 * u)}" fill="${WHITE}" fill-opacity=".45"/>` +
    `<circle cx="${f1(mx)}" cy="${f1(my)}" r="${f1(5.5 * u)}" fill="${WHITE}"/>`;
  steam += `<g class="ra-front" style="${css({ d: ms(sAt), t: ms(PROJ.run), x: px(bx - mx), y: px(by - my) })}"><g class="ra-frontin" style="transform-origin:${px(mx)} ${px(my)}">${front}</g></g>`;
  // the → seal sits on the tube: the steam goes under it, and it hops as the steam passes
  if (a.seal) {
    const [sx, sy] = P(a.seal.cx, a.seal.cy);
    const k = Math.min(1, Math.max(0, len ? ((sx - bx) * (mx - bx) + (sy - by) * (my - by)) / (len * len) : 0.5));
    // (the copy is there only while the tube is lit: on a plate there is nothing under it before or after)
    steam += `<g class="ra-lidon" style="${css({ d: ms(sAt), t: ms(PROJ.run + 160) })}"><g class="ra-lid" style="${css({ d: ms(sAt + PROJ.run * k - 70) })};transform-origin:${px(sx)} ${px(sy)}">${placed(a.seal.markup, f)}</g></g>`;
  }
  // it bursts into the receiver: a white cloud fills the bulb, and a ring runs out
  const burst = `${css({ d: ms(t0 + PUSH - 20) })};transform-origin:${px(qx)} ${px(qy)}`;
  steam += `<circle class="ra-cloud" style="${burst}" cx="${f1(qx)}" cy="${f1(qy)}" r="${f1(qr * 0.92)}" fill="${WHITE}"/>`;
  steam += `<circle class="ra-burst" style="${burst}" cx="${f1(qx)}" cy="${f1(qy)}" r="${f1(qr * 0.9)}" fill="none" stroke="${WHITE}" stroke-width="${f1(2.5 * u)}"/>`;
  acts += cut(fire + steam, boxIn(f, { x: 0, y: 0, w: a.w, h: a.h }), port, 16);

  // the contents: pushed out past the receiver's far side as the steam arrives, then down
  const p0 = boxIn(f, out);
  const far: [number, number] = [p0.x + qr * 0.95, p0.y - 8];
  const pushed = `<g class="ra-push" style="${css({ rx: px(p0.x - far[0]), ry: px(p0.y - far[1]), d: ms(t0 + PUSH), t: ms(160) })}">${placed(made.apart.whole, made.frame)}</g>`;
  const at = t0 + PUSH + 140;
  acts += faller({ markup: pushed, box, from: far, at, t: T }, st) + dust(box, at + T, st) + landingRing(st, at + T);
  let plate: Played['plate'];
  if (far0) {
    // The plate stays, at rest, through the whole steam run, the burst and the contents jumping out. It is put away only
    // once the contents are well on their way down (their top below the bottom of the receiver, and not before the
    // burst has cleared), and gently; it may still be leaving as they land, and the ring does not wait for it.
    const clear = Math.min(0.9, (2 * qr + 8) / Math.max(1, box.y - far[1]));
    const fallen = bezier(...FALL_Y);
    let s = 0;
    while (s < 0.9 && fallen(s) < clear) s += 0.01;
    const leave = at + Math.min(340, Math.max(280, s * T));
    const b = bringDown(a, sp.alembic.frame, st, leave, 0, undefined, true);
    o += b.markup;
    plate = b.plate;
  }
  return { markup: o + acts + CLOSE, ms: at + T + RA_TAIL_MS, fallAt: at, plate };
}

/** Pelican (R): the copy of the argument step simply falls into the new step. */
export function pelicanOverlay(sp: { stage: Stage; from: Src; made: Dst }): Played {
  const { stage: st, made } = sp;
  const box = wholeBox(made);
  const s = wholeBox(sp.from);
  const at = 120;
  const o = open('ra-pel', st) + faller({ markup: placed(made.apart.whole, made.frame), box, from: [s.x, s.y], at, first: 'hop' }, st) + dust(box, at + RA_FALL_MS, st) + landingRing(st, at + RA_FALL_MS);
  return { markup: o + CLOSE, ms: at + RA_FALL_MS + RA_TAIL_MS };
}

/**
 * Dissolution (∨I): the argument step falls into the new step, and as it hits, the dumbbell flask dissolves in around it
 * with the other side already filled. Then the ∨ seal stamps between them. `side`: the bulb the argument lands in.
 */
export function dissolutionOverlay(sp: { stage: Stage; from: Src; made: Dst; side: 0 | 1 }): Played {
  const { stage: st, made } = sp;
  const m = made.apart;
  const mine = m.parts[sp.side];
  const other = m.parts[1 - sp.side];
  const s = wholeBox(sp.from);
  let o = open('ra-diss', st);
  if (!mine || !other) {
    const box = wholeBox(made);
    o += faller({ markup: placed(m.whole, made.frame), box, from: [s.x, s.y], at: 120, first: 'hop' }, st) + landingRing(st, 120 + RA_FALL_MS);
    return { markup: o + CLOSE, ms: 120 + RA_FALL_MS + RA_TAIL_MS };
  }
  const box = boxIn(made.frame, mine);
  const [cx, cy] = centre(box);
  const at = 100;
  const hit = at + RA_FALL_MS;
  // the glass and the other side spread out from where it lands
  const v = `${css({ d: ms(hit) })};transform-origin:${px(cx)} ${px(cy)}`;
  o += emptyVessel(made, st, 'ra-bloom', v);
  if (!st.goal) o += `<g class="ra-bloom" style="${v}">${cut(placed(other.markup, made.frame), boxIn(made.frame, other), st.port)}</g>`;
  const rip = Math.max(box.w, box.h) * 0.75;
  o += cut(`<circle class="ra-ripple" style="${v}" cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(rip)}" fill="none" stroke="${GLASS}" stroke-width="2.5"/>`, { x: cx - rip * 2.2, y: cy - rip * 2.2, w: rip * 4.4, h: rip * 4.4 }, st.port, 0);
  o += faller({ markup: placed(mine.markup, made.frame), box, from: [s.x, s.y], at, first: 'hop' }, st);
  o += stampSeal(m, made.frame, hit + 260, st) + landingRing(st, hit + 260 + RA_STAMP_MS);
  return { markup: o + CLOSE, ms: hit + 260 + RA_STAMP_MS + RA_TAIL_MS };
}

/**
 * Closing the retorts (∨E), played on the pair as it stands once it is closed: two folded retorts, each with its gold seal.
 *  - side by side (desktop): the two retorts tip toward each other (the game tips the real bands: `.ra-tip`), their
 *    identical conclusions flow out of the seals and merge between them, and the one that is left falls into the new step;
 *  - stacked (phones): the chain sparkles and yanks (`.ra-yank` on the real chain), dislodging both conclusions, which
 *    fall into each other at the new step.
 * `seals`: the two gold seals; `grow`: the conclusion's size in a seal against its size in the step.
 */
/** `hold`: wait this long first (the proof is settling, to bring the pair into view) */
export function retortsOverlay(sp: { stage: Stage; seals: readonly [RBox, RBox]; chain: RBox; stacked: boolean; grow: number; made: Dst; hold?: number }): Played {
  const { stage: st, made } = sp;
  const H = sp.hold ?? 0;
  const box = wholeBox(made);
  const pic = placed(made.apart.whole, made.frame);
  const [c1, c2] = [centre(sp.seals[0]), centre(sp.seals[1])];
  const tl = (c: readonly [number, number]): [number, number] => [c[0] - box.w / 2, c[1] - box.h / 2];
  let o = open(sp.stacked ? 'ra-ret ra-stacked' : 'ra-ret', st);
  const [kx, ky] = centre(sp.chain);
  if (sp.stacked) {
    // the chain sparkles; the yank shakes both conclusions loose, the upper one first, and they land together
    [[-13, -9, 6], [12, 2, 7.5], [-9, 12, 5]].forEach(([dx, dy, r], i) => {
      o += `<g class="ra-spark" style="${css({ d: ms(H + i * 90) })};transform-origin:${px(kx + dx!)} ${px(ky + dy!)}">${sparkle(kx + dx!, ky + dy!, r!, GOLD)}</g>`;
    });
    const land = H + 300 + 660;
    o += faller({ markup: pic, box, from: tl(c1), at: H + 300, t: 660, first: 'hop', firstAt: H, grow: sp.grow }, st);
    o += faller({ markup: pic, box, from: tl(c2), at: land - 480, t: 480, first: 'hop', firstAt: H, grow: sp.grow, soft: true }, st);
    o += flash(centre(box), Math.min(70, Math.max(box.w, box.h) * 0.6), land, st) + dust(box, land, st) + landingRing(st, land);
    return { markup: o + CLOSE, ms: land + RA_TAIL_MS + 40 };
  }
  // side by side: out of the two seals to the chain between them, one picture is left, and it falls
  const mid: [number, number] = [kx, ky + 4];
  const FLOW = 420;
  const at = H + 200 + FLOW + 20;
  const flow = (c: readonly [number, number], soft: boolean) => {
    const inner = `<g class="ra-flow" style="${css({ rx: px(c[0] - mid[0]), ry: px(c[1] - mid[1]), d: ms(H + 200), t: ms(FLOW) })}">${pic}</g>`;
    return faller({ markup: inner, box, from: tl(mid), at, grow: sp.grow, soft }, st);
  };
  o += flow(c1, false) + flow(c2, true);
  o += flash(mid, sp.seals[0].h * 0.5, H + 200 + FLOW - 40, null) + dust(box, at + RA_FALL_MS, st) + landingRing(st, at + RA_FALL_MS);
  return { markup: o + CLOSE, ms: at + RA_FALL_MS + RA_TAIL_MS };
}

/** two things become one: a short gold flash */
function flash(c: readonly [number, number], r: number, at: number, st: Stage | null): string {
  const m = `<circle class="ra-flash" style="${css({ d: ms(at) })};transform-origin:${px(c[0])} ${px(c[1])}" cx="${f1(c[0])}" cy="${f1(c[1])}" r="${f1(r)}" fill="${GOLD}" fill-opacity=".35" stroke="${GOLD}" stroke-width="2"/>`;
  return st ? cut(m, { x: c[0] - r * 1.6, y: c[1] - r * 1.6, w: r * 3.2, h: r * 3.2 }, st.port, 0) : m;
}

// ---------------------------------------------------------------- keyframes
/**
 * A copy of what styles.css holds (test/rAnim.test.ts keeps the two the same): the tests read the times and names from here.
 * `.row.ra-wait`: the new step's own picture waits under the overlay. `.ra-tip` / `.ra-yank`: the closed pair of retorts.
 */
export const RA_CSS = `
.row.ra-wait > .rowbtn > .formula > * { opacity: 0; }
.ra-ov .ra-fx { animation: ra-fx var(--t) cubic-bezier(.35, .2, .7, .9) var(--d) both; }
.ra-ov .ra-fy { animation: ra-fy var(--t) cubic-bezier(.5, 0, .95, .55) var(--d) both; }
@keyframes ra-fx { from { transform: translateX(var(--dx)); } }
@keyframes ra-fy { from { transform: translateY(var(--dy)); } }
.ra-ov .ra-sq { animation: ra-sq 160ms ease-out calc(var(--d) + var(--t)); }
@keyframes ra-sq { 0% { transform: scale(1.08, .86); } 55% { transform: scale(.97, 1.04); } 100% { transform: none; } }
.ra-ov .ra-grow { animation: ra-grow var(--t) ease-in var(--d) both; }
@keyframes ra-grow { from { transform: scale(var(--s)); } }
.ra-ov .ra-shake { animation: ra-shake 220ms ease-in-out var(--h, 0ms) both; }
@keyframes ra-shake { 0%, 100% { transform: none; } 12% { transform: translateX(-2.5px) rotate(-5deg) scale(1.05); } 30% { transform: translateX(2.5px) rotate(5deg) scale(1.07); } 48% { transform: translateX(-2.5px) rotate(-5deg) scale(1.07); } 66% { transform: translateX(2.5px) rotate(5deg) scale(1.07); } 84% { transform: translateX(-1.5px) rotate(-3deg) scale(1.05); } }
.ra-ov .ra-hop { animation: ra-hop 360ms ease-out var(--h, 0ms) both; }
@keyframes ra-hop { 0%, 100% { transform: none; } 35% { transform: translateY(-4px) scale(1.09); } }
.ra-ov .ra-shell { animation: ra-in 220ms ease-out both; }
@keyframes ra-in { from { opacity: 0; } }
.ra-ov .ra-ring { opacity: 0; animation: ra-ring 260ms ease-out var(--d); }
@keyframes ra-ring { 0% { opacity: 0; transform: scale(1.03); } 30% { opacity: 1; } 100% { opacity: 0; transform: none; } }
.ra-ov .ra-dust { opacity: 0; animation: ra-dust 260ms ease-out var(--d); }
@keyframes ra-dust { 0% { opacity: .8; transform: none; } 100% { opacity: 0; transform: translate(var(--x), -4px); } }
.ra-ov .ra-stamp { animation: ra-stamp 150ms cubic-bezier(.55, 0, .9, .45) calc(var(--d) + 70ms) both; }
@keyframes ra-stamp { 0% { opacity: 0; transform: translateY(var(--up)) scale(2.3); } 35% { opacity: 1; } 100% { opacity: 1; transform: none; } }
.ra-ov .ra-stampring { opacity: 0; animation: ra-stampring 260ms ease-out var(--d); }
@keyframes ra-stampring { 0% { opacity: .9; transform: scale(.9); } 100% { opacity: 0; transform: scale(1.9); } }
.ra-ov .ra-bring { animation: ra-bring 220ms cubic-bezier(.2, .8, .3, 1) both, ra-leave 280ms ease-in var(--d) forwards; }
@keyframes ra-bring { from { transform: translateY(var(--dy)); } }
@keyframes ra-leave { to { transform: translateY(var(--dy)); opacity: 0; } }
.ra-ov .ra-lift { animation: ra-lift 200ms cubic-bezier(.2, .9, .3, 1.25) var(--d) both, ra-settle 150ms cubic-bezier(.5, 0, .9, .5) var(--d2) forwards; }
@keyframes ra-lift { to { transform: translate(var(--lx), var(--ly)) rotate(var(--a)); } }
@keyframes ra-settle { from { transform: translate(var(--lx), var(--ly)) rotate(var(--a)); } to { transform: none; } }
.ra-ov .ra-pick { opacity: 0; animation: ra-pick 600ms ease-out var(--d); }
@keyframes ra-pick { 0% { opacity: 0; transform: scale(.85); } 22% { opacity: 1; transform: scale(1.06); } 40%, 70% { opacity: 1; transform: none; } 100% { opacity: 0; transform: scale(1.12); } }
.ra-ov .ra-show { animation: ra-in 1ms linear var(--d) both; }
.ra-ov .ra-narrow { animation: ra-narrow var(--t) ease-in-out var(--d); }
@keyframes ra-narrow { 0%, 100% { transform: none; } 50% { transform: scaleX(.86); } }
.ra-ov .ra-over { animation: ra-fx var(--t) cubic-bezier(.2, .7, .4, 1) var(--d) both; }
.ra-ov .ra-tuck { animation: ra-fx var(--t) cubic-bezier(.45, 0, .55, 1) var(--d) both; }
.ra-ov .ra-gone { animation: ra-gone 140ms ease-in var(--d) forwards; }
@keyframes ra-gone { to { opacity: 0; transform: translateY(6px); } }
.ra-ov .ra-rise, .ra-ov .ra-flow { animation: ra-rise var(--t) cubic-bezier(.4, 0, .3, 1) var(--d) both; }
.ra-ov .ra-push { animation: ra-rise var(--t) cubic-bezier(.1, .8, .3, 1) var(--d) both; }
@keyframes ra-rise { from { transform: translate(var(--rx), var(--ry)); } }
.ra-ov .ra-flare { animation: ra-flare 1150ms ease-out var(--d) both; }
@keyframes ra-flare { 0% { opacity: 0; transform: scale(.6); } 14% { opacity: 1; transform: scale(2.1, 2.5); } 30% { opacity: 1; transform: scale(1.6, 2); } 46% { opacity: 1; transform: scale(1.9, 2.4); } 62% { opacity: 1; transform: scale(1.6, 2.05); } 78% { opacity: 1; transform: scale(1.8, 2.3); } 100% { opacity: 0; transform: scale(1); } }
.ra-ov .ra-glow { opacity: 0; animation: ra-glow 1150ms ease-out var(--d); }
@keyframes ra-glow { 0% { opacity: 0; transform: scale(.5); } 18%, 75% { opacity: .4; transform: scale(1.1); } 100% { opacity: 0; transform: scale(1.3); } }
.ra-ov .ra-gather { opacity: 0; animation: ra-gather 620ms ease-out var(--d); }
@keyframes ra-gather { 0% { opacity: 0; transform: scale(.4); } 28% { opacity: .9; transform: scale(1.05); } 60% { opacity: .6; transform: none; } 100% { opacity: 0; transform: scale(.9); } }
.ra-ov .ra-run { opacity: .9; transform-box: fill-box; transform-origin: 0 50%; animation: ra-run var(--t) cubic-bezier(.35, 0, .65, 1) var(--d) both, ra-out 160ms ease-out var(--d2) forwards; }
@keyframes ra-run { from { transform: scaleX(0); } }
@keyframes ra-out { to { opacity: 0; } }
.ra-ov .ra-front { animation: ra-front var(--t) cubic-bezier(.35, 0, .65, 1) var(--d) both; }
@keyframes ra-front { from { transform: translate(var(--x), var(--y)); } }
.ra-ov .ra-frontin { opacity: 0; animation: ra-frontin var(--t) linear var(--d); }
@keyframes ra-frontin { 0% { opacity: 0; transform: scale(.4); } 10% { opacity: 1; transform: none; } 94% { opacity: 1; transform: none; } 100% { opacity: 0; transform: scale(1.5); } }
.ra-ov .ra-wisp { opacity: 0; animation: ra-wisp 420ms ease-out var(--d); }
@keyframes ra-wisp { 0% { opacity: 0; transform: scaleY(.3); } 25% { opacity: .9; transform: none; } 100% { opacity: 0; transform: translate(var(--x), -9px); } }
.ra-ov .ra-lidon { opacity: 0; animation: ra-lidon var(--t) linear var(--d); }
@keyframes ra-lidon { 0%, 100% { opacity: 1; } }
.ra-ov .ra-lid { animation: ra-lid 240ms ease-out var(--d); }
@keyframes ra-lid { 0%, 100% { transform: none; } 40% { transform: translateY(-3px) scale(1.16); } }
.ra-ov .ra-cloud { opacity: 0; animation: ra-cloud 380ms ease-out var(--d); }
@keyframes ra-cloud { 0% { opacity: 0; transform: scale(.3); } 25% { opacity: .55; transform: scale(.9); } 100% { opacity: 0; transform: scale(1.06); } }
.ra-layer .ra-no { position: absolute; z-index: 1; width: 34px; text-align: center; font: 500 13px/1 var(--mono); color: var(--gold); animation: ra-bring 220ms cubic-bezier(.2, .8, .3, 1) both, ra-leave 280ms ease-in var(--d) forwards; }
.ra-ov .ra-dim { opacity: 0; animation: ra-dim 220ms ease-out both, ra-out 280ms ease-in var(--d) forwards; }
.ra-ov .ra-dim.ra-put { animation: ra-dim 220ms ease-out both, ra-out 400ms ease-in var(--d) forwards; }
@keyframes ra-dim { from { opacity: 0; } to { opacity: .62; } }
/* Projection's plate is put away gently: slower, and eased at both ends */
.ra-ov .ra-bring.ra-put, .ra-layer .ra-no.ra-put { animation: ra-bring 220ms cubic-bezier(.2, .8, .3, 1) both, ra-leave 400ms cubic-bezier(.45, 0, .7, .75) var(--d) forwards; }
.ra-ov .ra-burst, .ra-ov .ra-ripple, .ra-ov .ra-flash, .ra-ov .ra-pulse { opacity: 0; animation: ra-burst 440ms ease-out var(--d); }
@keyframes ra-burst { 0% { opacity: .9; transform: scale(.45); } 100% { opacity: 0; transform: scale(1.35); } }
.ra-ov .ra-ripple { animation-duration: 520ms; }
.ra-ov .ra-flash { animation-duration: 300ms; }
.ra-ov .ra-pulse { animation-name: ra-pulse; }
@keyframes ra-pulse { 0% { opacity: .9; transform: none; } 100% { opacity: 0; transform: scale(1.25); } }
.ra-ov .ra-bloom { animation: ra-bloom 340ms cubic-bezier(.2, .8, .3, 1) var(--d) both; }
@keyframes ra-bloom { from { opacity: 0; transform: scale(.5); } }
.ra-ov .ra-spark { opacity: 0; animation: ra-spark 520ms ease-out var(--d); }
@keyframes ra-spark { 0% { opacity: 0; transform: scale(.2); } 40% { opacity: 1; transform: scale(1.25) rotate(35deg); } 100% { opacity: 0; transform: scale(.5) rotate(80deg); } }
/* the closed pair of retorts: side by side they tip toward each other; stacked, the chain between them is yanked */
.w4closedpair.ra-tip > .w4pair > .w4folded:first-child { transform-origin: 100% 100%; animation: ra-tip 840ms cubic-bezier(.3, 1.1, .5, 1); --a: 3deg; }
.w4closedpair.ra-tip > .w4pair > .w4folded:last-child { transform-origin: 0 100%; animation: ra-tip 840ms cubic-bezier(.3, 1.1, .5, 1); --a: -3deg; }
@keyframes ra-tip { 0%, 100% { transform: none; } 35%, 62% { transform: rotate(var(--a)); } }
.w4closedpair.ra-yank .w4clink { animation: ra-yank 400ms cubic-bezier(.2, 1.7, .4, 1); }
@keyframes ra-yank { 0%, 100% { transform: none; } 30% { transform: translateY(6px) scaleY(1.4); } 55% { transform: translateY(-2px) scaleY(.9); } }
`;
