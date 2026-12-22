/**
 * PROTOTYPE art for OPUS 9 (Tinctura Alba, ∀), not wired (design/quantifiers/opus9-sheet.png).
 *
 *  - starIronMarkup / starIronSvg / starIronFact: STAR-IRON (sti), the first air-aligned stone (black, lustrous,
 *    air, base, file, ruled by the stars, salt). A fallen-star meteorite: a dark angular lump with thumbprint dimples
 *    (regmaglypts), one polished window showing the silver cross-hatch of meteoric iron, and star glints. Drawn on the
 *    100 grid like materials.species(); distinct from Lodestone (a soft blob bristling with iron filings).
 *  - tomeTileSvg / tomeSpineSvg / tomeCoverSvg: THE TOME, the player's own book (provisional Liber Magistri):
 *    white-ivory leather (the white tincture's colour), gilt corners and edges, a blank gold cartouche (the player's
 *    name goes there in HTML), a gold quill device and a ribbon; blank and handsome. TOME_PAGES = 12.
 *  - lawVolumeSpineSvg / lawVolumeCoverSvg: the OPUS 9 LAW VOLUME (title undecided): slate-blue cloth on silver
 *    ribs, its device a full white-tincture bottle in a ring of tiny stones ("every stone").
 *  - canonStampSvg: the Notebook's CANON stamp for a proved law, "proved for every stone" (the words are HTML):
 *    a pearl seal ringed with fourteen small stone dots and an open fifteenth (stones not yet met), the white bottle
 *    at its heart.
 *  - elixirWashSvg(width, height): the first-win moment's overlay: a band of white elixir washing over the codex.
 *
 * Deterministic; no ids, gradients, <text> or images; aria-hidden unless labelled.
 */
import { circle, f1, mix, sparkle } from './svg';
import { tag } from './materials';
import { bottleMarkup } from './qTincture';

const aria = (label?: string) => (label ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"');
const svg = (w: number, h: number, vb: string, body: string, label?: string) =>
  `<svg width="${f1(w)}" height="${f1(h)}" viewBox="${vb}" ${aria(label)} focusable="false" style="display:block;overflow:visible">${body}</svg>`;

// ================================================================ Star-iron
export const STAR_IRON = { name: 'Star-iron', key: 'sti', col: '#4A4E5E' } as const;
/** Star-iron's proposed record (curriculum PREDICATE-PROPOSAL §3): for the codex and the world check */
export const STAR_IRON_RECORD = { colour: 'black', lustre: true, element: 'air', fineness: 'base', hardness: 'file', light: false, ruling: 'stars', principle: 'salt', qualities: ['hot', 'wet'] } as const;
/** a line's piece inside a convex polygon, or null (the window's lattice never spills over its edge) */
function clipLine(a: readonly [number, number], b: readonly [number, number], poly: readonly (readonly [number, number])[]): [number, number, number, number] | null {
  let lo = 0;
  let hi = 1;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!;
    const q = poly[(i + 1) % poly.length]!;
    const nx = -(q[1] - p[1]);
    const ny = q[0] - p[0];
    const den = nx * dx + ny * dy;
    const num = nx * (p[0] - a[0]) + ny * (p[1] - a[1]);
    if (Math.abs(den) < 1e-9) { if (num > 0) return null; continue; }
    if (den > 0) lo = Math.max(lo, num / den);
    else hi = Math.min(hi, num / den);
  }
  return lo < hi ? [a[0] + dx * lo, a[1] + dy * lo, a[0] + dx * hi, a[1] + dy * hi] : null;
}
/**
 * Star-iron on the stones' 100 grid (Opus 11 redraw; materials.SPECIES.sti draws it): an angular fallen lump, black
 * with a steel rim, one sawn and polished face showing the crossed bars of meteoric iron, two thumbprints.
 */
