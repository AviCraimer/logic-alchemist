/**
 * The Alchemist's Notebook (LIBRARY-DESIGN.md §5): the Perfection (the aura a stone gains from winning proofs),
 * the feat medals, the sign roundels of the Signs page, and the blank recipe card of the Recipes page.
 *
 *  - TINCTURE_NAMES, TINCTURE_NAME: names proposed for the aura; the lead named it 'Perfection' (11 Dec;
 *    'Tincture' is kept for later). Player-facing text names levels only: no numbers or numerals (the lead). Export names keep the old 'tincture' prefix so the UI's imports stay stable.
 *  - TINCTURE_LEVELS / tinctureLevel(proofs): five levels (I–V) by the number of winning proofs a stone is in.
 *  - tinctureMarkup(cx, cy, r, level) / tinctureSvg(mat, size, level): the stone's crystal inside its
 *    tincture. The tincture is a NACRE (mother-of-pearl) light: pale rose, lilac, sky and ice, never the
 *    bioluminescent green of "shines in the dark" (w5Glow) and never the conclusion gold. The levels differ
 *    by FORM first (ring count, motes, the segmented iridescent ring, the four lozenges), so they read at
 *    codex-thumbnail size (40–56 px) and in greyscale. Level IV–V rings carry `libtinctring` for a slow turn.
 *  - tincturePipsSvg(level, size): five small lozenges (filled up to the level) for a codex card's caption.
 *  - FEAT_KINDS, FEAT_ICON_PATHS, featMedalSvg(kind, icon, size, o): the feat medals. Each kind has its own
 *    SHAPE and enamel (craft: milled coin, lapis; variation: two fused discs, verdigris; discovery: shield, plum;
 *    mastery: rosette with ribbons, bare bronze; hidden: octagon, obsidian and silver). States: 'locked'
 *    (a blind emboss on the page), 'earned', 'new' (earned + `libfeatshine` sweep), 'secret' (a hidden feat
 *    not yet earned: a blank octagon with a keyhole). o.progress (0–1) rings a locked medal.
 *  - signRoundelSvg(key, size, o): a sign of the Signs page, read (the vellum roundel, crisp) or not yet read
 *    (the same roundel, faded under an ink wash). The numeral is HTML, not art.
 *  - blankCardSvg(width): the empty card slot of an undiscovered recipe (dashed outline, a faint "?").
 *  - tapeSvg(width, tilt): a strip of paper tape for the Notebook's taped-in specimens.
 *  - NOTEBOOK_TABS, NOTEBOOK_COPY: tab names and the Notebook's player-facing words.
 *
 * Deterministic, no ids, gradients, <text> or images in our own markup; aria-hidden unless labelled.
 * (tinctureSvg draws the stone with materials.species(): Quicksilver's species art has its own gradient.)
 */
import { f1, sparkle } from './svg';
import { alch, species } from './materials';
import { PURE_ICON_PATH } from './w8Stone';

