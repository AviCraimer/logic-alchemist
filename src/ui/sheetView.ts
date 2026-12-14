/**
 * The sheet as drawn. Normally the current game state; after a win with wet ink (Opus 7) it is the blotted sheet:
 * the wet lines gone and the numbers closed up. The blot is a view of the finished sheet, not a proof step (Undo
 * brings the wet rows back with their old numbers), so the sheet's components read the state through this context.
 */
import { createContext, useContext } from 'react';
import type { GameState } from '../core/game';
import { stepNo } from '../core/proof';
import { type Session, current, useStore } from '../state/store';

export interface SheetView {
  st: GameState;
  /** blotted: for each row (new index), its number before the blot (shown struck through for a moment), or null */
  was: (number | null)[] | null;
}
export const SheetCtx = createContext<SheetView | null>(null);

export function useSheet(session: Session): GameState {
  return useContext(SheetCtx)?.st ?? current(session);
}
export const useWas = () => useContext(SheetCtx)?.was ?? null;

/** the number a player sees for line i (the Alkahest row has none; the steps are numbered around it): see stepNo */
export function useStepNo(): (i: number) => number {
  const session = useStore((s) => s.session);
  const view = useContext(SheetCtx)?.st;
  const lines = view?.lines ?? (session ? current(session).lines : []);
  return (i: number) => stepNo(lines, i);
}