export function starIronBody(): string {
  type P = readonly [number, number];
  const d = (ps: readonly P[]) => `M${ps.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L')}Z`;
  const O: P[] = [[6, 62], [15, 38], [31, 33], [45, 10], [66, 13], [74, 29], [92, 40], [95, 64], [80, 84], [50, 91], [20, 85]];
  const W: P[] = [[40, 40], [63, 31], [71, 55], [57, 73], [36, 64]];
  let o = '<ellipse cx="51" cy="90" rx="34" ry="6" fill="#3B3342"/>';
  o += `<path d="${d(O)}" fill="#3A3D4A"/>`;
  o += `<path d="${d([O[0]!, O[1]!, O[2]!, O[3]!, O[4]!, W[1]!, W[0]!])}" fill="#626879"/>`;
  o += `<path d="${d([O[2]!, O[3]!, O[4]!, W[1]!, W[0]!])}" fill="#7B8296"/>`;
  o += `<path d="${d([O[4]!, O[5]!, O[6]!, O[7]!, W[2]!, W[1]!])}" fill="#4A4E5E"/>`;
  o += `<path d="${d([O[7]!, O[8]!, O[9]!, W[3]!, W[2]!])}" fill="#23252E"/>`;
  o += `<path d="${d([O[9]!, O[10]!, W[4]!, W[3]!])}" fill="#2D303B"/>`;
  o += '<ellipse cx="22" cy="64" rx="5.5" ry="6.5" fill="#1D1F27"/><path d="M18 60Q22 56 26.4 60.4" fill="none" stroke="#8A92A6" stroke-width="1.6"/>';
  o += '<ellipse cx="83" cy="58" rx="4.6" ry="6" fill="#15161C"/>';
  // the polished face: a pale plate, then broad crossed bars, clipped to it
  o += `<path d="${d(W)}" fill="#6F7990"/>`;
  let bars = '';
  for (const k of [-24, -11, 3, 14, 27]) {
    for (const [a, b] of [[[40 + k, 20], [56 + k, 85]], [[20, 44 + k], [90, 62 + k * 1.1]]] as [P, P][]) {
      const c = clipLine(a, b, W);
      if (c) bars += `M${f1(c[0])} ${f1(c[1])}L${f1(c[2])} ${f1(c[3])}`;
    }
  }
  o += `<path d="${bars}" stroke="#E6ECF5" stroke-width="2"/>`;
  o += `<path d="${d(W)}" fill="none" stroke="#DCE4F2" stroke-width="2" stroke-linejoin="round"/>`;
  o += `<path d="${d(O)}" fill="none" stroke="#8A92A6" stroke-width="2.4" stroke-linejoin="round"/>`;
  return o + sparkle(50, 21, 6, '#FFFFFF', 0.95);
}
export function starIronMarkup(x: number, y: number, w: number, h: number): string {
  const s = Math.min(w, h) / 100;
  return `<g data-leaf="stone" transform="translate(${f1(x + (w - 100 * s) / 2)} ${f1(y + (h - 100 * s) / 2)}) scale(${s.toFixed(3)})">${starIronBody()}</g>`;
}
export function starIronSvg(size = 56, o: { label?: string } = {}): string {
  return svg(size, size, `0 0 ${f1(size)} ${f1(size)}`, starIronMarkup(0, 0, size, size), o.label);
}
/** a Star-iron fact (as materials.fact: aspect 1.2, the tag tied on by the cord) */
export function starIronFact(family: string, value: string, x: number, y: number, w: number, h: number): string {
  const g = h * 0.82;
  const gx = x + w * 0.02;
  const gy = y + h - g;
  let out = starIronMarkup(gx, gy, g, g);
  const ts = h * 0.44;
  const [t, eye] = tag(family, value, x + w - ts * 0.45, y + ts * 0.55, ts);
  const ax = gx + g * 0.62;
  const ay = gy + g * 0.22;
  out += `<path d="M${f1(ax)} ${f1(ay)}Q${f1((ax + eye[0]) / 2)} ${f1(Math.min(ay, eye[1]) - h * 0.02)} ${f1(eye[0])} ${f1(eye[1])}" fill="none" stroke="#D9CBA8" stroke-width="${f1(Math.max(1, h * 0.018))}"/>`;
  out += circle(ax, ay, Math.max(1.5, h * 0.022), '#D9CBA8');
  return out + t;
}

// ================================================================ the Tome (Liber Magistri, provisional)
export const TOME_PAGES = 12;
export const TOME = { leather: '#EFE8D8', leatherD: '#C9BC9C', leatherHi: '#FBF7EE', gold: '#C9A04A', goldD: '#8A6A2A', goldHi: '#F2D88A', ribbon: '#3F7A6E', edge: '#E8C877' } as const;
export const TOME_NAMES = ['Liber Magistri', 'Liber Proprius', 'Thesaurus Discipuli'] as const;
export const TOME_COPY = {
  name: 'Liber Magistri',
  gloss: 'the Master’s Book',
  titleLine: (player: string) => `… set down by ${player}, once an apprentice`,
  tile: 'Tome',
  unlockKick: '9.6 Barbara · a gift',
  unlockTitle: 'This one is yours. Write it down.',
  unlockBody: 'A blank book with twelve pages. Write in it the laws you prove from trusted sources, and cite them in any later level.',
  inscribe: 'Inscribe as page I',
  scrapped: 'Scrapped pages',
  scrappedNote: 'A scrapped page takes its honours to the back of the book. Bring the page back, and they come back with it.',
  recover: 'Recover',
  scrap: 'Scrap',
  free: 'A blank page',
} as const;

