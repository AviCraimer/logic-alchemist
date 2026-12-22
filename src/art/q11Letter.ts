/**
 * OPUS 11, the letter: the opening scene before 11.1 ("A name in the rain") and the small letters of 11.4 to 11.6.
 *
 * The scene is used like q9Cutscene.ts: letterSceneSvg() in the live `.cutscene` screen (svg class `cs`). Its CSS is in
 * opus11story.css. Every element's plain style is its LAST frame, and the animations only say where it comes from, so
 * `.ended` and `.reduced` (which switch the animations off) show the end frame with no further rules.
 *
 * The stone's name is a scrawl from the first frame: it never spells a stone, so nothing about it can be read.
 * The words use the game's hand (Kalam, --hand). Deterministic; no ids, gradients or images.
 */
import { f1 } from './svg';

export const LETTER_SCENE_MS = 7400;
/** iron-gall ink, the red tincture as an ink (5.9:1 on the paper, 4.5:1 on a stain), the paper, and a stain's body and tide line */
export const LETTER = { ink: '#2E2433', red: '#992A66', paper: '#EFE6D2', paperD: '#D9CBAC', edge: '#B39A6B', stain: '#D3CABF', tide: '#978EA0', wax: '#8A2B24', waxD: '#5E1712' } as const;

/** a small seeded sequence in [0, 1) */
const seq = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

/** a deckle-edged sheet of paper, w × h */
function sheetPath(w: number, h: number, seed: number, step = 15, amp = 1.6): string {
  const r = seq(seed);
  const j = () => (r() - 0.5) * 2 * amp;
  const p: [number, number][] = [];
  for (let x = 0; x < w; x += step) p.push([x, j()]);
  for (let y = 0; y < h; y += step) p.push([w + j(), y]);
  for (let x = w; x > 0; x -= step) p.push([x, h + j()]);
  for (let y = h; y > 0; y -= step) p.push([j(), y]);
  return 'M' + p.map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L') + 'Z';
}

/** an irregular water stain round (cx, cy) */
function stainPath(cx: number, cy: number, rx: number, ry: number, seed: number): string {
  const r = seq(seed);
  const n = 11;
  const p = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const k = 0.88 + r() * 0.24;
    return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k] as const;
  });
  const mid = (i: number) => [(p[i % n]![0] + p[(i + 1) % n]![0]) / 2, (p[i % n]![1] + p[(i + 1) % n]![1]) / 2] as const;
  let d = `M${f1(mid(0)[0])} ${f1(mid(0)[1])}`;
  for (let i = 1; i <= n; i++) d += `Q${f1(p[i % n]![0])} ${f1(p[i % n]![1])} ${f1(mid(i)[0])} ${f1(mid(i)[1])}`;
  return d + 'Z';
}

/** the scrawled name (local box about 118 × 26, baseline at 0) */
const NAME = 'M2 -3C7 -23 13 -23 12 -10C11 2 5 3 7 -5C10 -15 20 -14 21 -7C22 1 28 1 31 -6C33 -13 39 -13 40 -6C41 2 46 1 49 -7L55 -24C52 -9 51 3 58 0C65 -4 66 -13 72 -12C79 -10 73 2 80 0C86 -2 87 -12 92 -12C98 -11 93 1 100 0C106 -1 109 -7 115 -10';

const wax = (x: number, y: number, r: number) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${LETTER.wax}" stroke="${LETTER.waxD}" stroke-width="${f1(r * 0.13)}"/><circle cx="${x}" cy="${y}" r="${f1(r * 0.66)}" fill="none" stroke="${LETTER.waxD}" stroke-width="${f1(r * 0.1)}" opacity=".7"/>`;

