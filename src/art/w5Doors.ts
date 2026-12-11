/**
 * Opus 5 choice and discussion art.
 *
 *  - threeDoorSvg(state, width): one of 5.7's Three Doors (100×140 grid). The candidate goal is shown in
 *    HTML on the plaque area (y 24–52 of the grid, see DOOR_PLAQUE), not drawn here.
 *        closed  a tall arched door of pale ash with brass studs, ready to choose
 *        right   swung open on warm gold light (the valid goal)
 *        wrong   swung open on a violet mist: the imagined counter-example waits inside
 *        dim     closed and faded (the doors not chosen once one has opened)
 *  - imaginedStoneSvg(markup, size, { over }): wraps any stone drawing (e.g. materials.species markup in a
 *    100×100 box) as an IMAGINED stone for the counter-example view: ghosted and greyed, inside a dashed
 *    thought-cloud with thought bubbles. `over` (same box) stays in full colour: the property or sign the
 *    imagined stone carries. Imagined stones never look like real bench stones.
 *  - verdictMarkSvg(kind, size): 'holds' (teal tick in a ring) / 'fails' (coral cross in a ring), for the
 *    counter-example rows "The old book's page: holds" / "This door: fails".
 *  - DISCUSS_ICON_PATH / discussIconSvg(size, color): 48-grid line icon (InstrIcon style) for the 5.3
 *    discussion card: two speech bubbles, one with a question mark.
 *
 * Deterministic, THEME colours, aria-hidden, no ids, no gradients, no text.
 */
import { THEME, blob, circle, f1, sparkle } from './svg';

export type DoorState = 'closed' | 'right' | 'wrong' | 'dim';
export const DOOR_STATES: readonly DoorState[] = ['closed', 'right', 'wrong', 'dim'];
/** where the HTML plaque (the door's candidate goal) sits, in fractions of the door's width/height */
export const DOOR_PLAQUE = { x: 0.11, y: 0.17, w: 0.78, h: 0.3 } as const;

const ASH = '#8A6A48';
const ASH_D = '#4E3A26';
const ASH_HI = '#A8855C';
const STONE = '#4A4356';
const STONE_D = '#1E1A27';

export function threeDoorSvg(state: DoorState, width: number): string {
  const lod = width < 70;
  const s = DOOR_STATES.includes(state) ? state : 'closed';
  let out = `<path d="${blob(50, 136, 46, 4, 33)}" fill="#0B0910" opacity=".55"/>`;
  // the frame
  out += `<path d="M4 136V46Q4 4 50 4Q96 4 96 46V136H86V48Q86 14 50 14Q14 14 14 48V136Z" fill="${STONE}" stroke="${STONE_D}" stroke-width="2"/>`;
  const opening = 'M14 136V48Q14 14 50 14Q86 14 86 48V136Z';
  if (s === 'right' || s === 'wrong') {
    // what is beyond the door
    const light = s === 'right' ? '#F7D774' : '#6B5AA8';
    out += `<path d="${opening}" fill="${s === 'right' ? '#3A2A10' : '#1C1630'}"/>`;
    out += `<path d="M30 136L44 40Q50 30 56 40L70 136Z" fill="${light}" opacity="${s === 'right' ? 0.55 : 0.35}"/>`;
    out += `<path d="${blob(50, 70, 22, 30, s === 'right' ? 34 : 35, 12, 0.18)}" fill="${light}" opacity="${s === 'right' ? 0.35 : 0.3}"/>`;
    if (s === 'right') out += sparkle(38, 50, 4, '#FFF6D0') + sparkle(62, 84, 3, '#FFF6D0', 0.9) + sparkle(56, 40, 2.4, '#FFF6D0', 0.8);
    else out += `<path d="M28 100q6-5 12 0t12 0t12 0t12 0M24 116q6-5 12 0t12 0t12 0t12 0" fill="none" stroke="#B9A0FF" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>`;
    // the leaf swung inward: a narrow trapezium against the left jamb
    out += `<path d="M14 48Q14 18 28 22V128L14 136Z" fill="${ASH_D}" stroke="${STONE_D}" stroke-width="1.6" stroke-linejoin="round"/>`;
    out += `<path d="M18 40V126" stroke="${ASH}" stroke-width="1.2" opacity=".7"/>`;
  } else {
    const fade = s === 'dim';
    out += `<path d="${opening}" fill="${fade ? '#3F3428' : ASH}" stroke="${ASH_D}" stroke-width="2"/>`;
    if (!lod) out += `<path d="M32 18V136M50 14V136M68 18V136" stroke="${ASH_D}" stroke-width="1.3" opacity=".6"/>`;
    if (!lod && !fade) out += `<path d="M22 70Q24 58 28 54M40 96V124M60 76V100M76 110V128" stroke="${ASH_HI}" stroke-width="1.1" stroke-linecap="round" opacity=".7"/>`;
    // brass studs, and a ring handle
    const brass = fade ? '#6E6044' : '#C9A04A';
    for (const y of [74, 110, 128]) for (const x of [22, 41, 59, 78]) out += circle(x, y, lod ? 2 : 1.6, brass);
    out += circle(76, 92, 1.8, brass) + circle(76, 97.5, 4.5, 'none', ` stroke="${brass}" stroke-width="2"`);
    // the plaque board where the HTML goal sits
    out += `<rect x="${f1(DOOR_PLAQUE.x * 100)}" y="${f1(DOOR_PLAQUE.y * 140)}" width="${f1(DOOR_PLAQUE.w * 100)}" height="${f1(DOOR_PLAQUE.h * 140)}" rx="3" fill="${fade ? '#5A4F40' : THEME.PARCH}" stroke="${fade ? '#3F3428' : ASH_D}" stroke-width="1.6"/>`;
  }
  // threshold
  out += `<path d="M8 136H92V140H8Z" fill="#3A3346"/>`;
  const h = (width * 140) / 100;
  return `<svg width="${f1(width)}" height="${f1(h)}" viewBox="0 0 100 140" aria-hidden="true" focusable="false" style="display:block;overflow:visible${s === 'dim' ? ';opacity:.6' : ''}">${out}</svg>`;
}

