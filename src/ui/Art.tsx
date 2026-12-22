import { useCallback, useMemo } from 'react';
import { levelById } from '../levels';
import type { Formula, Sameness } from '../core/formula';
import { key, whiteLine } from '../core/formula';
import { type Env, type Meta, type Pattern, instantiate } from '../core/recipes';
import { readFormula } from '../core/world';
import { speciesSvg, tagSvg } from '../art/materials';
import { W5_TOOL_PATHS, type W5Tool } from '../art/w5Grimoire';
import { W6_TOOL_PATHS, type W6Tool } from '../art/w6Tools';
import { W8_TOOL_PATHS, type W8Tool } from '../art/w8Tools';
import { REDUCTION_ICON_PATH } from '../art/w8Ways';
import { Q_TOOL_PATHS } from '../art/qTincture';
import { THEME, f1, glyphPath } from '../art/svg';
import { CARD, type Node, SHEET, type Style, layout, nodeOf, shapeMarkup } from '../art/vessels';
import { headroom } from '../art/nest';
import { decipheredNow, useStore } from '../state/store';

/** inline SVG markup produced by our own generators (never user input) */
function Svg({ markup, className, reading }: { markup: string; className?: string; reading?: string }) {
  return <span className={className ?? 'art'} data-reading={reading} dangerouslySetInnerHTML={{ __html: markup }} />;
}

/** signs that read as deciphered: the notebook, plus any deciphered on the sheet in this attempt (kept once the level is won) */
export function useDeciphered(): ReadonlySet<string> {
  const d = useStore((s) => decipheredNow(s.progress, s.session).join(','));
  return useMemo(() => new Set(d ? d.split(',') : []), [d]);
}

/** order-free ∧ in the level being played (from 4.7): n-ary flasks and list readings; 'bind' (Opus 10, after 10.2): also shared lids */
export function useOrderFree(): Sameness {
  return useStore((s) => (s.session ? (levelById(s.session.levelId)?.orderFree ?? false) : false));
}

/** reads a formula in words the way the current level draws it */
export function useRead(): (f: Formula) => string {
  const deciphered = useDeciphered();
  const flat = useOrderFree();
  return useCallback((f: Formula) => readFormula(f, deciphered, true, { flat: !!flat }), [deciphered, flat]);
}

/** a node drawn at natural size, optionally scaled down to fit maxW / maxH */
export function NodeArt({ node, style, label, maxW, maxH, cacheKey, reading }: { node: Node; style: Style; label?: string; maxW?: number; maxH?: number; cacheKey: string; reading?: string }) {
  const markup = useMemo(() => {
    const b = layout(node, style);
    // a picture on its own keeps room for the seal that rises above it (a proof row would cut it); a thumbnail keeps its fit
    const top = maxW || maxH ? 0 : headroom(b);
    const k = Math.min(1, maxW ? maxW / b.w : 1, maxH ? maxH / b.h : 1);
    const W = Math.ceil(b.w);
    const H = Math.ceil(b.h) + top;
    const a = label ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"';
    return `<svg width="${Math.ceil(W * k)}" height="${Math.ceil(H * k)}" viewBox="0 0 ${W} ${H}" ${a} style="display:block;overflow:visible">${b.draw(0, top)}</svg>`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey, maxW, maxH, label]);
  // data-reading: the text the reading overlay shows on a long press or hover (ReadingTip)
  return <Svg markup={markup} reading={reading} />;
}

/** a formula on the dark proof sheet; facts never shrink below the sheet unit unless maxW forces it */
export function FormulaArt({ f, unit, maxW, maxH, labelled = true, flat, card }: { f: Formula; unit?: number; maxW?: number; maxH?: number; labelled?: boolean; flat?: Sameness; card?: boolean }) {
  const deciphered = useDeciphered();
  const levelFlat = useOrderFree();
  const isFlat = flat ?? levelFlat;
  // card: ink glass on parchment (the old books' light pages); otherwise the dark sheet's glass
  const base = card ? CARD : SHEET;
  const style: Style = { ...base, unit: unit ?? base.unit, deciphered };
  const reading = readFormula(f, deciphered, true, { flat: !!isFlat });
  return (
    <NodeArt
      node={nodeOf(f, isFlat)}
      style={style}
      reading={reading}
      label={labelled ? reading : undefined}
      maxW={maxW}
      maxH={maxH}
      cacheKey={`${key(f)}|${style.unit}|${[...deciphered].join(',')}|${isFlat === 'bind2' ? 'LL' : isFlat === 'bind' ? 'L' : isFlat ? 'n' : 'b'}|${card ? 'c' : 's'}`}
    />
  );
}

