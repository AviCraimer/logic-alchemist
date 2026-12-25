/**
 * The little show after a recipe card fires. Purely presentational: the line is
 * already in the proof (the store wrote it at once and put the card down); this
 * only decides what the screen shows on top of that:
 *
 *   result  — the card stays up with its conclusion filled in and a short sparkle
 *   closing — the card is put down (the sheet slides back on phones, the card drops away on wide screens)
 *   arrive    — the new row is scrolled into view (only if needed) and glows briefly
 *   celebrate — instead of arrive, when the line is the goal at the top level: the goal
 *               box becomes the line (number, justification, check) and celebrates; the
 *               win bar waits for this to end. A move that is not a card (a test, recall,
 *               book page) and completes the level goes straight to celebrate.
 *   idle      — nothing extra
 *
 * Any tap or key press during result/closing skips straight to arrive (or celebrate);
 * one during celebrate ends it. Undo, redo,
 * restart, a new line or another level end the sequence at once (the store clears
 * `fired`, and a sequence whose history index is no longer current is ignored).
 * Opening another card during it skips the put-down. With prefers-reduced-motion
 * there is no result or put-down step: the row is jump-scrolled and gets a static highlight.
 *
 * A card with a recipe animation (art/rAnim.ts) has a phase of its own, 'recipe', in place of result, closing and
 * arrive. With the settings switch off (ui/Settings.tsx) no card shows anything of how it works: the card is gone and
 * the step there at once, for every card, and the step glows as it always does (the pours and distillations of Opus 9
 * to 11 are skipped too). The goal still celebrates.
 */
import { useEffect, useState } from 'react';
import { FIX_AGAIN_MS, FIX_MS, VOL_MS } from '../art/q11Arrive';
import { RA_CARD_MS, RA_MS } from '../art/rAnim';
import { pouchBook, pouchTaken } from '../core/pouches';
import { structure } from '../core/proof';
import { type Fired, current, recipeAnimOn, useStore } from '../state/store';

export const FIRE_TIMING = {
  /** the card shows its conclusion, with a sparkle */
  result: 320,
  /** the card is put down */
  close: 260,
  /** the new row's glow-and-settle */
  arrive: 520,
  /** the goal box becomes the final line: bloom, check, sparkles, settle */
  celebrate: 1500,
  /** reduced motion: how long the static highlight stays */
  still: 700,
  /** Opus 9: the new row's pour (Decantation, qPour.POUR_MS) */
  quant: 1400,
  /** Opus 9: the distillation (qPour.DISTIL_MS); when the law is the goal, the celebration starts as its lid bottle lands */
  distil: 1100,
  distilGoal: 1000,
  /** Opus 11: Fixation (a pouch its ∃ step gave before: only a swell) and Volatilisation (q11Arrive) */
  fix: FIX_MS,
  fixAgain: FIX_AGAIN_MS,
  vol: VOL_MS,
} as const;

/** Opus 9: the cards whose new row plays its own arrival (the white tincture poured, or distilled) */
export type QuantArrival = 'qpour' | 'qdistil' | 'q11fix' | 'q11vol';
export const QUANT_ARRIVAL: Partial<Record<string, QuantArrival>> = { decantation: 'qpour', distillation: 'qdistil', fixation: 'q11fix', volatilisation: 'q11vol' };
/** the cards that have a goal-box arrival of their own */
const GOAL_ARRIVAL = new Set(['distillation', 'volatilisation']);

/** distil (Opus 9): a Distillation that writes the goal plays in the goal box first, then the goal celebrates */
/** recipe: a card with an animation of its own (art/rAnim.ts) plays it on the proof while the card is put down; it stands in for result, closing and arrive */
export type FirePhase = 'result' | 'closing' | 'recipe' | 'arrive' | 'distil' | 'celebrate' | 'idle';

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export interface FireView {
  fired: Fired | null;
  phase: FirePhase;
  reduced: boolean;
  /** the settings switch is off: the new row only glows, with no arrival of its own */
  quick: boolean;
  /** the card that was put down, while it is still on screen (result and closing) */
  closingCard: Fired | null;
  /** the row that is arriving, while it glows */
  arriving: number | null;
  /** the goal is being written (the card is still up): the goal box keeps its unsolved look until it celebrates */
  goalPending: boolean;
  /** the goal box is celebrating (it has become the final line) */
  celebrating: boolean;
  /** Opus 9: the row playing its pour or distillation now (the goal row while it distils), with the cited law for a pour */
  quantRow: { row: number; kind: QuantArrival; law: number | null } | null;
  /** the card whose recipe animation is playing on the proof now */
  recipe: Fired | null;
  /** the overlay says how long its animation plays (ms; 0: it could not play) */
  planRecipe: (ms: number) => void;
  /** the goal's picture was filled in by a recipe animation: the celebration does not ink it in again */
  inked: boolean;
}

