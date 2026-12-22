/**
 * Opus 11, Volatilisation (∃I): the places a stone stands in a step, and the ∃ step made by turning some of them into a red
 * bottle (EXPORT-FORMAT E2, "Volatilisation, exactly"). One stone per step; at least one place; two different stones never
 * melt into one bottle. Pure; the checker (proof.ts, exI) audits the result on its own.
 */
import { type Formula, VARS, WHITE_PRED, atomTerms, isQ, isVar } from './formula';

/** every place a stone, White Stone or pouch stands in f, in reading order (bottles are not places, nor is an Alkahest row's stone) */
export function placesOf(f: Formula): string[] {
  switch (f.kind) {
    case 'atom':
      return f.pred === WHITE_PRED ? [] : atomTerms(f).filter((t) => !isVar(t));
    case 'sign':
    case 'bot':
      return [];
    case 'not':
      return placesOf(f.arg);
    case 'all':
    case 'ex':
      return placesOf(f.body);
    default:
      return [...placesOf(f.left), ...placesOf(f.right)];
  }
}

/** the bottles bound somewhere in f */
export function boundVarsOf(f: Formula, acc: Set<string> = new Set()): Set<string> {
  if (isQ(f)) {
    acc.add(f.v);
    boundVarsOf(f.body, acc);
  } else if (f.kind === 'not') boundVarsOf(f.arg, acc);
  else if (f.kind === 'and' || f.kind === 'or' || f.kind === 'imp' || f.kind === 'iff') {
    boundVarsOf(f.left, acc);
    boundVarsOf(f.right, acc);
  }
  return acc;
}
/** the first bottle shape that f does not use yet, or null (all five are in it) */
export const freeBottle = (f: Formula): string | null => VARS.find((x) => !boundVarsOf(f).has(x)) ?? null;

/** ∃v f with the chosen places (indices into placesOf) turned into the bottle, or null when that is no Volatilisation */
export function volatilise(f: Formula, chosen: ReadonlySet<number>): Formula | null {
  const places = placesOf(f);
  const stones = new Set([...chosen].map((i) => places[i]));
  const v = freeBottle(f);
  if (stones.size !== 1 || stones.has(undefined) || !v) return null;
  let i = 0;
  const go = (g: Formula): Formula => {
    switch (g.kind) {
      case 'atom': {
        const n = g.pred === WHITE_PRED ? 0 : atomTerms(g).length;
        return { ...g, args: g.args.map((t, k) => (k < n && !isVar(t) && chosen.has(i++) ? v : t)) };
      }
      case 'sign':
      case 'bot':
        return g;
      case 'not':
        return { kind: 'not', arg: go(g.arg) };
      case 'all':
      case 'ex':
        return { ...g, body: go(g.body) };
      default: {
        const left = go(g.left);
        return { kind: g.kind, left, right: go(g.right) };
      }
    }
  };
  return { kind: 'ex', v, body: go(f) };
}