/** the opening scene (640 × 400; below 640 px the middle 320 × 400 is shown) */
export function letterSceneSvg(): string {
  const r = seq(1109);
  let rain = '';
  for (let i = 0; i < 34; i++) {
    const x = 176 + r() * 300;
    const l = 16 + r() * 20;
    rain += `<path class="c11-rain" style="--d:-${(r() * 1.1).toFixed(2)}s;--y:${f1(20 + r() * 250)}px" d="M${f1(x)} 0l${f1(-l * 0.16)} ${f1(l)}" stroke="#A9BEDC" stroke-width="${f1(1 + r())}" stroke-linecap="round" opacity="${(0.3 + r() * 0.35).toFixed(2)}"/>`;
  }
  // the drops that reach the paper: [x, y, size, seconds]
  const drops = [[150, 118, 8, 1.75], [196, 128, 10, 2.1], [122, 134, 7, 2.4], [224, 112, 7, 2.65], [58, 196, 5, 2.3], [236, 40, 5, 2.0]] as const;
  const splats = drops
    .map(([x, y, s, t]) => `<path class="c11-drop" style="--t:${t}s" d="M${x} ${y - 9}c-6 9 -6 14 0 14s6 -5 0 -14Z" fill="#BFD2EA"/><g class="c11-splat${y > 105 && y < 140 ? ' in' : ''}" style="--t:${(t + 0.16).toFixed(2)}s"><path d="${stainPath(x, y, s, s * 0.75, 7 + x)}" fill="${LETTER.stain}" stroke="${LETTER.tide}" stroke-width=".8" stroke-opacity=".55"/></g>`)
    .join('');
  const line = (y: number, t: string) => `<text x="26" y="${y}">${t}</text>`;
  const runs = [[128, 34], [151, 52], [176, 40], [203, 58], [220, 30]] as const;
  const drips = runs
    .map(([x, l], i) => `<path class="c11-run" style="--d:${(i * 0.12).toFixed(2)}s" pathLength="1" d="M${x} 138q${i % 2 ? 3 : -3} ${f1(l / 2)} 0 ${l}" fill="none" stroke="${LETTER.tide}" stroke-width="${i % 2 ? 2.6 : 3.4}" stroke-linecap="round" opacity=".34"/>`)
    .join('');
  return (
    `<svg class="cs c11" viewBox="0 0 640 400" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A letter lies on a window sill in the rain. It says: a stone fell from the sky. It was, and then a name, and it holds the air. Raindrops wash the name out. Where it stood, red words appear: some stone.">` +
    `<rect width="640" height="400" fill="#100E16"/>` +
    // the window: a night sky, the rain, the frame
    `<path d="M148 296V96Q148 -40 320 -40Q492 -40 492 96V296Z" fill="#1B2740"/><path d="M148 296V214Q236 176 320 206T492 192V296Z" fill="#141D31"/>` +
    `<g class="c11-rains">${rain}</g>` +
    `<path d="M148 296V96Q148 -40 320 -40Q492 -40 492 96V296" fill="none" stroke="#3B2F26" stroke-width="13"/><path d="M320 -40V296M148 92H492" stroke="#3B2F26" stroke-width="8"/><path d="M155 296V96Q155 -33 320 -33Q485 -33 485 96V296" fill="none" stroke="#5B4938" stroke-width="1.6" opacity=".8"/>` +
    // the sill, wet
    `<path d="M0 296H640V400H0Z" fill="#33281F"/><path d="M0 296H640V304H0Z" fill="#5B4938"/><path d="M0 338H640M0 374H640" stroke="#271E17" stroke-width="2"/><path d="M96 322h52M470 326h74M508 356h40M60 360h30" stroke="#8FA4C2" stroke-width="3" stroke-linecap="round" opacity=".3"/>` +
    // a candle, for wide screens
    `${[74, 60, 47, 35, 24].map((q) => `<ellipse cx="572" cy="240" rx="${q}" ry="${f1(q * 1.12)}" fill="#F2A33C" opacity=".035"/>`).join('')}<path d="M560 264H584V312H560Z" fill="#E9DDC2"/><path d="M560 264q4 10 1 20M584 264q-3 6 -1 12" stroke="#CDBE9B" stroke-width="3" fill="none"/><ellipse cx="572" cy="314" rx="26" ry="6" fill="#8A6A3A"/><path class="c11-flame" d="M572 262C560 250 568 238 572 226C577 238 584 250 572 262Z" fill="#F2A33C"/><path d="M572 260C567 253 570 247 572 242C575 247 577 253 572 260Z" fill="#FFE9A8"/>` +
    // the letter
    `<g transform="translate(183 118) rotate(-3 137 116)"><g class="c11-letter">` +
    `<path d="${sheetPath(274, 232, 41)}" fill="#000000" opacity=".35" transform="translate(5 8)"/><path d="${sheetPath(274, 232, 41)}" fill="${LETTER.paper}" stroke="${LETTER.edge}" stroke-width="1.4"/>` +
    `<path d="M2 78H272M2 155H272" stroke="${LETTER.paperD}" stroke-width="2"/><path d="M2 79.6H272M2 156.6H272" stroke="#FFFBF0" stroke-width="1"/>` +
    `<g class="c11-stain"><path d="${stainPath(177, 128, 80, 25, 23)}" fill="${LETTER.stain}" stroke="${LETTER.tide}" stroke-width="1.6" stroke-opacity=".55"/><path d="${stainPath(180, 128, 64, 17, 57)}" fill="none" stroke="${LETTER.tide}" stroke-width="1" stroke-opacity=".35"/></g>` +
    drips +
    `<g font-family="Kalam, cursive" font-size="27" fill="${LETTER.ink}">${line(52, 'A stone fell')}${line(94, 'from the sky.')}${line(136, 'It was')}${line(178, 'and it holds the air.')}</g>` +
    `<g class="c11-name"><path d="${NAME}" transform="translate(112 136)" fill="none" stroke="${LETTER.ink}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></g>` +
    splats +
    `<g class="c11-some" font-family="Kalam, cursive" font-size="28" fill="${LETTER.red}"><text x="112" y="136">some stone</text></g>` +
    wax(236, 210, 16) +
    `</g></g>` +
    `</svg>`
  );
}

