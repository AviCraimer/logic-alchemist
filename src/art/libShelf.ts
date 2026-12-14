/**
 * The Library (LIBRARY-DESIGN.md §1–§3): the shelf of books that replaces the single "old book" button.
 *
 *  - BOOKS / BOOK_IDS / bookOf(id): every book on the shelf, with its look (binding, paper, ink, tooling,
 *    the CSS theme class `lib-<id>`), its provisional title and gloss, and the Opus it belongs to.
 *    'notebook' (the player's own, from the start), 'grimoire' (from Opus 5), and one old volume per Opus:
 *    'v3' … 'v8' ('v8' is the Liber Mutus).
 *  - VOLUME_OF_OPUS / volumeOfLevel(levelId): which old volume a level reads from.
 *  - LIB_ICON_PATH / libraryIconSvg(size, color): the top-bar Library button (three spines, one leaning),
 *    48 grid, stroke 2.6, as the InstrIcon idiom.
 *  - spineSvg(id, height, o): a book's spine as it stands on the shelf. States: 'shelf', 'pulled' (lifted,
 *    the one being opened), 'ghost' (not yet found: a dust outline only, no colour, no title), 'new'
 *    (just arrived: the classed group `libnewglint` lets lib.css sweep a glint once). `slips` draws loose
 *    paper slips standing out of the top edge: a new page waiting to be read (max 3 drawn).
 *    No title in the art: the HTML lays the real title over the label panel (spineLabelBox) in the book's
 *    own face, so it stays crisp and is read by screen readers. The Liber Mutus has no title at all.
 *  - coverSvg(id, width): the front board (w × 1.36w), for the discovery moment and the reading view's head.
 *  - slipSvg(size): one loose page (the badge picture inside the Notebook and in the discovery screen).
 *  - LIB_COPY: the player-facing words of the shelf, the discovery moment and the book hint.
 *
 * Deterministic, no ids, gradients, <text> or images; aria-hidden unless labelled.
 */
import { f1 } from './svg';
import { ALCH } from './materials';
import { lawVolumeCoverMarkup, lawVolumeSpineMarkup } from './q9Opus';
import { LAW_VOLUME_10, lawVolume10CoverMarkup, lawVolume10SpineMarkup } from './q10Volume';

