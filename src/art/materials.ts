/**
 * Materials (species art, 100×100 local) and property tags, ported from the
 * design generators (geo.py species, facts.py tags). Only 'normal' mode.
 */
import { starIronBody } from './q9Opus';
import { glowTag } from './w5Glow';
import { type Pt, THEME, blob, circle, dk, f1, glint, lt, path, poly, pts, rgrad, rot, uid } from './svg';

// ---------------------------------------------------------------- building blocks
function crystal(cx: number, cy: number, w: number, h: number, tip: number, ang: number, col: string, double = false): string {
  const o = double ? -h / 2 : 0;
  const [x0, x1, x2, x3] = [-w / 2, -w / 6, w / 6, w / 2];
  const top = double ? -h / 2 : o - h;
  const bot = double ? h / 2 : 0;
  const lip = double ? w * 0.06 : 0;
  const faces: [Pt[], string][] = [
    [[[x0, bot], [x1, bot + lip], [x1, top], [x0, top]], dk(col, 0.35)],
    [[[x1, bot + lip], [x2, bot + lip], [x2, top], [x1, top]], col],
    [[[x2, bot + lip], [x3, bot], [x3, top], [x2, top]], lt(col, 0.18)],
  ];
  const apex: Pt = [0, top - tip];
  faces.push(
    [[[x0, top], [x1, top], apex], lt(col, 0.1)],
    [[[x1, top], [x2, top], apex], lt(col, 0.38)],
    [[[x2, top], [x3, top], apex], lt(col, 0.55)],
  );
  if (double) {
    const bap: Pt = [0, bot + tip];
    const bb = bot + w * 0.06;
    faces.push(
      [[[x0, bot], [x1, bb], bap], dk(col, 0.5)],
      [[[x1, bb], [x2, bb], bap], dk(col, 0.2)],
      [[[x2, bb], [x3, bot], bap], dk(col, 0.05)],
    );
  }
  let out = faces.map(([f, c]) => poly(rot(f, ang, cx, cy), c)).join('');
  const outline: Pt[] = [[x0, bot], [x0, top], apex, [x3, top], [x3, bot], double ? [0, bot + tip] : [0, bot]];
  out += `<polygon points="${pts(rot(outline, ang, cx, cy))}" fill="none" stroke="${dk(col, 0.6)}" stroke-width=".9" stroke-linejoin="round"/>`;
  const gl = rot([[x2 + w * 0.05, top + h * 0.1], [x2 + w * 0.1, top + h * 0.1], [x2 + w * 0.1, top + h * 0.55], [x2 + w * 0.05, top + h * 0.55]], ang, cx, cy);
  out += `<polygon points="${pts(gl)}" fill="#FFFFFF" opacity=".55"/>`;
  return out;
}

function radialFacets(outer: Pt[], c: Pt, col: string, k = 0.45): string {
  const n = outer.length;
  const inner = outer.map(([x, y]) => [c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k] as const);
  const L = [-0.55, -0.83];
  let out = '';
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const mx = (outer[i]![0] + outer[j]![0]) / 2 - c[0];
    const my = (outer[i]![1] + outer[j]![1]) / 2 - c[1];
    const m = Math.hypot(mx, my) || 1;
    const d = (mx * L[0]! + my * L[1]!) / m;
    const shade = d > 0.3 ? lt(col, 0.35) : d < -0.3 ? dk(col, 0.35) : col;
    out += poly([outer[i]!, outer[j]!, inner[j]!, inner[i]!], shade);
    const mid: Pt = [(outer[i]![0] + outer[j]![0]) / 2, (outer[i]![1] + outer[j]![1]) / 2];
    out += poly([inner[i]!, mid, inner[j]!], d > 0 ? lt(shade, 0.12) : dk(shade, 0.08));
  }
  out += poly(inner, lt(col, 0.3));
  out += `<polygon points="${pts(outer)}" fill="none" stroke="${dk(col, 0.6)}" stroke-width="1"/>`;
  return out;
}

function cube(cx: number, cy: number, s: number, c: string): string {
  const h = s * 0.58;
  const top: Pt[] = [[cx, cy - s], [cx + s, cy - s + h], [cx, cy - s + 2 * h], [cx - s, cy - s + h]];
  const left: Pt[] = [[cx - s, cy - s + h], [cx, cy - s + 2 * h], [cx, cy + s * 0.9], [cx - s, cy + s * 0.9 - h]];
  const right: Pt[] = [[cx + s, cy - s + h], [cx, cy - s + 2 * h], [cx, cy + s * 0.9], [cx + s, cy + s * 0.9 - h]];
  return (
    poly(top, lt(c, 0.4)) +
    poly(left, c) +
    poly(right, dk(c, 0.35)) +
    `<path d="M${f1(cx - s * 0.6)} ${f1(cy - s + h * 0.7)}L${f1(cx + s * 0.1)} ${f1(cy - s + h * 1.4)}M${f1(cx - s * 0.3)} ${f1(cy - s + h * 0.45)}L${f1(cx + s * 0.4)} ${f1(cy - s + h * 1.15)}" stroke="${dk(c, 0.2)}" stroke-width=".8"/>`
  );
}

const base = (seed: number, cx = 50, cy = 88, rx = 24, ry = 7) => path(blob(cx, cy, rx, ry, seed), '#3B3342');

// ---------------------------------------------------------------- species
type Species = { name: string; col: string; draw: (c: string) => string };

