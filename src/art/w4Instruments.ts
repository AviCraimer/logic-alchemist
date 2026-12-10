/**
 * World 4 instruments, drawn as small illustrations (the line icons for the test list
 * already exist: InstrIcon 'fineness' / 'hardness' in ui/Art.tsx).
 *
 *  - touchstoneSvg:     the black touchstone with a rubbed streak; the streak's colour shows the
 *                       grade (base: dull brass, middling: pale gold, fine: bright gold). No streak = idle.
 *  - jewellersFileSvg:  a steel file with a wooden handle and a stone chip; nail / file leave a
 *                       scratch, hard throws sparks and leaves the chip unmarked. No mark = idle.
 *  - bundleIconSvg:     line icon (48 grid, the TOOLS / INSTR stroke style) for recalling several
 *                       facts into one flask: one round flask holding three facts. ("bundle" is an
 *                       internal name only; the player never sees the word. The line's rule label is
 *                       "Recalled facts".)
 *  - unlockRaysSvg:     the faint gold sunburst behind the icon tile of the "new test unlocked" banner.
 *
 * Used by the "new test unlocked" banner (after 3.6, 3.11), the recall-several-facts unlock (after 4.5)
 * and optionally the test result moment. Deterministic, THEME colours, no fonts.
 */
import { THEME, blob, circle, f1, sparkle } from './svg';

export type Fineness = 'base' | 'middling' | 'fine';
export type Hardness = 'nail' | 'file' | 'hard';

export const STREAK: Record<Fineness, string> = { base: '#8C6A3A', middling: '#D9B25A', fine: '#F7D774' };