const aria = (label?: string) => (label ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"');

// ================================================================ the Perfection (export names: tincture*)
export const TINCTURE_NAMES = [
  { name: 'Tincture', why: '(Reserved by the lead for later.) The alchemists’ word for the power a stone takes on and can pass to others: it “tinges”. It deepens with use, as a dye does. Short, odd, easy to say.' },
  { name: 'Virtue', why: 'Latin virtus, the hidden power of a substance (“the virtue of the lodestone”), which grows as the stone is worked. An earlier provisional pick.' },
  { name: 'Perfection', why: 'The lead’s name (11 Dec): a stone worked towards its perfection, level by level, Tinged to Perfected.' },
] as const;
export const TINCTURE_NAME = 'Perfection';

export interface TinctureLevel { level: number; min: number; word: string; roman: string }
/** min = winning proofs the stone appears in (see LIBRARY-DESIGN §5.2 for what counts) */
export const TINCTURE_LEVELS: readonly TinctureLevel[] = [
  { level: 1, min: 1, word: 'Tinged', roman: 'I' },
  { level: 2, min: 3, word: 'Infused', roman: 'II' },
  { level: 3, min: 6, word: 'Invested', roman: 'III' },
  { level: 4, min: 10, word: 'Transfigured', roman: 'IV' },
  { level: 5, min: 15, word: 'Perfected', roman: 'V' },
];
export function tinctureLevel(proofs: number): number {
  let l = 0;
  for (const t of TINCTURE_LEVELS) if (proofs >= t.min) l = t.level;
  return l;
}
/** proofs still needed for the next level (null at V) */
export function tinctureNext(proofs: number): number | null {
  const t = TINCTURE_LEVELS.find((x) => proofs < x.min);
  return t ? t.min - proofs : null;
}

/** the nacre palette: pale rose, lilac, sky, ice, pearl (no green, no gold) */
export const NACRE = ['#F4B9CB', '#C9B5F2', '#A9CBF2', '#B5E3F0', '#EFE7F7'] as const;
export const NACRE_INK = '#9C8CC0';

/** a ring of n arcs in the nacre colours (the iridescent ring of levels IV–V) */
function nacreRing(cx: number, cy: number, r: number, w: number, n: number, phase = 0): string {
  let o = '';
  for (let i = 0; i < n; i++) {
    const a0 = ((i + phase) / n) * Math.PI * 2 - Math.PI / 2;
    const a1 = a0 + (Math.PI * 2) / n - 0.06;
    const x0 = cx + r * Math.cos(a0);
    const y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1);
    const y1 = cy + r * Math.sin(a1);
    o += `<path d="M${f1(x0)} ${f1(y0)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(x1)} ${f1(y1)}" fill="none" stroke="${NACRE[i % 4]}" stroke-width="${f1(w)}" stroke-linecap="butt"/>`;
  }
  return o;
}
function lozenge(cx: number, cy: number, rx: number, ry: number, fill: string, op = 1): string {
  return `<path d="M${f1(cx)} ${f1(cy - ry)}L${f1(cx + rx)} ${f1(cy)}L${f1(cx)} ${f1(cy + ry)}L${f1(cx - rx)} ${f1(cy)}Z" fill="${fill}"${op < 1 ? ` opacity="${op}"` : ''}/>`;
}

/**
 * The tincture behind a stone of radius r (the stone fills about 0.62 of r... the ring sits at 0.9r–1.0r).
 * Level 0 draws nothing. Small sizes (r < 24) drop the faintest details and thicken the rest.
 */
export function tinctureMarkup(cx: number, cy: number, r: number, level: number): string {
  if (level <= 0) return '';
  const small = r < 24;
  const sw = (k: number) => Math.max(small ? 1.1 : 0.8, r * k);
  let o = '';
  // the halo: a soft light AROUND the ring (stacked wide strokes, no gradient); the inside stays dark so the
  // stone keeps its contrast
  const glow = [0, 0, 0.1, 0.13, 0.16, 0.2][Math.min(5, level)]!;
  if (glow) {
    o += `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r * 0.95)}" fill="none" stroke="${NACRE[1]}" stroke-width="${f1(r * 0.26)}" opacity="${glow}"/>`;
    o += `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r * 0.95)}" fill="none" stroke="${NACRE[4]}" stroke-width="${f1(r * 0.12)}" opacity="${f1(glow * 1.3)}"/>`;
  }
  // level I: one thin pearl ring
  if (level <= 3) o += `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r * 0.94)}" fill="none" stroke="${NACRE[4]}" stroke-width="${f1(sw(level === 1 ? 0.035 : 0.045))}" opacity="${level === 1 ? 0.75 : 0.9}"/>`;
  // level III: a second, inner ring in lilac
  if (level === 3) o += `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r * 0.78)}" fill="none" stroke="${NACRE[1]}" stroke-width="${f1(sw(0.035))}" opacity=".9"/>`;
  // levels IV–V: the iridescent segmented ring (turns slowly), with a pearl inner ring
  if (level >= 4) {
    o += `<g class="libtinctring">${nacreRing(cx, cy, r * 0.93, sw(level === 5 ? 0.085 : 0.07), 12)}</g>`;
    o += `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r * 0.8)}" fill="none" stroke="${NACRE[4]}" stroke-width="${f1(sw(0.03))}" opacity=".9"/>`;
  }
  // motes on the ring: II four, III six, IV eight (nacre dots; sparkles when large)
  const motes = [0, 0, 4, 6, 8, 8][Math.min(5, level)]!;
  for (let i = 0; i < motes; i++) {
    const a = (i / motes) * Math.PI * 2 - Math.PI / 4;
    const x = cx + r * 0.94 * Math.cos(a);
    const y = cy + r * 0.94 * Math.sin(a);
    const col = NACRE[i % 4]!;
    o += small || level < 3 ? `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(Math.max(1.5, r * 0.075))}" fill="${col}"/>` : sparkle(x, y, r * 0.12, col, 1);
  }
  // level V: four lozenges at the quarters (facets, not rays) and an outer hairline
  if (level >= 5) {
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]] as const) {
      const x = cx + dx * r * 1.1;
      const y = cy + dy * r * 1.1;
      o += lozenge(x, y, dx ? r * 0.12 : r * 0.07, dy ? r * 0.12 : r * 0.07, NACRE[4]!, 0.95);
    }
    o += `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r * 1.1)}" fill="none" stroke="${NACRE[2]}" stroke-width="${f1(sw(0.02))}" opacity=".6"/>`;
  }
  return o;
}

