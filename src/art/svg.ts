/**
 * Low-level SVG string helpers, ported from the design generator (geo.py).
 * All art is produced as SVG markup strings by pure functions; React wraps it.
 */

let UID = 0;
export const uid = (p = 'i') => `${p}${++UID}`;

const hx = (c: string): number[] => {
  const s = c.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16));
};
export function mix(c1: string, c2: string, t: number): string {
  const a = hx(c1);
  const b = hx(c2);
  return (
    '#' +
    a
      .map((x, i) => Math.round(x + (b[i]! - x) * t))
      .map((v) => v.toString(16).padStart(2, '0').toUpperCase())
      .join('')
  );
}
export const lt = (c: string, t: number) => mix(c, '#FFFFFF', t);
export const dk = (c: string, t: number) => mix(c, '#000000', t);

export function f1(v: number): string {
  const s = v.toFixed(1);
  return s.endsWith('.0') ? s.slice(0, -2) : s;
}

export type Pt = readonly [number, number];
export const pts = (p: readonly Pt[]) => p.map(([x, y]) => `${f1(x)},${f1(y)}`).join(' ');

export const poly = (p: readonly Pt[], fill: string, extra = '') => `<polygon points="${pts(p)}" fill="${fill}"${extra}/>`;
export const path = (d: string, fill = 'none', extra = '') => `<path d="${d}" fill="${fill}"${extra}/>`;
export const circle = (cx: number, cy: number, r: number, fill: string, extra = '') =>
  `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}" fill="${fill}"${extra}/>`;

export function rot(p: readonly Pt[], ang: number, cx: number, cy: number): Pt[] {
  const a = (ang * Math.PI) / 180;
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  return p.map(([x, y]) => [cx + x * ca - y * sa, cy + x * sa + y * ca] as const);
}

/** deterministic PRNG (mulberry32), so blobs keep their shape across renders */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** a lumpy closed curve */
export function blob(cx: number, cy: number, rx: number, ry: number, seed: number, n = 14, amp = 0.12): string {
  const r = rng(seed * 9973 + 17);
  const p: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const t = (2 * Math.PI * i) / n;
    const k = 1 + (r() * 2 - 1) * amp;
    p.push([cx + rx * k * Math.cos(t), cy + ry * k * Math.sin(t)]);
  }
  const mids = p.map((a, i) => {
    const b = p[(i + 1) % n]!;
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as const;
  });
  let d = `M${f1(mids[0]![0])} ${f1(mids[0]![1])}`;
  for (let i = 0; i < n; i++) {
    const c = p[(i + 1) % n]!;
    const m = mids[(i + 1) % n]!;
    d += `Q${f1(c[0])} ${f1(c[1])} ${f1(m[0])} ${f1(m[1])}`;
  }
  return d + 'Z';
}

export function glint(x: number, y: number, s = 4): string {
  return `<path d="M${f1(x)} ${f1(y - s)}L${f1(x + s * 0.25)} ${f1(y - s * 0.25)}L${f1(x + s)} ${f1(y)}L${f1(x + s * 0.25)} ${f1(y + s * 0.25)}L${f1(x)} ${f1(y + s)}L${f1(x - s * 0.25)} ${f1(y + s * 0.25)}L${f1(x - s)} ${f1(y)}L${f1(x - s * 0.25)} ${f1(y - s * 0.25)}Z" fill="#FFFFFF"/>`;
}

export function sparkle(x: number, y: number, s: number, col = '#FFFFFF', op = 1): string {
  return `<path d="M${f1(x)} ${f1(y - s)}Q${f1(x)} ${f1(y)} ${f1(x + s)} ${f1(y)}Q${f1(x)} ${f1(y)} ${f1(x)} ${f1(y + s)}Q${f1(x)} ${f1(y)} ${f1(x - s)} ${f1(y)}Q${f1(x)} ${f1(y)} ${f1(x)} ${f1(y - s)}Z" fill="${col}" opacity="${op}"/>`;
}

export function rgrad(stops: [string, string][]): [string, string] {
  const i = uid('rg');
  const s = stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('');
  return [i, `<defs><radialGradient id="${i}" cx=".4" cy=".38" r=".65">${s}</radialGradient></defs>`];
}

// ---------------------------------------------------------------- theme (Geode Lab)
export const THEME = {
  BG: '#15121C',
  PANEL: '#1E1A27',
  PANEL2: '#262131',
  LINE: '#352E44',
  TXT: '#F3EEF8',
  MUTED: '#B3A9C4',
  GOLD: '#F2C46D',
  GLASS: '#DCE8F5',
  INK_GLASS: '#6B5440',
  WAX: '#8E2B22',
  WAXD: '#5A1712',
  WAXINK: '#F6E7C8',
  PARCH: '#EFE3C8',
  INKC: '#2A1F17',
  INKM: '#6E5640',
  TEAL: '#3FB8A8',
  AMBER: '#E0913A',
  CORAL: '#E07A5F',
  VIOLET: '#B9A0FF',
} as const;

/** connective glyph polylines on a 40 grid (geo.GLY) */
export const GLY: Record<string, Pt[][]> = {
  and: [[[8, 32], [20, 8], [32, 32]]],
  or: [[[8, 8], [20, 32], [32, 8]]],
  imp: [[[5, 20], [34, 20]], [[25, 11], [34, 20], [25, 29]]],
  not: [[[7, 15], [31, 15], [31, 27]]],
  iff: [[[5, 20], [35, 20]], [[12, 13], [5, 20], [12, 27]], [[28, 13], [35, 20], [28, 27]]],
};

export function glyphPath(kind: string, ox: number, oy: number, s: number): string {
  return (GLY[kind] ?? []).map((ln) => 'M' + ln.map(([px, py]) => `${f1(ox + px * s)} ${f1(oy + py * s)}`).join('L')).join('');
}