/** the gold quill device (on a 40 grid) */
const QUILL = 'M30 4C20 8 12 18 9 32 M30 4C28 14 22 22 13 26 M30 4C26 10 20 14 14 16 M9 32L7 37 M18 20L22 18';
function quill(cx: number, cy: number, size: number, col: string, w = 2.6): string {
  const k = size / 40;
  return `<g transform="translate(${f1(cx - 20 * k)} ${f1(cy - 20 * k)}) scale(${k.toFixed(3)})"><path d="${QUILL}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/></g>`;
}
/** the bench tile picture: the closed tome lying at a slight angle, a ribbon out of the bottom, a quill on top */
export function tomeTileSvg(size = 52, o: { label?: string } = {}): string {
  let s = `<ellipse cx="50" cy="88" rx="36" ry="5" fill="#3B3342"/>`;
  // page block (gilt edge) then the cover
  s += `<path d="M18 30L78 22L86 74L26 84Z" fill="${TOME.edge}" stroke="${TOME.goldD}" stroke-width="1.6" stroke-linejoin="round"/>`;
  s += `<path d="M14 26L76 18L84 70L22 80Z" fill="${TOME.leather}" stroke="${TOME.leatherD}" stroke-width="2" stroke-linejoin="round"/>`;
  s += `<path d="M14 26L22 80L28 79L20 25Z" fill="${TOME.leatherD}" opacity=".8"/>`; // the spine edge
  s += `<path d="M28 30L70 25L76 66L34 72Z" fill="none" stroke="${TOME.gold}" stroke-width="1.6" stroke-linejoin="round"/>`;
  for (const [x, y] of [[28, 30], [70, 25], [76, 66], [34, 72]] as const) s += `<path d="M${x - 4} ${y}L${x} ${y - 4}L${x + 4} ${y}L${x} ${y + 4}Z" fill="${TOME.gold}"/>`;
  s += `<path d="M38 40L64 37L66 50L40 53Z" fill="${TOME.leatherHi}" stroke="${TOME.gold}" stroke-width="1.2"/>`; // blank cartouche
  s += `<path d="M52 79L54 94L58 89L62 93L60 78Z" fill="${TOME.ribbon}"/>`;
  s += quill(58, 50, 38, TOME.goldD, 3.4);
  return svg(size, size, '0 0 100 100', s, o.label);
}
/** the Library spine (w × h = 60 × 210 grid): white leather, gold raised bands, a blank cartouche, the quill */
export function tomeSpineSvg(height = 196, o: { label?: string; pages?: number } = {}): string {
  const W = 60;
  const H = 210;
  let s = `<rect x="0" y="0" width="${W}" height="${H}" rx="3" fill="${TOME.leather}" stroke="${TOME.leatherD}" stroke-width="1.4"/>`;
  s += `<rect x="0" y="0" width="9" height="${H}" fill="${TOME.leatherD}" opacity=".55"/><rect x="${W - 8}" y="0" width="8" height="${H}" fill="${TOME.leatherHi}" opacity=".7"/>`;
  for (const y of [14, 40, 166, 192]) s += `<rect x="0" y="${y}" width="${W}" height="6" fill="${TOME.gold}"/><rect x="0" y="${y}" width="${W}" height="2" fill="${TOME.goldHi}"/>`;
  s += `<rect x="10" y="54" width="${W - 20}" height="96" rx="3" fill="${TOME.leatherHi}" stroke="${TOME.gold}" stroke-width="1.2"/>`;
  s += quill(30, 28, 16, TOME.goldD, 3.6) + quill(30, 179, 14, TOME.goldD, 3.6);
  // page count: twelve small gold ticks under the cartouche, filled per inscribed page
  const n = o.pages ?? 0;
  for (let i = 0; i < TOME_PAGES; i++) s += `<rect x="${12 + (i % 6) * 6.4}" y="${154 + Math.floor(i / 6) * 5}" width="4" height="3" fill="${i < n ? TOME.gold : 'none'}" stroke="${TOME.goldD}" stroke-width=".6"/>`;
  s += `<path d="M44 ${H}L44 ${H + 16}L48 ${H + 11}L52 ${H + 16}L52 ${H}Z" fill="${TOME.ribbon}"/>`;
  return svg((height * W) / H, height, `0 0 ${W} ${H}`, s, o.label);
}
/** the front cover (100 × 136): white leather, gilt frame and corners, a blank cartouche, the gold quill */
export function tomeCoverSvg(width = 120, o: { label?: string } = {}): string {
  const H = 136;
  let s = `<rect x="96" y="6" width="3.5" height="${H - 12}" fill="${TOME.edge}"/>`;
  s += `<rect x="2" y="2" width="96" height="${H - 4}" rx="4" fill="${TOME.leather}" stroke="${TOME.leatherD}" stroke-width="2"/>`;
  s += `<rect x="2" y="2" width="10" height="${H - 4}" fill="${TOME.leatherD}" opacity=".6"/>`;
  s += `<rect x="18" y="10" width="72" height="${H - 20}" fill="none" stroke="${TOME.gold}" stroke-width="1.6"/><rect x="22" y="14" width="64" height="${H - 28}" fill="none" stroke="${TOME.gold}" stroke-width=".7"/>`;
  for (const [x, y] of [[18, 10], [90, 10], [18, H - 10], [90, H - 10]] as const) s += `<path d="M${x - 6} ${y}L${x} ${y - 6}L${x + 6} ${y}L${x} ${y + 6}Z" fill="${TOME.gold}" stroke="${TOME.goldD}" stroke-width=".6"/>`;
  s += `<rect x="30" y="34" width="48" height="26" rx="3" fill="${TOME.leatherHi}" stroke="${TOME.gold}" stroke-width="1.2"/>`;
  s += quill(54, 88, 40, TOME.gold, 2.4);
  s += `<path d="M76 ${H - 2}L76 ${H + 14}L80 ${H + 9}L84 ${H + 14}L84 ${H - 2}Z" fill="${TOME.ribbon}"/>`;
  return svg(width, (width * H) / 100, `0 0 100 ${H}`, s, o.label);
}