/** a stone (species art) in its tincture; the stone shrinks a little so the ring stays clear of it */
export function tinctureSvg(mat: string, size = 56, level = 0, o: { label?: string } = {}): string {
  const r = size / 2;
  const st = size * 0.66; // the same size at every level, so a codex grid stays even
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 ${f1(size)} ${f1(size)}" ${aria(o.label)} focusable="false" style="display:block;overflow:visible" data-tincture="${level}"><g class="libtinct">${tinctureMarkup(r, r, r * 0.92, level)}</g>${species(mat, r - st / 2, r - st / 2 + size * 0.02, st, st)}</svg>`;
}

/** five small lozenges, filled up to the level (the caption under a codex thumbnail) */
export function tincturePipsSvg(level: number, size = 10, o: { label?: string } = {}): string {
  const w = size * 0.8;
  let s = '';
  for (let i = 0; i < 5; i++) {
    const cx = w / 2 + i * (w + 2);
    s += i < level ? lozenge(cx, size / 2, w / 2, size / 2, NACRE[i % 4]!) : `<path d="M${f1(cx)} ${f1(0.8)}L${f1(cx + w / 2 - 0.8)} ${f1(size / 2)}L${f1(cx)} ${f1(size - 0.8)}L${f1(cx - w / 2 + 0.8)} ${f1(size / 2)}Z" fill="none" stroke="${NACRE_INK}" stroke-width=".9" opacity=".7"/>`;
  }
  const W = 5 * w + 8;
  return `<svg width="${f1(W)}" height="${f1(size)}" viewBox="0 0 ${f1(W)} ${f1(size)}" ${aria(o.label)} focusable="false" style="display:inline-block;vertical-align:middle">${s}</svg>`;
}

// ================================================================ feats
export type FeatKind = 'craft' | 'variation' | 'discovery' | 'mastery' | 'hidden';
export const FEAT_KINDS: readonly FeatKind[] = ['craft', 'variation', 'discovery', 'mastery', 'hidden'];
export const FEAT_KIND_NAME: Record<FeatKind, string> = {
  craft: 'Craft: how a proof is made',
  variation: 'Another way: the same goal, proved differently',
  discovery: 'Discovery: stones, signs and books',
  mastery: 'Mastery: an Opus finished well',
  hidden: 'Arcana: hidden until found',
};
export type FeatState = 'locked' | 'earned' | 'new' | 'secret';
export const FEAT_STATES: readonly FeatState[] = ['locked', 'earned', 'new', 'secret'];

