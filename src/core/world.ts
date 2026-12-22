/**
 * The hidden world: one truth for every material (curriculum v3.1, Appendix B).
 * Tests read their results from here. Pure data + functions.
 *
 * Atoms are written in the curriculum's compact form `material.value`
 * (e.g. `cit.yellow`, `pyr.lustrous`) and become
 *   { kind: 'atom', pred: <family>, args: [material, value] }   for valued families
 *   { kind: 'atom', pred: <family>, args: [material] }          for yes/no families (lustre, light)
 * Signs (`@sun1`) are alchemical unknowns with a hidden meaning.
 */
import { type Formula, WHITE_PRED, conjunctsOf, isHidden, isVar, isWhiteStone, subst } from './formula';
import { hiddenName } from './pouches';

export type Family =
  | 'colour'
  | 'lustre'
  | 'element'
  | 'fineness'
  | 'hardness'
  | 'light'
  | 'ruling'
  | 'quality'
  | 'principle';

export const FAMILY_VALUES: Record<Family, readonly string[]> = {
  colour: ['yellow', 'red', 'blue', 'green', 'violet', 'white', 'black'],
  lustre: ['lustrous'],
  element: ['fire', 'water', 'earth', 'air'],
  fineness: ['base', 'middling', 'fine'],
  hardness: ['nail', 'file', 'hard'],
  light: ['glows'],
  ruling: ['sun', 'moon', 'stars'],
  quality: ['hot', 'cold', 'wet', 'dry'],
  principle: ['sulphur', 'mercury', 'salt'],
};

/** yes/no families are unary predicates */
export const UNARY: ReadonlySet<Family> = new Set(['lustre', 'light']);

export const VALUE_FAMILY: Record<string, Family> = Object.fromEntries(
  (Object.entries(FAMILY_VALUES) as [Family, readonly string[]][]).flatMap(([f, vs]) => vs.map((v) => [v, f])),
);

/** Test instruments (period names) for each testable family. */
export const INSTRUMENT: Partial<Record<Family, string>> = {
  colour: 'Prism & candle',
  element: 'Athanor',
  lustre: 'Agate burnisher',
  fineness: 'Touchstone',
  hardness: "Jeweller's file",
  light: 'Dark chamber',
};

export const FAMILY_NAME: Record<Family, string> = {
  colour: 'colour',
  lustre: 'lustre',
  element: 'element',
  fineness: 'fineness',
  hardness: 'hardness',
  light: 'inner light',
  ruling: 'ruling light',
  quality: 'quality',
  principle: 'principle',
};

export type MaterialKey =
  | 'cit'
  | 'sap'
  | 'rub'
  | 'pyr'
  | 'eme'
  | 'ame'
  | 'sel'
  | 'sal'
  | 'bol'
  | 'roc'
  | 'gol'
  | 'sil'
  | 'lod'
  | 'mer'
  | 'sti';

export const MATERIAL_NAME: Record<MaterialKey, string> = {
  cit: 'Citrine',
  sap: 'Sapphire',
  rub: 'Ruby',
  pyr: 'Pyrite',
  eme: 'Emerald',
  ame: 'Amethyst',
  sel: 'Selenite',
  sal: 'Salamander stone',
  bol: 'Bologna stone',
  roc: 'Rock crystal',
  gol: 'Gold',
  sil: 'Silver',
  lod: 'Lodestone',
  mer: 'Quicksilver',
  sti: 'Star-iron',
};

interface Props {
  colour: string | null;
  lustre: boolean;
  element: string;
  fineness: string;
  hardness: string;
  light: boolean;
  ruling: string;
  principle: string;
}

const row = (
  colour: string | null,
  lustre: 0 | 1,
  element: string,
  fineness: string,
  hardness: string,
  light: 0 | 1,
  ruling: string,
  principle: string,
): Props => ({ colour, lustre: !!lustre, element, fineness, hardness, light: !!light, ruling, principle });

