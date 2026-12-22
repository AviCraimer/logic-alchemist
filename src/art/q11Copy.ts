/**
 * OPUS 11 player-facing words that are not in qVolatilise.ts, qHidden.ts or qLids.ts (design/opus11).
 * Words: "step" and "proof"; "red tincture", "red jar" (never rose or pink); "Hidden Stone Ⅰ" for a pouch.
 */
export const VOL_CARD = {
  hint: 'Tap a step about a stone. The stone goes up, and a red bottle takes its place.',
  noStone: 'Won’t seat: that step names no stone.',
  how: {
    caption: 'If this stone has it, some stone has it: the stone goes up as red vapour and leaves a red bottle, half full.',
    from: 'your codex',
    have: ['sal.glows & sal.red'],
    make: 'E x (x.glows & x.red)',
    bindings: 'You know that *the Salamander stone shines in the dark and is red*. So some stone does both. The red jar no longer says which.',
    note: 'If the stone stands in more than one place, you choose the places. A place you leave keeps the stone.',
  },
} as const;
export const FIX_CARD = {
  hint: 'Tap a step in a red jar. Its stone comes out in a pouch, numbered.',
  notRed: 'Won’t seat: that step isn’t a red jar.',
  how: {
    caption: 'Some stone has it, but which? Fixation writes it of a Hidden Stone: a stone in a numbered pouch.',
    from: '11.1',
    have: ['E x x.black'],
    make: 'hs1.black',
    bindings: 'In 11.1 you proved that *some stone is black*, and the red jar no longer says which. Fixation takes that stone out again, in a pouch: *Hidden Stone Ⅰ is black*. Work with it as with any stone.',
    note: 'Each ∃ step has its own pouch: two somes need not be the same stone. A pouch stays inside the seal it was found in.',
  },
  capBar: 'All ten pouches are in use',
  capNote: 'This proof already holds ten Hidden Stones, Ⅰ to Ⅹ. Undo one, or go on with the stones you have.',
} as const;
export const PLACE_PICK = {
  title: 'Which places go up?',
  bodyOne: (stone: string) => `Tap each place of ${stone} that should go up and become the bottle. A place you leave keeps the stone.`,
  bodyMany: 'Tap the stone that goes up, at each place where it should become the bottle. A place you leave keeps the stone.',
  makes: 'Makes',
  none: 'Choose at least one place.',
  go: 'Volatilise',
  cancel: 'Cancel',
  place: (stone: string, i: number, n: number, on: boolean) => `${stone}, place ${i} of ${n}: ${on ? 'becomes the bottle' : 'stays the stone'}`,
} as const;
export const RED_LID_POUR = {
  title: 'Which bottle pours?',
  body: 'One red bottle pours per step, and its stone comes out in a pouch. The others stay on the lid.',
} as const;
/** Decantation's picker when the proof holds pouches (Opus 9's words otherwise) */
export const POUR_POUCH = {
  body: 'The white tincture says this holds for every stone. Choose the stone to pour it onto: one of your bench, a pouch in this proof, or the white stone of a seal you are working in.',
  none: 'No stone is in reach yet. Take one out of a red jar with Fixation, then pour onto its pouch.',
  away: (stones: readonly string[]) =>
    `${stones.length > 1 ? `${stones.slice(0, -1).join(', ')} and ${stones[stones.length - 1]}` : stones[0]} ${stones.length > 1 ? 'were' : 'was'} found inside another seal, so you can’t pour onto ${stones.length > 1 ? 'them' : 'it'} here.`,
} as const;
/** the chip on a step that gives a pouch its ∃ step already gave */
export const SAME_POUCH = (step: number) => `same pouch as step ${step}`;
/** the goal's note when a step on the outer proof says of a pouch what the goal says of some stone */
export const GOAL_NEAR = (step: number, stone: string) => `Step ${step} says it of ${stone}, and the goal says it of some stone. One Volatilisation is left.`;
/** ∃'s twin of Opus 10's "Order-free" */
export const RED_LIDS = {
  kick: 'Opus 11 · the red lid',
  reviewKick: 'Law of the glass · since the red exchange law',
  title: 'Order-free, in red',
  body: 'You proved that “some x, some y” says the same as “some y, some x”. From now on, red jars can share one lid, as the white ones do.',
  idle: 'Two red jars, one inside the other, become one jar with two bottles on its lid.',
  mixed: 'A red bottle and a white one never share a lid: “every … some …” keeps its order.',
} as const;