const BRONZE = '#B9844F';
const BRONZE_HI = '#E3B47E';
const BRONZE_D = '#6E4A2A';
const ENAMEL: Record<FeatKind, string> = { craft: '#2F5A9A', variation: '#2F7A6A', discovery: '#6B3F7A', mastery: '#8A5A32', hidden: '#1F1C26' };
const SILVER = '#D6DCE6';
/** the blind emboss of a locked medal: a paper relief (works on the Notebook's cream page) */
const EMBOSS_HI = '#FFFFFF';
const EMBOSS_D = '#B8AC94';

/** feat icons, 48 grid, stroked (as the tool icons) */
export type FeatIcon =
  | 'underPar' | 'unaided' | 'twoWays' | 'threeStars' | 'codex' | 'signs' | 'library' | 'grimoire'
  | 'pure' | 'stone' | 'replay' | 'noTest' | 'seal' | 'moon' | 'keyhole';
export const FEAT_ICON_PATHS: Record<FeatIcon, string> = {
  underPar: 'M10 12H38 M24 18V36 M16 28L24 36L32 28',
  unaided: 'M36 8C24 12 16 22 13 38 M36 8C34 20 28 28 16 32 M13 38L10 42 M22 22L28 20',
  twoWays: 'M24 42V28 M24 28C24 20 14 18 12 8 M24 28C24 20 34 18 36 8 M8 12L12 8L16 11 M32 11L36 8L40 12',
  threeStars: 'M24 8L26.6 13.6L32.6 14.2L28 18.2L29.4 24.2L24 21L18.6 24.2L20 18.2L15.4 14.2L21.4 13.6Z M12 26L13.8 30L18 30.4L14.8 33.2L15.8 37.4L12 35.2L8.2 37.4L9.2 33.2L6 30.4L10.2 30Z M36 26L37.8 30L42 30.4L38.8 33.2L39.8 37.4L36 35.2L32.2 37.4L33.2 33.2L30 30.4L34.2 30Z',
  codex: 'M24 6L32 16V32L24 42L16 32V16Z M16 16H32 M24 6V42',
  signs: 'M36 24A12 12 0 1 1 12 24A12 12 0 1 1 36 24 M26 24A2 2 0 1 1 22 24A2 2 0 1 1 26 24',
  library: 'M8 40H40 M11 40V12H18V40 M20 40V16H26V40 M29 40L35 14L41 15.6L35 40',
  grimoire: 'M24 8L28 20L40 24L28 28L24 40L20 28L8 24L20 20Z',
  pure: PURE_ICON_PATH,
  stone: 'M17 14H31L40 22L24 40L8 22Z M8 22H40 M17 14L20 22L24 40L28 22L31 14',
  replay: 'M36 18A13 13 0 1 0 37 30 M36 8V18H26',
  noTest: 'M19 8H29 M21 8V20L11 38H37L27 20V8 M8 42L40 6',
  seal: 'M14 40V20A10 10 0 0 1 34 20V40Z M10 40H38 M24 10V7',
  moon: 'M30 8A16 16 0 1 0 30 40A12 16 0 0 1 30 8Z',
  keyhole: 'M28 22A4 4 0 1 1 20 22A4 4 0 1 1 28 22 M22 25L20 34H28L26 25',
};
export const FEAT_ICONS = Object.keys(FEAT_ICON_PATHS) as FeatIcon[];

