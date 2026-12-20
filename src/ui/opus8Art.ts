/**
 * Opus 8 art, as the game uses it: thin adapters over the designer's src/art/w8*.ts (the Rectification card and rail
 * icons, the Sealed Doors opening, the Grimoire emblems, the two Ways' marks (w8Ways.ts: the dry way, via sicca;
 * the wet way, via humida), the Liber Mutus plates, the finale and the secret door). Each export is one line: swap
 * it for a placeholder (or a newer drawing) here.
 */
import { DOOR_OPEN_COPY as W8_DOOR_COPY, type DoorOpenState, doorBadgeSvg, sealedDoorOpenSvg } from '../art/w8Doors';
import { type W8Shortcut, W8_GRIMOIRE, shortcutEmblemSvg } from '../art/w8Grimoire';
import {
  MUTUS_PLATE_OF,
  SECRET_COPY,
  type SecretState,
  mutusIconSvg,
  mutusPlateSvg,
  secretDoorSvg,
} from '../art/w8Stone';
import { ALKAHEST_COPY, alkahestEmblemSvg, alkahestSvg } from '../art/w8Alkahest';
import { DRY_CLOD, dryIconSvg, dryMarkSvg, twoWaysEmblemSvg, wetIconSvg, wetMarkSvg } from '../art/w8Ways';
import { WAYS_COPY } from '../levels/waysCopy';
import { STONE, STONE_D, STONE_HI, purificationEmblemSvg, purifyHowSvg } from '../art/w8Tools';

export { SECRET_COPY, W8_GRIMOIRE, WAYS_COPY };

/** the Sealed Doors' copy in the two Ways' words (the designer's w8Doors.ts DOOR_OPEN_COPY still says Purification / the Stone / the Constructors) */
export const DOOR_OPEN_COPY = {
  1: {
    ...W8_DOOR_COPY[1],
    lead: 'Two jars, one inside the other, give back the thing itself. Rectification took them apart: the dry way.',
    payoff: 'The door was never locked by a law you lacked. It was waiting for the dry way.',
    gift: 'Rectification is in your recipe box: a basic card, not a shortcut. Par counts it.',
    entryOpen: 'Opened in 8.1 by the dry way. Two jars, one inside the other, give back the thing itself.',
  },
  2: {
    ...W8_DOOR_COPY[2],
    gift: 'Material implication: (A → B) ↔ (¬A ∨ B). The wet way can only walk this bond one way.',
    entryOpen: 'Opened in 8.5. A recipe and its dumbbell are one thing, said two ways; the wet way walks it one way only.',
  },
} as const;

/** the finale after 8.10 (lead, Dec 12): the Alkahest, the universal solvent (the designer's w8Alkahest.ts) */
export const FINALE_COPY = ALKAHEST_COPY;

/** the mark of the dry way in a row's margin: 'step' (a Rectification or dry shortcut) or 'dust' (rests on one) */
export const dryWayMarkSvg = (size: number, kind: 'step' | 'dust' = 'dust') => dryMarkSvg(size, { kind });
/** the wet way's stamp (droplets in a round stamp) */
export const wetWayMarkSvg = (size: number, label?: string) => wetMarkSvg(size, label ? { label } : {});
/** the two ways' small icons (chips, lists, the 8.4 card) and the 8.4 emblem */
export const wetWayIcon = (size: number, color?: string) => wetIconSvg(size, color);
export const dryWayIcon = (size: number, color?: string) => dryIconSvg(size, color);
export const twoWaysEmblem = (size: number) => twoWaysEmblemSvg(size);
/** a Sealed Door, sealed / cracked / opening / open (Door I or II) */
export const doorOpenSvg = (width: number, door: 1 | 2, state: DoorOpenState) => sealedDoorOpenSvg(width, { door, state });
/** the Grimoire page's small door badge */
export const doorBadge = (door: 1 | 2, open: boolean, size = 34) => doorBadgeSvg(door, open, size);
/** a Grimoire shortcut's emblem (Revivification, Rebis, Inversion) */
export const shortcutEmblem = (k: W8Shortcut, size: number) => shortcutEmblemSvg(k, size);
/** the recipe id of an Opus 8 shortcut → the designer's key */
export const SHORTCUT_KEY: Record<string, W8Shortcut> = { philosophersStone: 'revive', rebis: 'rebis', inversion: 'invert' };
/** the Rectification card's emblem and its How it works picture (the designer keeps the two-jars drawing for it) */
export const rectificationEmblem = (size: number) => purificationEmblemSvg(size);
export const rectificationHow = (size: number) => purifyHowSvg(size);
/** a Liber Mutus plate for a level (8.1 the double jar, 8.4 / B.1 blank, 8.8 the serpent, 8.9 crossed; else the title plate) */
export const mutusPlate = (levelId: string, width: number, label?: string) => mutusPlateSvg(MUTUS_PLATE_OF[levelId] ?? 'title', width, label ? { label } : {});
export const mutusIcon = (size: number) => mutusIconSvg(size);
/** the finale: the Alkahest in its sealed egg */
export const finaleSvg = (size: number) => alkahestSvg(size, { label: ALKAHEST_COPY.title });
/** the Opus 8 emblem (level list heading): the Alkahest's egg in the Ouroboros */
export const opus8Emblem = (size: number, dim = false) => alkahestEmblemSvg(size, { dim });
/** B.1's secret door (a bookcase) */
export const secretDoor = (width: number, state: SecretState) => ochreStone(secretDoorSvg(width, state));
/**
 * The red Stone is gone outside 8.1 (lead, Dec 12: the player has no context for it). B.1's bookcase draws one book
 * spine in the Stone's red with a small gem (w8Stone.secretDoorSvg, not ours to edit): it is tinted the dry way's
 * ochre instead, the designer's suggested swap (WAYS-DESIGN.md, open question 5).
 */
const STONE_TO_OCHRE: [string, string][] = [
  [STONE, '#B8833F'],
  [STONE_D, DRY_CLOD],
  [STONE_HI, '#F3D3A0'],
];
export const ochreStone = (svg: string) => STONE_TO_OCHRE.reduce((s, [from, to]) => s.split(from).join(to), svg);