// ================================================================ the Opus 9 law volume (title undecided)
export const LAW_VOLUME = { cover: '#34445E', coverD: '#1E2A3E', coverHi: '#4C6080', tool: '#D6DCE6', paper: '#F2F0EA', ink: '#22283A', accent: '#5F7AA6' } as const;
export const LAW_VOLUME_TITLE = '[Opus 9 law volume: title to be decided]';
function lawDevice(cx: number, cy: number, r: number): string {
  let o = circle(cx, cy, r, 'none', ` stroke="${LAW_VOLUME.tool}" stroke-width="${f1(r * 0.06)}"`);
  // fourteen small stones round the ring, and one open place (the stones not yet met)
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * Math.PI * 2 - Math.PI / 2;
    const x = cx + r * 0.82 * Math.cos(a);
    const y = cy + r * 0.82 * Math.sin(a);
    o += i === 14 ? circle(x, y, r * 0.07, 'none', ` stroke="${LAW_VOLUME.tool}" stroke-width="${f1(r * 0.03)}"`) : circle(x, y, r * 0.07, LAW_VOLUME.tool);
  }
  o += bottleMarkup('diamond', 'all', cx - r * 0.6, cy - r * 0.62, r * 1.2, r * 1.2, { glass: LAW_VOLUME.tool, small: r < 20 }).markup;
  return o;
}
/** the law volume's spine as markup in a W × H grid (the Library's spineSvg draws BOOKS.v9 with it) */
export function lawVolumeSpineMarkup(W = 52, H = 202): string {
  const k = H / 202;
  let s = `<rect x="0" y="0" width="${f1(W)}" height="${f1(H)}" rx="2" fill="${LAW_VOLUME.cover}"/>`;
  s += `<rect x="0" y="0" width="${f1(W * 0.15)}" height="${f1(H)}" fill="${LAW_VOLUME.coverD}" opacity=".7"/><rect x="${f1(W * 0.865)}" y="0" width="${f1(W * 0.135)}" height="${f1(H)}" fill="${LAW_VOLUME.coverHi}" opacity=".45"/>`;
  // bands and devices pushed toward head and tail so the title panel (0.2–0.8 of the height) holds "Leges / Lapidum"
  for (const y of [6, 30, 167, 191]) s += `<rect x="0" y="${f1(y * k)}" width="${f1(W)}" height="${f1(4.5 * k)}" fill="${LAW_VOLUME.tool}" opacity=".85"/>`;
  s += `<rect x="${f1(W * 0.14)}" y="${f1(40 * k)}" width="${f1(W * 0.72)}" height="${f1(122 * k)}" fill="none" stroke="${LAW_VOLUME.tool}" stroke-width="1"/>`;
  s += `<rect x="${f1(W * 0.14 + 2.5)}" y="${f1(40 * k + 2.5)}" width="${f1(W * 0.72 - 5)}" height="${f1(122 * k - 5)}" fill="none" stroke="${LAW_VOLUME.tool}" stroke-width=".5" opacity=".6"/>`;
  s += lawDevice(W / 2, 18.3 * k, Math.min(9.5 * k, W * 0.19)) + lawDevice(W / 2, 179.3 * k, Math.min(9 * k, W * 0.18));
  return s;
}
export function lawVolumeSpineSvg(height = 196, o: { label?: string } = {}): string {
  const W = 52;
  const H = 202;
  return svg((height * W) / H, height, `0 0 ${W} ${H}`, lawVolumeSpineMarkup(W, H), o.label);
}