/** the outline of each kind's medal on a 100 grid (centre 50, 50) */
function medalShape(kind: FeatKind, inset = 0): string {
  const R = 44 - inset;
  switch (kind) {
    case 'craft': {
      // a coin with a milled edge (40 teeth)
      let d = '';
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * Math.PI * 2;
        const rr = i % 2 ? R : R - 2.2;
        d += `${i ? 'L' : 'M'}${f1(50 + rr * Math.cos(a))} ${f1(50 + rr * Math.sin(a))}`;
      }
      return d + 'Z';
    }
    case 'variation': {
      // two discs fused side by side (two ways to the same place)
      const rr = 33 - inset;
      const dx = 11;
      const hy = Math.sqrt(Math.max(1, rr * rr - dx * dx));
      return `M50 ${f1(50 - hy)}A${f1(rr)} ${f1(rr)} 0 1 0 50 ${f1(50 + hy)}A${f1(rr)} ${f1(rr)} 0 1 0 50 ${f1(50 - hy)}Z`;
    }
    case 'discovery':
      // a shield (heater)
      return `M${f1(50 - R * 0.82)} ${f1(50 - R * 0.86)}H${f1(50 + R * 0.82)}V${f1(50 - R * 0.1)}C${f1(50 + R * 0.82)} ${f1(50 + R * 0.5)} ${f1(50 + R * 0.4)} ${f1(50 + R * 0.82)} 50 ${f1(50 + R)}C${f1(50 - R * 0.4)} ${f1(50 + R * 0.82)} ${f1(50 - R * 0.82)} ${f1(50 + R * 0.5)} ${f1(50 - R * 0.82)} ${f1(50 - R * 0.1)}Z`;
    case 'mastery': {
      // a rosette of 12 lobes
      let d = '';
      const n = 12;
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2;
        const x = 50 + R * 0.86 * Math.cos(a);
        const y = 50 + R * 0.86 * Math.sin(a);
        if (!i) d += `M${f1(x)} ${f1(y)}`;
        else {
          const am = a - Math.PI / n;
          d += `Q${f1(50 + R * 1.06 * Math.cos(am))} ${f1(50 + R * 1.06 * Math.sin(am))} ${f1(x)} ${f1(y)}`;
        }
      }
      return d + 'Z';
    }
    case 'hidden': {
      let d = '';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        d += `${i ? 'L' : 'M'}${f1(50 + R * Math.cos(a))} ${f1(50 + R * Math.sin(a))}`;
      }
      return d + 'Z';
    }
  }
}

/**
 * A feat medal at `size` px (100 grid). Kinds differ by shape AND enamel; states by finish.
 * 'secret' ignores `icon` (a hidden feat shows nothing of itself until earned).
 */
export function featMedalSvg(kind: FeatKind, icon: FeatIcon, size = 64, o: { state?: FeatState; progress?: number; label?: string } = {}): string {
  const st = o.state ?? 'earned';
  const lod = size < 36;
  let s = '';
  const ic = (col: string, w: number, op = 1) => `<g transform="translate(26 26)"><path d="${FEAT_ICON_PATHS[st === 'secret' ? 'keyhole' : icon]}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${op < 1 ? ` opacity="${op}"` : ''}/></g>`;
  if (st === 'locked' || st === 'secret') {
    // a blind emboss: light edge up-left, dark edge down-right, no colour
    const k = st === 'secret' ? 'hidden' : kind;
    s += `<path d="${medalShape(k)}" fill="none" stroke="${EMBOSS_HI}" stroke-width="${lod ? 4 : 3}" transform="translate(-1.2 -1.2)" opacity=".9"/>`;
    s += `<path d="${medalShape(k)}" fill="#000000" fill-opacity=".03" stroke="${EMBOSS_D}" stroke-width="${lod ? 4 : 2.6}" transform="translate(1 1)"/>`;
    if (!lod) s += `<path d="${medalShape(k, 9)}" fill="none" stroke="${EMBOSS_D}" stroke-width="1.2" opacity=".6"/>`;
    s += ic(EMBOSS_D, lod ? 4.4 : 3.2, 0.9);
    if (o.progress !== undefined && o.progress > 0 && st === 'locked') {
      const p = Math.min(0.999, o.progress);
      const a = p * Math.PI * 2 - Math.PI / 2;
      s += `<circle cx="50" cy="50" r="49" fill="none" stroke="${EMBOSS_D}" stroke-width="2" opacity=".45"/>`;
      s += `<path d="M50 1A49 49 0 ${p > 0.5 ? 1 : 0} 1 ${f1(50 + 49 * Math.cos(a))} ${f1(50 + 49 * Math.sin(a))}" fill="none" stroke="${ENAMEL[kind]}" stroke-width="3.4" stroke-linecap="round"/>`;
    }
  } else {
    const hidden = kind === 'hidden';
    const metal = hidden ? SILVER : BRONZE;
    const metalD = hidden ? '#7C8696' : BRONZE_D;
    const metalHi = hidden ? '#FFFFFF' : BRONZE_HI;
    // mastery: two ribbon tails behind the rosette
    if (kind === 'mastery') s += `<path d="M36 70L28 98L38 92L44 99L48 74Z M64 70L72 98L62 92L56 99L52 74Z" fill="#2F5A9A" stroke="#1B3560" stroke-width="1.4" stroke-linejoin="round"/>`;
    s += `<path d="${medalShape(kind)}" fill="${metal}" stroke="${metalD}" stroke-width="2.4" stroke-linejoin="round"/>`;
    // a struck rim highlight (upper-left), then the enamel field
    s += `<path d="${medalShape(kind, 3)}" fill="none" stroke="${metalHi}" stroke-width="1.6" opacity=".55" stroke-dasharray="70 400"/>`;
    s += `<path d="${medalShape(kind, 9)}" fill="${ENAMEL[kind]}" stroke="${metalD}" stroke-width="1.4"/>`;
    if (!lod) s += `<path d="M30 30Q40 22 52 22" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" opacity=".28"/>`;
    s += ic(hidden ? SILVER : '#F4E6CF', lod ? 4.6 : 3.4);
    if (st === 'new') s += `<g class="libfeatshine"><path d="M10 90L30 90L90 10L70 10Z" fill="#FFFFFF" opacity=".28"/></g>`;
  }
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 100 100" ${aria(o.label)} focusable="false" style="display:block;overflow:visible" data-kind="${kind}" data-state="${st}">${s}</svg>`;
}