const wrap = (size: number, vb: string, inner: string, label?: string) => {
  const a = label ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"';
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="${vb}" ${a} focusable="false" style="display:block;overflow:visible">${inner}</svg>`;
};

// ---------------------------------------------------------------- touchstone
export function touchstoneSvg(size: number, opts: { streak?: Fineness | null; label?: string } = {}): string {
  let out = `<path d="${blob(50, 86, 38, 5, 23)}" fill="#0B0910" opacity=".6"/>`;
  // the slab: a thick, slightly irregular black stone seen from above at an angle
  const top = 'M14 34Q15 27 22 26L80 22Q88 22 88 29L87 62Q86 68 79 69L21 72Q14 72 13 66Z';
  const side = 'M13 66Q14 72 21 72L79 69Q86 68 87 62L87 70Q86 77 79 78L21 81Q13 81 13 74Z';
  out += `<path d="${side}" fill="#121017" stroke="#5E536B" stroke-width="1.6" stroke-linejoin="round"/>`;
  out += `<path d="${top}" fill="#24212C" stroke="#5E536B" stroke-width="1.8" stroke-linejoin="round"/>`;
  // grain and a bevel highlight
  out += `<path d="M22 31L80 27.5" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity=".14"/>`;
  out += `<path d="M24 58Q40 55 52 58T78 55" fill="none" stroke="#3A3546" stroke-width="1.2"/>`;
  out += `<path d="M30 40Q46 37 58 41" fill="none" stroke="#3A3546" stroke-width="1"/>`;
  const s = opts.streak;
  if (s) {
    const c = STREAK[s];
    // the rubbed streak: a few overlapping, slightly ragged strokes
    for (const [dy, w, op] of [[0, 7, 0.9], [-2.4, 3, 0.7], [2.6, 2.6, 0.6]] as const)
      out += `<path d="M28 ${f1(50 + dy)}Q42 ${f1(44 + dy)} 56 ${f1(47 + dy)}T76 ${f1(42 + dy)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" opacity="${op}"/>`;
    if (s === 'fine') out += sparkle(70, 38, 5, '#FFF6D0', 0.95) + sparkle(40, 42, 3, '#FFF6D0', 0.8);
  }
  // touch needle lying across the corner, gold tip
  out += `<path d="M58 90L92 74" stroke="#8F99A8" stroke-width="2.6" stroke-linecap="round"/>`;
  out += `<path d="M86.5 76.6L92 74" stroke="${THEME.GOLD}" stroke-width="3.2" stroke-linecap="round"/>`;
  out += circle(58, 90, 2.6, '#8F99A8');
  return wrap(size, '0 0 100 100', out, opts.label);
}

// ---------------------------------------------------------------- jeweller's file
export function jewellersFileSvg(size: number, opts: { mark?: Hardness | null; label?: string } = {}): string {
  let out = `<path d="${blob(48, 88, 36, 5, 31)}" fill="#0B0910" opacity=".6"/>`;
  // stone chip under the file tip
  out += `<path d="M58 72L66 60L82 58L90 68L84 82L66 84Z" fill="#B3A9C4" stroke="#4B4060" stroke-width="1.8" stroke-linejoin="round"/>`;
  out += `<path d="M66 60L70 70L84 82M70 70L90 68" fill="none" stroke="#8C7FA8" stroke-width="1.1" opacity=".8"/>`;
  const m = opts.mark;
  if (m === 'nail' || m === 'file') {
    out += `<path d="M64 76L82 66" stroke="#4B4060" stroke-width="${m === 'nail' ? 3 : 2.2}" stroke-linecap="round"/>`;
    if (m === 'nail') out += `<path d="M67 79L84 70" stroke="#4B4060" stroke-width="2" stroke-linecap="round"/>`;
  }
  if (m === 'hard') {
    out += sparkle(62, 56, 4.5, THEME.GOLD) + sparkle(54, 62, 3, '#FFE27A') + sparkle(70, 50, 2.6, '#FFE27A');
    out += `<path d="M60 64L52 58M62 61L58 52M57 66L48 66" stroke="#FFE27A" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>`;
  }
  // the file: blade from handle (lower left) to tip, resting on the chip
  out += `<g transform="rotate(-34 40 56)">`;
  out += `<rect x="6" y="50" width="26" height="12" rx="5" fill="#8A6A3A" stroke="#4A3420" stroke-width="1.6"/>`;
  out += `<path d="M10 53.5H28" stroke="#B08A50" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>`;
  out += `<rect x="31" y="51" width="6" height="10" rx="1.5" fill="${THEME.GOLD}" stroke="#7A5A22" stroke-width="1.2"/>`;
  out += `<path d="M37 52.5H86L92 56L86 59.5H37Z" fill="#8F99A8" stroke="#3A404C" stroke-width="1.6" stroke-linejoin="round"/>`;
  let teeth = '';
  for (let x = 41; x < 86; x += 3.4) teeth += `M${f1(x)} 53.2L${f1(x + 2.4)} 58.8`;
  out += `<path d="${teeth}" stroke="#4B5260" stroke-width="1" opacity=".85"/>`;
  out += `<path d="M38 53.6H84" stroke="#FFFFFF" stroke-width="1" opacity=".35"/>`;
  out += `</g>`;
  return wrap(size, '0 0 100 100', out, opts.label);
}

// ---------------------------------------------------------------- bundle line icon
/** 48-grid path in the InstrIcon / ToolIcon stroke style: round flask, three facts inside */
export const BUNDLE_ICON_PATH =
  'M19 5H29 M21 5V15 M27 5V15 M21 15Q7 20 7 31Q7 43 24 43Q41 43 41 31Q41 20 27 15 ' +
  'M12 32a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0 -6.4 0 M20.8 32a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0 -6.4 0 M29.6 32a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0 -6.4 0';

export function bundleIconSvg(size = 26, color: string = THEME.TXT): string {
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 48 48" aria-hidden="true" focusable="false" style="display:block;flex:none"><path d="${BUNDLE_ICON_PATH}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

// ---------------------------------------------------------------- banner sunburst
/** faint gold rays from the centre, for the unlock banner's icon tile (square) */
export function unlockRaysSvg(size: number, rays = 14): string {
  let d = '';
  for (let k = 0; k < rays; k++) {
    const a0 = (2 * Math.PI * k) / rays;
    const a1 = a0 + Math.PI / rays;
    d += `M50 50L${f1(50 + 80 * Math.cos(a0))} ${f1(50 + 80 * Math.sin(a0))}L${f1(50 + 80 * Math.cos(a1))} ${f1(50 + 80 * Math.sin(a1))}Z`;
  }
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 100 100" aria-hidden="true" focusable="false" style="display:block;overflow:hidden"><path d="${d}" fill="${THEME.GOLD}" opacity=".08"/></svg>`;
}