export const WORLD: Record<MaterialKey, Props> = {
  cit: row('yellow', 1, 'fire', 'fine', 'file', 0, 'sun', 'sulphur'),
  sap: row('blue', 1, 'water', 'fine', 'hard', 0, 'stars', 'salt'),
  rub: row('red', 1, 'fire', 'fine', 'hard', 0, 'stars', 'sulphur'),
  pyr: row('yellow', 1, 'fire', 'base', 'file', 0, 'sun', 'sulphur'),
  eme: row('green', 1, 'earth', 'fine', 'hard', 0, 'stars', 'salt'),
  ame: row('violet', 1, 'fire', 'middling', 'hard', 0, 'moon', 'salt'),
  sel: row('white', 0, 'water', 'middling', 'nail', 0, 'moon', 'salt'),
  sal: row('red', 0, 'fire', 'middling', 'file', 1, 'sun', 'sulphur'),
  bol: row('white', 0, 'earth', 'base', 'file', 1, 'sun', 'salt'),
  roc: row('white', 1, 'water', 'fine', 'hard', 0, 'moon', 'mercury'),
  gol: row('yellow', 1, 'fire', 'fine', 'nail', 0, 'sun', 'sulphur'),
  sil: row('white', 1, 'water', 'fine', 'file', 0, 'moon', 'mercury'),
  lod: row('black', 1, 'earth', 'base', 'file', 0, 'stars', 'salt'),
  mer: row('white', 1, 'water', 'fine', 'nail', 0, 'moon', 'mercury'),
  sti: row('black', 1, 'air', 'base', 'file', 0, 'stars', 'salt'),
};

/**
 * Every stone a law or a "some stone" speaks of, met or not: quantifiers range over all of them. Star-iron (sti), the first
 * air-aligned stone (hot and wet: it fell from the sky), is met only in 11.8. Until then the game never names or shows it:
 * levels/index.ts stoneMet().
 */
export const DOMAIN: readonly string[] = Object.keys(WORLD);
const propsOf = (t: string): Props => {
  const p = (WORLD as Record<string, Props>)[t];
  if (!p) throw new Error(`truth: ${t} is not a stone`);
  return p;
};
export const isStone = (t: string): boolean => t in WORLD;

const HRANK: Record<string, number> = { nail: 1, file: 2, hard: 3 };

const QUAL: Record<string, readonly string[]> = {
  fire: ['hot', 'dry'],
  air: ['hot', 'wet'],
  water: ['cold', 'wet'],
  earth: ['cold', 'dry'],
};

/** The 16 Notebook signs: glyph as printed, and the fact each one hides. */
export const SIGNS: Record<string, { glyph: string; alch: string; numeral: string; means: string }> = {
  sun1: { glyph: '☉Ⅰ', alch: 'gold', numeral: 'Ⅰ', means: 'cit.sun' },
  sun3: { glyph: '☉Ⅱ', alch: 'gold', numeral: 'Ⅱ', means: 'sal.sun' },
  sun4: { glyph: '☉Ⅲ', alch: 'gold', numeral: 'Ⅲ', means: 'bol.sun' },
  moon0: { glyph: '☽Ⅰ', alch: 'moon', numeral: 'Ⅰ', means: 'ame.moon' },
  moon1: { glyph: '☽Ⅱ', alch: 'moon', numeral: 'Ⅱ', means: 'sel.moon' },
  moon2: { glyph: '☽Ⅲ', alch: 'moon', numeral: 'Ⅲ', means: 'roc.moon' },
  moon3: { glyph: '☽Ⅳ', alch: 'moon', numeral: 'Ⅳ', means: 'sil.moon' },
  // ✶ numerals follow the decipher order (Opus 5–7 restructure): Emerald 5.8, Ruby 7.4, Sapphire 7.7.
  // Keys are unchanged (saves refer to them); only the printed numeral moved.
  star1: { glyph: '✶Ⅲ', alch: 'stars', numeral: 'Ⅲ', means: 'sap.stars' },
  star2: { glyph: '✶Ⅰ', alch: 'stars', numeral: 'Ⅰ', means: 'eme.stars' },
  star3: { glyph: '✶Ⅱ', alch: 'stars', numeral: 'Ⅱ', means: 'rub.stars' },
  star4: { glyph: '✶Ⅳ', alch: 'stars', numeral: 'Ⅳ', means: 'lod.stars' },
  mercury0: { glyph: '☿Ⅰ', alch: 'mercury', numeral: 'Ⅰ', means: 'roc.mercury' },
  sulphur0: { glyph: '🜍Ⅰ', alch: 'sulfur', numeral: 'Ⅰ', means: 'sal.sulphur' },
  sulphur1: { glyph: '🜍Ⅱ', alch: 'sulfur', numeral: 'Ⅱ', means: 'pyr.sulphur' },
  mercury1: { glyph: '☿Ⅱ', alch: 'mercury', numeral: 'Ⅱ', means: 'mer.mercury' },
  salt1: { glyph: '🜔', alch: 'salt', numeral: '', means: 'sap.salt' },
};

