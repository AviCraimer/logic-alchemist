/**
 * DESIGN (not wired): 10.1 Tome Tinkering, the open workbook (design/tinker/TINKER-DESIGN.md;
 * curriculum PREDICATE-PROPOSAL §9.10).
 *
 * No goal, no par, no stars. Every top-level solid line that may be inscribed (§9.2) shows a quill; tapping it puts
 * the line in the DRAFT TRAY ("loose leaves"). "Close the workbook" ends the session and offers the drafts to the
 * tome. The Book tile opens the reading view with a SHELF STRIP: every found volume, the tome last.
 *
 *  - quillMarkup / quillSvg(state): ready (gold, may be inscribed) · drafted (in the tray, filled) · struck (may not).
 *  - leafSvg: a loose leaf (the tray's icon and each draft's badge).
 *  - newToolsBadgeSvg: the "New tools in your workbook" quill badge (level list and Library).
 *  - workbookTileMarkup: the level-list tile mark for 10.1 (a quill over an open book, in place of stars).
 *  - INSCRIBE_REASONS, WORKBOOK_COPY: player-facing words. VOLUME_CHIP: spine colours for page-id chips (III·k).
 * Deterministic SVG strings; no ids, gradients, <text> or images.
 */
import { f1 } from './svg';
import { BOOKS } from './libShelf';

export type QuillState = 'ready' | 'drafted' | 'struck';
export const QUILL_STATES: readonly QuillState[] = ['ready', 'drafted', 'struck'];
const GOLD = '#F2C46D';
const GOLD_D = '#8A6A2A';
const MUTED = '#7D7390';

/** a quill feather with its nib down-left; drafted = filled vane with a small leaf tick; struck = muted with a slash */
export function quillMarkup(x: number, y: number, size: number, state: QuillState = 'ready', o: { ground?: 'dark' | 'card' } = {}): string {
  const s = size / 24;
  const T = (px: number, py: number) => `${f1(x + px * s)} ${f1(y + py * s)}`;
  const card = o.ground === 'card';
  const col = state === 'struck' ? (card ? '#9A8F80' : MUTED) : card ? GOLD_D : GOLD;
  const sw = f1(Math.max(1, 1.6 * s));
  const vane = `M${T(20, 2.5)}C${T(13, 4)} ${T(7.5, 9)} ${T(6, 17)}L${T(8.2, 15.4)}C${T(10, 15)} ${T(12, 13.6)} ${T(13.4, 12)}L${T(11.6, 11.6)}L${T(15, 10)}C${T(17.6, 8)} ${T(19.6, 5.4)} ${T(20, 2.5)}Z`;
  let m = `<path d="${vane}" fill="${state === 'drafted' ? col : 'none'}" fill-opacity="${state === 'drafted' ? 0.9 : 0}" stroke="${col}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  m += `<path d="M${T(17.5, 5)}L${T(4, 20.5)}" stroke="${state === 'drafted' ? (card ? '#F4ECDA' : '#1A1622') : col}" stroke-width="${sw}" stroke-linecap="round"/>`;
  m += `<path d="M${T(5.2, 19.2)}L${T(3, 21.6)}" stroke="${col}" stroke-width="${f1(Math.max(1.2, 2 * s))}" stroke-linecap="round"/>`;
  if (state === 'struck') m += `<path d="M${T(3, 4)}L${T(21, 21)}" stroke="${card ? '#B0453A' : '#EE86B4'}" stroke-width="${f1(Math.max(1.2, 1.8 * s))}" stroke-linecap="round"/>`;
  if (state === 'drafted') m += `<circle cx="${f1(x + 19 * s)}" cy="${f1(y + 19 * s)}" r="${f1(4.2 * s)}" fill="${card ? '#3F7A6E' : '#5FB49C'}"/><path d="M${T(17, 19)}L${T(18.6, 20.6)}L${T(21.2, 17.4)}" fill="none" stroke="#FFFFFF" stroke-width="${f1(Math.max(1, 1.3 * s))}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return m;
}
export function quillSvg(state: QuillState = 'ready', size = 24, o: { ground?: 'dark' | 'card'; label?: string } = {}): string {
  const a = o.label ? `role="img" aria-label="${o.label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"';
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 ${f1(size)} ${f1(size)}" ${a} focusable="false" style="display:block;overflow:visible">${quillMarkup(0, 0, size, state, o)}</svg>`;
}