const SPECIES: Record<string, Species> = {
  cit: {
    name: 'Citrine',
    col: '#F4C542',
    draw: (c) => {
      let out = base(3);
      for (const [ang, w, h] of [[-42, 9, 36], [-20, 10, 50], [0, 11, 58], [20, 10, 48], [40, 9, 34]] as const) out += crystal(50, 88, w, h, 10, ang, c);
      return out + glint(53, 22, 3.5);
    },
  },
  sap: {
    name: 'Sapphire',
    col: '#2E78E0',
    draw: (c) => {
      const o: Pt[] = [];
      for (let i = 0; i < 16; i++) {
        const t = (2 * Math.PI * i) / 16 - Math.PI / 2;
        const s = Math.sin(t);
        const y = 58 + 38 * s * (s > 0 ? 1 : 1.25);
        const x = 50 + 34 * Math.cos(t) * (s > -0.2 ? 1 : (1 + s) * 1.25);
        o.push([x, y]);
      }
      return radialFacets(o, [50, 60], c, 0.48) + glint(40, 44);
    },
  },
  rub: {
    name: 'Ruby',
    col: '#C21E56',
    draw: (c) => {
      const o: Pt[] = Array.from({ length: 12 }, (_, i) => [
        50 + 42 * Math.cos((2 * Math.PI * i) / 12 - Math.PI / 2),
        52 + 42 * Math.sin((2 * Math.PI * i) / 12 - Math.PI / 2),
      ]);
      return radialFacets(o, [50, 52], c, 0.5) + glint(38, 36);
    },
  },
  pyr: {
    name: 'Pyrite',
    col: '#C9A640',
    draw: (c) => cube(33, 66, 20, c) + cube(64, 70, 16, c) + cube(50, 42, 24, c) + glint(44, 26),
  },
  eme: {
    name: 'Emerald',
    col: '#22B573',
    draw: (c) => {
      const octo = (w: number, h: number, k: number): Pt[] => [
        [50 - w + k, 52 - h], [50 + w - k, 52 - h], [50 + w, 52 - h + k], [50 + w, 52 + h - k],
        [50 + w - k, 52 + h], [50 - w + k, 52 + h], [50 - w, 52 + h - k], [50 - w, 52 - h + k],
      ];
      let out = '';
      ([[44, 32, 12], [35, 24, 9], [26, 16, 6], [17, 8, 4]] as const).forEach(([w, h, k], i) => {
        out += poly(octo(w, h, k), [dk(c, 0.3), c, lt(c, 0.2), lt(c, 0.4)][i]!);
      });
      const o = octo(44, 32, 12);
      out += `<polygon points="${pts(o)}" fill="none" stroke="${dk(c, 0.6)}" stroke-width="1"/>`;
      out += `<path d="M${o[0]![0]} ${o[0]![1]}L37 44M${o[1]![0]} ${o[1]![1]}L63 44M${o[4]![0]} ${o[4]![1]}L63 60M${o[5]![0]} ${o[5]![1]}L37 60" stroke="${dk(c, 0.45)}" stroke-width=".8"/>`;
      return out + glint(36, 34);
    },
  },
  ame: {
    name: 'Amethyst',
    col: '#A866E0',
    draw: (c) => {
      let out = path(blob(50, 52, 42, 40, 9, 16, 0.08), '#6E6676') + path(blob(50, 52, 34, 32, 10, 16, 0.07), '#4A4352');
      out += path(blob(50, 52, 29, 27, 11, 14, 0.05), dk(c, 0.55));
      const n = 18;
      for (let i = 0; i < n; i++) {
        const t0 = (2 * Math.PI * i) / n;
        const t1 = (2 * Math.PI * (i + 1)) / n;
        const tm = (t0 + t1) / 2;
        const shade = Math.sin(tm) > 0 ? lt(c, 0.3) : i % 2 ? c : dk(c, 0.15);
        out += poly([[50 + 29 * Math.cos(t0), 52 + 27 * Math.sin(t0)], [50 + 29 * Math.cos(t1), 52 + 27 * Math.sin(t1)], [50 + 15 * Math.cos(tm), 52 + 14 * Math.sin(tm)]], shade);
      }
      return out + circle(50, 52, 9, dk(c, 0.7)) + glint(46, 62, 3);
    },
  },
  sel: {
    name: 'Selenite',
    col: '#ECE8DA',
    draw: (c) => {
      let out = '';
      for (const [ang, h] of [[-36, 50], [-18, 62], [0, 70], [18, 60], [36, 48]] as const) {
        const blade = rot([[-5, 0], [-5, -h], [0, -h - 6], [5, 0 - h], [5, 0]], ang, 50, 92);
        out += poly(blade, c, ` stroke="${dk(c, 0.3)}" stroke-width=".8" stroke-linejoin="round"`);
        const ln = rot([[-1.5, -4], [-1.5, -h + 4]], ang, 50, 92);
        out += `<path d="M${f1(ln[0]![0])} ${f1(ln[0]![1])}L${f1(ln[1]![0])} ${f1(ln[1]![1])}" stroke="#FFFFFF" stroke-width="1.2" opacity=".8"/>`;
      }
      return base(50, 50, 90, 20, 6) + out;
    },
  },
  sal: {
    name: 'Salamander stone',
    col: '#FF7A1A',
    draw: (c) => {
      const cr = 'M24 50L36 46L42 56L54 50L62 58L76 52M42 56L40 70L48 78M54 50L58 34L66 30M62 58L66 72';
      return (
        path(blob(50, 54, 42, 36, 60, 12, 0.16), '#1E1A1C') +
        path(blob(44, 46, 28, 20, 61, 10, 0.2), '#2C2528') +
        `<path d="${cr}" stroke="${c}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${cr}" stroke="#FFE27A" stroke-width="1.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
      );
    },
  },
  bol: {
    name: 'Bologna stone',
    col: '#D9D2BC',
    draw: (c) => {
      const [i, g] = rgrad([['0', '#FFF6C8'], ['.5', '#FFE27A'], ['1', c]]);
      return (
        path(blob(50, 56, 40, 32, 80, 12, 0.14), c) +
        g +
        `<path d="${blob(50, 56, 26, 19, 81, 10, 0.12)}" fill="url(#${i})"/>` +
        `<path d="${blob(50, 56, 40, 32, 80, 12, 0.14)}" fill="none" stroke="${dk(c, 0.45)}" stroke-width="1"/>`
      );
    },
  },
  roc: {
    name: 'Rock crystal',
    col: '#D6E9F2',
    draw: (c) =>
      path(blob(50, 89, 32, 7, 2), '#3B3342') +
      crystal(33, 91, 18, 32, 12, -24, c) +
      crystal(68, 91, 18, 38, 12, 22, c) +
      crystal(50, 91, 22, 52, 16, 0, c) +
      '<path d="M47 70L52 52M49 80L54 66" stroke="#FFFFFF" stroke-width="1" opacity=".7"/>' +
      glint(56, 28),
  },
  gol: {
    name: 'Gold',
    col: '#E8B931',
    draw: (c) =>
      path(blob(50, 58, 38, 28, 100, 12, 0.25), dk(c, 0.2)) +
      path(blob(46, 52, 28, 20, 101, 10, 0.25), c) +
      path(blob(40, 46, 14, 9, 102, 8, 0.2), lt(c, 0.35)) +
      glint(36, 42, 4),
  },
  sil: {
    name: 'Silver',
    col: '#C9D1DC',
    draw: (c) => {
      let out = base(110, 50, 86, 26, 7);
      for (const [d, w] of [['M42 84C30 60 60 52 46 34C38 22 52 12 60 18', 5], ['M54 84C66 66 40 58 58 46C70 38 64 26 72 24', 4], ['M48 84C46 72 34 74 30 62', 3.4]] as const) {
        out += `<path d="${d}" fill="none" stroke="${dk(c, 0.35)}" stroke-width="${w + 2}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#FFFFFF" stroke-width="${f1(w * 0.3)}" stroke-linecap="round" opacity=".6"/>`;
      }
      return out;
    },
  },
  lod: {
    name: 'Lodestone',
    col: '#4E4E5C',
    draw: (c) => {
      let out = path(blob(50, 58, 40, 30, 90, 12, 0.18), c) + path(blob(44, 52, 26, 16, 91, 10, 0.2), lt(c, 0.12));
      for (const [x0, y0, dx] of [[14, 46, -1], [86, 52, 1]] as const) {
        for (let k = 0; k < 7; k++) {
          const yy = y0 - 12 + k * 4;
          out += `<path d="M${x0} ${yy}L${x0 + dx * (6 + (k % 3) * 3)} ${yy - 3 + (k % 2) * 2}" stroke="#B9C0CC" stroke-width="1.1"/>`;
        }
      }
      return out + glint(36, 44, 3);
    },
  },
  mer: {
    name: 'Quicksilver',
    col: '#B8C2CF',
    draw: (c) => {
      const body = 'M38 10H62V18H58V40C76 46 80 62 76 76C72 90 28 90 24 76C20 62 24 46 42 40V18H38Z';
      const [i, g] = rgrad([['0', '#FFFFFF'], ['.45', lt(c, 0.3)], ['1', dk(c, 0.35)]]);
      return (
        `<path d="${body}" fill="#DCE6F2" fill-opacity=".18" stroke="#DCE6F2" stroke-width="2"/>` +
        '<rect x="36" y="4" width="28" height="9" rx="2" fill="#8A6A3A"/>' +
        g +
        `<ellipse cx="50" cy="72" rx="14" ry="10" fill="url(#${i})"/><path d="M30 56Q34 48 42 46" stroke="#FFFFFF" stroke-width="2" fill="none" opacity=".6"/>`
      );
    },
  },
};

// Opus 11: Star-iron, the first air-aligned stone (drawn in q9Opus.ts)
SPECIES.sti = { name: 'Star-iron', col: '#4A4E5E', draw: () => starIronBody() };

export const speciesName = (k: string) => SPECIES[k]?.name ?? k;

/** species art fitted into a box */
export function species(k: string, x: number, y: number, w: number, h: number): string {
  const sp = SPECIES[k];
  if (!sp) return '';
  const s = Math.min(w, h) / 100;
  const ox = x + (w - 100 * s) / 2;
  const oy = y + (h - 100 * s) / 2;
  return `<g data-leaf="stone" transform="translate(${f1(ox)} ${f1(oy)}) scale(${s.toFixed(3)})">${sp.draw(sp.col)}</g>`;
}

export function speciesSvg(k: string, size: number, label = ''): string {
  const a = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" ${a} style="display:block;overflow:visible">${species(k, 0, 0, size, size)}</svg>`;
}

// ---------------------------------------------------------------- tags
const INK = '#2A2333';
const PAPER = '#F3E9D4';
export const COLOURS: Record<string, [string, string | null]> = {
  yellow: ['#F4C542', null],
  red: ['#E5532D', 'stripes'],
  blue: ['#2E78E0', 'dots'],
  green: ['#22B573', 'cross'],
  violet: ['#A866E0', 'bars'],
  white: ['#ECE8DA', null],
  black: ['#1C1A22', 'speck'],
};
const ELEMENTS: Record<string, string> = { fire: '#FF7A33', water: '#4DB0FF', earth: '#9CC456', air: '#DDEBF7' };
/** the element family's field: a neutral umber (not fiery red), warmer and lighter than the glow niche's brown */
const ELEMENT_FIELD = '#5A4330';
const ELEMENT_RIM = '#B8956A';
/** fineness: a royal-purple shield (no longer beige) with lavender-white chevrons; a lilac rim holds it on the dark sheet */
const FINE_FIELD = '#55298F';
const FINE_RIM = '#B99BE8';
const FINE_CHEV = '#EADFFF';
/** quality: a light field, a shade darker than the old parchment; pictures dark enough for ≥ 3:1 on it */
const QUALITY_FIELD = '#E6D8BC';
const QUALITY_RIM = INK;
const Q_HEAT = '#D8432B';
const Q_COAL = '#C0392B';
const Q_COAL_D = '#8E2B22';
const Q_ICE = '#00F0FF'; // dramatic ice blue (cyan): never the indigo of the wet drops
const Q_ICE_EDGE = '#0B2A4A'; // its deep-navy outline: the contrast against the light field
const Q_WET = '#2340C8';
const Q_DRY = '#8A5424';
const COBALT = '#1F4FB8';
const SUN_YELLOW = '#FFD23F';
const MOON_SILVER = '#C9CFD9';
const LEVEL: Record<string, number> = { base: 1, middling: 2, fine: 3, nail: 1, file: 2, hard: 3 };

function emblem(kind: string, cx: number, cy: number, r: number, col: string): string {
  if (kind === 'fire')
    return `<path d="M${f1(cx)} ${f1(cy - r)}C${f1(cx + r * 0.9)} ${f1(cy - r * 0.1)} ${f1(cx + r * 0.7)} ${f1(cy + r)} ${f1(cx)} ${f1(cy + r)}C${f1(cx - r * 0.7)} ${f1(cy + r)} ${f1(cx - r * 0.9)} ${f1(cy)} ${f1(cx - r * 0.3)} ${f1(cy - r * 0.4)}C${f1(cx - r * 0.2)} ${f1(cy)} ${f1(cx)} ${f1(cy)} ${f1(cx)} ${f1(cy - r)}Z" fill="${col}"/>`;
  if (kind === 'water')
    return `<path d="M${f1(cx)} ${f1(cy - r)}C${f1(cx + r * 0.4)} ${f1(cy - r * 0.3)} ${f1(cx + r * 0.8)} ${f1(cy + r * 0.1)} ${f1(cx + r * 0.8)} ${f1(cy + r * 0.35)}A${f1(r * 0.8)} ${f1(r * 0.8)} 0 0 1 ${f1(cx - r * 0.8)} ${f1(cy + r * 0.35)}C${f1(cx - r * 0.8)} ${f1(cy + r * 0.1)} ${f1(cx - r * 0.4)} ${f1(cy - r * 0.3)} ${f1(cx)} ${f1(cy - r)}Z" fill="${col}"/>`;
  if (kind === 'earth')
    return `<path d="M${f1(cx - r)} ${f1(cy + r * 0.7)}L${f1(cx - r * 0.25)} ${f1(cy - r * 0.6)}L${f1(cx + r * 0.1)} ${f1(cy)}L${f1(cx + r * 0.45)} ${f1(cy - r * 0.35)}L${f1(cx + r)} ${f1(cy + r * 0.7)}Z" fill="${col}"/>`;
  return `<path d="M${f1(cx - r)} ${f1(cy - r * 0.3)}H${f1(cx + r * 0.4)}A${f1(r * 0.35)} ${f1(r * 0.35)} 0 1 0 ${f1(cx + r * 0.05)} ${f1(cy - r * 0.8)}M${f1(cx - r)} ${f1(cy + r * 0.3)}H${f1(cx + r * 0.6)}A${f1(r * 0.35)} ${f1(r * 0.35)} 0 1 1 ${f1(cx + r * 0.25)} ${f1(cy + r * 0.85)}" fill="none" stroke="${col}" stroke-width="${f1(r * 0.28)}" stroke-linecap="round"/>`;
}

function pattern(kind: string, x: number, y: number, w: number, h: number, s: number): string {
  let out = '';
  if (kind === 'stripes') {
    for (let i = -4; i < 8; i++) {
      const x0 = x + i * s * 1.6;
      out += `<path d="M${f1(x0)} ${f1(y + h)}L${f1(x0 + h)} ${f1(y)}" stroke="#FFFFFF" stroke-width="${f1(s * 0.45)}" opacity=".55"/>`;
    }
  } else if (kind === 'dots') {
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) out += circle(x + (w * (i + 0.5)) / 3, y + (h * (j + 0.5)) / 3, s * 0.5, '#FFFFFF', ' opacity=".6"');
  } else if (kind === 'cross') {
    out += `<path d="M${f1(x + w * 0.2)} ${f1(y + h * 0.5)}H${f1(x + w * 0.8)}M${f1(x + w * 0.5)} ${f1(y + h * 0.2)}V${f1(y + h * 0.8)}" stroke="#FFFFFF" stroke-width="${f1(s * 0.6)}" opacity=".6"/>`;
  } else if (kind === 'speck') {
    for (const [px, py] of [[0.3, 0.3], [0.7, 0.45], [0.4, 0.75]] as const) out += circle(x + w * px, y + h * py, s * 0.35, '#C9C2D6', ' opacity=".8"');
  } else if (kind === 'bars') {
    for (let j = 0; j < 3; j++) {
      const yy = y + (h * (j + 0.5)) / 3;
      out += `<path d="M${f1(x + w * 0.15)} ${f1(yy)}H${f1(x + w * 0.85)}" stroke="#FFFFFF" stroke-width="${f1(s * 0.4)}" opacity=".55"/>`;
    }
  }
  return out;
}

/** a property tag centred at (cx, cy), about s tall. Returns markup and the eyelet point. */
export function tag(family: string, value: string, cx: number, cy: number, s: number): [string, Pt] {
  const sw = Math.max(0.8, s * 0.05);
  let out = '';
  let eye: Pt = [cx - s * 0.36, cy - s * 0.36];
  if (family === 'colour') {
    const w = s * 0.78;
    const h = s;
    const x = cx - w / 2;
    const y = cy - h / 2;
    const c = w * 0.28;
    const pl: Pt[] = [[x + c, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y + c]];
    const [col, pat] = COLOURS[value] ?? ['#888', null];
    // black gets a light grey edge so it still shows on the dark sheet
    const black = value === 'black';
    out += `<polygon points="${pts(pl)}" fill="${col}" stroke="${black ? '#9A93A8' : INK}" stroke-width="${f1(black ? sw * 1.4 : sw)}" stroke-linejoin="round"/>`;
    if (pat) {
      const cid = uid('tc');
      out += `<defs><clipPath id="${cid}"><polygon points="${pts(pl)}"/></clipPath></defs><g clip-path="url(#${cid})">${pattern(pat, x, y + c, w, h - c, s * 0.12)}</g>`;
    }
    eye = [x + c * 0.9, y + c * 0.9];
    out += circle(eye[0], eye[1], s * 0.07, THEME.BG, ` stroke="${INK}" stroke-width="${f1(sw * 0.8)}"`);
  } else if (family === 'lustre') {
    const r = s * 0.46;
    const gid = uid('sh');
    out += `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="#B8C3D4"/><stop offset="1" stop-color="#EEF2F8"/></linearGradient></defs>`;
    out += circle(cx, cy, r, `url(#${gid})`, ` stroke="${INK}" stroke-width="${f1(sw)}"`);
    out += `<path d="M${f1(cx)} ${f1(cy - r * 0.62)}Q${f1(cx)} ${f1(cy)} ${f1(cx + r * 0.62)} ${f1(cy)}Q${f1(cx)} ${f1(cy)} ${f1(cx)} ${f1(cy + r * 0.62)}Q${f1(cx)} ${f1(cy)} ${f1(cx - r * 0.62)} ${f1(cy)}Q${f1(cx)} ${f1(cy)} ${f1(cx)} ${f1(cy - r * 0.62)}Z" fill="${INK}"/>`;
    eye = [cx - r * 0.7, cy - r * 0.7];
  } else if (family === 'element') {
    // each element in its own alchemical shape: fire an upward triangle, water a downward one, earth a square,
    // air a golden-ratio rhombus. One neutral umber field for the family; the picture in the element's colour.
    // Every shape touches (cx, cy - r) at the top: the eyelet, exactly where the old hexagon's top vertex was.
    const r = s * 0.5;
    const top = cy - r;
    let shape: Pt[];
    let c: Pt;
    let er: number;
    if (value === 'fire') {
      shape = [[cx, top], [cx + r * 1.04, cy + r * 0.78], [cx - r * 1.04, cy + r * 0.78]];
      // centred on the triangle's incentre, with room to the sides
      c = [cx, cy + r * 0.2];
      er = r * 0.4;
    } else if (value === 'water') {
      shape = [[cx - r * 1.04, top], [cx + r * 1.04, top], [cx, cy + r * 0.9]];
      // a drop is round at the bottom, where the triangle narrows: sit it high
      c = [cx, cy - r * 0.46];
      er = r * 0.38;
    } else if (value === 'earth') {
      shape = [[cx - r * 0.86, top], [cx + r * 0.86, top], [cx + r * 0.86, cy + r * 0.72], [cx - r * 0.86, cy + r * 0.72]];
      c = [cx, cy - r * 0.14];
      er = r * 0.62;
    } else {
      // a flat-topped (wide) hexagon: the most room for the wind, and unlike the old pointy-top red field
      const hh = r * 0.866;
      shape = [[cx - r, cy], [cx - r / 2, cy - hh], [cx + r / 2, cy - hh], [cx + r, cy], [cx + r / 2, cy + hh], [cx - r / 2, cy + hh]];
      er = r * 0.5;
      c = [cx - er * 0.12, cy + er * 0.02]; // the wind strokes reach further right than left
    }
    // a light tan rim, so the shape itself (the element's sign) reads on the dark sheet and in greyscale
    out += `<polygon points="${pts(shape)}" fill="${ELEMENT_FIELD}" stroke="${ELEMENT_RIM}" stroke-width="${f1(sw * 1.3)}" stroke-linejoin="round"/>`;
    out += emblem(value, c[0], c[1], er, ELEMENTS[value] ?? '#fff');
    // the eyelet: the top of the shape (for air, the middle of the hexagon's top edge, a little lower)
    eye = value === 'air' ? [cx, cy - r * 0.866] : [cx, top];
  } else if (family === 'fineness') {
    const w = s * 0.78;
    const h = s;
    const x = cx - w / 2;
    const y = cy - h / 2;
    const d = `M${f1(x)} ${f1(y)}H${f1(x + w)}V${f1(y + h * 0.55)}Q${f1(x + w)} ${f1(y + h * 0.85)} ${f1(cx)} ${f1(y + h)}Q${f1(x)} ${f1(y + h * 0.85)} ${f1(x)} ${f1(y + h * 0.55)}Z`;
    const n = LEVEL[value] ?? 1;
    out += `<path d="${d}" fill="${FINE_FIELD}" stroke="${FINE_RIM}" stroke-width="${f1(sw * 1.2)}" stroke-linejoin="round"/>`;
    // chevrons pointing UP, stacked from the bottom: one for base, two for middling, three for fine. No empty
    // slots, so the count reads at a glance even at 22 px.
    for (let i = 0; i < n; i++) {
      // the original stroke and spacing (the gaps between chevrons carry the count)
      const py = y + h * (0.66 - i * 0.2);
      out += `<path d="M${f1(cx - w * 0.26)} ${f1(py + h * 0.08)}L${f1(cx)} ${f1(py)}L${f1(cx + w * 0.26)} ${f1(py + h * 0.08)}" fill="none" stroke="${FINE_CHEV}" stroke-width="${f1(s * 0.09)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    eye = [x + w * 0.2, y + h * 0.12];
  } else if (family === 'hardness') {
    const w = s * 0.86;
    const x = cx - w / 2;
    const y = cy - w / 2;
    const n = LEVEL[value] ?? 1;
    out += `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(w)}" rx="${f1(w * 0.1)}" fill="#CDD3DC" stroke="${INK}" stroke-width="${f1(sw)}"/>`;
    for (const [px, py] of [[x + w * 0.15, y + w * 0.15], [x + w * 0.85, y + w * 0.15], [x + w * 0.15, y + w * 0.85], [x + w * 0.85, y + w * 0.85]] as const)
      out += circle(px, py, w * 0.05, '#7A8292');
    // only the filled bars, centred: one (nail), two (file), three (hard)
    for (let i = 0; i < n; i++) {
      const nx = cx + (i - (n - 1) / 2) * w * 0.22;
      out += `<path d="M${f1(nx)} ${f1(y + w * 0.26)}V${f1(y + w * 0.74)}" stroke="#1B1E25" stroke-width="${f1(w * 0.12)}" stroke-linecap="round"/>`;
    }
    eye = [x + w * 0.5, y];
  } else if (family === 'light') {
    const [g, e] = glowTag(cx, cy, s);
    out += g;
    eye = e;
  } else if (family === 'ruling') {
    // a cobalt dodecagon (no longer a sun-disc) holding the ruler: a yellow sun with curly rays, a silver
    // crescent, or a white eight-pointed star (as on the Star card of the Rider–Waite tarot)
    const R = s * 0.48;
    const dod: Pt[] = Array.from({ length: 12 }, (_, k) => [cx + R * Math.cos(Math.PI / 12 + (k * Math.PI) / 6), cy + R * Math.sin(Math.PI / 12 + (k * Math.PI) / 6)]);
    out += `<polygon points="${pts(dod)}" fill="${COBALT}" stroke="${INK}" stroke-width="${f1(sw)}" stroke-linejoin="round"/>`;
    const small = s < 26;
    if (value === 'sun') {
      const d = R * 0.32;
      let rays = '';
      for (let k = 0; k < 8; k++) {
        const t = (2 * Math.PI * k) / 8;
        const ux = Math.cos(t);
        const uy = Math.sin(t);
        const P = (a: number, b: number) => `${f1(cx + ux * a - uy * b)} ${f1(cy + uy * a + ux * b)}`;
        rays += small ? `M${P(d * 1.3, 0)}L${P(R * 0.82, 0)}` : `M${P(d * 1.3, 0)}Q${P(d * 1.68, d * 0.34)} ${P(d * 2.06, 0)}T${P(R * 0.82, 0)}`;
      }
      out += `<path d="${rays}" fill="none" stroke="${SUN_YELLOW}" stroke-width="${f1(Math.max(small ? 1.1 : 0.9, s * 0.05))}" stroke-linecap="round"/>`;
      out += circle(cx, cy, d, SUN_YELLOW);
    } else if (value === 'moon') {
      const mr = R * 0.58;
      out += circle(cx - mr * 0.12, cy, mr, MOON_SILVER) + circle(cx + mr * 0.36, cy - mr * 0.18, mr * 0.84, COBALT);
    } else {
      const lo = R * 0.78;
      // small sizes: longer short points, so the star never reads as a cross
      const sh = R * (small ? 0.58 : 0.44);
      const inn = R * (small ? 0.2 : 0.16);
      const p: Pt[] = [];
      for (let k = 0; k < 16; k++) {
        const t = -Math.PI / 2 + (k * Math.PI) / 8;
        const rr = k % 2 ? inn : k % 4 === 0 ? lo : sh;
        p.push([cx + rr * Math.cos(t), cy + rr * Math.sin(t)]);
      }
      out += `<polygon points="${pts(p)}" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="${f1(Math.max(0.3, s * 0.012))}" stroke-linejoin="round"/>`;
    }
    eye = [cx - s * 0.33, cy - s * 0.33];
  } else if (family === 'quality') {
    const r = s * 0.46;
    out += `<polygon points="${pts([[cx, cy - r], [cx + r, cy], [cx, cy + r], [cx - r, cy]])}" fill="${QUALITY_FIELD}" stroke="${QUALITY_RIM}" stroke-width="${f1(sw)}" stroke-linejoin="round"/>`;
    const q = r * 0.42;
    const small = s < 26;
    if (value === 'hot') {
      // three heat lines rising from a bed of red coals (not a flame: that is fire, the element)
      const lw = Math.max(small ? 1.3 : 0.8, s * 0.05);
      let d = '';
      for (const dx of [-0.55, 0, 0.55]) {
        const x0 = cx + dx * q;
        const y0 = cy + q * 0.3;
        const y1 = cy - q * 1.05;
        const hh = (y0 - y1) / 2;
        d += `M${f1(x0)} ${f1(y0)}Q${f1(x0 + q * 0.28)} ${f1(y0 - hh * 0.5)} ${f1(x0)} ${f1(y0 - hh)}T${f1(x0)} ${f1(y1)}`;
      }
      out += `<path d="${d}" fill="none" stroke="${Q_HEAT}" stroke-width="${f1(lw)}" stroke-linecap="round"/>`;
      for (const [dx, rw, col] of [[-0.6, 0.42, Q_COAL_D], [0.6, 0.42, Q_COAL_D], [0, 0.5, Q_COAL]] as const)
        out += `<path d="M${f1(cx + (dx - rw) * q)} ${f1(cy + q * 0.95)}A${f1(rw * q)} ${f1(rw * q * 0.9)} 0 0 1 ${f1(cx + (dx + rw) * q)} ${f1(cy + q * 0.95)}Z" fill="${col}"/>`;
      if (!small) out += circle(cx, cy + q * 0.74, q * 0.12, '#FFB347') + circle(cx - q * 0.62, cy + q * 0.8, q * 0.09, '#FF8A3D') + circle(cx + q * 0.58, cy + q * 0.78, q * 0.09, '#FF8A3D');
    } else if (value === 'wet') {
      // several small droplets (one big drop is water, the element)
      const drop = (x0: number, y0: number, dr: number) =>
        `<path d="M${f1(x0)} ${f1(y0 - dr * 1.5)}Q${f1(x0 + dr * 1.05)} ${f1(y0 - dr * 0.2)} ${f1(x0 + dr)} ${f1(y0 + dr * 0.25)}A${f1(dr)} ${f1(dr)} 0 0 1 ${f1(x0 - dr)} ${f1(y0 + dr * 0.25)}Q${f1(x0 - dr * 1.05)} ${f1(y0 - dr * 0.2)} ${f1(x0)} ${f1(y0 - dr * 1.5)}Z" fill="${Q_WET}"/>`;
      out += small
        ? drop(cx - q * 0.42, cy - q * 0.05, q * 0.4) + drop(cx + q * 0.42, cy + q * 0.3, q * 0.4) // two drops: three merge at 22 px
        : drop(cx - q * 0.55, cy - q * 0.3, q * 0.28) + drop(cx + q * 0.4, cy - q * 0.55, q * 0.24) + drop(cx + q * 0.55, cy + q * 0.4, q * 0.28) + drop(cx - q * 0.2, cy + q * 0.62, q * 0.24);
    } else if (value === 'cold') {
      // a six-armed snowflake (no longer the ✶ of the fixed stars), bright ice #00F0FF with a deep-navy outline so it
      // pops on the light field. Below s = 48 (a tag up to ~40 px on screen) it is BOLD and simple: six thick spokes,
      // one wide V near each tip, open gaps between the spokes, so the silhouette never closes into a blob.
      const bold = s < 48;
      const R = q * 1.5; // the diamond's inscribed circle is ~1.68 q
      const lw = bold ? Math.max(1.2, s * 0.05) : Math.max(0.8, s * 0.04);
      const ow = Math.max(0.7, s * 0.018);
      let d = '';
      for (let k = 0; k < 6; k++) {
        const t = -Math.PI / 2 + (k * Math.PI) / 3;
        const ux = Math.cos(t);
        const uy = Math.sin(t);
        const P = (a: number, b: number) => `${f1(cx + ux * a - uy * b)} ${f1(cy + uy * a + ux * b)}`;
        const vb = R * (bold ? 0.58 : 0.58);
        const vl = R * (bold ? 0.3 : 0.28);
        const va = 45 * (Math.PI / 180);
        d += `M${P(0, 0)}L${P(R, 0)}M${P(vb, 0)}L${P(vb + vl * Math.cos(va), vl * Math.sin(va))}M${P(vb, 0)}L${P(vb + vl * Math.cos(va), -vl * Math.sin(va))}`;
        if (!bold) d += `M${P(R * 0.3, 0)}L${P(R * 0.3 + R * 0.17 * Math.cos(va), R * 0.17 * Math.sin(va))}M${P(R * 0.3, 0)}L${P(R * 0.3 + R * 0.17 * Math.cos(va), -R * 0.17 * Math.sin(va))}`;
      }
      out += `<path d="${d}" fill="none" stroke="${Q_ICE_EDGE}" stroke-width="${f1(lw + 2 * ow)}" stroke-linecap="round" stroke-linejoin="round"/>`;
      out += `<path d="${d}" fill="none" stroke="${Q_ICE}" stroke-width="${f1(lw)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    else
      out += `<path d="M${f1(cx - q)} ${f1(cy - q * 0.3)}L${f1(cx - q * 0.3)} ${f1(cy + q * 0.2)}L${f1(cx + q * 0.1)} ${f1(cy - q * 0.4)}L${f1(cx + q * 0.5)} ${f1(cy + q * 0.3)}L${f1(cx + q)} ${f1(cy - q * 0.1)}" fill="none" stroke="${Q_DRY}" stroke-width="${f1(s * 0.06)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    eye = [cx, cy - r];
  } else {
    // principle: a parchment roundel with the principle's alchemical sign (🜍 sulphur, ☿ mercury, 🜔 salt),
    // drawn from ALCH so it never depends on a font; anything else falls back to the value's initial
    const r = s * 0.46;
    out += circle(cx, cy, r, PAPER, ` stroke="${INK}" stroke-width="${f1(sw)}"`);
    const glyph = family === 'principle' ? ALCH[value === 'sulphur' ? 'sulfur' : value] : undefined;
    if (glyph) {
      const k = (r * 1.5) / 40; // ALCH paths live in a 40×40 box
      out += `<path d="${glyph}" transform="translate(${f1(cx - 20 * k)} ${f1(cy - 20 * k)}) scale(${(k).toFixed(4)})" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else
      out += `<text x="${f1(cx)}" y="${f1(cy + r * 0.35)}" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-weight="700" font-size="${f1(r)}" fill="${INK}">${value.charAt(0).toUpperCase()}</text>`;
    eye = [cx - r * 0.7, cy - r * 0.7];
  }
  return [out, eye];
}

export function tagSvg(family: string, value: string, size: number, label = ''): string {
  const [t] = tag(family, value, size / 2, size / 2, size * 0.86);
  const a = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" ${a} style="display:block;overflow:visible">${t}</svg>`;
}

/** a fact: the material with its tag tied on (facts.py Fact.draw). Aspect 1.2. */
export function fact(mat: string, family: string, value: string, x: number, y: number, w: number, h: number): string {
  const g = h * 0.82;
  const gx = x + w * 0.02;
  const gy = y + h - g;
  let out = species(mat, gx, gy, g, g);
  const ts = h * 0.44;
  const [t, eye] = tag(family, value, x + w - ts * 0.45, y + ts * 0.55, ts);
  const ax = gx + g * 0.62;
  const ay = gy + g * 0.22;
  out += `<path d="M${f1(ax)} ${f1(ay)}Q${f1((ax + eye[0]) / 2)} ${f1(Math.min(ay, eye[1]) - h * 0.02)} ${f1(eye[0])} ${f1(eye[1])}" fill="none" stroke="#D9CBA8" stroke-width="${f1(Math.max(1, h * 0.018))}"/>`;
  out += circle(ax, ay, Math.max(1.5, h * 0.022), '#D9CBA8');
  return out + t;
}

/** a relation: two stones tied by one cord (7.9 preview) */
export function relation(a: string, b: string, x: number, y: number, w: number, h: number): string {
  const g = h * 0.84;
  let out = species(a, x, y + h - g, g, g) + species(b, x + w - g, y + h - g, g, g);
  out += `<path d="M${f1(x + g * 0.6)} ${f1(y + h * 0.35)}Q${f1(x + w / 2)} ${f1(y)} ${f1(x + w - g * 0.6)} ${f1(y + h * 0.35)}" fill="none" stroke="#D9CBA8" stroke-width="${f1(Math.max(1, h * 0.03))}"/>`;
  return out;
}

// ---------------------------------------------------------------- alchemical signs (facts.py ALCH)
export const ALCH: Record<string, string> = {
  mercury: 'M13 5Q20 13 27 5M26 18A6 6 0 1 1 14 18A6 6 0 1 1 26 18M20 24V36M14 30H26',
  sulfur: 'M20 5L29 21H11ZM20 21V36M14 29H26',
  salt: 'M32 20A12 12 0 1 1 8 20A12 12 0 1 1 32 20M8 20H32',
  gold: 'M32 20A12 12 0 1 1 8 20A12 12 0 1 1 32 20M22 20A2 2 0 1 1 18 20A2 2 0 1 1 22 20',
  moon: 'M24 5A15 15 0 1 0 24 35A11 15 0 0 1 24 5Z',
  stars: 'M20 4V36M6 12L34 28M6 28L34 12',
  fire: 'M20 6L34 32H6Z',
  water: 'M6 8H34L20 34Z',
  air: 'M20 6L34 32H6ZM10 22H30',
  earth: 'M6 8H34L20 34ZM10 18H30',
};
const OLDINK = '#3B2416';
const VELLUM = '#E9D9B4';

/** an undeciphered statement: a vellum roundel with its symbol and numeral */
export function alch(glyph: string, numeral: string, x: number, y: number, w: number, h: number): string {
  const r = Math.min(w, h) * 0.44;
  const cx = x + w / 2;
  const cy = y + h / 2;
  let out = `<g data-leaf="sign" data-size="${f1(r * 2)}"><path d="${blob(cx, cy, r, r * 0.96, 91, 12, 0.05)}" fill="${VELLUM}" stroke="#8A6A3A" stroke-width="${f1(Math.max(1, r * 0.06))}"/>`;
  out += `<path d="${blob(cx, cy, r * 0.82, r * 0.8, 92, 12, 0.05)}" fill="none" stroke="#B89A62" stroke-width="${f1(Math.max(0.8, r * 0.03))}"/>`;
  const k = (r * 1.24) / 40;
  out += `<g transform="translate(${f1(cx - r * 0.62)} ${f1(cy - r * 0.62)}) scale(${k.toFixed(3)})"><path d="${ALCH[glyph] ?? ''}" fill="none" stroke="${OLDINK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  if (numeral) {
    // a legible numeral badge: ASCII Roman numerals on a wax pill, bottom-right of the roundel
    const roman = ({ Ⅰ: 'I', Ⅱ: 'II', Ⅲ: 'III', Ⅳ: 'IV', Ⅴ: 'V' } as Record<string, string>)[numeral] ?? numeral;
    const ph = r * 0.86;
    const pw = r * (0.5 + 0.34 * roman.length);
    const px = Math.min(cx + r * 0.62, x + w - pw / 2 + r * 0.25);
    const py = cy + r * 0.62;
    out += `<rect x="${f1(px - pw / 2)}" y="${f1(py - ph / 2)}" width="${f1(pw)}" height="${f1(ph)}" rx="${f1(ph / 2)}" fill="#8E2F22" stroke="${THEME.BG}" stroke-width="${f1(Math.max(1, r * 0.08))}"/>`;
    out += `<text x="${f1(px)}" y="${f1(py + ph * 0.29)}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-weight="700" font-size="${f1(ph * 0.8)}" fill="#F6E7C8">${roman}</text>`;
  }
  return out + '</g>';
}

/** ⊥: the caput mortuum (dead head), drawn as the alchemical sign 🝎 in a dark roundel */
export function deadHead(x: number, y: number, w: number, h: number): string {
  const r = Math.min(w, h) * 0.44;
  const cx = x + w / 2;
  const cy = y + h / 2;
  return (
    circle(cx, cy, r, '#2A2330', ` stroke="#8C7FA8" stroke-width="${f1(Math.max(1, r * 0.07))}"`) +
    `<path d="M${f1(cx - r * 0.5)} ${f1(cy - r * 0.45)}H${f1(cx + r * 0.5)}M${f1(cx)} ${f1(cy - r * 0.45)}V${f1(cy + r * 0.5)}M${f1(cx - r * 0.35)} ${f1(cy + r * 0.5)}H${f1(cx + r * 0.35)}" stroke="#E9DDF7" stroke-width="${f1(Math.max(1.4, r * 0.16))}" stroke-linecap="round" fill="none"/>`
  );
}