// ---------------------------------------------------------------- the Turba (Opus 7): honesty atoms
/**
 * hon.<session>.<mask>: "in that session, the <mask> speaks truly". A deduce-only fact: no instrument tests it.
 * The Forger changes masks between sessions, so each session has its own atoms (curriculum world.py HON).
 * The atom is { kind: 'atom', pred: 'hon', args: [session, mask] } (as art/w7Honesty.honestyParts reads it).
 */
export const HONESTY: Record<string, boolean> = {
  's1.lion': true, 's1.eagle': false,
  's2.lion': true, 's2.eagle': false,
  's3.lion': true, 's3.stag': true,
  's4.lion': true, 's4.peacock': false,
  's5.swan': false, 's5.toad': true,
  's6.swan': true, 's6.toad': false, 's6.stag': true,
  's7.swan': true, 's7.stag': true,
  's8.peacock': false, 's8.eagle': true,
  's9.dragon': false, 's9.unicorn': false, 's9.stag': true, 's9.lion': true,
};
/** the masks' names, as read on the sheet ("the Lion speaks truly"); the art has the same table (w7Masks.MASK_NAME) */
export const MASK_READ: Record<string, string> = {
  lion: 'the Lion',
  eagle: 'the Eagle',
  stag: 'the Stag',
  swan: 'the Swan',
  toad: 'the Toad',
  peacock: 'the Peacock',
  unicorn: 'the Unicorn',
  dragon: 'the Dragon',
};
/** an honesty atom's session and mask, or null */
export function honestyOf(f: Formula): { session: string; mask: string } | null {
  return f.kind === 'atom' && f.pred === 'hon' && f.args.length === 2 ? { session: f.args[0]!, mask: f.args[1]! } : null;
}
/** an honesty fact or its bell jar ("the Lion speaks falsely") */
export const isHonestyFact = (f: Formula): boolean => !!honestyOf(f.kind === 'not' ? f.arg : f);
/** a formula mentions some mask's honesty */
export function mentionsHonesty(f: Formula): boolean {
  switch (f.kind) {
    case 'atom':
      return f.pred === 'hon';
    case 'not':
      return mentionsHonesty(f.arg);
    case 'and':
    case 'or':
    case 'imp':
    case 'iff':
      return mentionsHonesty(f.left) || mentionsHonesty(f.right);
    default:
      return false;
  }
}

