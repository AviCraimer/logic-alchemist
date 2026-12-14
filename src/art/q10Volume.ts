/**
 * ARCHIVED (lead, 14 Dec): no separate Opus 10 volume; its laws are a restored chapter of Leges Lapidum (q9Leaves.ts). Not wired.
 * DESIGN: the Opus 10 law volume (BOOKS.v10), companion to Leges Lapidum (v9) (design/opus10/VOLUME10-DESIGN.md).
 *
 * Opus 10 is ∀ practice: laws over several stones at once (order-free binding, the shared lid), the relational laws
 * (scratching passes along), and the Tome. The binding is Leges Lapidum's twin in another cloth: deep verdigris green
 * on old-gold ribs (where v9 is slate on silver), the same proportions and panel layout, so the two stand as a pair.
 * Its device is the SHARED LID: three white bottles seated on one bronze band (x, y, z), joined below by a chain of
 * links (the bonds between stones) inside a gold ring.
 *
 *  - LAW_VOLUME_10 colours; LAW_VOLUME_10_TITLE (placeholder, lead to choose); LAW10_TITLE_OPTIONS.
 *  - lawVolume10SpineMarkup(W, H) / lawVolume10SpineSvg(height): the spine (libShelf.spineSvg('v10') uses it).
 *  - lawVolume10CoverMarkup() / lawVolume10CoverSvg(width): the front board on the Library's 100 × 136 grid.
 *  - sharedLidDevice(cx, cy, r, o): the device (spine, cover, headpiece).
 * Deterministic markup; no ids, gradients, <text> or images.
 */
import { circle, f1 } from './svg';
import { bottleMarkup } from './qTincture';

export const LAW_VOLUME_10 = { cover: '#2F4F45', coverD: '#1B302A', coverHi: '#456B5F', tool: '#D9C78A', paper: '#F3F0E6', ink: '#22302B', inkSoft: '#5E6E66', accent: '#7A8F3A' } as const;
export const LAW_VOLUME_10_TITLE = '[Opus 10 law volume: title to be decided]';
export const LAW10_TITLE_OPTIONS = [
  { title: 'Leges Ligatae', gloss: 'The Bound Laws', spine: ['Leges', 'Ligatae'] },
  { title: 'Vincula Lapidum', gloss: 'The Bonds of the Stones', spine: ['Vincula', 'Lapidum'] },
  { title: 'Canones Concordes', gloss: 'The Laws in Agreement', spine: ['Canones', 'Concordes'] },
] as const;

