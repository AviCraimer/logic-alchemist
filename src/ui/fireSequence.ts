/**
 * The little show after a recipe card fires. Purely presentational: the line is
 * already in the proof (the store wrote it at once and put the card down); this
 * only decides what the screen shows on top of that:
 *
 *   result  — the card stays up with its conclusion filled in and a short sparkle
 *   closing — the card is put down (the sheet slides back on phones, the card drops away on wide screens)
 *   arrive  — the new row is scrolled into view (only if needed) and glows briefly
 *   idle    — nothing extra
 *
 * Any tap or key press during result/closing skips straight to arrive. Undo, redo,
 * restart, a new line or another level end the sequence at once (the store clears
 * `fired`, and a sequence whose history index is no longer current is ignored).
 * Opening another card during it skips the put-down. With prefers-reduced-motion
 * there is no result or put-down step: the row is jump-scrolled and gets a static highlight.
 */
import { useEffect, useState } from 'react';
import { type Fired, useStore } from '../state/store';

export const FIRE_TIMING = {
  /** the card shows its conclusion, with a sparkle */
  result: 320,
  /** the card is put down */
  close: 260,
  /** the new row's glow-and-settle */
  arrive: 520,
  /** reduced motion: how long the static highlight stays */
  still: 700,
} as const;

export type FirePhase = 'result' | 'closing' | 'arrive' | 'idle';

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export interface FireView {
  fired: Fired | null;
  phase: FirePhase;
  reduced: boolean;
  /** the card that was put down, while it is still on screen (result and closing) */
  closingCard: Fired | null;
  /** the row that is arriving, while it glows */
  arriving: number | null;
}

export function useFireSequence(): FireView {
  const session = useStore((s) => s.session);
  const raw = session?.fired ?? null;
  // a sequence only counts while the proof is still at the state the card wrote
  const fired = raw && session && session.index === raw.at ? raw : null;
  const [reduced] = useState(prefersReducedMotion);
  const [st, setSt] = useState<{ seq: number; phase: FirePhase }>({ seq: 0, phase: 'idle' });
  const initial: FirePhase = fired ? (fired.shown && !reduced ? 'result' : 'arrive') : 'idle';
  let phase: FirePhase = !fired ? 'idle' : st.seq === fired.seq ? st.phase : initial;
  // another card was opened: the put-down card is gone at once
  const cardOpen = !!session?.card;
  if (cardOpen && (phase === 'result' || phase === 'closing')) phase = 'arrive';
  const seq = fired?.seq ?? 0;

  // advance through the phases; every timer is cleared on change or unmount
  useEffect(() => {
    if (!seq || phase === 'idle') return;
    const ms = phase === 'result' ? FIRE_TIMING.result : phase === 'closing' ? FIRE_TIMING.close : reduced ? FIRE_TIMING.still : FIRE_TIMING.arrive;
    const next: FirePhase = phase === 'result' ? 'closing' : phase === 'closing' ? 'arrive' : 'idle';
    const t = window.setTimeout(() => setSt({ seq, phase: next }), ms);
    return () => window.clearTimeout(t);
  }, [seq, phase, reduced]);

  // a tap or key press while the card is still up fast-forwards to the new row (input is never blocked)
  useEffect(() => {
    if (!seq || (phase !== 'result' && phase !== 'closing')) return;
    const skip = () => setSt({ seq, phase: 'arrive' });
    window.addEventListener('pointerdown', skip, true);
    window.addEventListener('keydown', skip, true);
    return () => {
      window.removeEventListener('pointerdown', skip, true);
      window.removeEventListener('keydown', skip, true);
    };
  }, [seq, phase]);

  // the new row comes into view: smoothly, and only if it is not already fully visible
  const row = fired?.row ?? -1;
  useEffect(() => {
    if (!seq || phase !== 'arrive') return;
    // wait a frame so the put-down sheet's padding is gone before measuring
    const raf = requestAnimationFrame(() => {
      const el = document.querySelector(`.sheet [data-line="${row}"]`);
      if (el && !fullyVisible(el)) el.scrollIntoView?.({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
    });
    return () => cancelAnimationFrame(raf);
  }, [seq, phase, row, reduced]);

  return {
    fired,
    phase,
    reduced,
    closingCard: fired && (phase === 'result' || phase === 'closing') ? fired : null,
    arriving: fired && phase === 'arrive' ? fired.row : null,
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
  const bar = document.querySelector('.recipebar');
  if (bar && getComputedStyle(bar).position === 'fixed') bottom = Math.min(bottom, bar.getBoundingClientRect().top);
  return r.top >= top - 0.5 && r.bottom <= bottom + 0.5;
}
