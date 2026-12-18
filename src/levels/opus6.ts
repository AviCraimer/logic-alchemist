/**
 * Opus 6 (Speculum Lunae) content the curriculum data does not carry: the intro cards of the twist (6.8 The
 * Liar's Crystal) and the boss (6.9 The Great Work), and the one-off screens after their wins.
 * Player-facing copy (OPUS6-DESIGN §6–§7): second person, Canadian spelling, "Opus" not "World".
 */

/** an intro card shown on entering a level, until it is first won */
export interface LevelIntroCard {
  kind: 'twist' | 'boss';
  kicker: string;
  title: string;
  /** a speaker's words (6.8: the Forger, beside his medallion) */
  quote?: string;
  body: string;
  /** small stat chips (6.9) */
  chips?: string[];
  /** the button that starts the level */
  go: string;
  /** a second button back to the level list (6.9: "Not yet") */
  back?: string;
}

export const LEVEL_INTRO: Record<string, LevelIntroCard> = {
  '6.8': {
    kind: 'twist',
    kicker: 'A twist · 6.8',
    title: 'The Liar’s Crystal',
    quote: 'A Bologna stone, apprentice, cut like crystal. It gleams exactly when it does not. Forty crowns.',
    body: 'Prove no stone can be bound to its own opposite. No book, no tests: only the recipe box.',
    go: 'To the bench',
  },
  '6.9': {
    kind: 'boss',
    kicker: 'Opus 6 · the last work',
    title: 'The Great Work',
    body: 'The bond of all bonds: two recipes into one goal are one recipe from the dumbbell. Forge it both ways.',
    // (Workbench v2: par 23 is provisional, until the curriculum's v2 export)
    chips: ['par 23', 'seals 3 deep', 'two alembics, one bond', '★ no hints'],
    go: 'Begin the Work',
    back: 'Not yet',
  },
};

/** one-off screens after a first win (shown once, in order, before the win bar): `seen` keys */
export interface AfterWinCard {
  key: string;
  kicker: string;
  title?: string;
  body: string;
  art: 'cracked' | 'hooded' | 'emblem';
  done: string;
}

export const AFTER_WIN_6: Record<string, AfterWinCard[]> = {
  '6.8': [
    {
      key: 'twist:6.8',
      kicker: 'Proved · 6.8',
      title: 'The mirror cracks',
      body: 'A stone that gleams exactly when it does not would rot the moment you sealed it. The Forger keeps his forty crowns.',
      art: 'cracked',
      done: 'Next',
    },
    // decision 7 (provisional): the Turba foreshadowing is its own short card after the win
    {
      key: 'foreshadow:6.8',
      kicker: 'Remember this stone',
      body: 'In the Assembly of Stones, no mask can truly say “I speak falsely.”',
      art: 'hooded',
      done: 'Got it',
    },
  ],
  '6.9': [
    {
      key: 'greatwork:6.9',
      kicker: 'Opus 6 · Speculum Lunae',
      title: 'The Great Work is done',
      body: 'Every bond you forged runs both ways, as above, so below. The Moon’s book is closed.',
      art: 'emblem',
      done: 'Got it',
    },
  ],
};

/** the level whose node in the level list carries the Great Work emblem */
export const BOSS_LEVEL = '6.9';
