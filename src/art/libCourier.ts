/**
 * The Courier Scroll (COURIER-DESIGN.md): a link that carries the player's progress to another device.
 *
 *  - COURIER_ICON_PATH / courierIconSvg(size, color, label?): the stroke icon (48 grid, stroke 2.6, as the
 *    InstrIcon idiom): a rolled scroll tied with a cord, a small seal on the cord. For the level-list button
 *    and the top bar's overflow if ever needed.
 *  - scrollSvg(width, state, o): the scroll itself (160 × 100 grid when rolled; 160 × 140 when open).
 *      'rolled'  : rolled and tied, no seal (its place in the Library before the first copy);
 *      'sealed'  : rolled, tied and sealed in INDIGO wax with a ☿ (Mercury, the messenger). Indigo, never the
 *                  red wax of an assumption or the gold of a conclusion;
 *      'open'    : unrolled: the parchment shows the save as a short summary drawn as marks (a row of stars, a
 *                  row of sign roundels, a seal impression), no words: words are HTML beside it;
 *      'damaged' : unrolled, torn at one corner, a blot over the marks, the seal cracked (an invalid link).
 *    Classed groups for courier.css: `courribbon` (the cord, for the "tie" motion), `courseal` (stamps in),
 *    `courunroll` (the open sheet, scaleY from the top roller).
 *  - courierShelfSvg(height): the scroll lying in a small rack, sized to stand beside spines on the shelf.
 *  - COURIER_COPY: every player-facing string (reveal, tutorial steps, copied, import, overwrite, damaged).
 *  - compareSaves(a, b): the numbers the overwrite prompt shows side by side, and which side is ahead.
 *
 * Deterministic, no ids, gradients, <text> or images; aria-hidden unless labelled.
 */
import { f1 } from './svg';
import { ALCH } from './materials';

