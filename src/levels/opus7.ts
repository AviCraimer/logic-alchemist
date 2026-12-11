/**
 * Opus 7 (Turba Lapidum) content the curriculum data does not carry: the session intro cards, the emblem plates of
 * the three recesses, the Assembly's rulings, the 7.3 discussion card, Sealed Door II (7.8), the Roll of the
 * Assembly and the short titles. The masks, the sessions' words and the plates' copy are the designer's
 * (src/art/w7Turba.ts SESSIONS, src/art/w7Plates.ts PLATES: draft copy, a writer's pass is pending).
 * Player-facing copy: second person, Canadian spelling, "Opus" not "World".
 */
import { type MaskKind, isMask } from '../art/w7Masks';
import { ROMAN, SESSIONS, type SessionInfo, sessionOf } from '../art/w7Turba';
import { PLATES, type PlateInfo, plateOf } from '../art/w7Plates';
import type { LevelDef } from './index';

export { SESSIONS, PLATES, sessionOf, plateOf };
export type { SessionInfo, PlateInfo };

/** "Session IV · The Lion's Recipe" → "IV · The Lion's Recipe" (the topbar crumb at 1280 px; design §4) */
export function crumbTitle(L: Pick<LevelDef, 'title' | 'world'>): string {
  if (L.world !== 7) return L.title;
  return L.title.replace(/^Session /, '');
}

/** "Session IV" for the win bar's Next button; other levels keep their title */
export function shortTitle(L: Pick<LevelDef, 'title' | 'world'>): string {
  if (L.world !== 7) return L.title;
  const m = /^(Session [IVX]+) · /.exec(L.title);
  return m ? m[1]! : L.title;
}

/** the session's masks, in card order (masks only) */
export const sessionMasks = (L: Pick<LevelDef, 'speech'>): MaskKind[] => L.speech.map((s) => s.mask).filter(isMask);

/** the Assembly's ruling of a session, in words (the card), or null */
export function rulingText(id: string): string | null {
  return sessionOf(id)?.ruling ?? null;
}

/** the masks' words are pre-placed testimonies (Sessions I–III): the cards fold, with no buttons */
export const scaffolded = (L: Pick<LevelDef, 'speech'>): boolean => L.speech.some((s) => s.given);

/** what each session introduces (chips on the intro card) */
export const SESSION_NEW: Record<string, string[]> = {
  '7.1': ['masks', 'the testimony line', 'honesty is deduced, never tested'],
  '7.2': ['unmasking a speaker'],
  '7.3': ['wet ink', 'a vouching chain'],
  '7.4': ['taking the oath', 'the Assembly’s ruling', 'a sign to read'],
  '7.6': ['Twin Retorts inside an unmasking'],
  '7.7': ['one glass, two blows', 'a sign to read'],
  '7.9': ['a mask that speaks of a mask', 'Sublimation on honesty'],
  '7.11': ['denying the middle'],
  '7.12': ['two Forgers', 'four masks'],
};

/** 7.3's discussion card (moved from the old Turba): why "the Lion said so" is not a reason */
export const DISCUSSION_7 = {
  '7.3': {
    kicker: 'From the Archivist’s margin · 7.3',
    title: '“The Lion said so.” Why isn’t that a reason?',
    prompts: [
      'Your codex marks a fact TESTED or DEDUCED. Which one would “the Lion said so” be?',
      'What did you have to know about the Lion before its words could dry?',
    ],
    paras: [
      'Words are only words until you know who speaks them. A Forger says just as confidently that gold yields to the nail.',
      'So the Lion’s words went on your sheet in wet ink, and anything that touched them was wet too. They dried only when the Stag’s testimony, which your codex could check, vouched for the Lion.',
      'Testimony becomes evidence through the speaker’s honesty, and honesty has to be proved, never assumed.',
    ],
  },
};

/** Sealed Door II, seen in 7.8 (opens in 8.4) */
export const SEALED_DOOR_II = {
  id: 'door2',
  after: '7.8',
  law: 'A → B ⊢ ¬A ∨ B',
  says: 'You have just turned a dumbbell into a recipe. The way back, from the recipe to “not this, or that”, is locked: no seal you can open yet will reach it.',
  opensIn: '8.4',
};

/** a line said when a session is won, beside the stars (the chair, Ottilia) */
export const WIN_LINES_7: Record<string, string> = {
  '7.2': 'The mask slips. Next session he will wear another.',
  '7.3': 'Wet ink smears whatever it touches. Let it dry first.',
  '7.9': 'I cannot tell you what they are. I can tell you they are the same.',
  '7.11': 'So no one can deny it. Can anyone prove it?',
  '7.12': 'The Assembly is dissolved. Take the Stone’s road; it begins in silence.',
};

/** Session numeral, for the Roll */
export const sessionNumeral = (s: SessionInfo) => ROMAN[s.n];

/** the session key of a level ('s4'), from its numeral */
export const sessionKey = (s: SessionInfo) => `s${s.n}`;

/** an Opus 7 level opens with an intro card (a session) or its emblem plate (a recess) until first won */
export const hasIntro7 = (id: string) => !!sessionOf(id) || !!plateOf(id);