// ================================================================ signs
/** the sign keys (core/world SIGNS) and their glyph art; numerals live in HTML next to the roundel */
export const SIGN_ART: Record<string, { alch: string; numeral: string }> = {
  sun1: { alch: 'gold', numeral: 'I' }, sun3: { alch: 'gold', numeral: 'II' }, sun4: { alch: 'gold', numeral: 'III' },
  moon0: { alch: 'moon', numeral: 'I' }, moon1: { alch: 'moon', numeral: 'II' }, moon2: { alch: 'moon', numeral: 'III' }, moon3: { alch: 'moon', numeral: 'IV' },
  star2: { alch: 'stars', numeral: 'I' }, star3: { alch: 'stars', numeral: 'II' }, star1: { alch: 'stars', numeral: 'III' }, star4: { alch: 'stars', numeral: 'IV' },
  mercury0: { alch: 'mercury', numeral: 'I' }, mercury1: { alch: 'mercury', numeral: 'II' },
  sulphur0: { alch: 'sulfur', numeral: 'I' }, sulphur1: { alch: 'sulfur', numeral: 'II' },
  salt1: { alch: 'salt', numeral: '' },
};
/** the order of the Signs page: by family (Sun, Moon, Stars, then the three principles), numerals rising */
export const SIGN_ORDER = ['sun1', 'sun3', 'sun4', 'moon0', 'moon1', 'moon2', 'moon3', 'star2', 'star3', 'star1', 'star4', 'sulphur0', 'sulphur1', 'mercury0', 'mercury1', 'salt1'] as const;

export function signRoundelSvg(key: string, size = 56, o: { read?: boolean; label?: string } = {}): string {
  const a = SIGN_ART[key];
  const read = o.read ?? true;
  let s = a ? alch(a.alch, '', 0, 0, 100, 100) : '';
  if (!read) {
    // not yet read: the roundel fades under a wash of iron-gall ink, with a blot in one corner
    s = `<g opacity=".42">${s}</g><circle cx="50" cy="50" r="44" fill="#4A4258" opacity=".22"/><path d="M70 74C76 70 84 74 82 80C80 86 72 86 70 82C66 82 64 76 70 74Z" fill="#4A4258" opacity=".35"/>`;
  }
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 100 100" ${aria(o.label)} focusable="false" style="display:block;overflow:visible" data-read="${read}">${s}</svg>`;
}

