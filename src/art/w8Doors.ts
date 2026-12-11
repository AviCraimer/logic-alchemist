/**
 * Opus 8: the Sealed Doors OPEN (OPUS8-DESIGN.md §2).
 *
 * Door I (¬¬A ⊢ A, found after 5.6) opens on the win of 8.1; Door II (A → B ⊢ ¬A ∨ B, found after 7.8)
 * opens on the win of 8.4. Same oak door, stone arch and 100×130 grid as w5Grimoire.sealedDoorSvg, so the
 * door the player met in Opus 5 / 7 is visibly the one that opens.
 *
 *  - sealedDoorOpenSvg(width, { door, state }): state
 *        'sealed'   the door as found (Door II's wax is stamped → ∨ instead of ¬¬: see open question)
 *        'cracked'  a still: the wax split by a bright crack, light leaking round the leaf
 *        'opening'  the animated markup: closed leaf, wax and crack in classed groups (w8leaf, w8wax,
 *                   w8waxL, w8waxR, w8crack, w8light, w8gift), driven by assets/w8.css (2.4 s, once).
 *                   Under prefers-reduced-motion the CSS shows the 'open' end frame with a 0.3 s fade.
 *        'open'     the end still: the leaf swung in against the left jamb, the broken wax on the
 *                   threshold, gold light in the doorway, and the door's gift standing in it
 *                   (Door I: the Purification card; Door II: the two plates locked into one bond)
 *  - doorBadgeSvg(door, open, size): the 34 px Grimoire-page entry icon, sealed or open (lod drawing).
 *  - DOOR_OPEN_COPY: the one-off screen and Grimoire entry text for both doors.
 *
 * Deterministic, no ids, gradients, <text> or images; aria-hidden unless labelled.
 */
import { THEME, blob, circle, f1, glyphPath, sparkle } from './svg';
import { SEAL_GOLD, SEAL_GOLD_D, SEAL_GOLD_HI } from './w4Retorts';
import { W8_TOOL_PATHS } from './w8Tools';

export type DoorNo = 1 | 2;
export type DoorOpenState = 'sealed' | 'cracked' | 'opening' | 'open';
export const DOOR_OPEN_STATES: readonly DoorOpenState[] = ['sealed', 'cracked', 'opening', 'open'];

const OAK = '#5A3B24';
const OAK_D = '#3A2616';
const OAK_HI = '#7A5233';
const IRON = '#3E3A45';
const IRON_HI = '#6E6878';
const STONE_ARCH = '#4A4356';
const LIGHT = '#FFE9B0';

export const DOOR_OPEN_COPY = {
  1: {
    kicker: 'Grimoire · a Sealed Door opens',
    title: 'The Sealed Door opens',
    law: '¬¬A ⊢ A',
    lead: 'Two jars, one inside the other, give back the thing itself. The Stone took them apart.',
    payoff: 'The door was never locked by a law you lacked. It was waiting for the Stone.',
    gift: 'Purification is in your recipe box: a basic card, not a shortcut. Par counts it.',
    entryOpen: 'Opened in 8.1 with the Stone. Two jars, one inside the other, give back the thing itself.',
    entrySealed: 'Beyond your art for now: it opens in Opus 8.',
    done: 'Take the card',
  },
  2: {
    kicker: 'Grimoire · a Sealed Door opens',
    title: 'The second door opens',
    law: 'A → B ⊢ ¬A ∨ B',
    lead: 'The recipe has become a dumbbell. The plate from 7.8 slides in beside this one, and they lock.',
    payoff: 'A recipe and its dumbbell are one thing, said two ways.',
    gift: 'Material implication: (A → B) ↔ (¬A ∨ B). The Constructors can only walk this bond one way.',
    entryOpen: 'Opened in 8.4. A recipe and its dumbbell are one thing, said two ways; the Constructors walk it one way only.',
    entrySealed: 'Beyond your art for now: it opens in Opus 8.',
    done: 'Lock the bond',
  },
} as const;

