/**
 * Opus 11 (The Hidden Stone): the words and the story moments the curriculum data does not carry. The forgery of 11.5 is
 * read from the data (`forgery`), so its proof, its bad step and its reason are never copied here; so are the intro lines (intros.ts).
 * Words: "step" and "proof"; "red tincture"; "Hidden Stone Ⅰ" for a pouch.
 */
export const hasIntro11 = (id: string) => id === '11.1';
/** the after-win key of the closing reward (`wedding:11.11`), remembered in progress.seen */
export const WEDDING_LEVEL = '11.11';

export const LETTER_SCENE_COPY = {
  label: 'Opus 11 begins: a name in the rain',
  skip: 'Skip',
  captions: ['A letter has come, through the rain.', 'One word is still wet: the stone’s name.', 'The name runs, and is gone.', 'Which stone was it? Some stone.'],
  kick: 'Opus 11',
  title: 'The Hidden Stone',
  done: 'Begin Opus 11',
} as const;

export const WEDDING_COPY = {
  kick: 'Opus 11 · complete',
  title: 'The Chymical Wedding',
  lines: ['If some stone scratches Sapphire, Sapphire yields to the file.', 'Whatever the stone: if it scratches Sapphire, Sapphire yields to the file.', 'Two ways to say one thing. The red tincture and the white are joined.'],
  skip: 'Skip',
  done: 'Read on',
} as const;

/** a letter's words; '~' is a name the rain washed out, '#' a smudged word */
export interface Letter {
  words: string;
  /** read aloud, and under the words for a screen reader */
  say: string;
  /** beside "premise" on the letter's step */
  source: string;
}
/** the letters of a level, in the order of its first steps */
export const LETTERS: Record<string, readonly Letter[]> = {
  '11.4': [{ words: 'A stone fell from the sky. It was ~ and it holds the air.', say: 'A stone fell from the sky. It was (the name is washed out) and it holds the air.', source: 'letter' }],
  '11.5': [
    { words: 'I have found ~ and it is yellow.', say: 'I have found (the name is washed out) and it is yellow.', source: 'first letter' },
    { words: 'Here lies ~, a blue stone.', say: 'Here lies (the name is washed out), a blue stone.', source: 'second letter' },
  ],
  '11.6': [{ words: 'My stone is ~. It holds the #.', say: 'My stone is (the name is washed out). It holds the (the word is smudged: fire, or earth).', source: 'smudged letter' }],
};

export const FORGERY_11 = {
  wrong: (step: number) => `Step ${step} follows the rules. Look for the step that uses something already taken.`,
  caught: (step: number) => `Caught! Step ${step} puts a second stone in pouch Ⅰ.`,
  head: 'One pouch, two different “some” steps',
  step: (n: number) => `step ${n}`,
  taken: 'holds the stone of step\u00a01',
  own: 'its own pouch',
  could: 'could be',
  done: 'Now prove it honestly',
} as const;