// ---------------------------------------------------------------- compact keys <-> atoms
export function atomFromKey(k: string): Formula {
  if (k.startsWith('hon.')) {
    const [, session, mask] = k.split('.');
    if (!session || !mask || !(`${session}.${mask}` in HONESTY)) throw new Error(`bad honesty atom ${k}`);
    return { kind: 'atom', pred: 'hon', args: [session, mask] };
  }
  if (k.startsWith('@')) {
    const key = k.slice(1);
    if (!SIGNS[key]) throw new Error(`unknown sign ${k}`);
    return { kind: 'sign', key };
  }
  if (k.startsWith('rel.')) {
    const [, a, r, b] = k.split('.');
    if (r !== 'scr' || !a || !b || !isTerm(a) || !isTerm(b)) throw new Error(`bad relation ${k}`);
    return { kind: 'atom', pred: 'scratches', args: [a, b] };
  }
  const [mat, value] = k.split('.') as [string, string | undefined];
  if (!value || !isTerm(mat)) throw new Error(`bad atom ${k}`);
  const fam = VALUE_FAMILY[value];
  if (!fam) throw new Error(`unknown value ${value}`);
  return { kind: 'atom', pred: fam, args: UNARY.has(fam) ? [mat] : [mat, value] };
}

/** a term of the language: a stone, a bottle (variable), a White Stone or a pouch (Hidden Stone) */
export const isTerm = (t: string): boolean => isStone(t) || isVar(t) || isWhiteStone(t) || isHidden(t);

export function atomKey(f: Formula): string {
  if (f.kind === 'sign') return `@${f.key}`;
  if (f.kind !== 'atom') throw new Error('not an atom');
  if (f.pred === 'scratches') return `rel.${f.args[0]}.scr.${f.args[1]}`;
  if (f.pred === 'hon') return `hon.${f.args[0]}.${f.args[1]}`;
  const fam = f.pred as Family;
  const mat = f.args[0]!;
  const value = UNARY.has(fam) ? FAMILY_VALUES[fam][0]! : f.args[1]!;
  return `${mat}.${value}`;
}

export interface FactParts {
  material: MaterialKey;
  family: Family;
  value: string;
}

/** a known scratch (one stone on another, or that there is none): a fact about both its stones (docs/design-rules.md) */
export function scratchOf(f: Formula): readonly string[] | null {
  const a = f.kind === 'not' ? f.arg : f;
  return a.kind === 'atom' && a.pred === 'scratches' ? a.args : null;
}

export function factParts(f: Formula): FactParts | null {
  if (f.kind !== 'atom' || f.pred === 'scratches') return null;
  const fam = f.pred as Family;
  if (!(fam in FAMILY_VALUES)) return null;
  const mat = f.args[0] as MaterialKey;
  const value = UNARY.has(fam) ? FAMILY_VALUES[fam][0]! : f.args[1]!;
  return { material: mat, family: fam, value };
}

/** Truth in the hidden world. Signs are true iff the fact they hide is. */
export function truth(f: Formula): boolean {
  if (f.kind === 'sign') return truth(atomFromKey(SIGNS[f.key]!.means));
  const h = honestyOf(f);
  if (h) return HONESTY[`${h.session}.${h.mask}`] ?? false;
  if (f.kind === 'atom' && f.pred === 'scratches') {
    const rank = (m: string) => HRANK[propsOf(m).hardness]!;
    return rank(f.args[0]!) > rank(f.args[1]!);
  }
  const p = factParts(f);
  if (!p) throw new Error('truth: not a fact');
  const m = propsOf(p.material);
  switch (p.family) {
    case 'colour':
      return m.colour === p.value;
    case 'lustre':
      return m.lustre;
    case 'light':
      return m.light;
    case 'element':
      return m.element === p.value;
    case 'fineness':
      return m.fineness === p.value;
    case 'hardness':
      return m.hardness === p.value;
    case 'ruling':
      return m.ruling === p.value;
    case 'principle':
      return m.principle === p.value;
    case 'quality':
      return QUAL[m.element]!.includes(p.value);
  }
}

/**
 * Truth of any closed formula in the hidden world. A law (∀) is true when its body holds of every stone of the
 * DOMAIN, never only of the stones the player has met; ∃ when it holds of one of them. A step about a pouch has no truth here:
 * give the pouch a real stone first (verify/validity.ts).
 */