/** a loose leaf: a cream page with a curled corner and two ruled lines */
export function leafSvg(size = 24, o: { count?: number } = {}): string {
  const s = size / 24;
  const T = (px: number, py: number) => `${f1(px * s)} ${f1(py * s)}`;
  let m = `<path d="M${T(5, 2.5)}H${T(16, 2.5).split(' ')[0]}L${T(20, 6.5)}V${T(20, 21.5).split(' ')[1]}H${T(5, 21.5).split(' ')[0]}Z" fill="#F4ECDA" stroke="#8A7A52" stroke-width="${f1(Math.max(0.8, 1.2 * s))}" stroke-linejoin="round" transform="rotate(-6 ${f1(12 * s)} ${f1(12 * s)})"/>`;
  m += `<path d="M${T(16, 2.5)}V${T(16, 6.5).split(' ')[1]}H${T(20, 6.5).split(' ')[0]}" fill="#E2D6B8" stroke="#8A7A52" stroke-width="${f1(Math.max(0.8, 1.2 * s))}" transform="rotate(-6 ${f1(12 * s)} ${f1(12 * s)})"/>`;
  m += `<path d="M${T(8, 11)}H${T(17, 11).split(' ')[0]}M${T(8, 14.5)}H${T(17, 14.5).split(' ')[0]}M${T(8, 18)}H${T(13.5, 18).split(' ')[0]}" stroke="#B9AC8C" stroke-width="${f1(Math.max(0.7, 1 * s))}" stroke-linecap="round" transform="rotate(-6 ${f1(12 * s)} ${f1(12 * s)})"/>`;
  if (o.count != null) {
    m += `<circle cx="${f1(19.5 * s)}" cy="${f1(4.5 * s)}" r="${f1(5 * s)}" fill="${GOLD}" stroke="#1A1622" stroke-width="${f1(Math.max(0.8, 1.2 * s))}"/>`;
    // the count is shown in HTML beside the icon; the dot only says "there are drafts"
  }
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 ${f1(size)} ${f1(size)}" aria-hidden="true" focusable="false" style="display:block;overflow:visible">${m}</svg>`;
}

/** "New tools in your workbook": a small gold disc with a quill */
export function newToolsBadgeSvg(size = 20): string {
  const r = size / 2;
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 ${f1(size)} ${f1(size)}" aria-hidden="true" focusable="false" style="display:block;overflow:visible"><circle cx="${f1(r)}" cy="${f1(r)}" r="${f1(r)}" fill="${GOLD}"/>${quillMarkup(size * 0.18, size * 0.16, size * 0.66, 'ready', { ground: 'card' }).replace(new RegExp(GOLD_D, 'g'), '#1A140A')}</svg>`;
}

/** the level-list mark for 10.1: an open book with a quill standing in it (in place of stars) */
export function workbookTileMarkup(x: number, y: number, size: number): string {
  const s = size / 48;
  const T = (px: number, py: number) => `${f1(x + px * s)} ${f1(y + py * s)}`;
  let m = `<path d="M${T(24, 18)}C${T(18, 14)} ${T(10, 14)} ${T(4, 16)}V${T(4, 40).split(' ')[1]}C${T(10, 38)} ${T(18, 38)} ${T(24, 42)}C${T(30, 38)} ${T(38, 38)} ${T(44, 40)}V${T(44, 16).split(' ')[1]}C${T(38, 14)} ${T(30, 14)} ${T(24, 18)}Z" fill="#EFE8D8" stroke="#C9A04A" stroke-width="${f1(Math.max(1, 1.6 * s))}" stroke-linejoin="round"/>`;
  m += `<path d="M${T(24, 18)}V${T(24, 42).split(' ')[1]}" stroke="#C9A04A" stroke-width="${f1(Math.max(0.8, 1.2 * s))}"/>`;
  m += `<path d="M${T(8, 22)}H${T(20, 22).split(' ')[0]}M${T(8, 27)}H${T(20, 27).split(' ')[0]}M${T(8, 32)}H${T(16, 32).split(' ')[0]}M${T(28, 22)}H${T(40, 22).split(' ')[0]}" stroke="#B9AC8C" stroke-width="${f1(Math.max(0.7, 1 * s))}" stroke-linecap="round"/>`;
  m += quillMarkup(x + 22 * s, y + 0 * s, 26 * s, 'ready');
  return m;
}
export function workbookTileSvg(size = 48): string {
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 ${f1(size)} ${f1(size)}" aria-hidden="true" focusable="false" style="display:block;overflow:visible">${workbookTileMarkup(0, 0, size)}</svg>`;
}