/** the law volume's front board as markup in the Library's 100 × 136 cover grid */
export function lawVolumeCoverMarkup(): string {
  const H = 136;
  let s = `<rect x="96" y="6" width="3" height="${H - 12}" fill="${LAW_VOLUME.paper}"/>`;
  s += `<rect x="2" y="2" width="96" height="${H - 4}" rx="4" fill="${LAW_VOLUME.cover}" stroke="${LAW_VOLUME.coverD}" stroke-width="2"/>`;
  s += `<rect x="2" y="2" width="10" height="${H - 4}" fill="${LAW_VOLUME.coverD}" opacity=".6"/>`;
  s += `<rect x="18" y="10" width="72" height="${H - 20}" fill="none" stroke="${LAW_VOLUME.tool}" stroke-width="1.2" opacity=".85"/>`;
  s += lawDevice(54, 62, 26);
  s += `<path d="M32 106H76M38 112H70" stroke="${LAW_VOLUME.tool}" stroke-width="1" opacity=".7"/>`;
  return s;
}
export function lawVolumeCoverSvg(width = 120, o: { label?: string } = {}): string {
  return svg(width, (width * 136) / 100, `0 0 100 136`, lawVolumeCoverMarkup(), o.label);
}

// ================================================================ the Canon stamp, and the elixir wash
export function canonStampSvg(size = 64, o: { label?: string; tilt?: number } = {}): string {
  let s = `<g transform="rotate(${o.tilt ?? -8} 50 50)">`;
  s += circle(50, 50, 46, '#F4F6FB', ' stroke="#AEB8CC" stroke-width="3"');
  s += circle(50, 50, 39, 'none', ' stroke="#AEB8CC" stroke-width="1.2" stroke-dasharray="2 2.5"');
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * Math.PI * 2 - Math.PI / 2;
    const x = 50 + 42.5 * Math.cos(a);
    const y = 50 + 42.5 * Math.sin(a);
    s += i === 14 ? circle(x, y, 2.2, '#F4F6FB', ' stroke="#8E9AB4" stroke-width="1"') : circle(x, y, 2.2, '#8E9AB4');
  }
  s += bottleMarkup('diamond', 'all', 24, 18, 52, 52, { glass: '#6E7898', small: size < 48 }).markup;
  s += `<path d="M28 76Q50 84 72 76" fill="none" stroke="#8E9AB4" stroke-width="2"/>`;
  s += '</g>';
  return svg(size, size, '0 0 100 100', s, o.label);
}
/** the white elixir washing across the codex (a frame of the first-win moment): a soft band with a bright crest */
export function elixirWashSvg(width = 600, height = 260): string {
  const w = width;
  const h = height;
  const d = `M${f1(w * 0.18)} 0C${f1(w * 0.36)} ${f1(h * 0.3)} ${f1(w * 0.28)} ${f1(h * 0.7)} ${f1(w * 0.44)} ${f1(h)}H${f1(w * 0.78)}C${f1(w * 0.62)} ${f1(h * 0.7)} ${f1(w * 0.7)} ${f1(h * 0.3)} ${f1(w * 0.52)} 0Z`;
  let s = `<path d="${d}" fill="#F4F6FB" opacity=".28"/>`;
  s += `<path d="M${f1(w * 0.52)} 0C${f1(w * 0.7)} ${f1(h * 0.3)} ${f1(w * 0.62)} ${f1(h * 0.7)} ${f1(w * 0.78)} ${f1(h)}" fill="none" stroke="#FFFFFF" stroke-width="5" opacity=".75"/>`;
  for (const [x, y, r] of [[0.6, 0.2, 7], [0.66, 0.55, 5], [0.72, 0.85, 6], [0.5, 0.4, 4]] as const) s += sparkle(w * x, h * y, r, '#FFFFFF', 0.95);
  return svg(w, h, `0 0 ${f1(w)} ${f1(h)}`, s);
}