const aria = (label?: string) => (label ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"');

/** the stone arch around the doorway (behind everything) */
function arch(lod: boolean): string {
  let out = `<path d="${blob(50, 125, 46, 4, 91)}" fill="#0B0910" opacity=".6"/>`;
  out += `<path d="M4 126V50Q4 6 50 6Q96 6 96 50V126H84V52Q84 18 50 18Q16 18 16 52V126Z" fill="${STONE_ARCH}" stroke="#1E1A27" stroke-width="2" stroke-linejoin="round"/>`;
  if (!lod) {
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI + (i * Math.PI) / 8;
      out += `<path d="M${f1(50 + 34 * Math.cos(a))} ${f1(52 + 34 * Math.sin(a))}L${f1(50 + 46 * Math.cos(a))} ${f1(52 + 46 * Math.sin(a))}" stroke="#2E2838" stroke-width="1.4"/>`;
    }
    out += `<path d="M4 76H16M84 76H96M4 102H16M84 102H96" stroke="#2E2838" stroke-width="1.4"/>`;
  }
  return out;
}

const DOORWAY = 'M16 126V52Q16 18 50 18Q84 18 84 52V126Z';

/** the lit doorway: dark first, then warm light, rays, floor glow */
function doorwayLight(lod: boolean, k = 1): string {
  let out = `<path d="${DOORWAY}" fill="#FFF6DC" opacity="${f1(0.9 * k)}"/>`;
  out += `<path d="M22 126V56Q22 26 50 26Q78 26 78 56V126Z" fill="${LIGHT}" opacity="${f1(0.9 * k)}"/>`;
  out += `<ellipse cx="50" cy="70" rx="24" ry="34" fill="#FFFFFF" opacity="${f1(0.55 * k)}"/>`;
  if (!lod) {
    // rays out of the doorway, onto the arch and floor
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (1.08 + (i * 0.84) / 8);
      out += `<path d="M${f1(50 + 30 * Math.cos(a))} ${f1(64 + 30 * Math.sin(a))}L${f1(50 + 52 * Math.cos(a))} ${f1(64 + 52 * Math.sin(a))}" stroke="${SEAL_GOLD_HI}" stroke-width="2.2" stroke-linecap="round" opacity="${f1(0.55 * k)}"/>`;
    }
    out += `<path d="M10 126Q50 134 90 126Q70 140 50 140Q30 140 10 126Z" fill="${LIGHT}" opacity="${f1(0.45 * k)}"/>`;
  }
  return out;
}