// ---------------------------------------------------------------- imagined stones
export const IMAGINED_INK = '#B9A0FF';

/** wrap a stone/fact drawing (inner markup on a 100×100 box) as an imagined stone */
export function imaginedStoneSvg(inner: string, size: number, opts: { over?: string } = {}): string {
  let out = `<path d="${blob(50, 52, 47, 42, 44, 16, 0.08)}" fill="#2A2340" opacity=".85"/>`;
  out += `<path d="${blob(50, 52, 47, 42, 44, 16, 0.08)}" fill="none" stroke="${IMAGINED_INK}" stroke-width="2" stroke-dasharray="5 5" stroke-linecap="round"/>`;
  // the stone itself, ghosted and a little cooler
  // (desaturated with a CSS filter: no id needed; where filters are unsupported it is simply ghosted)
  out += `<g transform="translate(14 14) scale(.72)" opacity=".7" style="filter:grayscale(.9)">${inner}</g>`;
  // what the imagining keeps in full colour (e.g. the sign the stone carries), same 100-box coordinates
  if (opts.over) out += `<g transform="translate(14 14) scale(.72)">${opts.over}</g>`;
  // thought bubbles trailing down-left (it is imagined, not on the bench)
  out += circle(10, 92, 4, 'none', ` stroke="${IMAGINED_INK}" stroke-width="1.6"`);
  out += circle(3, 101, 2.4, 'none', ` stroke="${IMAGINED_INK}" stroke-width="1.4"`);
  out += sparkle(84, 16, 4, '#E9E4F5', 0.85);
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 100 100" aria-hidden="true" focusable="false" style="display:block;overflow:visible">${out}</svg>`;
}

/** holds (teal tick) / fails (coral cross), in a ring */
export function verdictMarkSvg(kind: 'holds' | 'fails', size: number): string {
  const col = kind === 'holds' ? THEME.TEAL : THEME.CORAL;
  let out = circle(12, 12, 10, col, ' fill-opacity=".16"') + circle(12, 12, 10, 'none', ` stroke="${col}" stroke-width="2"`);
  out +=
    kind === 'holds'
      ? `<path d="M7 12.5L10.5 16L17 8.5" fill="none" stroke="${col}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`
      : `<path d="M8 8L16 16M16 8L8 16" fill="none" stroke="${col}" stroke-width="2.6" stroke-linecap="round"/>`;
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" style="display:block;flex:none">${out}</svg>`;
}

// ---------------------------------------------------------------- discussion card icon
export const DISCUSS_ICON_PATH =
  'M5 9H29V27H15L9 33V27H5Z M19 31V35H33L39 41V35H43V17H33 ' +
  'M13.5 14.5Q13.5 11.5 17 11.5Q20.5 11.5 20.5 14.5Q20.5 17 17 18V20 M17 23.5V23.6';

export function discussIconSvg(size = 26, color: string = THEME.TXT): string {
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 48 48" aria-hidden="true" focusable="false" style="display:block;flex:none"><path d="${DISCUSS_ICON_PATH}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