// ================================================================ the Master's stamp
/**
 * The Master's stamp: a win under par that used a page of your own Tome (win bar, level tile). A heraldic SHIELD in the
 * Tome's ivory with a gilt rim, a gold quill laid across it and the Tome's green ribbon as a banner over the point.
 * Distinct in shape and colour from the Grimoire's round violet UNDER PAR stamp and the Canon's pearl seal.
 * Drawn for its size: below 36 px the shield, a heavy quill silhouette and a plain ribbon band only.
 * masterStampSvg(size = 40, o): same signature as the developer's placeholder (TomeScreens.masterStampSvg).
 */
export function masterStampSvg(size = 40, o: { label?: string; dim?: boolean } = {}): string {
  const small = size < 36;
  const G = TOME.gold;
  const GD = '#8A6A2A';
  const GH = '#F6E3A6';
  const R = TOME.ribbon;
  const sw = (k: number) => f1(small ? k * 1.5 : k);
  // shield on a 48 grid: flat top with two shoulders, curving to a point
  const shield = 'M8 6H40Q41 6 41 8V22C41 33 33 40 24 44C15 40 7 33 7 22V8Q7 6 8 6Z';
  let s = `<path d="${shield}" transform="translate(.8 1.4)" fill="#000000" opacity=".35"/>`;
  s += `<path d="${shield}" fill="${TOME.leather}" stroke="${GD}" stroke-width="${sw(1.6)}" stroke-linejoin="round"/>`;
  s += `<path d="M10.5 9H37.5V22C37.5 31 31 37 24 40.4C17 37 10.5 31 10.5 22Z" fill="none" stroke="${G}" stroke-width="${sw(small ? 1.2 : 1.1)}" stroke-linejoin="round"/>`;
  // the quill, nib down-left, laid across the shield
  const vane = 'M35 9C28 11 21 17 17.5 27L20.5 25.4C23 24.6 26 22.6 28 20L25.6 19.6L30 17.6C33 15 34.8 12.2 35 9Z';
  s += `<path d="${vane}" fill="${small ? G : GH}" stroke="${GD}" stroke-width="${sw(1)}" stroke-linejoin="round"/>`;
  if (!small) s += `<path d="M24 21.5L28 19.6M22.6 24L25.6 22.6" stroke="${GD}" stroke-width=".7" opacity=".7"/>`;
  s += `<path d="M32.5 11.5L15 31" stroke="${GD}" stroke-width="${sw(1.2)}" stroke-linecap="round"/>`;
  s += `<path d="M15.8 30.2L13.2 33.4" stroke="${GD}" stroke-width="${sw(1.8)}" stroke-linecap="round"/>`;
  // the green ribbon banner over the lower shield, tails folded behind
  s += `<path d="M4 30L9 31.2L8 35.6L3 34.6L5.4 32.4Z M44 30L39 31.2L40 35.6L45 34.6L42.6 32.4Z" fill="${mix(R, '#000000', 0.3)}"/>`;
  s += `<path d="M8 29.4Q24 34 40 29.4L40.6 34.4Q24 39 7.4 34.4Z" fill="${R}" stroke="${mix(R, '#000000', 0.35)}" stroke-width="${sw(0.8)}" stroke-linejoin="round"/>`;
  if (!small) {
    s += `<path d="M11 32.6Q24 36.4 37 32.6" fill="none" stroke="#9FD3C2" stroke-width=".7" opacity=".7"/>`;
    s += sparkle(39.5, 7.5, 3.4, '#FFF3C4');
  }
  const body = o.dim ? `<g opacity=".4">${s}</g>` : s;
  return svg(size, size, '0 0 48 48', body, o.label);
}