/** why a line shows a struck quill (§9.2), shown on hover / tap-hold */
export const INSCRIBE_REASONS = {
  openSeal: 'Still inside an open seal: close it first.',
  whiteStone: 'It speaks of the white stone: only laws about every stone go in the Tome.',
  hiddenStone: 'It speaks of a Hidden Stone: the Tome keeps laws about every stone.',
  singleFact: 'A single fact: your Notebook’s codex already keeps it.',
  alreadyPage: 'Already a page of your Tome.',
  duplicate: 'The same law as one already in your drafts.',
} as const;
export type InscribeReason = keyof typeof INSCRIBE_REASONS;

export const WORKBOOK_COPY = {
  levelTitle: 'Tome Tinkering',
  barKick: 'Workbook',
  barNote: 'No goal: prove whatever you like, and keep what you want in your Tome.',
  close: 'Close the workbook',
  tray: 'Loose leaves',
  trayEmpty: 'Tap a quill beside a step to set it aside here.',
  trayRemove: 'Put back',
  closeTitle: 'Close the workbook',
  closeBody: 'Choose the loose leaves to inscribe. Facts you deduced go into your Notebook’s codex either way.',
  closeAct: 'Inscribe {n} pages',
  closeNone: 'Close without inscribing',
  leaveWarn: 'Leave without closing? Nothing from this session will be kept.',
  fullTitle: 'Your Tome is full',
  fullBody: 'Twelve pages are written. Scrap a page to make room; its honours wait in Scrapped pages and come back if you recover it.',
  newTools: 'New tools in your workbook',
  inscribed: '{n} inscribed',
  shelfStrip: 'Your volumes',
  addPage: 'Add the page',
} as const;

/** spine colours for the page-id chip on rows that came from a volume (III·k), plus the Opus 9/10 volumes and the tome */
/** the Opus 10 law volume's spine (title undecided): the Opus 9 binding in deep green and old gold */
export function lawVolume10Recolour(svg: string): string {
  return svg.replace(/#34445E/g, '#2F4F45').replace(/#1E2A3E/g, '#1B302A').replace(/#4C6080/g, '#456B5F').replace(/#D6DCE6/g, '#D9C78A');
}

export const VOLUME_CHIP: Record<string, { label: string; cover: string; tool: string }> = {
  v3: { label: 'III', cover: BOOKS.v3.cover, tool: BOOKS.v3.tool },
  v4: { label: 'IV', cover: BOOKS.v4.cover, tool: BOOKS.v4.tool },
  v5: { label: 'V', cover: BOOKS.v5.cover, tool: BOOKS.v5.tool },
  v6: { label: 'VI', cover: BOOKS.v6.cover, tool: BOOKS.v6.tool },
  v7: { label: 'VII', cover: BOOKS.v7.cover, tool: '#F1ECE0' },
  v8: { label: 'VIII', cover: BOOKS.v8.cover, tool: '#E2CFAE' },
  v9: { label: 'IX', cover: '#34445E', tool: '#D6DCE6' },
  v10: { label: 'X', cover: '#2F4F45', tool: '#D9C78A' },
  tome: { label: 'Tome', cover: '#EFE8D8', tool: '#8A6A2A' },
};