// ================================================================ recipes, tape
/** the empty slot of a recipe not yet found (80 × 108 grid: a card) */
export function blankCardSvg(width = 64, o: { label?: string } = {}): string {
  const s = `<rect x="3" y="3" width="74" height="102" rx="8" fill="#000000" fill-opacity=".03" stroke="#9C8E78" stroke-width="2" stroke-dasharray="6 5"/>` +
    `<path d="M32 44Q32 34 40 34Q48 34 48 42Q48 48 40 52V60M40 70V71" fill="none" stroke="#9C8E78" stroke-width="4" stroke-linecap="round" opacity=".7"/>`;
  return `<svg width="${f1(width)}" height="${f1((width * 108) / 80)}" viewBox="0 0 80 108" ${aria(o.label)} focusable="false" style="display:block">${s}</svg>`;
}

/** a strip of translucent paper tape, w px long, tilted */
export function tapeSvg(width = 54, tilt = -4): string {
  const h = width * 0.3;
  const d = `M2 ${f1(h * 0.1)}L${f1(width - 3)} 0L${f1(width - 1)} ${f1(h * 0.3)}L${f1(width - 3)} ${f1(h * 0.55)}L${f1(width)} ${f1(h * 0.8)}L${f1(width - 2)} ${f1(h)}L3 ${f1(h * 0.94)}L0 ${f1(h * 0.7)}L2 ${f1(h * 0.45)}L0 ${f1(h * 0.25)}Z`;
  return `<svg width="${f1(width)}" height="${f1(h)}" viewBox="0 0 ${f1(width)} ${f1(h)}" aria-hidden="true" focusable="false" style="display:block;overflow:visible;transform:rotate(${tilt}deg)"><path d="${d}" fill="#E9DFC4" opacity=".82" stroke="#CDBF9C" stroke-width=".6"/></svg>`;
}

// ================================================================ copy
export type NotebookTab = 'codex' | 'signs' | 'recipes' | 'feats' | 'roll';
export const NOTEBOOK_TABS: readonly { id: NotebookTab; name: string; from?: string }[] = [
  { id: 'codex', name: 'Codex' },
  { id: 'signs', name: 'Signs' },
  { id: 'recipes', name: 'Recipes' },
  { id: 'feats', name: 'Feats' },
  // the Roll of the Assembly (Opus 7, Opus7Screens.RollPage) moves in here as a fifth tab once 7.1 is won
  { id: 'roll', name: 'Roll', from: '7.1' },
];

export const NOTEBOOK_COPY = {
  codexLead: 'Every stone you have met, with what you know of it. A stone grows towards its Perfection each time it is part of a new winning proof.',
  // no numbers in player-facing Perfection text (the lead): the arguments stay for the callers' sake
  tinctureLine: (_proofs: number, next: number | null) => (next ? 'Win it into a new proof to raise its Perfection.' : 'It can grow no further.'),
  tinctureNone: 'No Perfection yet: win a proof with this stone on the sheet.',
  unknownStone: 'Not yet met',
  signsLead: (n: number) => `${n} of 16 signs read. A sign is read when you get it alone on a line, outside every seal, in a winning proof.`,
  signUnread: 'Not yet read',
  signRead: (level: string) => `Read in ${level}`,
  recipesLead: 'Every recipe card you have found, and the rule of logic behind it.',
  recipesBasic: 'The recipe box',
  recipesGrimoire: 'Grimoire recipes',
  openCard: 'Open the card',
  openGrimoire: 'Its page in the Grimoire',
  recipeUnknown: 'Not yet found',
  realName: 'In logic',
  schema: 'The rule',
  mapping: 'In the workshop',
  featsLead: (n: number, all: number) => `${n} of ${all} feats. Some only show themselves once they are done.`,
  featSecret: 'A hidden feat',
  featEarned: (level: string) => `Earned in ${level}`,
} as const;