const aria = (label?: string) => (label ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"');

// ---------------------------------------------------------------- the books
export type BookId = 'notebook' | 'grimoire' | 'v3' | 'v4' | 'v5' | 'v6' | 'v7' | 'v8' | 'v9' | 'v10';
export const BOOK_IDS: readonly BookId[] = ['notebook', 'grimoire', 'v3', 'v4', 'v5', 'v6', 'v7', 'v8', 'v9', 'v10'];
export const OLD_VOLUMES: readonly BookId[] = ['v3', 'v4', 'v5', 'v6', 'v7', 'v8', 'v9', 'v10'];

export interface BookInfo {
  id: BookId;
  /** provisional title, as printed on the spine and in the reading view (Latin for the old books) */
  title: string;
  /** the English gloss under a Latin title (shown in the reading view head and the discovery card) */
  gloss: string;
  /** the words on the spine, one entry per column (vertical, read top to bottom, first column on the right); [] = none */
  spine: readonly string[];
  /** a one-line description for the shelf's desk card and the discovery moment */
  blurb: string;
  /** which Opus brings it (0: from the start) */
  opus: number;
  /** spine size on its own grid (px at height = h); widths differ so the shelf looks lived in */
  w: number;
  h: number;
  /** binding colours: board, its shadow, its highlight; tooling (lettering and ornament on the spine) */
  cover: string;
  coverD: string;
  coverHi: string;
  tool: string;
  /** the page: paper, ink, soft ink (captions), accent (initials, ornaments) */
  paper: string;
  ink: string;
  inkSoft: string;
  accent: string;
  /** the typographic treatment of the reading view (all with the game's four faces; see LIBRARY-DESIGN §4) */
  face: 'hand' | 'fell' | 'fellCaps' | 'fellNight' | 'mirror' | 'plate' | 'mute' | 'grimoire' | 'canon' | 'concord';
}

export const BOOKS: Record<BookId, BookInfo> = {
  notebook: {
    id: 'notebook', title: 'The Alchemist’s Notebook', gloss: 'your own book', opus: 0, w: 62, h: 196,
    spine: ['Notebook'],
    blurb: 'Your own book: every stone you have tested, every sign you have read, every recipe and every feat.',
    cover: '#8C6A3E', coverD: '#5E4629', coverHi: '#B08A55', tool: '#F3E9D4',
    paper: '#F4ECDA', ink: '#2E2A3A', inkSoft: '#6E6680', accent: '#3E6E9E', face: 'hand',
  },
  grimoire: {
    id: 'grimoire', title: 'The Grimoire', gloss: 'shortcuts and Sealed Doors', opus: 5, w: 58, h: 206,
    spine: ['The Grimoire'],
    blurb: 'The shortcuts you earned by proving them the long way, and the Sealed Doors.',
    cover: '#2B1838', coverD: '#170C20', coverHi: '#4A2E5E', tool: '#C9A04A',
    paper: '#EFE3C8', ink: '#2A1F17', inkSoft: '#6E5640', accent: '#C9A04A', face: 'grimoire',
  },
  v3: {
    id: 'v3', title: 'Liber de Igne Secreto', gloss: 'The Book of the Secret Fire', opus: 3, w: 44, h: 184,
    spine: ['Liber de Igne', 'Secreto'],
    blurb: 'A limp vellum book that smells of smoke. Its recipes are about fire: what a flame makes, and what follows.',
    cover: '#E6D7B4', coverD: '#B9A57C', coverHi: '#F4EAD2', tool: '#6B3A1E',
    paper: '#F2E6CB', ink: '#3A2414', inkSoft: '#7A5A3C', accent: '#B4561E', face: 'fell',
  },
  v4: {
    id: 'v4', title: 'Liber Trium Principiorum', gloss: 'The Book of the Three Principles', opus: 4, w: 50, h: 198,
    spine: ['Tria Prima'],
    blurb: 'A scholar’s treatise in two columns, on Sulphur, Salt and Mercury, and on things that hold one way or another.',
    cover: '#23345A', coverD: '#141F38', coverHi: '#3A5080', tool: '#D8C08A',
    paper: '#F1EBDD', ink: '#1F2638', inkSoft: '#5A6278', accent: '#2F5A8E', face: 'fellCaps',
  },
  v5: {
    id: 'v5', title: 'Liber Corvi', gloss: 'The Raven’s Book', opus: 5, w: 46, h: 190,
    spine: ['Liber Corvi'],
    blurb: 'Black pages, bone-white ink. The book of the blackening: of what cannot be, and of the raven’s head.',
    cover: '#1C1922', coverD: '#0E0C12', coverHi: '#34303E', tool: '#D9D2C2',
    paper: '#24212B', ink: '#E9E2D2', inkSoft: '#A79FB0', accent: '#C9C2D6', face: 'fellNight',
  },
  v6: {
    id: 'v6', title: 'Tabula Smaragdina', gloss: 'The Emerald Tablet', opus: 6, w: 52, h: 202,
    spine: ['Tabula', 'Smaragdina'],
    blurb: 'Green boards and moon-grey pages. As above, so below: every saying here runs both ways.',
    cover: '#1E5446', coverD: '#103128', coverHi: '#2F7563', tool: '#C9D4DE',
    paper: '#E8ECEE', ink: '#22303C', inkSoft: '#5E6E7C', accent: '#4F7F9E', face: 'mirror',
  },
  v7: {
    id: 'v7', title: 'Tabulae Aulae', gloss: 'The Plates of the Hall', opus: 7, w: 60, h: 214,
    spine: ['Tabulae Aulae'],
    blurb: 'A portfolio of copperplates, tied with the Assembly’s green ribbon: the pictures on the hall wall, collected.',
    cover: '#4B5560', coverD: '#2C333B', coverHi: '#67737F', tool: '#2F5B4A',
    paper: '#F1ECE0', ink: '#2B2620', inkSoft: '#6A6156', accent: '#2F5B4A', face: 'plate',
  },
  v8: {
    id: 'v8', title: 'Liber Mutus', gloss: 'The Silent Book', opus: 8, w: 42, h: 180,
    spine: [],
    blurb: 'It has no words, not even on its spine. Only plates: glass, signs, a ladder to the stars.',
    cover: '#3A2418', coverD: '#21140C', coverHi: '#5A3A26', tool: '#8E6A48',
    paper: '#EDE3CC', ink: '#3A2A1C', inkSoft: '#7E6A52', accent: '#8E6A48', face: 'mute',
  },
  // (developer, Opus 9: the law volume, colours from q9Opus LAW_VOLUME; title Leges Lapidum, the lead, 14 Dec.
  // The shelf shows it once Opus 9 is playable or the book is found: levels/library.ts shelfVolumes.)
  v9: {
    id: 'v9', title: 'Leges Lapidum', gloss: 'The Laws of the Stones', opus: 9, w: 52, h: 202,
    spine: ['Leges', 'Lapidum'],
    blurb: 'Slate-blue cloth on silver ribs: laws for every stone, the ones you have met and the ones you have not.',
    cover: '#34445E', coverD: '#1E2A3E', coverHi: '#4C6080', tool: '#D6DCE6',
    paper: '#F2F0EA', ink: '#22283A', inkSoft: '#5E6578', accent: '#5F7AA6', face: 'canon',
  },
  v10: {
    // title to be decided by the lead (q10Volume.LAW10_TITLE_OPTIONS); placeholder spine words
    id: 'v10', title: 'Leges Ligatae', gloss: 'The Bound Laws (title to be decided)', opus: 10, w: 52, h: 202,
    spine: ['Leges', 'Ligatae'],
    blurb: 'Verdigris cloth on gilt ribs, the twin of the Laws of the Stones: laws over several stones at once, bound under one lid.',
    cover: LAW_VOLUME_10.cover, coverD: LAW_VOLUME_10.coverD, coverHi: LAW_VOLUME_10.coverHi, tool: LAW_VOLUME_10.tool,
    paper: LAW_VOLUME_10.paper, ink: LAW_VOLUME_10.ink, inkSoft: LAW_VOLUME_10.inkSoft, accent: LAW_VOLUME_10.accent, face: 'concord',
  },
};
export const bookOf = (id: BookId): BookInfo => BOOKS[id];

/** the old volume of each Opus (Opus 3–8; Opus 1–2 have none) */
export const VOLUME_OF_OPUS: Record<number, BookId> = { 3: 'v3', 4: 'v4', 5: 'v5', 6: 'v6', 7: 'v7', 8: 'v8', 9: 'v9', 10: 'v10' };
/** which volume a level reads from ('3.5' → 'v3'; B.1 is Opus 8) */
export function volumeOfLevel(levelId: string): BookId | null {
  const n = levelId.startsWith('B') ? 8 : Number(levelId.split('.')[0]);
  return VOLUME_OF_OPUS[n] ?? null;
}

// ---------------------------------------------------------------- the top-bar icon
/** three spines on a shelf, the third leaning on them (48 grid, stroke, no fill) */
export const LIB_ICON_PATH =
  'M5 41H43 M9 41V11H16V41 M9 16H16 M9 36H16 M18 41V15H24V41 M18 20H24 M18 34H24 M27 41L34 13L40 14.6L33 41 M30.6 27.4L36.6 29';
export function libraryIconSvg(size = 22, color = '#E2C27A', label?: string): string {
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 48 48" ${aria(label)} focusable="false" style="display:block;flex:none"><path d="${LIB_ICON_PATH}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

// ---------------------------------------------------------------- spines
export type SpineState = 'shelf' | 'pulled' | 'ghost' | 'new';
export const SPINE_STATES: readonly SpineState[] = ['shelf', 'pulled', 'ghost', 'new'];

/**
 * Where the HTML title goes on a spine, as fractions of the spine box (top, bottom). The title runs top to
 * bottom (writing-mode: vertical-rl), centred across the spine. null: no title (the Liber Mutus).
 */
export function spineLabelBox(id: BookId): { top: number; bottom: number } | null {
  switch (id) {
    case 'notebook': return { top: 0.2, bottom: 0.3 };
    case 'grimoire': return { top: 0.24, bottom: 0.24 };
    case 'v3': return { top: 0.2, bottom: 0.26 };
    case 'v4': return { top: 0.27, bottom: 0.27 };
    case 'v5': return { top: 0.3, bottom: 0.18 };
    case 'v6': return { top: 0.26, bottom: 0.26 };
    case 'v7': return { top: 0.2, bottom: 0.2 };
    case 'v8': return null;
    case 'v9': return { top: 0.2, bottom: 0.2 };
    case 'v10': return { top: 0.2, bottom: 0.2 };
  }
}

const line = (d: string, col: string, w: number, op = 1, extra = '') => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${f1(w)}" stroke-linecap="round" stroke-linejoin="round"${op < 1 ? ` opacity="${op}"` : ''}${extra}/>`;
const rect = (x: number, y: number, w: number, h: number, fill: string, extra = '') => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="${fill}"${extra}/>`;

/** a raised band across the spine */
function band(b: BookInfo, y: number, hh = 5): string {
  return rect(0, y, b.w, hh, b.coverD) + rect(0, y, b.w, hh * 0.4, b.coverHi, ' opacity=".7"');
}
/** an alchemical sign (from materials.ALCH, 40 grid) stamped at (cx, cy), s px across */
function sign(glyph: string, cx: number, cy: number, s: number, col: string, w = 3): string {
  const k = s / 40;
  return `<g transform="translate(${f1(cx - s / 2)} ${f1(cy - s / 2)}) scale(${k.toFixed(3)})"><path d="${ALCH[glyph] ?? ''}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/></g>`;
}
/** a small flame (v3) centred at cx, cy, s tall */
function flame(cx: number, cy: number, s: number, col: string, core: string): string {
  const X = (u: number) => f1(cx + u * s);
  const Y = (u: number) => f1(cy + u * s);
  return `<path d="M${X(0)} ${Y(-0.5)}C${X(0.36)} ${Y(-0.12)} ${X(0.34)} ${Y(0.18)} ${X(0.2)} ${Y(0.34)}C${X(0.08)} ${Y(0.48)} ${X(-0.08)} ${Y(0.48)} ${X(-0.2)} ${Y(0.34)}C${X(-0.36)} ${Y(0.16)} ${X(-0.26)} ${Y(-0.06)} ${X(-0.1)} ${Y(-0.14)}C${X(-0.08)} ${Y(-0.02)} ${X(0.02)} ${Y(0.02)} ${X(0)} ${Y(-0.5)}Z" fill="${col}"/>` +
    `<path d="M${X(0.02)} ${Y(0.02)}C${X(0.16)} ${Y(0.14)} ${X(0.14)} ${Y(0.3)} ${X(0.02)} ${Y(0.38)}C${X(-0.1)} ${Y(0.32)} ${X(-0.12)} ${Y(0.18)} ${X(0.02)} ${Y(0.02)}Z" fill="${core}"/>`;
}
/** a raven's head in profile (v5), facing right, s across */
function raven(cx: number, cy: number, s: number, col: string, eye: string): string {
  const X = (u: number) => f1(cx + u * s);
  const Y = (u: number) => f1(cy + u * s);
  return `<path d="M${X(-0.42)} ${Y(0.4)}C${X(-0.46)} ${Y(0.02)} ${X(-0.3)} ${Y(-0.3)} ${X(0)} ${Y(-0.32)}C${X(0.16)} ${Y(-0.32)} ${X(0.26)} ${Y(-0.22)} ${X(0.3)} ${Y(-0.12)}L${X(0.52)} ${Y(-0.04)}L${X(0.28)} ${Y(0.04)}C${X(0.2)} ${Y(0.16)} ${X(0.06)} ${Y(0.22)} ${X(-0.06)} ${Y(0.3)}L${X(-0.16)} ${Y(0.44)}Z" fill="${col}"/>` +
    `<circle cx="${X(0.1)}" cy="${Y(-0.16)}" r="${f1(s * 0.05)}" fill="${eye}"/>`;
}
/** a ladder to a crescent (v8): blind-tooled, so drawn as a slight impression */
function ladder(cx: number, y0: number, y1: number, wd: number, col: string, sw: number): string {
  let d = `M${f1(cx - wd / 2)} ${f1(y1)}L${f1(cx - wd / 2)} ${f1(y0)}M${f1(cx + wd / 2)} ${f1(y1)}L${f1(cx + wd / 2)} ${f1(y0)}`;
  const n = Math.max(3, Math.round((y1 - y0) / (wd * 0.9)));
  for (let i = 1; i < n; i++) {
    const y = y1 - ((y1 - y0) * i) / n;
    d += `M${f1(cx - wd / 2)} ${f1(y)}H${f1(cx + wd / 2)}`;
  }
  return line(d, col, sw);
}
function crescent(cx: number, cy: number, r: number, col: string): string {
  return `<path d="M${f1(cx + r * 0.3)} ${f1(cy - r)}A${f1(r)} ${f1(r)} 0 1 0 ${f1(cx + r * 0.3)} ${f1(cy + r)}A${f1(r * 0.78)} ${f1(r * 0.78)} 0 1 1 ${f1(cx + r * 0.3)} ${f1(cy - r)}Z" fill="${col}"/>`;
}
/** a four-pointed star (the Grimoire's), filled */
function star4(cx: number, cy: number, r: number, col: string): string {
  const k = r * 0.28;
  return `<path d="M${f1(cx)} ${f1(cy - r)}L${f1(cx + k)} ${f1(cy - k)}L${f1(cx + r)} ${f1(cy)}L${f1(cx + k)} ${f1(cy + k)}L${f1(cx)} ${f1(cy + r)}L${f1(cx - k)} ${f1(cy + k)}L${f1(cx - r)} ${f1(cy)}L${f1(cx - k)} ${f1(cy - k)}Z" fill="${col}"/>`;
}
/** the "as above, so below" pair of triangles (v6), mirrored about cy */
function mirrorTri(cx: number, cy: number, s: number, col: string, sw: number): string {
  const h = s * 0.42;
  return line(`M${f1(cx - s / 2)} ${f1(cy - 2)}L${f1(cx)} ${f1(cy - 2 - h)}L${f1(cx + s / 2)} ${f1(cy - 2)}ZM${f1(cx - s / 2)} ${f1(cy + 2)}L${f1(cx)} ${f1(cy + 2 + h)}L${f1(cx + s / 2)} ${f1(cy + 2)}Z`, col, sw) +
    line(`M${f1(cx - s * 0.62)} ${f1(cy)}H${f1(cx + s * 0.62)}`, col, sw * 0.7, 0.8);
}

/** the spine's own picture, on the book's w × h grid */
function spineBody(b: BookInfo): string {
  const { w, h } = b;
  let o = '';
  switch (b.id) {
    case 'notebook': {
      // tan buckram with a darker cloth tape down the spine edge, a paper label, an elastic band and a pen loop
      o += rect(0, 0, w, h, b.cover, ` rx="3"`);
      o += rect(0, 0, w * 0.18, h, b.coverD, ' opacity=".55"') + rect(w * 0.82, 0, w * 0.18, h, b.coverD, ' opacity=".55"');
      // canvas weave
      let weave = '';
      for (let y = 6; y < h; y += 6) weave += `M2 ${f1(y)}H${f1(w - 2)}`;
      o += line(weave, b.coverHi, 0.5, 0.35);
      // the paper label (the title goes on it in Kalam)
      o += rect(w * 0.16, h * 0.18, w * 0.68, h * 0.54, '#F3E9D4', ' rx="2"') + rect(w * 0.16, h * 0.18, w * 0.68, h * 0.54, 'none', ` rx="2" stroke="${b.coverD}" stroke-width=".8"`);
      o += line(`M${f1(w * 0.22)} ${f1(h * 0.2)}V${f1(h * 0.7)}`, '#7FA3C8', 0.7, 0.7); // a margin rule on the label
      // the elastic band (dark) over everything, and the pen loop at the head
      o += rect(w * 0.86, 0, 4.2, h, '#2A1F17', ' opacity=".92"');
      o += `<rect x="${f1(w * 0.3)}" y="${f1(h * 0.8)}" width="${f1(w * 0.4)}" height="${f1(h * 0.1)}" rx="3" fill="none" stroke="#2A1F17" stroke-width="2.2"/>`;
      o += line(`M${f1(w * 0.36)} ${f1(h * 0.83)}L${f1(w * 0.36)} ${f1(h * 0.88)}`, '#C9A04A', 1.6); // a pen in the loop
      break;
    }
    case 'grimoire': {
      o += rect(0, 0, w, h, b.cover, ' rx="2"') + rect(0, 0, w * 0.16, h, b.coverD, ' opacity=".7"') + rect(w * 0.86, 0, w * 0.14, h, b.coverHi, ' opacity=".3"');
      for (const y of [10, h * 0.2, h * 0.78, h - 15]) o += band(b, y, 5);
      o += `<rect x="${f1(w * 0.18)}" y="${f1(h * 0.235)}" width="${f1(w * 0.64)}" height="${f1(h * 0.53)}" fill="none" stroke="${b.tool}" stroke-width="1"/>`;
      o += star4(w / 2, h * 0.13, 7, b.tool) + star4(w / 2, h * 0.865, 5, b.tool);
      // the clasp straps showing at the fore-edge side
      o += rect(w - 4, h * 0.3, 4, 10, b.tool) + rect(w - 4, h * 0.66, 4, 10, b.tool);
      break;
    }
    case 'v3': {
      // limp vellum: pale, slightly wavy edges, laced with tawny thongs; a flame at the head
      o += `<path d="M1 2Q${f1(w / 2)} 0 ${f1(w - 1)} 2V${f1(h - 2)}Q${f1(w / 2)} ${f1(h)} 1 ${f1(h - 2)}Z" fill="${b.cover}" stroke="${b.coverD}" stroke-width="1"/>`;
      o += rect(0, 0, w * 0.14, h, b.coverD, ' opacity=".35"');
      for (const y of [h * 0.16, h * 0.76, h * 0.9]) o += line(`M2 ${f1(y)}H${f1(w - 2)}M2 ${f1(y + 4)}H${f1(w - 2)}`, '#9A6A3A', 1.6, 0.85);
      o += flame(w / 2, h * 0.08, 14, b.accent, '#F2C46D');
      break;
    }
    case 'v4': {
      // navy morocco, five raised bands, a brass-lettered panel; the three principles stamped between bands
      o += rect(0, 0, w, h, b.cover, ' rx="2"') + rect(0, 0, w * 0.15, h, b.coverD, ' opacity=".7"') + rect(w * 0.85, 0, w * 0.15, h, b.coverHi, ' opacity=".35"');
      for (const y of [h * 0.06, h * 0.22, h * 0.74, h * 0.9]) o += band(b, y, 6);
      o += `<rect x="${f1(w * 0.14)}" y="${f1(h * 0.27)}" width="${f1(w * 0.72)}" height="${f1(h * 0.46)}" fill="none" stroke="${b.tool}" stroke-width=".9"/>`;
      o += sign('sulfur', w / 2, h * 0.14, 15, b.tool, 3.4) + sign('mercury', w / 2, h * 0.82, 14, b.tool, 3.4) + sign('salt', w / 2, h * 0.955, 9, b.tool, 4);
      break;
    }
    case 'v5': {
      // black goat with a raven at the head and bone-white lettering; blind-tooled feather lines
      o += rect(0, 0, w, h, b.cover, ' rx="2"') + rect(0, 0, w * 0.15, h, b.coverD, ' opacity=".8"') + rect(w * 0.86, 0, w * 0.14, h, b.coverHi, ' opacity=".4"');
      let feathers = '';
      for (let i = 0; i < 7; i++) {
        const y = h * 0.84 + i * 3.6;
        feathers += `M${f1(w * 0.22)} ${f1(y)}Q${f1(w / 2)} ${f1(y - 5)} ${f1(w * 0.78)} ${f1(y)}`;
      }
      o += line(feathers, b.coverHi, 1, 0.9);
      o += raven(w / 2, h * 0.15, 26, b.tool, b.cover);
      o += line(`M${f1(w * 0.18)} ${f1(h * 0.27)}H${f1(w * 0.82)}M${f1(w * 0.18)} ${f1(h * 0.83)}H${f1(w * 0.82)}`, b.tool, 0.9, 0.7);
      break;
    }
    case 'v6': {
      // emerald boards, verdigris-bronze caps, silver mirrored ornament at head and tail
      o += rect(0, 0, w, h, b.cover, ' rx="2"') + rect(0, 0, w * 0.15, h, b.coverD, ' opacity=".7"') + rect(w * 0.84, 0, w * 0.16, h, b.coverHi, ' opacity=".4"');
      o += rect(0, 0, w, 9, '#7E9A82') + rect(0, h - 9, w, 9, '#7E9A82') + rect(0, 7, w, 2, '#4E6E5A') + rect(0, h - 9, w, 2, '#4E6E5A');
      o += mirrorTri(w / 2, h * 0.15, 18, b.tool, 1.4) + mirrorTri(w / 2, h * 0.85, 18, b.tool, 1.4);
      o += `<rect x="${f1(w * 0.16)}" y="${f1(h * 0.255)}" width="${f1(w * 0.68)}" height="${f1(h * 0.49)}" rx="${f1(w * 0.34)}" fill="none" stroke="${b.tool}" stroke-width=".9" opacity=".8"/>`;
      break;
    }
    case 'v7': {
      // a portfolio: slate-grey board, cloth spine, the Assembly's green ribbon ties at the fore-edge
      o += rect(0, 0, w, h, b.cover, ' rx="2"') + rect(0, 0, w, h, 'none', ` rx="2" stroke="${b.coverD}" stroke-width="1"`);
      o += rect(w * 0.1, 0, w * 0.8, h, '#59636E');
      let grain = '';
      for (let y = 4; y < h; y += 4) grain += `M${f1(w * 0.1)} ${f1(y)}H${f1(w * 0.9)}`;
      o += line(grain, b.coverHi, 0.4, 0.35);
      o += `<rect x="${f1(w * 0.16)}" y="${f1(h * 0.18)}" width="${f1(w * 0.68)}" height="${f1(h * 0.64)}" fill="#EDE6D3" stroke="${b.coverD}" stroke-width=".8"/>`;
      // the plate mark on the label (a double rule) above the title
      o += `<rect x="${f1(w * 0.22)}" y="${f1(h * 0.08)}" width="${f1(w * 0.56)}" height="${f1(h * 0.07)}" fill="none" stroke="#C9B078" stroke-width="1.1"/>`;
      o += rect(w * 0.42, h * 0.86, w * 0.16, h * 0.14, b.tool) + `<path d="M${f1(w * 0.5)} ${f1(h * 0.9)}l-7 12M${f1(w * 0.5)} ${f1(h * 0.9)}l7 12" stroke="${b.tool}" stroke-width="2.4" fill="none"/>`;
      break;
    }
    case 'v8': {
      // dark calf, wordless: a blind-tooled ladder up the spine to a small crescent and three stars
      o += rect(0, 0, w, h, b.cover, ' rx="2"') + rect(0, 0, w * 0.15, h, b.coverD, ' opacity=".8"') + rect(w * 0.86, 0, w * 0.14, h, b.coverHi, ' opacity=".35"');
      for (const y of [h * 0.05, h * 0.93]) o += band(b, y, 5);
      o += ladder(w / 2, h * 0.3, h * 0.88, 10, b.tool, 1.3);
      o += crescent(w / 2 - 2, h * 0.19, 6.5, b.tool);
      o += star4(w * 0.28, h * 0.12, 2.4, b.tool) + star4(w * 0.74, h * 0.15, 2, b.tool) + star4(w * 0.66, h * 0.25, 1.8, b.tool);
      break;
    }
    case 'v10':
      o += lawVolume10SpineMarkup(w, h);
      break;
    case 'v9':
      // slate-blue cloth on silver ribs, the white-bottle device at head and tail (q9Opus.lawVolumeSpineMarkup)
      o += lawVolumeSpineMarkup(w, h);
      break;
  }
  return o;
}

/** paper slips standing out of the top edge (new pages): up to three, fanned */
function slips(w: number, n: number): string {
  let o = '';
  const k = Math.min(3, n);
  for (let i = 0; i < k; i++) {
    const x = w * (0.28 + i * 0.2);
    const a = -6 + i * 6;
    o += `<g transform="rotate(${a} ${f1(x)} 0)"><rect x="${f1(x - 5)}" y="-15" width="10" height="20" fill="#FBF5E6" stroke="#B9A57C" stroke-width=".8"/><path d="M${f1(x - 3)} -11H${f1(x + 3)}M${f1(x - 3)} -8H${f1(x + 2)}" stroke="#8A7A62" stroke-width=".7"/></g>`;
  }
  return o;
}

/**
 * A spine at `height` px. Width follows the book's proportions (BOOKS[id].w / h).
 * o.slips: new pages waiting (drawn as slips out of the top; the HTML badge carries the number).
 */
export function spineSvg(id: BookId, height = 180, o: { state?: SpineState; slips?: number; label?: string } = {}): string {
  const b = BOOKS[id];
  const k = height / b.h;
  const W = b.w * k;
  const st = o.state ?? 'shelf';
  const top = st !== 'ghost' && (o.slips ?? 0) > 0 ? 16 : 0;
  let body: string;
  if (st === 'ghost') {
    // dust outline where a book will stand: no colour, no title, a faint shadow line and a lighter dust edge
    body = `<rect x="1" y="1" width="${f1(b.w - 2)}" height="${f1(b.h - 2)}" rx="2" fill="#FFFFFF" fill-opacity=".03" stroke="#BFB3A0" stroke-opacity=".28" stroke-width="1.2" stroke-dasharray="3 4"/>` +
      rect(2, b.h - 6, b.w - 4, 4, '#000000', ' opacity=".18"');
  } else {
    body = spineBody(b);
    // head and tail edge shading so every spine sits on the shelf
    body += rect(0, b.h - 3, b.w, 3, '#000000', ' opacity=".25"') + rect(0, 0, b.w, 2, '#FFFFFF', ' opacity=".12"');
    if (st === 'new') body += `<g class="libnewglint"><path d="M${f1(-b.w * 0.6)} ${f1(b.h * 0.95)}L${f1(-b.w * 0.2)} ${f1(b.h * 0.95)}L${f1(b.w * 0.2)} ${f1(b.h * 0.05)}L${f1(-b.w * 0.2)} ${f1(b.h * 0.05)}Z" fill="#FFFFFF" opacity=".22"/></g>`;
    if (top) body = slips(b.w, o.slips ?? 0) + body;
  }
  const Hs = (b.h + top / k) * k;
  return `<svg width="${f1(W)}" height="${f1(Hs)}" viewBox="0 ${f1(-top / k)} ${f1(b.w)} ${f1(b.h + top / k)}" ${aria(o.label)} focusable="false" style="display:block;overflow:visible" data-state="${st}">${body}</svg>`;
}

// ---------------------------------------------------------------- covers
/** a front board, 100 × 136 grid, for the discovery moment and the reading head */
export function coverSvg(id: BookId, width = 120, o: { label?: string } = {}): string {
  const b = BOOKS[id];
  const H = 136;
  let s = `<rect x="2" y="2" width="96" height="${H - 4}" rx="4" fill="${b.cover}" stroke="${b.coverD}" stroke-width="2"/>`;
  s += `<rect x="2" y="2" width="10" height="${H - 4}" fill="${b.coverD}" opacity=".6"/>`; // the hinge
  // page block showing at the fore-edge
  s += `<rect x="96" y="6" width="3" height="${H - 12}" fill="${b.paper}" opacity=".9"/>`;
  const frame = (inset: number, col: string, w = 1.2, op = 1) => `<rect x="${12 + inset}" y="${2 + inset}" width="${86 - 2 * inset}" height="${H - 4 - 2 * inset}" fill="none" stroke="${col}" stroke-width="${w}"${op < 1 ? ` opacity="${op}"` : ''}/>`;
  const cx = 55;
  const cy = 64;
  switch (id) {
    case 'notebook':
      s += line(Array.from({ length: 21 }, (_, i) => `M14 ${8 + i * 6}H96`).join(''), b.coverHi, 0.5, 0.35);
      s += `<rect x="28" y="22" width="54" height="34" rx="2" fill="#F3E9D4" stroke="${b.coverD}"/>` + line('M32 34H78M32 42H70M32 50H74', '#9BB2CC', 0.6, 0.8);
      s += rect(76, 2, 5, H - 4, '#2A1F17', ' opacity=".92"');
      s += `<circle cx="55" cy="96" r="13" fill="none" stroke="${b.tool}" stroke-width="2" opacity=".75"/><path d="M48 104L55 89L62 104" fill="none" stroke="${b.tool}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" opacity=".75"/>`;
      break;
    case 'grimoire':
      s += frame(5, b.tool, 1.4) + frame(9, b.tool, 0.7, 0.7);
      s += `<circle cx="${cx}" cy="${cy}" r="20" fill="none" stroke="${b.tool}" stroke-width="1.6"/>` + star4(cx, cy, 15, b.tool) + `<circle cx="${cx}" cy="${cy}" r="4" fill="${b.cover}"/>`;
      for (const [x, y] of [[20, 10], [90, 10], [20, H - 10], [90, H - 10]] as const) s += star4(x, y, 4, b.tool);
      s += rect(93, 40, 7, 14, b.tool, ' rx="1.5"') + rect(93, 86, 7, 14, b.tool, ' rx="1.5"');
      break;
    case 'v3':
      s = `<path d="M3 4Q50 0 97 4V${H - 4}Q50 ${H} 3 ${H - 4}Z" fill="${b.cover}" stroke="${b.coverD}" stroke-width="1.6"/>` + rect(3, 4, 9, H - 8, b.coverD, ' opacity=".3"');
      s += line(`M3 34Q2 36 0 34M3 102Q2 104 0 102`, '#9A6A3A', 2.4);
      s += `<circle cx="${cx}" cy="${cy}" r="24" fill="none" stroke="${b.tool}" stroke-width="1.4" opacity=".8"/>` + flame(cx, cy - 2, 36, b.accent, '#F2C46D');
      s += line(`M30 104H80M38 110H72`, b.tool, 1, 0.6);
      break;
    case 'v4':
      s += `<rect x="12" y="2" width="86" height="${H - 4}" fill="#8F7A5A" opacity=".35"/>`;
      // marbling: a few combed curls
      s += line(Array.from({ length: 9 }, (_, i) => `M14 ${12 + i * 14}q8 -6 16 0t16 0t16 0t16 0t16 0`).join(''), '#C8B48E', 1, 0.5);
      s += rect(2, 2, 26, H - 4, b.cover) + rect(76, 2, 22, 22, b.cover) + rect(76, H - 24, 22, 22, b.cover);
      s += `<rect x="36" y="40" width="40" height="48" fill="${b.cover}" stroke="${b.tool}" stroke-width="1.2"/>`;
      s += sign('sulfur', 56, 52, 14, b.tool, 3) + sign('mercury', 46, 74, 12, b.tool, 3.2) + sign('salt', 66, 74, 12, b.tool, 3.4);
      break;
    case 'v5':
      s += frame(6, b.coverHi, 1.2);
      s += raven(cx, cy - 6, 54, b.tool, b.cover);
      s += line(`M30 98H80`, b.tool, 0.9, 0.6) + `<circle cx="${cx}" cy="108" r="3" fill="none" stroke="${b.tool}" stroke-width="1" opacity=".7"/>`;
      break;
    case 'v6':
      s += rect(2, 2, 96, 14, '#7E9A82') + rect(2, H - 16, 96, 14, '#7E9A82');
      s += frame(18, b.tool, 1, 0.7);
      s += mirrorTri(cx, cy, 40, b.tool, 1.8);
      break;
    case 'v7':
      s += `<rect x="18" y="14" width="74" height="${H - 28}" fill="#EDE6D3"/><rect x="24" y="22" width="62" height="${H - 44}" fill="none" stroke="#C9B078" stroke-width="1.6"/><rect x="27" y="25" width="56" height="${H - 50}" fill="none" stroke="#C9B078" stroke-width=".6"/>`;
      s += line('M36 90V54M46 90V54M64 90V54M74 90V54M32 54H78L55 40Z M32 92H78', '#6A6156', 1.4);
      s += rect(93, 58, 7, 20, b.tool);
      break;
    case 'v8':
      s += frame(6, b.coverHi, 1);
      s += ladder(cx, 40, 112, 16, b.tool, 1.8);
      s += crescent(cx - 3, 26, 9, b.tool) + star4(34, 22, 3, b.tool) + star4(78, 30, 2.6, b.tool) + star4(70, 16, 2.2, b.tool);
      break;
    case 'v9':
      s = lawVolumeCoverMarkup();
      break;
    case 'v10':
      s = lawVolume10CoverMarkup();
      break;
  }
  return `<svg width="${f1(width)}" height="${f1((width * H) / 100)}" viewBox="0 0 100 ${H}" ${aria(o.label)} focusable="false" style="display:block;overflow:visible">${s}</svg>`;
}

// ---------------------------------------------------------------- a loose page
export function slipSvg(size = 24, o: { label?: string } = {}): string {
  return `<svg width="${f1(size * 0.75)}" height="${f1(size)}" viewBox="0 0 18 24" ${aria(o.label)} focusable="false" style="display:block;overflow:visible"><g transform="rotate(-6 9 12)"><rect x="2" y="1" width="14" height="22" fill="#FBF5E6" stroke="#B9A57C" stroke-width="1"/><path d="M5 6H13M5 9.5H12M5 13H13M5 16.5H10" stroke="#8A7A62" stroke-width=".9"/></g></svg>`;
}

// ---------------------------------------------------------------- copy
export const LIB_COPY = {
  button: 'Library',
  buttonAria: (n: number, levelBook: string | null) =>
    `Library${levelBook ? `, ${levelBook} is open on the desk` : ''}${n ? `, ${n} new ${n === 1 ? 'page' : 'pages'}` : ''}`,
  title: 'The Library',
  shelfMine: 'Your books',
  shelfOld: 'The old books',
  count: (have: number, all: number) => `${have} of ${all} on the shelf`,
  ghostAria: 'An empty place on the shelf: a book not yet found',
  newPages: (n: number) => `${n} new ${n === 1 ? 'page' : 'pages'}`,
  forThisLevel: 'for this level',
  readOnly: 'Reading only: you can add its pages in a level that uses this book.',
  discoverKick: 'The Library · a new book',
  discoverTitle: (t: string) => `${t} joins your shelf`,
  discoverOpen: 'Open it',
  discoverLater: 'Later',
  backToSheet: (n: number) => (n ? `Back to the proof · ${n} added` : 'Back to the proof'),
  toShelf: 'Shelf',
  add: 'Add as a premise',
  added: (line: number) => `In your proof · step ${line}`,
  addedPlain: 'In your proof',
  just: (title: string, page: number) => `${title} · p. ${page}`,
  hintButton: 'Book hint',
  hintAsk: 'Mark the pages for this level?',
  hintCost: 'This is a hint. Like any hint, it costs this level’s third star: the best you can earn on this try is two stars.',
  hintFree: 'You have already taken a hint on this try, so this one costs nothing more.',
  hintYes: 'Mark the pages',
  hintNo: 'Keep reading',
  hintDone: (n: number) => `${n} ${n === 1 ? 'page is' : 'pages are'} marked with a ribbon.`,
} as const;
