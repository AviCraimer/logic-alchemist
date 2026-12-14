/**
 * The old books' page ornaments and the reading view's marks (LIBRARY-DESIGN.md §4).
 *
 *  - headpieceSvg(id, width): the band at the head of a chapter, one per volume:
 *      v3 a row of small flames between rules (the Secret Fire); v4 the three principles in a printer's
 *      fleuron band; v5 a raven's wing in bone ink on the black page; v6 a band mirrored about its middle
 *      line ("as above, so below"); v7 a plate mark (the double rule of an engraving); v8 a ladder laid flat;
 *      notebook a hand-drawn double underline; grimoire a tooled border of four-point stars.
 *  - tailpieceSvg(id, width): the small closing mark at the end of a chapter.
 *  - initialSvg(id, size): the frame of a drop capital; the letter itself is HTML laid over it
 *    (`.libinitial`), so it stays text. v8 has no initials (it has no words).
 *  - hintRibbonSvg(height): the silk ribbon of the BOOK HINT, hanging from the head of a marked page. TEAL,
 *    the game's pointing colour (line chips, "this card"), never gold or wax.
 *  - deskRibbonSvg(height, color): the bookmark in the volume's own colour that hangs from the Library
 *    button and the spine while the level has a book open "on the desk".
 *  - maniculeSvg(width, color): the pointing hand in the margin next to a passage already on the sheet.
 *  - railTabIconSvg('box' | 'grimoire', size, color): the two tabs of the recipe rail toggle (lead's decision 2).
 *
 * Deterministic, no ids, gradients, <text> or images; aria-hidden unless labelled.
 */
import { sharedLidDevice } from './q10Volume';
import { f1 } from './svg';
import { ALCH } from './materials';
import { BOOKS, type BookId } from './libShelf';

