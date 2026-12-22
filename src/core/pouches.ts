/**
 * Opus 11: whose pouch is whose. Fixation (∃E, existential instantiation) writes ∃v φ(v) of a Hidden Stone, with no seal.
 * It is sound because of four rules (PREDICATE-PROPOSAL §12, EXPORT-FORMAT E2), and all of them live here:
 *
 *  1. A pouch belongs to ONE BOTTLE of ONE ∃ STEP. Fixing the same bottle of the same step again gives the same pouch; another
 *     bottle of a shared red lid, or another ∃ step (even one that says the same), gives a new one.
 *  2. A new pouch stands nowhere above in the proof.
 *  3. A step that mentions a pouch stands inside every seal its ∃ STEP stands in (the ∃ step's scope, not Fixation's).
 *  4. At most ten different pouches in a proof.
 *
 * The book is worked out from the steps every time (nothing is stored but the bottle of a Fixation on a shared lid), so undo and
 * inserted steps can't leave it wrong. Steps are read top to bottom: a step uses only a pouch found above it.
 */
import { type Formula, HIDDEN_CAP, HIDDEN_CAP_TEXT, type Sameness, eqFor, hiddenNo, isHidden, lidOf, lidsOpen, pourBottle, termsOf } from './formula';
import type { Proof } from './proof';

export const hiddensOf = (f: Formula): string[] => [...termsOf(f)].filter(isHidden);
export const mentionsHidden = (f: Formula): boolean => hiddensOf(f).length > 0;
const ROMAN = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ', 'Ⅷ', 'Ⅸ', 'Ⅹ'];
export const hiddenName = (h: string): string => `Hidden Stone ${ROMAN[hiddenNo(h) - 1] ?? hiddenNo(h)}`;

/** the bottles of an ∃ step that Fixation may take now: the outermost, or any on a shared red lid (from 11.9); never an empty jar's */
export function fixable(f: Formula, sameness: Sameness | undefined): string[] {
  const lid = f.kind === 'ex' ? lidOf(f) : null;
  if (!lid) return [];
  const stands = termsOf(lid.body);
  return (lidsOpen('ex', sameness) ? lid.vars : lid.vars.slice(0, 1)).filter((v) => stands.has(v));
}

export interface PouchBook {
  /** a pouch → its ∃ step, and the Fixation that first found it (line indices) */
  readonly home: ReadonlyMap<string, { readonly step: number; readonly at: number }>;
  /** ∃ step and bottle → its pouch (pouchOf) */
  readonly given: ReadonlyMap<string, string>;
  /** Fixation lines that break a rule, and why */
  readonly bad: ReadonlyMap<number, string>;
}
const slot = (step: number, bottle: string) => `${step}|${bottle}`;
/** the pouch a bottle of an ∃ step already gave */
export const pouchOf = (b: PouchBook, step: number, bottle: string): string | undefined => b.given.get(slot(step, bottle));

const inScope = (outer: readonly number[], here: readonly number[]) => outer.length <= here.length && outer.every((x, i) => here[i] === x);

export function pouchBook(proof: Proof, enclosing: readonly (readonly number[])[], sameness: Sameness | undefined): PouchBook {
  const home = new Map<string, { step: number; at: number }>();
  const given = new Map<string, string>();
  const bad = new Map<number, string>();
  const seen = new Set<string>();
  const eq = eqFor(sameness);
  proof.forEach((l, i) => {
    const s = l.source;
    const hs = hiddensOf(l.formula);
    if (s.kind === 'rule' && s.rule === 'exE') {
      const k = s.lines[0];
      const from = k !== undefined && k >= 0 && k < i && inScope(enclosing[k]!, enclosing[i]!) ? proof[k]!.formula : undefined;
      // every bottle and pouch with which Fixation writes this step (a row from the curriculum doesn't say which bottle)
      const fits = !from ? [] : fixable(from, sameness).filter((v) => s.bottle === undefined || v === s.bottle).flatMap((v) => hs.filter((h) => eq(pourBottle(from, v, h)!, l.formula)).map((h) => ({ v, h })));
      if (!fits.length) bad.set(i, 'Fixation writes a red jar’s statement of one Hidden Stone.');
      else if (!fits.some(({ v, h }) => given.get(slot(k!, v)) === h)) {
        const fresh = fits.find(({ v, h }) => !given.has(slot(k!, v)) && !seen.has(h));
        const had = fits.map(({ v }) => given.get(slot(k!, v))).find((h) => h !== undefined);
        if (!fresh) bad.set(i, had ? `That red bottle already gave ${hiddenName(had)}.` : 'Another ∃ step, or another bottle, needs a new pouch.');
        else if (home.size >= HIDDEN_CAP) bad.set(i, HIDDEN_CAP_TEXT);
        else {
          given.set(slot(k!, fresh.v), fresh.h);
          home.set(fresh.h, { step: k!, at: i });
        }
      }
    }
    for (const h of hs) seen.add(h);
  });
  return { home, given, bad };
}

/** why formula f can't stand at line `at` inside the seals `here`: a pouch nobody has found above, or one that would leave its scope */
export function pouchScope(f: Formula, at: number, here: readonly number[], enclosing: readonly (readonly number[])[], book: PouchBook): { pouch: string; why: 'unknown' | 'left' } | null {
  for (const h of hiddensOf(f)) {
    const b = book.home.get(h);
    if (!b || b.at > at) return { pouch: h, why: 'unknown' };
    if (!inScope(enclosing[b.step]!, here)) return { pouch: h, why: 'left' };
  }
  return null;
}
/** a closing card's (or any move's) refusal when its step would carry a pouch out of the seal it was found in */
export const pouchStays = (h: string): string => `${hiddenName(h)} was found inside this seal, so it can’t leave. End the seal on a step without it.`;

/** the pouches a new step at `at`, inside the seals `here`, may speak of, in number order */
export function pouchesInReach(enclosing: readonly (readonly number[])[], at: number, here: readonly number[], book: PouchBook): string[] {
  return [...book.home]
    .filter(([, b]) => b.at < at && inScope(enclosing[b.step]!, here))
    .map(([h]) => h)
    .sort((a, b) => hiddenNo(a) - hiddenNo(b));
}

/** the pouch a Fixation line took out, and the line that first took it out (itself, unless its ∃ step had given it before) */
export function pouchTaken(proof: Proof, book: PouchBook, i: number): { pouch: string; first: number } | null {
  const s = proof[i]?.source;
  if (s?.kind !== 'rule' || s.rule !== 'exE') return null;
  const from = proof[s.lines[0]!]?.formula;
  const old = new Set(from ? hiddensOf(from) : []);
  const pouch = hiddensOf(proof[i]!.formula).find((h) => !old.has(h) && book.home.get(h)?.step === s.lines[0]);
  return pouch ? { pouch, first: book.home.get(pouch)!.at } : null;
}

/** the pouch Fixation gives: the bottle's own, or the first number not in the proof; null when all ten are in use */
export function pouchFor(proof: Proof, book: PouchBook, step: number, bottle: string): string | null {
  const had = pouchOf(book, step, bottle);
  if (had) return had;
  const used = new Set(proof.flatMap((l) => hiddensOf(l.formula)));
  if (used.size >= HIDDEN_CAP) return null;
  for (let n = 1; ; n++) if (!used.has(`hs${n}`)) return `hs${n}`;
}