/** a pattern on a parchment card; bound shapes show their fact with a teal ring */
export function patternNode(p: Pattern, env: Env, ring: string = THEME.TEAL, choose: Meta[] = [], flat: Sameness = false): Node {
  switch (p.kind) {
    case 'meta': {
      if (choose.includes(p.m) && !env[p.m]) return { t: 'choose' };
      const f = env[p.m];
      return f ? { t: 'mark', child: nodeOf(f, flat), m: p.m, ring } : { t: 'shape', m: p.m };
    }
    case 'bot':
      return { t: 'formula', f: { kind: 'bot' } };
    case 'not':
      return { t: 'not', a: patternNode(p.arg, env, ring, choose, flat) };
    case 'jar': {
      // Opus 9: a law: bound, the law itself; unbound, a white jar over its shape (the bottle x on the lid)
      const f = env[p.m];
      return f ? { t: 'mark', child: nodeOf(f, flat), m: p.m, ring } : { t: 'quant', q: 'all', v: 'x', bid: '', a: { t: 'shape', m: p.m } };
    }
    case 'exjar': {
      const f = env[p.m];
      return f ? { t: 'mark', child: nodeOf(f, flat), m: p.m, ring } : { t: 'quant', q: 'ex', v: 'x', bid: '', a: { t: 'shape', m: p.m } };
    }
    case 'about': {
      const f = env[p.m];
      return f ? { t: 'mark', child: nodeOf(f, flat), m: p.m, ring } : { t: 'shape', m: p.m };
    }
    case 'vol':
      return { t: 'quant', q: 'ex', v: 'x', bid: '', a: { t: 'shape', m: p.m } };
    case 'fix':
      return { t: 'pouched', m: p.m };
    case 'pour':
      // Decantation's result: the shape with its jar lifted off (the stone is chosen when the card fires)
      return { t: 'shape', m: p.m };
    case 'white':
      // the Alkahest seal's first line: a white stone
      return { t: 'formula', f: env[p.m] ?? whiteLine('ws1') };
    case 'distil':
      // Distillation's result: the white jar closes over what was proved of the white stone
      return { t: 'quant', q: 'all', v: 'x', bid: '', a: { t: 'shape', m: p.of } };
    default:
      return { t: p.kind, a: patternNode(p.left, env, ring, choose, flat), b: patternNode(p.right, env, ring, choose, flat) };
  }
}

export function PatternArt({ p, env, maxW, maxH, label, choose }: { p: Pattern; env: Env; maxW?: number; maxH?: number; label?: string; choose?: Meta[] }) {
  const deciphered = useDeciphered();
  const flat = useOrderFree();
  const style: Style = { ...CARD, deciphered };
  const envKey = Object.entries(env)
    .map(([m, f]) => `${m}=${f ? key(f) : ''}`)
    .join(';');
  // a pattern whose blanks are all bound reads as the proposition it stands for
  const whole = (choose ?? []).some((m) => !env[m]) ? null : instantiate(p, env);
  return (
    <NodeArt
      node={patternNode(p, env, THEME.TEAL, choose, flat)}
      style={style}
      reading={whole ? readFormula(whole, deciphered, true, { flat: !!flat }) : undefined}
      label={label}
      maxW={maxW}
      maxH={maxH}
      cacheKey={`${JSON.stringify(p)}|${envKey}|${(choose ?? []).join(',')}|${flat === 'bind2' ? 'LL' : flat === 'bind' ? 'L' : flat ? 'n' : 'b'}`}
    />
  );
}

export function ShapeIcon({ m, size = 18, ink }: { m: Meta; size?: number; ink?: string }) {
  return <Svg markup={`<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true" style="display:inline-block;vertical-align:middle">${shapeMarkup(m, 0, 0, size, size, ink)}</svg>`} />;
}

export function Species({ k, size, label }: { k: string; size: number; label?: string }) {
  return <Svg markup={speciesSvg(k, size, label)} />;
}

export function Tag({ family, value, size, label, reading }: { family: string; value: string; size: number; label?: string; reading?: string }) {
  return <Svg markup={tagSvg(family, value, size, label)} reading={reading} />;
}

export function Glyph({ kind, size = 20, color = THEME.GOLD, sw = 3.4 }: { kind: string; size?: number; color?: string; sw?: number }) {
  return (
    <Svg
      markup={`<svg width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true" style="display:block"><path d="${glyphPath(kind, 0, 0, 1)}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/></svg>`}
    />
  );
}

// ---------------------------------------------------------------- icons (lib.py TOOLS, facts.py INSTR)
type Poly = [number, number][];
const circ = (cx: number, cy: number, r: number, n = 16): Poly =>
  Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.cos((2 * Math.PI * i) / n), cy + r * Math.sin((2 * Math.PI * i) / n)]);
