/**
 * Opus 7: wet ink, the dashed (untrusted) line.
 *
 * A wet-ink line is the words of a mask copied straight onto the sheet before anyone has weighed them
 * (rule CLAIM, "wet ink: the Lion"). On the sheet it is:
 *   - a dashed frame in wet-ink blue (WET), with rounded, quill-like dashes (CSS .w7wet, assets/w7.css);
 *   - its art desaturated and faintly sheened, as ink that has not dried (CSS filter + a slow shimmer);
 *   - a glossy ink blot in the gutter (wetBlotSvg 'source'), and the justification "wet ink · the Lion".
 * Taint: a line that cites a wet line directly is wet too (wetBlotSvg 'smear', justification adds
 * "wet: cites 1"). A seal counts only through its LAST line; its assumption is never wet, so a seal with
 * a wet scratch line inside still closes dry unless its last line is wet (taintedLines below is the
 * reference rule, as engine.py).
 * Wet lines never enter the codex, never decipher a sign and never satisfy the goal.
 * At the win, the rocker blotter (blotterSvg) rolls over each wet line; the line fades to a pale stain
 * (blotStainSvg), collapses, and the numbers close up (blottedNumbering).
 *
 * No ids, gradients, text or images; deterministic; aria-hidden.
 */
import { THEME, blob, f1 } from './svg';

/** wet-ink blue (frame, icon) and its dark */
export const WET = '#7E9BD8';
export const WET_D = '#34466E';
export const WET_GLOSS = '#C8D6F4';

export interface InkLine {
  /** line number (1-based) */
  n: number;
  /** a CLAIM ("copy the words") line, or the pre-placed wet ink of 7.3 */
  claim?: boolean;
  /** lines cited directly */
  cites?: readonly number[];
  /** seals cited, as [first, last] line ranges: only the last line counts */
  seals?: readonly (readonly [number, number])[];
}

/** the set of wet (dashed) line numbers: claims, and anything citing a wet line directly (seals: last line only) */
export function taintedLines(lines: readonly InkLine[]): Set<number> {
  const wet = new Set<number>();
  for (const l of [...lines].sort((a, b) => a.n - b.n)) {
    if (l.claim) wet.add(l.n);
    else if ((l.cites ?? []).some((c) => wet.has(c)) || (l.seals ?? []).some(([, last]) => wet.has(last))) wet.add(l.n);
  }
  return wet;
}

/** after blotting: old line number → new line number (wet lines map to null) */
export function blottedNumbering(count: number, wet: ReadonlySet<number>): (number | null)[] {
  const out: (number | null)[] = [null];
  let k = 0;
  for (let n = 1; n <= count; n++) out.push(wet.has(n) ? null : ++k);
  return out;
}

/** the justification text for a wet line */
export function wetJustification(speaker: string, citesWet: readonly number[] = []): { rule: string; name: string } {
  if (!citesWet.length) return { rule: 'wet ink', name: speaker };
  return { rule: 'wet', name: `cites ${citesWet.join(', ')}` };
}

export const WET_COPY = {
  chip: 'wet ink',
  goalWet: "Wet ink doesn't count: prove it in dry ink.",
  codexNo: 'Wet ink never goes in your codex.',
  sealDry: (last: number) => `The seal closes dry: its last line (${last}) is dry.`,
  sealWet: (last: number) => `The seal closes wet: its last line (${last}) is wet.`,
  blotted: (n: number) => (n === 1 ? 'One wet line blotted. The numbers close up.' : `${n} wet lines blotted. The numbers close up.`),
  firstTime: 'The scribe was too quick: these are only the words. Anything that cites wet ink is wet too. Let it dry first.',
  parSolid: 'Par counts dry lines only.',
  parAll: 'Par counts every line, wet ink too.',
} as const;

