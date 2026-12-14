/**
 * The missing leaves of Leges Lapidum (lead, 14 Dec): Opus 10's laws are a chapter torn out of the Opus 9 law volume,
 * restored when 9.10 is won (design/opus10/leaves/LEAVES-DESIGN.md).
 *
 *  - tornStubsSvg(height, o): the ragged stubs left at the gutter after the last leaf (the reader's last page in Opus 9).
 *    Paper in the volume's own tone, torn edges, a loose binding thread. Width 56 px at any height.
 *  - mendedGutterSvg(height): the mended edge of a restored leaf: a hinge of fresh paper along the gutter, pasted over
 *    the old stub, with a few stitches through it (CSS draws the same with gradients; this is for art and mocks).
 *  - revealSvg(): the closing reward after 9.10 (about 3.6 s, REVEAL_MS). The book lies open at the stubs; the leaves
 *    drift back into the binding; the new chapter's lines fill in. Own <style> (classes `lv-…`); the end frame shows at
 *    once under prefers-reduced-motion, or when an ancestor has `.ended` / `.reduced` (as the cut scene does).
 *  - LEAVES: the paper tones; LEAVES_COPY: the player text.
 * Deterministic markup; no ids, gradients, <text> or images.
 */
import { f1 } from './svg';
import { LAW_VOLUME } from './q9Opus';

export const LEAVES = {
  /** the volume's paper (as BOOKS.v9.paper) */
  paper: LAW_VOLUME.paper,
  /** the restored leaves: a touch warmer and younger than the old paper */
  restored: '#F5F1E3',
  /** the hinge of fresh paper along a restored leaf's gutter */
  hinge: '#FBF8EE',
  /** the old stub showing under the hinge, and the stubs' shadow side */
  stub: '#E6E2D6',
  stubD: '#B3AC98',
  thread: '#B9A57C',
  ink: LAW_VOLUME.ink,
} as const;

export const LEAVES_COPY = {
  stubsNote: 'Some leaves have been torn from this book. Only their stubs are left.',
  stubsFoot: 'More of this book remains, somewhere.',
  restored: 'The missing leaves of Leges Lapidum are restored.',
  restoredRun: 'restored leaves',
  laterWork: 'These laws belong to a later work.',
} as const;

export const REVEAL_MS = 3600;

const aria = (label?: string) => (label ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"');

/** a ragged vertical edge from (x, y0) to (x, y1): deterministic tears, amplitude `amp` */
function tornEdge(x: number, y0: number, y1: number, amp: number, seed: number): string {
  let d = '';
  const n = Math.max(6, Math.round((y1 - y0) / 7));
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const j = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
    const r = j - Math.floor(j);
    const big = (i * 7 + seed * 3) % 11 === 0 ? 1.8 : 1;
    d += `L${f1(x + (r - 0.35) * amp * big)} ${f1(y0 + (y1 - y0) * t)}`;
  }
  return d;
}

/** the stubs: `count` narrow strips at the gutter (left edge of this box), torn on the right, and a loose thread */
export function tornStubsMarkup(x: number, y: number, h: number, o: { count?: number; thread?: boolean } = {}): string {
  const n = Math.max(1, Math.min(5, o.count ?? 4));
  let m = `<rect x="${f1(x)}" y="${f1(y)}" width="4" height="${f1(h)}" fill="${LEAVES.stubD}" opacity=".55"/>`;
  for (let i = n - 1; i >= 0; i--) {
    const w = 14 + i * 7 + (i % 2 ? 3 : 0);
    const top = y + 2 + i * 1.5;
    const bot = y + h - 2 - (i % 2) * 2;
    const x0 = x + 2;
    const d = `M${f1(x0)} ${f1(top)}H${f1(x0 + w)}${tornEdge(x0 + w, top, bot, 5, i + 1)}H${f1(x0)}Z`;
    m += `<path d="${d}" fill="${i % 2 ? LEAVES.stub : LEAVES.paper}" stroke="${LEAVES.stubD}" stroke-width=".8" stroke-linejoin="round"/>`;
    // a fibrous light line along the tear
    m += `<path d="M${f1(x0 + w - 1)} ${f1(top + 4)}${tornEdge(x0 + w - 1, top + 4, bot - 4, 3, i + 7)}" fill="none" stroke="#FFFFFF" stroke-width=".7" opacity=".7"/>`;
  }
  // the sewing at the fold: stations with thread showing
  for (let k = 1; k <= 4; k++) {
    const sy = y + (h * k) / 5;
    m += `<path d="M${f1(x + 1)} ${f1(sy - 5)}V${f1(sy + 5)}" stroke="${LEAVES.thread}" stroke-width="1.4" stroke-linecap="round"/>`;
  }
  if (o.thread !== false) {
    const sy = y + (h * 2) / 5;
    m += `<path d="M${f1(x + 2)} ${f1(sy + 4)}C${f1(x + 18)} ${f1(sy + 10)} ${f1(x + 10)} ${f1(sy + 30)} ${f1(x + 26)} ${f1(sy + 38)}S${f1(x + 40)} ${f1(sy + 60)} ${f1(x + 34)} ${f1(sy + 70)}" fill="none" stroke="${LEAVES.thread}" stroke-width="1.1" stroke-linecap="round"/>`;
  }
  return m;
}
export function tornStubsSvg(height = 480, o: { count?: number; thread?: boolean; label?: string } = {}): string {
  return `<svg width="56" height="${f1(height)}" viewBox="0 0 56 ${f1(height)}" ${aria(o.label)} focusable="false" style="display:block;overflow:visible">${tornStubsMarkup(0, 0, height, o)}</svg>`;
}

