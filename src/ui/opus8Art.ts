/**
 * Opus 8 art, as the game uses it: thin adapters over the designer's src/art/w8*.ts (Purification card and rail
 * icons, the Sealed Doors opening, the Grimoire emblems, the Stone mark, the Pure mark, the Liber Mutus plates,
 * the finale and the secret door). Each export is one line: swap it for a placeholder (or a newer drawing) here.
 */
import { DOOR_OPEN_COPY, type DoorOpenState, doorBadgeSvg, sealedDoorOpenSvg } from '../art/w8Doors';
import { type W8Shortcut, W8_GRIMOIRE, shortcutEmblemSvg } from '../art/w8Grimoire';
import {
  FINALE_COPY,
  MUTUS_PLATE_OF,
  SECRET_COPY,
  STONE_COPY,
  type SecretState,
  mutusIconSvg,
  mutusPlateSvg,
  opus8EmblemSvg,
  philosophersStoneSvg,
  pureMarkSvg,
  secretDoorSvg,
  stoneSpeckSvg as w8Speck,
} from '../art/w8Stone';
import { purificationEmblemSvg, purifyHowSvg } from '../art/w8Tools';

export { DOOR_OPEN_COPY, FINALE_COPY, SECRET_COPY, STONE_COPY, W8_GRIMOIRE };

/** the Stone mark in a row's margin: 'drop' (a classical step) or 'touched' (rests on one) */
export const stoneSpeckSvg = (size: number, kind: 'drop' | 'touched' = 'touched') => w8Speck(size, { kind });
/** the Pure mark (a lily in a silver ring) */
export const pureSvg = (size: number, label?: string) => pureMarkSvg(size, label ? { label } : {});
/** a Sealed Door, sealed / cracked / opening / open (Door I or II) */
export const doorOpenSvg = (width: number, door: 1 | 2, state: DoorOpenState) => sealedDoorOpenSvg(width, { door, state });
/** the Grimoire page's small door badge */
export const doorBadge = (door: 1 | 2, open: boolean, size = 34) => doorBadgeSvg(door, open, size);
/** a Grimoire shortcut's emblem (Revivification, Rebis, Inversion) */
export const shortcutEmblem = (k: W8Shortcut, size: number) => shortcutEmblemSvg(k, size);
/** the recipe id of an Opus 8 shortcut → the designer's key */
export const SHORTCUT_KEY: Record<string, W8Shortcut> = { philosophersStone: 'revive', rebis: 'rebis', inversion: 'invert' };
/** the Purification card's emblem and its How it works picture */
export const purificationEmblem = (size: number) => purificationEmblemSvg(size);
export const purifyHow = (size: number) => purifyHowSvg(size);
/** a Liber Mutus plate for a level (8.1 the double jar, 8.3 / B.1 blank, 8.7 the serpent, 8.8 crossed; else the title plate) */
export const mutusPlate = (levelId: string, width: number, label?: string) => mutusPlateSvg(MUTUS_PLATE_OF[levelId] ?? 'title', width, label ? { label } : {});
export const mutusIcon = (size: number) => mutusIconSvg(size);
/** the finale: the Stone revealed */
export const finaleSvg = (size: number) => philosophersStoneSvg(size);
/** the Opus 8 emblem (level list heading) */
export const opus8Emblem = (size: number, dim = false) => opus8EmblemSvg(size, { dim });
/** B.1's secret door (a bookcase) */
export const secretDoor = (width: number, state: SecretState) => secretDoorSvg(width, state);