export function truthOf(f: Formula): boolean {
  switch (f.kind) {
    case 'atom':
    case 'sign':
      return truth(f);
    case 'bot':
      return false;
    case 'not':
      return !truthOf(f.arg);
    case 'and':
      return truthOf(f.left) && truthOf(f.right);
    case 'or':
      return truthOf(f.left) || truthOf(f.right);
    case 'imp':
      return !truthOf(f.left) || truthOf(f.right);
    case 'iff':
      return truthOf(f.left) === truthOf(f.right);
    case 'all':
      return DOMAIN.every((t) => truthOf(subst(f.body, f.v, t)));
    case 'ex':
      return DOMAIN.some((t) => truthOf(subst(f.body, f.v, t)));
  }
}

/**
 * A generic (mode 1) test: the material's true positive value for the family,
 * or null when there is no positive result to report (e.g. selenite under the
 * burnisher, or lodestone under the prism).
 */
export function genericTest(mat: MaterialKey, fam: Family): Formula | null {
  const m = WORLD[mat];
  let value: string | null;
  switch (fam) {
    case 'colour':
      value = m.colour;
      break;
    case 'lustre':
      value = m.lustre ? 'lustrous' : null;
      break;
    case 'light':
      value = m.light ? 'glows' : null;
      break;
    case 'element':
      value = m.element;
      break;
    case 'fineness':
      value = m.fineness;
      break;
    case 'hardness':
      value = m.hardness;
      break;
    default:
      value = null;
  }
  return value ? atomFromKey(`${mat}.${value}`) : null;
}

// ---------------------------------------------------------------- readings (plain English)
const HARD_READ: Record<string, [string, string]> = {
  nail: ['yields to the nail', 'does not yield to the nail'],
  file: ['yields to the file', 'does not yield to the file'],
  hard: ['resists the file', 'does not resist the file'],
};
const RULE_READ: Record<string, string> = { sun: 'the Sun', moon: 'the Moon', stars: 'the fixed stars' };

const ORDINAL: Record<number, string> = { 2: 'second', 3: 'third', 4: 'fourth', 5: 'fifth' };
/** how a term reads: a stone's name, "the white stone", or a bottle's letter (inside a law: "every stone x …") */
export function termName(t: string): string {
  if (t in MATERIAL_NAME) return MATERIAL_NAME[t as MaterialKey];
  if (isHidden(t)) return hiddenName(t);
  if (isWhiteStone(t)) {
    const n = Number(t.slice(2)) || 1;
    return n === 1 ? 'the white stone' : `the ${ORDINAL[n] ?? `${n}th`} white stone`;
  }
  return t;
}

export function readingOf(f: Formula, neg = false, deciphered: ReadonlySet<string> = new Set()): string {
  if (f.kind === 'sign') {
    const s = SIGNS[f.key]!;
    if (deciphered.has(f.key)) return readingOf(atomFromKey(s.means), neg);
    return (neg ? 'not ' : '') + s.glyph;
  }
  if (f.kind === 'atom' && f.pred === 'scratches') {
    return `${termName(f.args[0]!)} ${neg ? 'does not scratch' : 'scratches'} ${termName(f.args[1]!)}`;
  }
  // "the Lion speaks truly" / "the Lion speaks falsely" (lower case: readFormula capitalises a sentence's start)
  const h = honestyOf(f);
  if (h) return `${MASK_READ[h.mask] ?? h.mask} speaks ${neg ? 'falsely' : 'truly'}`;
  if (f.kind === 'atom' && f.pred === WHITE_PRED) return termName(f.args[0]!);
  const p = factParts(f);
  if (!p) return '?';
  const n = termName(p.material);
  const is = neg ? ' is not ' : ' is ';
  switch (p.family) {
    case 'colour':
      return `${n}${is}${p.value}`;
    case 'lustre':
      return `${n}${is}lustrous`;
    case 'element':
      return `${n}${is}${p.value}-aligned`;
    case 'fineness':
      return `${n}${is}${p.value}-grade`;
    case 'hardness':
      return `${n} ${HARD_READ[p.value]![neg ? 1 : 0]}`;
    case 'light':
      return `${n} ${neg ? 'does not shine' : 'shines'} in the dark`;
    case 'ruling':
      return `${n}${is}ruled by ${RULE_READ[p.value]}`;
    case 'quality':
      return `${n}${is}${p.value}`;
    case 'principle':
      return `${n} ${neg ? 'has not' : 'has'} ${p.value} as its principle`;
  }
}