const TOOLS: Record<string, Poly[]> = {
  separate: [[[8, 22], [40, 22], [38, 30], [32, 37], [24, 40], [16, 37], [10, 30], [8, 22]], [[17, 43], [31, 43]], [[26, 24], [38, 6]]],
  fuse: [[[9, 13], [39, 13], [35, 32], [29, 37], [19, 37], [13, 32], [9, 13]], [[9, 13], [5, 9]], [[39, 13], [43, 9]], [[16, 46], [19, 41], [22, 46]], [[26, 46], [29, 41], [32, 46]]],
  blend: [[[19, 5], [29, 5]], [[21, 5], [21, 18], [9, 38], [11, 43], [37, 43], [39, 38], [27, 18], [27, 5]], [[14, 31], [34, 31]]],
  cases: [[[24, 5], [24, 21]], [[24, 21], [10, 37]], [[24, 21], [38, 37]], [[5, 42], [15, 42]], [[33, 42], [43, 42]]],
  catalyse: [[[27, 4], [12, 26], [23, 26], [20, 44], [36, 20], [25, 20], [27, 4]]],
  assume: [[[12, 41], [12, 22], [15, 13], [24, 9], [33, 13], [36, 22], [36, 41]], [[7, 41], [41, 41]], [[21, 9], [21, 5], [27, 5], [27, 9]]],
  // Alembic (→I): a still: cucurbit, domed head, beak running down into a receiver
  alembic: [[[7, 42], [7, 31], [11, 25], [22, 25], [26, 31], [26, 42], [7, 42]], [[12, 25], [12, 16], [16, 9], [22, 9], [26, 15], [26, 25]], [[26, 15], [37, 28]], circ(39, 35, 6, 12)],
  // Calcination (¬I): a crucible over a flame, burnt down to ash
  calcine: [[[10, 9], [38, 9], [33, 30], [15, 30], [10, 9]], [[15, 22], [33, 22]], [[16, 45], [19, 37], [22, 45]], [[26, 45], [29, 37], [32, 45]]],
  negate: [circ(24, 24, 15), [[8, 40], [40, 8]]],
  pelican: [circ(24, 32, 12), [[24, 20], [24, 5]], [[24, 10], [36, 10], [41, 19], [36, 30]], [[24, 10], [12, 10], [7, 19], [12, 30]]],
};
export function ToolIcon({ k, size = 26, color = THEME.TXT }: { k: string; size?: number; color?: string }) {
  // Opus 5's icons (Putrefaction, Multiplication, Descension, Precipitation) and Opus 6's (Sublimation,
  // Cibation forth/back) are the designer's path strings
  // Rectification (Opus 8, tool key 'purify'): the designer's new rail icon, two jars lifted and an arrow down to the thing
  // Opus 9: Decantation (∀E, the pour) and Distillation (∀I, the whitening): the designer's rail icons (qTincture)
  const d = (k === 'purify' ? REDUCTION_ICON_PATH : k === 'decant' ? Q_TOOL_PATHS.pour : k === 'distil' ? Q_TOOL_PATHS.whiten : k === 'volatilise' ? Q_TOOL_PATHS.tinge : k === 'fix' ? Q_TOOL_PATHS.witness : undefined) ?? W5_TOOL_PATHS[k as W5Tool] ?? W6_TOOL_PATHS[k as W6Tool] ?? W8_TOOL_PATHS[k as W8Tool] ?? (TOOLS[k] ?? []).map((ln) => 'M' + ln.map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L')).join('');
  return (
    <Svg
      markup={`<svg width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true" style="display:block;flex:none"><path d="${d}" fill="none" stroke="${color}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`}
    />
  );
}

const INSTR: Record<string, string> = {
  colour: 'M22 36L32 16L42 36Z M32 36V41 M25 41H39 M9 42V28 M6 42H12 M9 28C6 24 11 22 9 17C13 21 12 25 9 28',
  lustre: 'M8 40L27 21 M27 21L33 14Q40 9 38 17L31 24Z M5 43L11 37',
  element: 'M15 42V17L24 8L33 17V42Z M11 42H37 M20 42V34H28V42 M22 22H26',
  fineness: 'M7 15H41V35H7Z M13 21H27 M13 27H21 M31 22L35 29',
  hardness: 'M10 38L32 16 M30 12L38 20L34 24L26 16Z M14 32L18 36 M18 28L22 32 M22 24L26 28',
  light: 'M9 10H39V41H9Z M24 10V41 M31 25A2 2 0 1 1 31 25.1 M17 25A2 2 0 1 1 17 25.1',
  recall: 'M10 8H34L38 12V40H10Z M16 18H32 M16 25H32 M16 32H26',
  book: 'M8 10Q16 6 24 10Q32 6 40 10V40Q32 36 24 40Q16 36 8 40Z M24 10V40',
};
export function InstrIcon({ k, size = 26, color = THEME.TXT }: { k: string; size?: number; color?: string }) {
  return (
    <Svg
      markup={`<svg width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true" style="display:block;flex:none"><path d="${INSTR[k] ?? ''}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`}
    />
  );
}

export function Star({ on = true, size = 20 }: { on?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17l-6.1 3.4 1.5-6.8L2.2 9l6.9-.7z"
        fill={on ? THEME.GOLD : 'none'}
        stroke={on ? THEME.GOLD : '#5E536B'}
        strokeWidth={1.5}
      />
    </svg>
  );
}

export function Lock({ size = 16, color = THEME.MUTED }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 11h12v9H6zM9 11V8a3 3 0 016 0v3" fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" />
    </svg>
  );
}