export function useFireSequence(): FireView {
  const session = useStore((s) => s.session);
  const raw = session?.fired ?? null;
  // a sequence only counts while the proof is still at the state the card wrote
  const fired = raw && session && session.index === raw.at ? raw : null;
  const [reduced] = useState(prefersReducedMotion);
  const animOn = useStore((s) => recipeAnimOn(s.progress));
  const [st, setSt] = useState<{ seq: number; phase: FirePhase; via?: FirePhase }>({ seq: 0, phase: 'idle' });
  const [plan, setPlan] = useState<{ seq: number; ms: number } | null>(null);
  const [cardDown, setCardDown] = useState(0);
  // the player's switch is off: straight to where the sequence lands (reduced motion does that too, and keeps still there)
  const quick = !animOn && !reduced;
  // where the sequence lands once the card is down: the new row, or the goal box
  const distilGoal = !!fired?.goal && GOAL_ARRIVAL.has(fired.card ?? '') && !reduced && !quick;
  const landing: FirePhase = fired?.goal ? (distilGoal ? 'distil' : 'celebrate') : 'arrive';
  // a recipe animation: on the proof at once, the card put down meanwhile
  const hasAnim = !!fired?.card && fired.card in RA_MS && !reduced && !quick;
  const initial: FirePhase = fired ? (hasAnim ? 'recipe' : fired.shown && !reduced && !quick ? 'result' : landing) : 'idle';
  let phase: FirePhase = !fired ? 'idle' : st.seq === fired.seq ? st.phase : initial;
  // another card was opened: the put-down card is gone at once
  const cardOpen = !!session?.card;
  if (cardOpen && (phase === 'result' || phase === 'closing')) phase = landing;
  // the overlay could not play this one (nothing to measure): the step arrives as it does without an animation
  const planned = plan && plan.seq === (fired?.seq ?? 0) ? plan.ms : null;
  if (phase === 'recipe' && planned === 0) phase = landing;
  // after its animation the step needs no glow: it has landed
  const afterRecipe: FirePhase = fired?.goal ? 'celebrate' : 'idle';
  const seq = fired?.seq ?? 0;
  // Opus 9: a pour or a distillation plays on the new row (1.3 s); a tap or key press jumps to its end
  const quant = !quick && !!(fired?.card && QUANT_ARRIVAL[fired.card]);

  // Opus 11: Fixation gave a pouch its ∃ step had given before
  const st0 = fired?.card === 'fixation' && session ? current(session) : null;
  const took = st0 ? pouchTaken(st0.lines, pouchBook(st0.lines, structure(st0.lines).enclosing, st0.orderFree), fired!.row) : null;
  const again = !!took && took.first < fired!.row;

  // advance through the phases; every timer is cleared on change or unmount
  useEffect(() => {
    if (!seq || phase === 'idle') return;
    const ms =
      phase === 'recipe'
        ? (planned ?? RA_MS[fired!.card as keyof typeof RA_MS] + 400)
        : phase === 'result'
        ? FIRE_TIMING.result
        : phase === 'closing'
          ? FIRE_TIMING.close
          : reduced
            ? FIRE_TIMING.still
            : phase === 'celebrate'
              ? FIRE_TIMING.celebrate
              : phase === 'distil'
                ? fired?.card === 'volatilisation'
                  ? FIRE_TIMING.vol
                  : FIRE_TIMING.distilGoal
                : quant
                  ? fired?.card === 'distillation'
                    ? FIRE_TIMING.distil
                    : fired?.card === 'volatilisation'
                      ? FIRE_TIMING.vol
                      : fired?.card === 'fixation'
                        ? again
                          ? FIRE_TIMING.fixAgain
                          : FIRE_TIMING.fix
                        : FIRE_TIMING.quant
                  : FIRE_TIMING.arrive;
    const next: FirePhase = phase === 'recipe' ? afterRecipe : phase === 'result' ? 'closing' : phase === 'closing' ? landing : phase === 'distil' ? 'celebrate' : 'idle';
    const t = window.setTimeout(() => setSt({ seq, phase: next, via: phase }), ms);
    return () => window.clearTimeout(t);
  }, [seq, phase, reduced, landing, quant, again, planned, afterRecipe]);

  // the card is put down while its animation plays
  useEffect(() => {
    if (!seq || phase !== 'recipe') return;
    const t = window.setTimeout(() => setCardDown(seq), RA_CARD_MS);
    return () => window.clearTimeout(t);
  }, [seq, phase]);

  // a tap or key press while the card is still up fast-forwards to the new row (input is never blocked);
  // one during the goal's celebration ends it
  useEffect(() => {
    if (!seq || (phase !== 'result' && phase !== 'closing' && phase !== 'recipe' && phase !== 'celebrate' && phase !== 'distil' && !(phase === 'arrive' && quant))) return;
    const to: FirePhase = phase === 'recipe' ? afterRecipe : phase === 'celebrate' || phase === 'arrive' ? 'idle' : phase === 'distil' ? 'celebrate' : landing;
    const skip = () => setSt({ seq, phase: to, via: phase });
    window.addEventListener('pointerdown', skip, true);
    window.addEventListener('keydown', skip, true);
    return () => {
      window.removeEventListener('pointerdown', skip, true);
      window.removeEventListener('keydown', skip, true);
    };
  }, [seq, phase, landing, quant, afterRecipe]);
  void distilGoal;

  // the new row (or the goal box that became it) comes into view: smoothly, and only if it is not already fully visible
  const row = fired?.row ?? -1;
  useEffect(() => {
    if (!seq || (phase !== 'arrive' && phase !== 'celebrate' && phase !== 'distil')) return;
    // wait a frame so the put-down sheet's padding is gone before measuring
    const raf = requestAnimationFrame(() => {
      // (.row: the seals between open retorts carry a data-line too)
      const el = document.querySelector(`.sheet .row[data-line="${row}"]`);
      if (el && !fullyVisible(el)) el.scrollIntoView?.({ block: 'nearest', behavior: reduced || quick ? 'auto' : 'smooth' });
    });
    return () => cancelAnimationFrame(raf);
  }, [seq, phase, row, reduced, quick]);

  return {
    fired,
    phase,
    reduced,
    quick,
    closingCard: fired && (phase === 'result' || phase === 'closing' || (phase === 'recipe' && fired.shown && cardDown !== seq)) ? fired : null,
    arriving: fired && phase === 'arrive' ? fired.row : null,
    goalPending: !!fired?.goal && (phase === 'result' || phase === 'closing' || phase === 'recipe'),
    celebrating: !!fired?.goal && phase === 'celebrate',
    recipe: fired && phase === 'recipe' ? fired : null,
    planRecipe: (ms: number) => setPlan({ seq, ms }),
    inked: !!fired?.goal && phase === 'celebrate' && st.seq === seq && st.via === 'recipe',
    quantRow:
      fired && !reduced && quant && ((phase === 'arrive' && !fired.goal) || phase === 'distil')
        ? { row: fired.row, kind: QUANT_ARRIVAL[fired.card!]!, law: fired.card !== 'distillation' && fired.binding?.bound[0]?.kind === 'line' ? fired.binding.bound[0].index : null }
        : null,
  };
}

/** is the element wholly inside every scrolling box around it, and above the docked recipe bar? */
export function fullyVisible(el: Element): boolean {
  const r = el.getBoundingClientRect();
  let top = 0;
  let bottom = window.innerHeight;
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    const oy = getComputedStyle(p).overflowY;
    if (oy === 'auto' || oy === 'scroll' || oy === 'hidden') {
      const pr = p.getBoundingClientRect();
      top = Math.max(top, pr.top);
      bottom = Math.min(bottom, pr.bottom);
    }
  }
  const bar = document.querySelector('.wb-dock');
  if (bar && getComputedStyle(bar).position === 'fixed') bottom = Math.min(bottom, bar.getBoundingClientRect().top);
  return r.top >= top - 0.5 && r.bottom <= bottom + 0.5;
}