/** what stands in the open doorway: Door I the Purification card, Door II the bond of two plates */
function gift(door: DoorNo, lod: boolean): string {
  let out = '';
  if (door === 1) {
    // a small parchment card, tilted a touch, the Purification icon in ink and a gold rule under it
    out += `<g transform="rotate(-4 50 74)">`;
    out += `<rect x="36" y="54" width="28" height="38" rx="3" fill="${THEME.PARCH}" stroke="${SEAL_GOLD}" stroke-width="1.6"/>`;
    out += `<g transform="translate(38.5 57) scale(.48)"><path d="${W8_TOOL_PATHS.purify}" fill="none" stroke="${THEME.INKC}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></g>`;
    if (!lod) out += `<path d="M41 85H59M44 88.5H56" stroke="${THEME.INKM}" stroke-width="1.2" stroke-linecap="round"/>`;
    out += `</g>`;
  } else {
    // two small plates, an alembic (→) and a dumbbell (∨), and a gold link locking them
    out += `<rect x="25" y="60" width="22" height="26" rx="2.5" fill="${THEME.PARCH}" stroke="${SEAL_GOLD}" stroke-width="1.5"/>`;
    out += `<rect x="53" y="60" width="22" height="26" rx="2.5" fill="${THEME.PARCH}" stroke="${SEAL_GOLD}" stroke-width="1.5"/>`;
    out += `<path d="${glyphPath('imp', 27.5, 64, 0.43)}${glyphPath('or', 55.5, 64, 0.43)}" fill="none" stroke="${THEME.INKC}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;
    out += `<path d="M43 73H57" stroke="${SEAL_GOLD_D}" stroke-width="5" stroke-linecap="round"/><path d="M43 73H57" stroke="${SEAL_GOLD}" stroke-width="3" stroke-linecap="round"/>`;
    out += `<rect x="45" y="69" width="10" height="8" rx="4" fill="none" stroke="${SEAL_GOLD}" stroke-width="2"/>`;
  }
  if (!lod) out += sparkle(68, 50, 4, '#FFFFFF', 0.95) + sparkle(31, 92, 3, '#FFFFFF', 0.85);
  return out;
}

/** the wax seal's stamp: Door I ¬¬, Door II → over ∨ */
function stamp(door: DoorNo, cx: number, cy: number, lod: boolean): string {
  const sw = lod ? 2.6 : 2.1;
  const d = door === 1 ? glyphPath('not', cx - 11.8, cy - 6.5, 0.3) + glyphPath('not', cx + 0.6, cy - 6.5, 0.3) : glyphPath('imp', cx - 6, cy - 11, 0.3) + glyphPath('or', cx - 6, cy - 1.5, 0.3);
  return `<path d="${d}" fill="none" stroke="${THEME.WAXINK}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

/** the closed leaf with its bands, lock plate and ring (no wax) */
function leafClosed(lod: boolean): string {
  let out = `<path d="${DOORWAY}" fill="${OAK}" stroke="${OAK_D}" stroke-width="2"/>`;
  if (!lod) out += `<path d="M27.5 26V126M39 20V126M50 18V126M61 20V126M72.5 26V126" stroke="${OAK_D}" stroke-width="1.4" opacity=".8"/>`;
  if (!lod) out += `<path d="M21 46Q22 34 30 27M33 70V112M57 40V64M68 78V118" stroke="${OAK_HI}" stroke-width="1.1" stroke-linecap="round" opacity=".55"/>`;
  for (const y of [40, 104]) {
    out += `<path d="M16 ${y}H84V${y + 8}H16Z" fill="${IRON}" stroke="#1E1A27" stroke-width="1.2"/>`;
    out += `<path d="M17 ${y + 2}H83" stroke="${IRON_HI}" stroke-width="1" opacity=".7"/>`;
    if (!lod) for (const x of [22, 36, 64, 78]) out += `<circle cx="${x}" cy="${y + 4}" r="1.6" fill="${IRON_HI}"/>`;
  }
  out += `<path d="M38 62H62V92H38Z" fill="${IRON}" stroke="#1E1A27" stroke-width="1.6"/>`;
  out += `<path d="M39 63.5H61" stroke="${IRON_HI}" stroke-width="1" opacity=".8"/>`;
  out += `<path d="M70 70A5 5 0 1 1 70 80" fill="none" stroke="${IRON_HI}" stroke-width="2.2" stroke-linecap="round"/>`;
  out += circle(70, 70, 1.8, IRON);
  return out;
}

/** the leaf swung inward against the left jamb: a narrow dark slab in perspective */
function leafOpen(lod: boolean): string {
  let out = `<path d="M16 126V52Q16 30 26 22L31 26Q27 34 27 54V121Z" fill="${OAK_D}" stroke="#24170C" stroke-width="1.6" stroke-linejoin="round"/>`;
  out += `<path d="M16 41L27 42.5V49L16 48Z M16 105L27 104V110L16 112Z" fill="${IRON}"/>`;
  if (!lod) out += `<path d="M21 34V122" stroke="${OAK}" stroke-width="1.2" opacity=".8"/><path d="M28.5 30V122" stroke="${SEAL_GOLD_HI}" stroke-width="1.2" opacity=".7"/>`;
  return out;
}

/** the wax seal, whole (with ribbons), as on the 5.6 door */
function waxWhole(door: DoorNo, lod: boolean): string {
  let out = '';
  if (!lod) out += `<path d="M44 84L39 100L44 97L46 102L49 86ZM56 84L61 100L56 97L54 102L51 86Z" fill="#6E1E18" stroke="${THEME.WAXD}" stroke-width="1"/>`;
  out += `<path d="${blob(50, 77, 14, 13.5, 93, 11, 0.08)}" fill="${THEME.WAX}" stroke="${THEME.WAXD}" stroke-width="1.6"/>`;
  out += `<circle cx="50" cy="77" r="10" fill="none" stroke="${THEME.WAXD}" stroke-width="1.1" opacity=".7"/>`;
  out += stamp(door, 50, 77, lod);
  if (!lod) out += `<path d="M41 72Q43 67.5 48 66.5" fill="none" stroke="#C25A4E" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>`;
  return out;
}

/** the bright crack across the wax (a zig-zag from top to bottom) */
const CRACK = 'M51 63.5L48 70L52.5 74L47.5 79L51.5 84L49 90.5';
function crack(): string {
  return (
    `<path d="${CRACK}" fill="none" stroke="${LIGHT}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/>` +
    `<path d="${CRACK}" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`
  );
}

/** the two halves of the broken wax, fallen on the threshold */
function waxFallen(): string {
  return (
    `<g transform="rotate(-28 34 121)"><path d="M34 112A9 8.5 0 0 0 34 129L36 125L33 121L36 116Z" fill="${THEME.WAX}" stroke="${THEME.WAXD}" stroke-width="1.3"/></g>` +
    `<g transform="rotate(22 68 122)"><path d="M67 113A9 8.5 0 0 1 67 130L64.5 126L68 122L65 117Z" fill="${THEME.WAX}" stroke="${THEME.WAXD}" stroke-width="1.3"/></g>`
  );
}

/** light leaking round a closed leaf (cracked still / start of the opening) */
function leak(): string {
  return `<path d="${DOORWAY}" fill="none" stroke="${LIGHT}" stroke-width="3" opacity=".75"/><path d="M50 18V126" stroke="${LIGHT}" stroke-width="1.2" opacity=".5"/>`;
}

export function sealedDoorOpenSvg(width: number, opts: { door?: DoorNo; state?: DoorOpenState; label?: string } = {}): string {
  const door: DoorNo = opts.door === 2 ? 2 : 1;
  const state: DoorOpenState = DOOR_OPEN_STATES.includes(opts.state as DoorOpenState) ? (opts.state as DoorOpenState) : 'sealed';
  const lod = width < 70;
  let out = arch(lod);
  const threshold = `<path d="M10 126H90V130H10Z" fill="#3A3346"/>`;
  if (state === 'sealed') {
    out += leafClosed(lod) + waxWhole(door, lod) + threshold;
  } else if (state === 'cracked') {
    out += leak() + leafClosed(lod) + waxWhole(door, lod) + crack() + threshold;
  } else if (state === 'open') {
    out += `<path d="${DOORWAY}" fill="#2A2018"/>` + doorwayLight(lod) + gift(door, lod) + leafOpen(lod) + threshold + waxFallen();
  } else {
    // 'opening': every layer present; assets/w8.css sequences them
    out += `<path d="${DOORWAY}" fill="#2A2018"/>`;
    out += `<g class="w8light">${doorwayLight(lod)}</g>`;
    out += `<g class="w8gift">${gift(door, lod)}</g>`;
    out += `<g class="w8leaf">${leafClosed(lod)}</g>`;
    out += `<g class="w8leafopen">${leafOpen(lod)}</g>`;
    out += threshold;
    out += `<g class="w8wax"><g class="w8waxL">${waxHalf(lod, 'L')}</g><g class="w8waxR">${waxHalf(lod, 'R')}</g><g class="w8stamp">${stamp(door, 50, 77, lod)}</g><g class="w8crack">${crack()}</g></g>`;
  }
  const h = (width * 130) / 100;
  return `<svg width="${f1(width)}" height="${f1(h)}" viewBox="0 0 100 130" ${aria(opts.label)} focusable="false" class="w8door ${state}" data-state="${state}" data-door="${door}" style="display:block;overflow:visible">${out}</svg>`;
}

/** one half of the wax (cut along the crack line), with its ribbon, for the falling animation */
function waxHalf(lod: boolean, side: 'L' | 'R'): string {
  // no clip paths: each half is its own outline, the seal's disc split along CRACK; the stamp is a separate
  // group (w8stamp) over both halves that fades as the crack opens
  const L = 'M51 63.5L48 70L52.5 74L47.5 79L51.5 84L49 90.5Q37 90 36.5 77Q37 64 51 63.5Z';
  const R = 'M51 63.5L48 70L52.5 74L47.5 79L51.5 84L49 90.5Q63 90 63.5 77Q63 64 51 63.5Z';
  let out = '';
  if (!lod) out += side === 'L' ? `<path d="M44 84L39 100L44 97L46 102L49 86Z" fill="#6E1E18" stroke="${THEME.WAXD}" stroke-width="1"/>` : `<path d="M56 84L61 100L56 97L54 102L51 86Z" fill="#6E1E18" stroke="${THEME.WAXD}" stroke-width="1"/>`;
  out += `<path d="${side === 'L' ? L : R}" fill="${THEME.WAX}" stroke="${THEME.WAXD}" stroke-width="1.6" stroke-linejoin="round"/>`;
  if (side === 'L' && !lod) out += `<path d="M41 72Q43 67.5 48 66.5" fill="none" stroke="#C25A4E" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>`;
  return out;
}

/** the Grimoire page entry's icon: the door sealed, or open with light (34 px default) */
export function doorBadgeSvg(door: DoorNo, open: boolean, size = 34, opts: { label?: string } = {}): string {
  return sealedDoorOpenSvg(size, { door, state: open ? 'open' : 'sealed', ...(opts.label ? { label: opts.label } : {}) });
}