// ---------------------------------------------------------------- the gutter blot
/** a glossy ink blot: 'source' (the wet line itself) or 'smear' (a line tainted through a cite) */
export function wetBlotSvg(kind: 'source' | 'smear' = 'source', size = 18): string {
  let out = '';
  if (kind === 'source') {
    out += `<path d="${blob(24, 25, 15, 13.5, 7, 12, 0.16)}" fill="${WET_D}"/>`;
    out += `<path d="${blob(24, 25, 11, 9.5, 8, 10, 0.12)}" fill="#4A62A0"/>`;
    out += `<circle cx="40" cy="12" r="3.4" fill="${WET_D}"/><circle cx="9" cy="38" r="2.4" fill="${WET_D}"/>`;
    out += `<path d="M17 19Q20 16 25 16.5" fill="none" stroke="${WET_GLOSS}" stroke-width="2.6" stroke-linecap="round" opacity=".85"/>`;
  } else {
    out += `<path d="M7 31Q14 20 26 22Q36 23 42 15Q40 27 30 31Q18 35 7 31Z" fill="${WET_D}" opacity=".85"/>`;
    out += `<path d="M14 28Q22 24 30 25" fill="none" stroke="${WET_GLOSS}" stroke-width="2" stroke-linecap="round" opacity=".6"/>`;
  }
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 48 48" aria-hidden="true" focusable="false" style="display:block;flex:none">${out}</svg>`;
}

/** 48-grid line icon: a quill with a drop at the nib ("Copy the words", the wet-ink chip) */
export const WET_ICON_PATH = 'M38 5Q22 10 15 30L13 36M38 5Q36 20 19 32M23 24L30 19M12 40L8 44M31 37Q34 41.5 34 43.5A3 3 0 0 1 28 43.5Q28 41.5 31 37Z';
export function wetInkIconSvg(size = 22, color: string = WET): string {
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 48 48" aria-hidden="true" focusable="false" style="display:block;flex:none"><path d="${WET_ICON_PATH}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

// ---------------------------------------------------------------- blotting
/** the rocker blotter (side view): a brass knob, a walnut top and a curved foot of pink blotting paper */
export function blotterSvg(width = 120): string {
  const h = width * 0.5;
  let out = '';
  out += `<path d="M8 40Q60 62 112 40L112 34H8Z" fill="#E8B9B0" stroke="${THEME.INKC}" stroke-width="2" stroke-linejoin="round"/>`;
  out += `<path d="M14 42Q60 58 106 42" fill="none" stroke="${WET_D}" stroke-width="2.4" stroke-dasharray="7 5" stroke-linecap="round" opacity=".55"/>`;
  out += `<path d="M6 34Q6 24 16 24H104Q114 24 114 34Z" fill="#6B4630" stroke="${THEME.INKC}" stroke-width="2" stroke-linejoin="round"/>`;
  out += `<path d="M14 28H106" stroke="#8C6448" stroke-width="2" stroke-linecap="round"/>`;
  out += `<path d="M52 24V16H68V24Z" fill="#B39556" stroke="${THEME.INKC}" stroke-width="2" stroke-linejoin="round"/>`;
  out += `<circle cx="60" cy="10" r="7.5" fill="#C9A04A" stroke="${THEME.INKC}" stroke-width="2"/><path d="M56 7.5Q58 5.5 61 6" fill="none" stroke="#FFF1B8" stroke-width="1.6" stroke-linecap="round"/>`;
  return `<svg width="${f1(width)}" height="${f1(h)}" viewBox="0 0 120 60" aria-hidden="true" focusable="false" style="display:block;overflow:visible">${out}</svg>`;
}

/** the pale stain a blotted line leaves for a moment (stretched to the row: preserveAspectRatio none) */
export function blotStainSvg(seed = 3): string {
  let out = `<path d="${blob(100, 20, 92, 14, seed, 18, 0.1)}" fill="${WET}" opacity=".16"/>`;
  out += `<path d="${blob(40, 22, 22, 9, seed + 1, 10, 0.2)}" fill="${WET}" opacity=".14"/>`;
  out += `<path d="${blob(150, 17, 30, 8, seed + 2, 10, 0.2)}" fill="${WET}" opacity=".12"/>`;
  return `<svg viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true" focusable="false" style="display:block;width:100%;height:100%">${out}</svg>`;
}