/**
 * A list of facts read as one: "A, B and C". Facts about one stone that all read "<Stone> is …"
 * share the subject: "Citrine is yellow, ruled by the Sun and fire-aligned".
 */
function readList(items: string[]): string {
  const m = /^(.+? is )/.exec(items[0]!);
  const subj = m?.[1];
  const parts = subj && items.every((t) => t.startsWith(subj) && !t.slice(subj.length).includes(' is ')) ? [items[0]!, ...items.slice(1).map((t) => t.slice(subj.length))] : items;
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

export interface ReadOpts {
  /** order-free levels (from 4.7): a flask of three or more facts reads as one list, in any grouping */
  flat?: boolean;
}

/** A whole formula in words, with brackets only where needed. */
export function readFormula(f: Formula, deciphered: ReadonlySet<string> = new Set(), top = true, opts: ReadOpts = {}): string {
  if (opts.flat && f.kind === 'and') {
    const xs = conjunctsOf(f);
    if (xs.length >= 3) {
      // a list reads as one unit, so it needs no brackets ("If A, B and C, then D")
      const s = readList(xs.map((x) => readFormula(x, deciphered, false, opts)));
      return top ? s.charAt(0).toUpperCase() + s.slice(1) : s;
    }
  }
  const cap = (s: string) => (top ? s.charAt(0).toUpperCase() + s.slice(1) : s);
  switch (f.kind) {
    case 'atom':
    case 'sign':
      return cap(readingOf(f, false, deciphered));
    case 'bot':
      return 'the Caput Mortuum (⊥)';
    case 'not':
      if (f.arg.kind === 'atom' || (f.arg.kind === 'sign' && deciphered.has(f.arg.key))) return cap(readingOf(f.arg, true, deciphered));
      // a jar in a jar: the inner reading in brackets ("not (Citrine is not ruled by the Sun)")
      if (f.arg.kind === 'not') return `not (${readFormula(f.arg, deciphered, false, opts)})`;
      return `not ${readFormula(f.arg, deciphered, false, opts)}`;
    case 'ex':
    case 'all': {
      // "For every stone x, if x is fire-aligned, then x is hot" (several jars: "for every stone x, for every stone y, …")
      const s = `for ${f.kind === 'ex' ? 'some' : 'every'} stone ${f.v}, ${readFormula(f.body, deciphered, false, opts).replace(/^\((.*)\)$/, '$1')}`;
      return top ? s.charAt(0).toUpperCase() + s.slice(1) : `(${s})`;
    }
    default: {
      const s =
        f.kind === 'and'
          ? `${readFormula(f.left, deciphered, false, opts)} and ${readFormula(f.right, deciphered, false, opts)}`
          : f.kind === 'or'
            ? `${readFormula(f.left, deciphered, false, opts)} or ${readFormula(f.right, deciphered, false, opts)}`
            : f.kind === 'imp'
              ? `if ${readFormula(f.left, deciphered, false, opts)}, then ${readFormula(f.right, deciphered, false, opts)}`
              : `${readFormula(f.left, deciphered, false, opts)} exactly when ${readFormula(f.right, deciphered, false, opts)}`;
      return top ? s.charAt(0).toUpperCase() + s.slice(1) : `(${s})`;
    }
  }
}