/** a restored leaf's gutter edge: the old stub under a hinge of fresh paper, stitched through (width 18) */
export function mendedGutterSvg(height = 480, o: { label?: string } = {}): string {
  let m = `<path d="M0 0H7${tornEdge(7, 0, height, 3, 5)}H0Z" fill="${LEAVES.stub}"/>`;
  m += `<rect x="2" y="0" width="12" height="${f1(height)}" fill="${LEAVES.hinge}" opacity=".92"/>`;
  m += `<path d="M14 0V${f1(height)}" stroke="${LEAVES.stubD}" stroke-width=".7" opacity=".7"/>`;
  for (let y = 18; y < height - 10; y += 34) m += `<path d="M4 ${y}L11 ${y + 4}" stroke="${LEAVES.thread}" stroke-width="1" stroke-linecap="round"/>`;
  return `<svg width="18" height="${f1(height)}" viewBox="0 0 18 ${f1(height)}" ${aria(o.label)} focusable="false" style="display:block">${m}</svg>`;
}

// ---------------------------------------------------------------- the reveal (640 × 400)
const REVEAL_CSS = `
.lv .lv-leaf { transform-box: view-box; animation: lv-drift 1.5s cubic-bezier(.25,.8,.3,1) calc(.5s + var(--d)) both; }
@keyframes lv-drift { 0% { opacity: 0; transform: translate(var(--tx), var(--ty)) rotate(var(--r)); } 25% { opacity: 1; } 100% { opacity: 1; transform: none; } }
.lv .lv-stubs { animation: lv-out .4s ease 1.7s both; }
@keyframes lv-out { to { opacity: 0; } }
.lv .lv-line { stroke-dasharray: 1 1; stroke-dashoffset: 1; animation: lv-ink .45s ease-out calc(2.1s + var(--d)) forwards; }
@keyframes lv-ink { to { stroke-dashoffset: 0; } }
.lv .lv-device { opacity: 0; animation: lv-in .5s ease 2.2s forwards; }
.lv .lv-glint { opacity: 0; transform-box: fill-box; transform-origin: 50% 50%; animation: lv-tw .8s ease-out 3.0s forwards; }
@keyframes lv-in { to { opacity: 1; } }
@keyframes lv-tw { 0% { opacity: 0; transform: scale(0); } 40% { opacity: 1; transform: scale(1); } 100% { opacity: 0; transform: scale(.4) rotate(45deg); } }
.ended .lv *, .reduced .lv * { animation: none !important; }
.ended .lv .lv-line, .reduced .lv .lv-line { stroke-dashoffset: 0; }
.ended .lv .lv-stubs, .reduced .lv .lv-stubs, .ended .lv .lv-glint, .reduced .lv .lv-glint { opacity: 0; }
.ended .lv .lv-device, .reduced .lv .lv-device { opacity: 1; }
@media (prefers-reduced-motion: reduce) {
  .lv * { animation: none !important; }
  .lv .lv-line { stroke-dashoffset: 0; } .lv .lv-stubs, .lv .lv-glint { opacity: 0; } .lv .lv-device { opacity: 1; }
}
`;