const aria = (label?: string) => (label ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"');
const svg = (w: number, h: number, body: string, label?: string, vb?: string) =>
  `<svg width="${f1(w)}" height="${f1(h)}" viewBox="${vb ?? `0 0 ${f1(w)} ${f1(h)}`}" ${aria(label)} focusable="false" style="display:block;overflow:visible">${body}</svg>`;
const st = (d: string, col: string, w: number, op = 1) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${f1(w)}" stroke-linecap="round" stroke-linejoin="round"${op < 1 ? ` opacity="${op}"` : ''}/>`;
function smallFlame(cx: number, cy: number, s: number, col: string): string {
  const X = (u: number) => f1(cx + u * s);
  const Y = (u: number) => f1(cy + u * s);
  return `<path d="M${X(0)} ${Y(-0.5)}C${X(0.34)} ${Y(-0.1)} ${X(0.32)} ${Y(0.3)} ${X(0)} ${Y(0.45)}C${X(-0.32)} ${Y(0.3)} ${X(-0.3)} ${Y(0)} ${X(-0.08)} ${Y(-0.16)}C${X(-0.06)} ${Y(-0.04)} ${X(0.04)} ${Y(0)} ${X(0)} ${Y(-0.5)}Z" fill="${col}"/>`;
}
function sign(glyph: string, cx: number, cy: number, s: number, col: string, w = 3): string {
  return `<g transform="translate(${f1(cx - s / 2)} ${f1(cy - s / 2)}) scale(${(s / 40).toFixed(3)})"><path d="${ALCH[glyph] ?? ''}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/></g>`;
}
function star4(cx: number, cy: number, r: number, col: string): string {
  const k = r * 0.3;
  return `<path d="M${f1(cx)} ${f1(cy - r)}L${f1(cx + k)} ${f1(cy - k)}L${f1(cx + r)} ${f1(cy)}L${f1(cx + k)} ${f1(cy + k)}L${f1(cx)} ${f1(cy + r)}L${f1(cx - k)} ${f1(cy + k)}L${f1(cx - r)} ${f1(cy)}L${f1(cx - k)} ${f1(cy - k)}Z" fill="${col}"/>`;
}

// ---------------------------------------------------------------- headpieces (height 28)
export function headpieceSvg(id: BookId, width = 300, o: { label?: string } = {}): string {
  const b = BOOKS[id];
  const H = 28;
  const W = width;
  const m = H / 2;
  let s = '';
  switch (id) {
    case 'v3': {
      s += st(`M4 ${m - 7}H${W - 4}M4 ${m + 8}H${W - 4}`, b.ink, 1, 0.7);
      const n = Math.max(5, Math.round(W / 34));
      for (let i = 0; i < n; i++) s += smallFlame(((i + 0.5) * W) / n, m + 1, 12, i % 2 ? b.accent : b.inkSoft);
      break;
    }
    case 'v4': {
      s += st(`M4 ${m}H${W / 2 - 46}M${W / 2 + 46} ${m}H${W - 4}`, b.ink, 1.1, 0.8) + st(`M4 ${m + 4}H${W / 2 - 46}M${W / 2 + 46} ${m + 4}H${W - 4}`, b.ink, 0.5, 0.6);
      s += sign('sulfur', W / 2 - 26, m, 18, b.accent, 3.2) + sign('mercury', W / 2, m, 18, b.accent, 3.2) + sign('salt', W / 2 + 26, m, 16, b.accent, 3.4);
      for (const x of [W / 2 - 56, W / 2 + 56]) s += `<circle cx="${f1(x)}" cy="${m + 2}" r="2.4" fill="${b.ink}"/>`;
      break;
    }
    case 'v5': {
      // a wing: overlapping feather strokes fanning from the centre, mirrored
      let d = '';
      for (let i = 0; i < 9; i++) {
        const len = 30 + i * 9;
        d += `M${f1(W / 2)} ${m + 6}Q${f1(W / 2 - len * 0.5)} ${f1(m - 8 + i * 0.6)} ${f1(W / 2 - len)} ${f1(m - 2 + i * 1.2)}`;
        d += `M${f1(W / 2)} ${m + 6}Q${f1(W / 2 + len * 0.5)} ${f1(m - 8 + i * 0.6)} ${f1(W / 2 + len)} ${f1(m - 2 + i * 1.2)}`;
      }
      s += st(d, b.ink, 0.9, 0.75) + `<circle cx="${f1(W / 2)}" cy="${m + 6}" r="3" fill="${b.ink}"/>`;
      break;
    }
    case 'v6': {
      // mirrored about the middle line: chevrons up above, chevrons down below
      s += st(`M4 ${m}H${W - 4}`, b.inkSoft, 0.8);
      let d = '';
      for (let x = 12; x < W - 8; x += 16) d += `M${x - 6} ${m - 3}L${x} ${m - 9}L${x + 6} ${m - 3}M${x - 6} ${m + 3}L${x} ${m + 9}L${x + 6} ${m + 3}`;
      s += st(d, b.accent, 1.1, 0.85);
      s += `<rect x="${f1(W / 2 - 14)}" y="${m - 11}" width="28" height="22" fill="${b.paper}"/>` + st(`M${f1(W / 2 - 9)} ${m - 2}L${f1(W / 2)} ${m - 11}L${f1(W / 2 + 9)} ${m - 2}ZM${f1(W / 2 - 9)} ${m + 2}L${f1(W / 2)} ${m + 11}L${f1(W / 2 + 9)} ${m + 2}Z`, b.ink, 1.2);
      break;
    }
    case 'v7':
      s += `<rect x="3" y="4" width="${W - 6}" height="${H - 8}" fill="none" stroke="#C9B078" stroke-width="1.6"/><rect x="7" y="8" width="${W - 14}" height="${H - 16}" fill="none" stroke="#C9B078" stroke-width=".6"/>`;
      s += st(`M${f1(W / 2 - 20)} ${m}H${f1(W / 2 + 20)}`, b.accent, 2);
      break;
    case 'v8': {
      // a ladder laid flat, rungs as a rule
      let d = `M8 ${m - 5}H${W - 8}M8 ${m + 5}H${W - 8}`;
      for (let x = 16; x < W - 8; x += 14) d += `M${x} ${m - 5}V${m + 5}`;
      s += st(d, b.accent, 1, 0.75);
      break;
    }
    case 'v9': {
      // the Leges Lapidum (Opus 9): a silver double rule broken by a ring of small stones round a white bottle, one place open
      s += st(`M4 ${m - 3}H${f1(W / 2 - 24)}M${f1(W / 2 + 24)} ${m - 3}H${W - 4}`, b.inkSoft, 1.1, 0.8) + st(`M4 ${m + 2}H${f1(W / 2 - 24)}M${f1(W / 2 + 24)} ${m + 2}H${W - 4}`, b.inkSoft, 0.5, 0.7);
      for (let i = 0; i < 15; i++) {
        const a = (i / 15) * Math.PI * 2 - Math.PI / 2;
        const x = W / 2 + Math.cos(a) * 11;
        const y = m + Math.sin(a) * 11;
        s += i === 0 ? `<circle cx="${f1(x)}" cy="${f1(y)}" r="1.6" fill="none" stroke="${b.accent}" stroke-width=".7"/>` : `<circle cx="${f1(x)}" cy="${f1(y)}" r="1.5" fill="${b.accent}"/>`;
      }
      s += `<path d="M${f1(W / 2)} ${m - 6}L${f1(W / 2 + 5)} ${m}L${f1(W / 2)} ${m + 6}L${f1(W / 2 - 5)} ${m}Z" fill="${b.paper}" stroke="${b.ink}" stroke-width="1"/>`;
      break;
    }
    case 'v10': {
      // the Bound Laws: a gilt double rule, broken by a chain of links and the shared lid in the middle
      s += st(`M4 ${m - 3}H${f1(W / 2 - 30)}M${f1(W / 2 + 30)} ${m - 3}H${W - 4}`, b.accent, 1.1, 0.85) + st(`M4 ${m + 2}H${f1(W / 2 - 30)}M${f1(W / 2 + 30)} ${m + 2}H${W - 4}`, b.accent, 0.5, 0.7);
      for (const dx of [-38, -46, 38, 46]) s += `<ellipse cx="${f1(W / 2 + dx)}" cy="${m}" rx="4.4" ry="2.4" fill="none" stroke="${b.accent}" stroke-width=".9"/>`;
      s += sharedLidDevice(W / 2, m, 13, { tool: b.ink, ring: false });
      break;
    }
    case 'notebook':
      s += st(`M4 ${m + 2}Q${f1(W * 0.3)} ${m} ${f1(W * 0.6)} ${m + 2.5}T${W - 6} ${m + 1}M10 ${m + 6}Q${f1(W * 0.4)} ${m + 4} ${f1(W * 0.7)} ${m + 6.5}`, b.accent, 1.4, 0.8);
      break;
    case 'grimoire': {
      s += st(`M4 ${m - 6}H${W - 4}M4 ${m + 6}H${W - 4}`, b.accent, 1);
      for (let x = 14; x < W - 6; x += 22) s += star4(x, m, 4, b.accent);
      break;
    }
  }
  return svg(W, H, s, o.label);
}

// ---------------------------------------------------------------- tailpieces (36 × 18)
export function tailpieceSvg(id: BookId, o: { label?: string } = {}): string {
  const b = BOOKS[id];
  let s = '';
  switch (id) {
    case 'v3': s = smallFlame(18, 9, 14, b.accent) + st('M2 13H10M26 13H34', b.ink, 0.8, 0.7); break;
    case 'v4': s = `<path d="M18 2L23 9L18 16L13 9Z" fill="${b.accent}"/>` + st('M2 9H11M25 9H34', b.ink, 0.8); break;
    case 'v5': s = `<circle cx="18" cy="9" r="3" fill="${b.ink}"/>` + st('M4 9Q11 3 14 9M32 9Q25 3 22 9', b.ink, 0.9); break;
    case 'v6': s = st('M12 8L18 2L24 8ZM12 10L18 16L24 10Z', b.accent, 1.1); break;
    case 'v7': s = `<rect x="10" y="3" width="16" height="12" fill="none" stroke="#C9B078" stroke-width="1.2"/>`; break;
    case 'v8': s = st('M14 2V16M22 2V16M14 6H22M14 11H22', b.accent, 1); break;
    case 'v9': s = `<path d="M18 3L23 9L18 15L13 9Z" fill="none" stroke="${b.accent}" stroke-width="1.2"/>` + st('M2 8H11M25 8H34M4 11H11M25 11H32', b.inkSoft, 0.7); break;
    case 'v10': s = `<ellipse cx="13" cy="9" rx="5" ry="2.8" fill="none" stroke="${b.accent}" stroke-width="1.1"/><ellipse cx="23" cy="9" rx="5" ry="2.8" fill="none" stroke="${b.accent}" stroke-width="1.1"/>`; break;
    case 'notebook': s = st('M4 10Q12 6 18 10T32 9', b.accent, 1.2); break;
    case 'grimoire': s = star4(18, 9, 6, b.accent); break;
  }
  return svg(36, 18, s, o.label);
}

// ---------------------------------------------------------------- drop-capital frames (square)
export function initialSvg(id: BookId, size = 44): string {
  const b = BOOKS[id];
  let s = '';
  switch (id) {
    case 'v3':
      // a square of fire-red ochre with a thin inner rule, flames in the corners
      s = `<rect x="2" y="2" width="96" height="96" fill="${b.accent}" opacity=".16"/><rect x="2" y="2" width="96" height="96" fill="none" stroke="${b.accent}" stroke-width="3"/><rect x="9" y="9" width="82" height="82" fill="none" stroke="${b.accent}" stroke-width="1.2"/>` +
        smallFlame(12, 12, 12, b.accent) + smallFlame(88, 88, 12, b.accent);
      break;
    case 'v4':
      s = `<rect x="2" y="2" width="96" height="96" fill="${b.accent}"/><rect x="8" y="8" width="84" height="84" fill="none" stroke="${b.paper}" stroke-width="1.4"/>` + sign('salt', 86, 86, 12, b.paper, 4);
      break;
    case 'v5':
      s = `<circle cx="50" cy="50" r="46" fill="none" stroke="${b.ink}" stroke-width="2"/><circle cx="50" cy="50" r="40" fill="none" stroke="${b.ink}" stroke-width=".8" opacity=".6"/>`;
      break;
    case 'v6':
      // a frame mirrored top to bottom
      s = `<rect x="4" y="4" width="92" height="92" rx="46" fill="${b.accent}" opacity=".12"/><rect x="4" y="4" width="92" height="92" rx="46" fill="none" stroke="${b.accent}" stroke-width="2"/>` + st('M40 10L50 3L60 10M40 90L50 97L60 90', b.accent, 2);
      break;
    case 'v7':
      s = `<rect x="2" y="2" width="96" height="96" fill="none" stroke="#C9B078" stroke-width="3"/><rect x="9" y="9" width="82" height="82" fill="none" stroke="#C9B078" stroke-width="1"/>`;
      break;
    case 'notebook':
      s = st('M8 90Q6 50 10 10Q50 6 90 10Q94 50 90 90Q50 94 8 90Z', b.accent, 2, 0.6);
      break;
    case 'grimoire':
      s = `<rect x="2" y="2" width="96" height="96" fill="${BOOKS.grimoire.cover}"/><rect x="7" y="7" width="86" height="86" fill="none" stroke="${b.accent}" stroke-width="2"/>` + star4(14, 14, 5, b.accent) + star4(86, 86, 5, b.accent);
      break;
    case 'v8':
      s = '';
      break;
    case 'v10':
      // a verdigris tablet with clipped corners and gilt links at the corners
      s = `<path d="M14 4H86L96 14V86L86 96H14L4 86V14Z" fill="${b.cover}"/><path d="M17 11H83L89 17V83L83 89H17L11 83V17Z" fill="none" stroke="${BOOKS.v10.tool}" stroke-width="1.4"/>` + [[16, 16], [84, 16], [16, 84], [84, 84]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="2.8" fill="none" stroke="${BOOKS.v10.tool}" stroke-width="1.6" transform="rotate(${x === y ? 45 : -45} ${x} ${y})"/>`).join('');
      break;
    case 'v9':
      // a slate tablet with silver corner ticks (the canon's first letter sits on it)
      s = `<rect x="4" y="4" width="92" height="92" rx="6" fill="${b.cover}"/><rect x="11" y="11" width="78" height="78" rx="3" fill="none" stroke="${b.tool}" stroke-width="1.4"/>` + st('M4 18V4H18M82 4H96V18M96 82V96H82M18 96H4V82', b.tool, 2.4);
      break;
  }
  return svg(size, size, s, undefined, '0 0 100 100');
}

// ---------------------------------------------------------------- the book hint and the desk ribbon
export const HINT_TEAL = '#3FB8A8';
export const HINT_TEAL_D = '#1F7A6E';
/** the teal silk ribbon of a page marked by the book hint (14 wide, swallow-tailed) */
export function hintRibbonSvg(height = 54, o: { label?: string } = {}): string {
  const h = height;
  const s = `<path d="M1 0H13V${f1(h)}L7 ${f1(h - 7)}L1 ${f1(h)}Z" fill="${HINT_TEAL}" stroke="${HINT_TEAL_D}" stroke-width="1"/><path d="M4 0V${f1(h - 8)}" stroke="#FFFFFF" stroke-width="1" opacity=".35"/>`;
  return svg(14, h, s, o.label, `0 0 14 ${f1(h)}`);
}
/** a bookmark in the volume's colour (the Library button and the spine while the level's book is "on the desk") */
export function deskRibbonSvg(height = 16, color = '#B4561E', o: { label?: string } = {}): string {
  const w = height * 0.5;
  const s = `<path d="M0 0H${f1(w)}V${f1(height)}L${f1(w / 2)} ${f1(height * 0.74)}L0 ${f1(height)}Z" fill="${color}" stroke="#15121C" stroke-width=".8"/>`;
  return svg(w, height, s, o.label);
}
/** a pointing hand in the margin (the passage is already on the sheet); 40 × 20 grid */
export function maniculeSvg(width = 28, color = '#6E5640'): string {
  const d = 'M2 8H8C10 6 13 5 16 6H36Q38 7 36 9H22 M16 6V14Q16 16 18 16H26Q28 15 26 13H20 M18 12H28Q30 11 28 9 M8 8V15H16';
  return svg(width, width / 2, st(d, color, 1.6), undefined, '0 0 40 20');
}

// ---------------------------------------------------------------- the recipe rail toggle (lead's decision 2)
/** 'box': a card box (the recipe box); 'grimoire': a four-point star on a book */
export const RAIL_TAB_PATHS = {
  box: 'M8 20H40V40H8Z M8 20L12 12H36L40 20 M18 12V8H30V12 M20 28H28',
  grimoire: 'M10 8H36V40H10Z M14 8V40 M25 16L27 22L33 24L27 26L25 32L23 26L17 24L23 22Z',
} as const;
export function railTabIconSvg(k: keyof typeof RAIL_TAB_PATHS, size = 18, color = '#F3EEF8'): string {
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 48 48" aria-hidden="true" focusable="false" style="display:block;flex:none"><path d="${RAIL_TAB_PATHS[k]}" fill="none" stroke="${color}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