const aria = (label?: string) => (label ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"');
const svg = (w: number, h: number, vb: string, body: string, label?: string) =>
  `<svg width="${f1(w)}" height="${f1(h)}" viewBox="${vb}" ${aria(label)} focusable="false" style="display:block;overflow:visible">${body}</svg>`;

/** three white bottles on one bronze seat band, a chain of three links under them, in a gold ring (radius r) */
export function sharedLidDevice(cx: number, cy: number, r: number, o: { tool?: string; ring?: boolean } = {}): string {
  const T = o.tool ?? LAW_VOLUME_10.tool;
  const small = r < 18;
  let m = o.ring === false ? '' : circle(cx, cy, r, 'none', ` stroke="${T}" stroke-width="${f1(Math.max(0.8, r * 0.06))}"`);
  const bs = r * (small ? 0.62 : 0.56);
  const span = bs * 0.9;
  const by = cy + r * 0.08;
  // the band
  m += `<rect x="${f1(cx - span - bs * 0.32)}" y="${f1(by - r * 0.05)}" width="${f1(2 * span + bs * 0.64)}" height="${f1(r * 0.12)}" rx="${f1(r * 0.06)}" fill="#C29A6B" stroke="#6E4E2C" stroke-width="${f1(Math.max(0.5, r * 0.02))}"/>`;
  (['diamond', 'round', 'tall'] as const).forEach((sh, i) => {
    m += bottleMarkup(sh, 'all', cx - span + i * span - bs / 2, by - bs, bs, bs, { glass: T, small: true }).markup;
  });
  // the chain of links: the bonds (relations) between stones
  const ly = cy + r * 0.48;
  const lw = r * 0.26;
  for (let i = -1; i <= 1; i++) {
    m += `<ellipse cx="${f1(cx + i * lw * 1.3)}" cy="${f1(ly)}" rx="${f1(lw * 0.8)}" ry="${f1(lw * 0.42)}" fill="none" stroke="${T}" stroke-width="${f1(Math.max(0.8, r * 0.06))}"/>`;
  }
  return m;
}

/** the spine in a W × H grid: the v9 layout in verdigris and gold, the shared-lid device at head and tail */
export function lawVolume10SpineMarkup(W = 52, H = 202): string {
  const k = H / 202;
  const C = LAW_VOLUME_10;
  let s = `<rect x="0" y="0" width="${f1(W)}" height="${f1(H)}" rx="2" fill="${C.cover}"/>`;
  s += `<rect x="0" y="0" width="${f1(W * 0.15)}" height="${f1(H)}" fill="${C.coverD}" opacity=".7"/><rect x="${f1(W * 0.865)}" y="0" width="${f1(W * 0.135)}" height="${f1(H)}" fill="${C.coverHi}" opacity=".45"/>`;
  // raised ribs (gilt) in pairs, where v9 has single silver bands
  for (const y of [6, 30, 167, 191]) s += `<rect x="0" y="${f1(y * k)}" width="${f1(W)}" height="${f1(2 * k)}" fill="${C.tool}" opacity=".9"/><rect x="0" y="${f1((y + 3) * k)}" width="${f1(W)}" height="${f1(2 * k)}" fill="${C.tool}" opacity=".9"/>`;
  // the title panel (0.2–0.8), with clipped corners like a lettering piece
  const x0 = W * 0.14, x1 = W * 0.86, y0 = 40 * k, y1 = 162 * k, c = Math.min(4, W * 0.08);
  s += `<path d="M${f1(x0 + c)} ${f1(y0)}H${f1(x1 - c)}L${f1(x1)} ${f1(y0 + c)}V${f1(y1 - c)}L${f1(x1 - c)} ${f1(y1)}H${f1(x0 + c)}L${f1(x0)} ${f1(y1 - c)}V${f1(y0 + c)}Z" fill="${C.coverD}" fill-opacity=".35" stroke="${C.tool}" stroke-width="1"/>`;
  s += sharedLidDevice(W / 2, 18.3 * k, Math.min(9.5 * k, W * 0.19)) + sharedLidDevice(W / 2, 179.3 * k, Math.min(9 * k, W * 0.18));
  return s;
}
export function lawVolume10SpineSvg(height = 196, o: { label?: string } = {}): string {
  return svg((height * 52) / 202, height, '0 0 52 202', lawVolume10SpineMarkup(52, 202), o.label);
}

/** the front board on the Library's 100 × 136 cover grid */
export function lawVolume10CoverMarkup(): string {
  const H = 136;
  const C = LAW_VOLUME_10;
  let s = `<rect x="96" y="6" width="3" height="${H - 12}" fill="${C.paper}"/>`;
  s += `<rect x="2" y="2" width="96" height="${H - 4}" rx="4" fill="${C.cover}" stroke="${C.coverD}" stroke-width="2"/>`;
  s += `<rect x="2" y="2" width="10" height="${H - 4}" fill="${C.coverD}" opacity=".6"/>`;
  s += `<rect x="18" y="10" width="72" height="${H - 20}" fill="none" stroke="${C.tool}" stroke-width="1.2" opacity=".9"/><rect x="21" y="13" width="66" height="${H - 26}" fill="none" stroke="${C.tool}" stroke-width=".5" opacity=".7"/>`;
  // gilt corner fleurons (small links)
  for (const [x, y] of [[24, 18], [84, 18], [24, H - 18], [84, H - 18]] as const) s += `<ellipse cx="${x}" cy="${y}" rx="3" ry="1.6" fill="none" stroke="${C.tool}" stroke-width=".9"/>`;
  s += sharedLidDevice(54, 60, 26);
  s += `<path d="M32 104H76M38 110H70" stroke="${C.tool}" stroke-width="1" opacity=".75"/>`;
  return s;
}
export function lawVolume10CoverSvg(width = 120, o: { label?: string } = {}): string {
  return svg(width, (width * 136) / 100, '0 0 100 136', lawVolume10CoverMarkup(), o.label);
}