/** text lines of a page as ink strokes (pathLength 1 for the fill-in), in the box x0..x1 */
function lines(x0: number, x1: number, y0: number, n: number, cls: string, seed: number, delay0 = 0): string {
  let m = '';
  for (let i = 0; i < n; i++) {
    const y = y0 + i * 13;
    const short = (i + seed) % 5 === 4 ? 0.55 : 1 - (((i * 7 + seed) % 4) * 0.04);
    m += `<path class="${cls}" style="--d:${(delay0 + i * 0.06).toFixed(2)}s" pathLength="1" d="M${x0} ${y}H${f1(x0 + (x1 - x0) * short)}" stroke="${LEAVES.ink}" stroke-width="2.2" stroke-linecap="round" opacity=".55"/>`;
  }
  return m;
}

export function revealSvg(o: { label?: string } = {}): string {
  const label = o.label ?? LEAVES_COPY.restored;
  const G = 320; // the gutter
  let s = `<svg class="lv" viewBox="0 0 640 400" ${aria(label)} focusable="false" style="display:block;width:100%;height:auto"><style>${REVEAL_CSS}</style>`;
  s += `<rect width="640" height="400" fill="#100E16"/><ellipse cx="320" cy="360" rx="290" ry="26" fill="#000000" opacity=".5"/>`;
  // the open book: boards, then the left page (the last canon), the right half empty with stubs
  s += `<path d="M34 46H606V366H34Z" fill="${LAW_VOLUME.cover}" stroke="${LAW_VOLUME.coverD}" stroke-width="3"/>`;
  s += `<path d="M48 54Q190 46 ${G} 62V356Q190 342 48 350Z" fill="${LEAVES.paper}"/>`;
  s += `<path d="M${G} 62Q450 46 592 54V350Q450 342 ${G} 356Z" fill="#E9E5D8"/>`;
  s += `<path d="M${G - 14} 62H${G}V356H${G - 14}Z" fill="#000000" opacity=".08"/>`;
  s += lines(78, 290, 100, 4, 'lv-old', 1) + `<rect x="128" y="170" width="112" height="80" rx="6" fill="none" stroke="${LAW_VOLUME.accent}" stroke-width="1.2" opacity=".6"/>` + lines(78, 290, 276, 4, 'lv-old', 3);
  s += `<g class="lv-stubs">${tornStubsMarkup(G, 66, 284, { count: 4 })}</g>`;
  // the leaves drift back (three, fanned, the top one last)
  const leaf = (k: number, tx: number, ty: number, r: number) =>
    `<g class="lv-leaf" style="--d:${(k * 0.16).toFixed(2)}s;--tx:${tx}px;--ty:${ty}px;--r:${r}deg"><path d="M${G} ${62 + k}Q450 ${46 + k} 592 ${54 + k}V${350 - k}Q450 ${342 - k} ${G} ${356 - k}Z" fill="${LEAVES.restored}" stroke="${LEAVES.stubD}" stroke-width=".8"/><rect x="${G}" y="${62 + k}" width="12" height="${294 - 2 * k}" fill="${LEAVES.hinge}"/></g>`;
  s += leaf(2, 170, -150, 24) + leaf(1, 230, -110, 14) + leaf(0, 280, -60, 6);
  // the new chapter fills in on the top leaf
  s += `<g class="lv-device"><path d="M376 86H536M392 92H520" stroke="${LAW_VOLUME.accent}" stroke-width="1" opacity=".8"/></g>`;
  s += lines(352, 566, 112, 3, 'lv-line', 2, 0) + `<rect class="lv-device" x="398" y="160" width="124" height="82" rx="6" fill="none" stroke="${LAW_VOLUME.accent}" stroke-width="1.2"/>` + lines(352, 566, 262, 5, 'lv-line', 4, 0.3);
  for (let y = 80; y < 350; y += 34) s += `<path class="lv-device" d="M${G + 3} ${y}L${G + 9} ${y + 4}" stroke="${LEAVES.thread}" stroke-width="1"/>`;
  s += `<path class="lv-glint" d="M560 70L563 78L571 81L563 84L560 92L557 84L549 81L557 78Z" fill="#FFF3C4"/>`;
  return s + '</svg>';
}