const aria = (label?: string) => (label ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"');

export const PARCH = '#EFE3C8';
export const PARCH_D = '#CDBB94';
export const PARCH_E = '#B49E72';
export const ROLLER = '#6E4A2A';
export const ROLLER_HI = '#9A6E44';
export const CORD = '#C9A04A';
/** the courier's wax: indigo (red wax is an assumption, gold a conclusion) */
export const COURIER_WAX = '#3A4A9C';
export const COURIER_WAX_D = '#222D66';
export const COURIER_WAX_INK = '#DCE3FF';

// ---------------------------------------------------------------- the icon
export const COURIER_ICON_PATH =
  // an open scroll: the top roller, the sheet with two lines of writing, the bottom roller; a round seal hangs
  // off the lower right corner on a short ribbon
  'M8 8H34A3.5 3.5 0 0 1 34 15H8A3.5 3.5 0 0 1 8 8 M11 15V33 M31 15V26 M16 21H26 M16 27H23 M8 33H26 M8 33A3.5 3.5 0 0 0 8 40H26 M34 31A6 6 0 1 0 34 43A6 6 0 1 0 34 31 M30 42L27 47 M38 42L41 47';
export function courierIconSvg(size = 22, color = '#E2C27A', label?: string): string {
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 48 48" ${aria(label)} focusable="false" style="display:block;flex:none"><path d="${COURIER_ICON_PATH}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

// ---------------------------------------------------------------- the scroll
export type ScrollState = 'rolled' | 'sealed' | 'open' | 'damaged';
export const SCROLL_STATES: readonly ScrollState[] = ['rolled', 'sealed', 'open', 'damaged'];

const roller = (x: number, y: number, w: number, r: number) =>
  `<rect x="${f1(x)}" y="${f1(y - r)}" width="${f1(w)}" height="${f1(2 * r)}" rx="${f1(r)}" fill="${ROLLER}"/>` +
  `<rect x="${f1(x + r * 0.6)}" y="${f1(y - r * 0.6)}" width="${f1(w - r * 1.2)}" height="${f1(r * 0.45)}" rx="${f1(r * 0.2)}" fill="${ROLLER_HI}" opacity=".8"/>` +
  `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 1.15)}" fill="${ROLLER}"/><circle cx="${f1(x + w)}" cy="${f1(y)}" r="${f1(r * 1.15)}" fill="${ROLLER}"/>` +
  `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 0.5)}" fill="${ROLLER_HI}"/><circle cx="${f1(x + w)}" cy="${f1(y)}" r="${f1(r * 0.5)}" fill="${ROLLER_HI}"/>`;

/** a wax seal with the ☿ of Mercury (the messenger); cracked = a jagged line across it */
function seal(cx: number, cy: number, r: number, cracked = false): string {
  let d = '';
  const n = 14;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI * 2;
    const rr = r * (i % 2 ? 0.92 : 1.04);
    d += `${i ? 'L' : 'M'}${f1(cx + rr * Math.cos(t))} ${f1(cy + rr * Math.sin(t))}`;
  }
  let o = `<g class="courseal"><path d="${d}Z" fill="${COURIER_WAX}" stroke="${COURIER_WAX_D}" stroke-width="${f1(Math.max(0.8, r * 0.08))}" stroke-linejoin="round"/>`;
  o += `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r * 0.7)}" fill="none" stroke="${COURIER_WAX_D}" stroke-width="${f1(Math.max(0.6, r * 0.06))}"/>`;
  const k = (r * 1.1) / 40;
  o += `<g transform="translate(${f1(cx - 20 * k)} ${f1(cy - 20 * k)}) scale(${k.toFixed(4)})"><path d="${ALCH.mercury}" fill="none" stroke="${COURIER_WAX_INK}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  if (cracked) o += `<path d="M${f1(cx - r * 1.1)} ${f1(cy - r * 0.3)}L${f1(cx - r * 0.3)} ${f1(cy + r * 0.1)}L${f1(cx + r * 0.1)} ${f1(cy - r * 0.4)}L${f1(cx + r * 1.1)} ${f1(cy + r * 0.35)}" fill="none" stroke="#F3EEF8" stroke-width="${f1(Math.max(1, r * 0.12))}" stroke-linejoin="round"/>`;
  return o + '</g>';
}

function rolled(sealed: boolean): string {
  // a horizontal roll: the body, the visible spiral at the left end, the cord tied round the middle
  let o = `<rect x="18" y="34" width="124" height="34" rx="17" fill="${PARCH}" stroke="${PARCH_E}" stroke-width="1.6"/>`;
  o += `<path d="M30 40Q100 36 140 42" fill="none" stroke="#FFFFFF" stroke-width="3" opacity=".45" stroke-linecap="round"/>`;
  o += `<path d="M24 60Q90 64 138 58" fill="none" stroke="${PARCH_D}" stroke-width="3" opacity=".8" stroke-linecap="round"/>`;
  // the spiral end
  o += `<ellipse cx="22" cy="51" rx="9" ry="17" fill="${PARCH_D}" stroke="${PARCH_E}" stroke-width="1.4"/>`;
  o += `<path d="M22 40A6 11 0 1 1 21 62A4 7 0 1 1 22 47A2 3 0 1 1 22 53" fill="none" stroke="${PARCH_E}" stroke-width="1.2"/>`;
  // the cord: two turns and a bow with tails
  o += `<g class="courribbon"><path d="M78 34V68M86 34V68" stroke="${CORD}" stroke-width="3.2"/>`;
  o += `<path d="M82 68Q70 82 62 92M82 68Q92 84 102 90" fill="none" stroke="${CORD}" stroke-width="2.6" stroke-linecap="round"/>`;
  o += `<path d="M82 34Q68 20 70 30Q72 36 82 34Q96 20 94 30Q92 36 82 34Z" fill="none" stroke="${CORD}" stroke-width="2.6" stroke-linejoin="round"/></g>`;
  if (sealed) o += seal(82, 70, 13);
  return o;
}

/** the open sheet (160 × 140): top and bottom rollers, the parchment, marks for a save summary */
function open(damaged: boolean): string {
  let o = '<g class="courunroll">';
  const sheet = damaged
    ? 'M22 14H138V112L128 118L132 126H22Z' // a torn bottom-right corner
    : 'M22 14H138V126H22Z';
  o += `<path d="${sheet}" fill="${PARCH}" stroke="${PARCH_E}" stroke-width="1.4" stroke-linejoin="round"/>`;
  o += `<path d="M22 20H138" stroke="${PARCH_D}" stroke-width="3" opacity=".6"/>`;
  // the marks: a row of five stars, a row of four sign roundels, three ruled lines (words are HTML, not art)
  const star = (cx: number, cy: number, r: number) => {
    let d = '';
    for (let i = 0; i < 10; i++) {
      const t = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? r * 0.45 : r;
      d += `${i ? 'L' : 'M'}${f1(cx + rr * Math.cos(t))} ${f1(cy + rr * Math.sin(t))}`;
    }
    return `<path d="${d}Z" fill="#D2A03C" stroke="#8A6A2A" stroke-width=".8"/>`;
  };
  for (let i = 0; i < 5; i++) o += star(48 + i * 16, 38, 6);
  for (let i = 0; i < 4; i++) o += `<circle cx="${56 + i * 16}" cy="60" r="6" fill="#E9D9B4" stroke="#8A6A3A" stroke-width="1.2"/><circle cx="${56 + i * 16}" cy="60" r="2" fill="#3B2416"/>`;
  o += `<path d="M42 80H118M42 89H108M42 98H114" stroke="${PARCH_E}" stroke-width="2" stroke-linecap="round"/>`;
  if (damaged) {
    o += `<path d="M60 66C70 58 92 60 98 70C104 80 92 92 78 90C64 88 50 76 60 66Z" fill="#2E2A3A" opacity=".82"/>`;
    o += `<circle cx="104" cy="88" r="3" fill="#2E2A3A" opacity=".8"/><circle cx="54" cy="84" r="2" fill="#2E2A3A" opacity=".7"/>`;
  }
  o += '</g>';
  o += roller(20, 12, 120, 6) + roller(20, 128, 120, 6);
  o += seal(124, 112, 11, damaged);
  return o;
}

export function scrollSvg(width = 160, state: ScrollState = 'sealed', o: { label?: string } = {}): string {
  const tall = state === 'open' || state === 'damaged';
  const H = tall ? 140 : 100;
  const body = tall ? open(state === 'damaged') : rolled(state === 'sealed');
  return `<svg width="${f1(width)}" height="${f1((width * H) / 160)}" viewBox="0 0 160 ${H}" ${aria(o.label)} focusable="false" style="display:block;overflow:visible" data-state="${state}">${body}</svg>`;
}

/** the scroll lying in a little brass rack (its place on the Library shelf, beside the spines); 160 × 120 grid */
export function courierShelfSvg(height = 80, o: { sealed?: boolean; label?: string } = {}): string {
  let s = `<g transform="translate(0 14)">${rolled(o.sealed ?? true)}</g>`;
  s += `<path d="M14 86V112M146 86V112M10 112H150" fill="none" stroke="#B08A55" stroke-width="3" stroke-linecap="round"/>`;
  s += `<path d="M14 92Q30 104 46 92M114 92Q130 104 146 92" fill="none" stroke="#B08A55" stroke-width="2.4" stroke-linecap="round"/>`;
  return `<svg width="${f1((height * 160) / 120)}" height="${f1(height)}" viewBox="0 0 160 120" ${aria(o.label)} focusable="false" style="display:block;overflow:visible">${s}</svg>`;
}

// ---------------------------------------------------------------- comparing two saves
export interface SaveSummary { levels: number; stars: number; signs: number; furthest: string; when?: string }
export function compareSaves(here: SaveSummary, scroll: SaveSummary): { rows: { key: 'levels' | 'stars' | 'signs'; label: string; here: number; scroll: number; ahead: 'here' | 'scroll' | 'same' }[]; ahead: 'here' | 'scroll' | 'mixed' | 'same' } {
  const keys = [['levels', 'Levels won'], ['stars', 'Stars'], ['signs', 'Signs read']] as const;
  const rows = keys.map(([key, label]) => ({ key, label, here: here[key], scroll: scroll[key], ahead: (here[key] > scroll[key] ? 'here' : here[key] < scroll[key] ? 'scroll' : 'same') as 'here' | 'scroll' | 'same' }));
  const h = rows.some((r) => r.ahead === 'here');
  const s = rows.some((r) => r.ahead === 'scroll');
  return { rows, ahead: h && s ? 'mixed' : h ? 'here' : s ? 'scroll' : 'same' };
}

// ---------------------------------------------------------------- copy
export const COURIER_COPY = {
  name: 'Courier Scroll',
  button: 'Courier scroll',
  buttonAria: 'Courier scroll: carry your progress to another device',
  shelfLabel: 'The Courier Scroll',
  // the reveal after Opus 1
  revealKick: 'Opus 1 complete · a gift',
  revealTitle: 'The Courier Scroll',
  revealLead: 'Alchemists never trusted one workshop with all their work. Neither should you.',
  steps: [
    { title: 'It carries your work', text: 'Everything you have done (levels, stars, signs, your Notebook) is written onto this scroll as a link.' },
    { title: 'Tap to copy the link', text: 'Tap the scroll. The link is copied: send it to yourself, or keep it in your notes.' },
    { title: 'Open it on another device', text: 'Open the link in a browser on your other phone or computer, and your work is waiting there.' },
  ],
  revealNote: 'Your progress is also saved in this browser. The scroll is for moving it, or keeping a spare copy.',
  revealCopy: 'Copy the scroll',
  revealLater: 'Later',
  revealWhere: 'You will find it at the top of the level list, and on the Library shelf.',
  // copying
  copied: 'Scroll copied. Paste the link on your other device.',
  copiedShort: 'Copied!',
  copiedNote: 'This scroll holds your progress as it is now. Copy a fresh one after you play more.',
  copyFailed: 'Could not copy automatically. Press and hold the link below to copy it.',
  // panel (from the level list or the Library)
  panelTitle: 'The Courier Scroll',
  panelLead: 'Copy a link that carries your progress. Open it on another device to continue there.',
  panelSummary: (levels: number, stars: number, signs: number) => `This scroll holds: ${levels} levels won · ${stars} stars · ${signs} of 16 signs read`,
  // import
  welcomeKick: 'A Courier Scroll has arrived',
  welcomeTitle: 'Welcome back, alchemist',
  welcomeLead: 'This scroll carries your work from another device.',
  welcomeYes: 'Unroll it here',
  welcomeNo: 'Not now',
  overwriteKick: 'A Courier Scroll has arrived',
  overwriteTitle: 'This device already has progress',
  overwriteLead: 'Choose which to keep. The other will be replaced; this cannot be undone.',
  colHere: 'This device',
  colScroll: 'The scroll',
  keepHere: 'Keep this device’s progress',
  replace: 'Replace with the scroll’s',
  ahead: (which: 'here' | 'scroll' | 'mixed' | 'same') =>
    which === 'scroll' ? 'The scroll is further along.' : which === 'here' ? 'This device is further along. Replacing it would lose work.' : which === 'mixed' ? 'Each is ahead in something. Look carefully before you choose.' : 'Both hold the same progress.',
  confirmReplace: 'Replace this device’s progress? Its levels, stars and signs will be lost.',
  confirmReplaceYes: 'Yes, replace it',
  done: 'Your work is here. Welcome back.',
  kept: 'Kept this device’s progress. The scroll was set aside.',
  // damaged
  damagedKick: 'A Courier Scroll has arrived',
  damagedTitle: 'This scroll is damaged',
  damagedLead: 'The link is incomplete or has been changed, so it cannot be read. Nothing on this device was touched.',
  damagedHelp: 'Ask for the scroll again: copy a fresh link on the other device, and paste the whole link.',
  damagedNewer: 'This scroll was written by a newer version of the game. Reload the page and try again.',
  damagedOk: 'Back to the workshop',
} as const;
