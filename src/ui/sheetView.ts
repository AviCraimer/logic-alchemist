/**
 * The sheet as drawn. Normally the current game state; after a win with wet ink (Opus 7) it is the blotted sheet:
 * the wet lines gone and the numbers closed up. The blot is a view of the finished sheet, not a proof step (Undo
 * brings the wet rows back with their old numbers), so the sheet's components read the state through this context.
 */
import { createContext, useContext } from 'react';
import type { GameState } from '../core/game';
import { type PouchBook, pouchBook } from '../core/pouches';
import { type Proof, stepNo, structure } from '../core/proof';
import type { Sameness } from '../core/formula';
import { type Session, current, useStore } from '../state/store';

export interface SheetView {
  st: GameState;
  /** blotted: for each row (new index), its number before the blot (shown struck through for a moment), or null */
  was: (number | null)[] | null;
  /** Opus 11: whose pouch is whose in the proof as drawn */
  pouches: PouchBook;
}
export const SheetCtx = createContext<SheetView | null>(null);

export function useSheet(session: Session): GameState {
  return useContext(SheetCtx)?.st ?? current(session);
}
const NO_POUCHES: PouchBook = { home: new Map(), given: new Map(), bad: new Map() };
/** the proof's pouches (a proof without a Fixation has none) */
export const pouchesOf = (lines: Proof, sameness: Sameness | undefined): PouchBook =>
  lines.some((l) => l.source.kind === 'rule' && l.source.rule === 'exE') ? pouchBook(lines, structure(lines).enclosing, sameness) : NO_POUCHES;
export const usePouches = (): PouchBook => useContext(SheetCtx)?.pouches ?? NO_POUCHES;
export const useWas = () => useContext(SheetCtx)?.was ?? null;

/** the number a player sees for line i (the Alkahest row has none; the steps are numbered around it): see stepNo */
export function useStepNo(): (i: number) => number {
  const session = useStore((s) => s.session);
  const view = useContext(SheetCtx)?.st;
  const lines = view?.lines ?? (session ? current(session).lines : []);
  return (i: number) => stepNo(lines, i);
}