/** the small letters' paper: a deckled strip drawn behind the HTML words (it stretches with them) */
export const letterPaperSvg = (seed = 41): string =>
  `<svg viewBox="0 0 200 80" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="${sheetPath(200, 80, seed, 10, 0.9)}" fill="${LETTER.paper}" stroke="${LETTER.edge}" stroke-width="1.2" vector-effect="non-scaling-stroke"/><path d="M1 40H199" stroke="${LETTER.paperD}" stroke-width="1.4" vector-effect="non-scaling-stroke"/></svg>`;

/** a word the rain has got at, in the line of the text. `name`: washed right out; `smudge`: rubbed, the ink still there */
export function washedWordSvg(kind: 'name' | 'smudge', h = 22): string {
  const w = kind === 'name' ? 74 : 62;
  const m =
    kind === 'name'
      ? `<path d="${stainPath(w / 2, 13, w / 2 - 3, 10.5, 23)}" fill="${LETTER.stain}" stroke="${LETTER.tide}" stroke-width="1.1" stroke-opacity=".75"/><path d="${NAME}" transform="translate(10 18) scale(.46)" fill="none" stroke="${LETTER.tide}" stroke-width="3" stroke-linecap="round" opacity=".3"/><path d="M26 21v5M43 22v7" stroke="${LETTER.tide}" stroke-width="1.6" stroke-linecap="round" opacity=".45"/>`
      : `<path d="M3 9Q20 3 38 7T60 8Q61 15 58 20Q38 24 20 20T4 19Z" fill="${LETTER.tide}" opacity=".5"/><path d="M7 11Q22 7 36 10T57 11M6 15Q24 12 40 15T58 15M10 19Q26 16 50 19" fill="none" stroke="${LETTER.ink}" stroke-width="2.1" stroke-linecap="round" opacity=".55"/>`;
  return `<svg width="${f1((w * h) / 28)}" height="${h}" viewBox="0 0 ${w} 28" aria-hidden="true" focusable="false" style="display:inline-block;vertical-align:-.35em;overflow:visible">${m}</svg>`;
}

/** the letter's mark beside "letter" on a step (a folded sheet with its wax) */
export const letterIconSvg = (size = 14): string =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" style="display:block"><path d="M2.5 5.5H21.5V19H2.5Z" fill="${LETTER.paper}" stroke="${LETTER.edge}" stroke-width="1.5" stroke-linejoin="round"/><path d="M3 6L12 13.5L21 6" fill="none" stroke="#7A6340" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="13.6" r="3.6" fill="${LETTER.wax}"/></svg>`;
