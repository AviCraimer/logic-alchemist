/**
 * The reading overlay: any proposition drawn as glassware can be read as text.
 *
 * One delegated listener on the document watches elements that carry `data-reading` (FormulaArt,
 * PatternArt once its blanks are bound, the Twin Retorts gold seals, the Recall tags…) and shows that
 * reading in a small dark pill:
 *  - touch / pen: a long press (LONG_PRESS_MS) shows it above the finger. The press does not count as a
 *    tap: the click that follows is swallowed, and the native context menu / callout is prevented. The pill
 *    stays while the finger is down and for a moment after release (LINGER_MS), so it can be read.
 *  - mouse: resting on a proposition for HOVER_MS shows it above the pointer; leaving it hides it.
 *  - keyboard: nothing to do. A focusable element holding a proposition already has its reading in its
 *    accessible name, and the pill is aria-hidden (screen readers get the same text already).
 * A tap or press elsewhere, a scroll, a key (Esc among them) or a resize hides it, and so does its own
 * × ("Close tip", a 32 px button; taps on the pill itself are not taps elsewhere). Only one pill is ever shown.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { prefersReducedMotion } from './fireSequence';

export const LONG_PRESS_MS = 450;
export const HOVER_MS = 600;
/** after a long press is released, the pill stays this long (its ×, a tap elsewhere or a scroll hides it at once) */
export const LINGER_MS = 3000;
/** a finger that moves further than this before the long press completes is scrolling, not pressing */
const SLOP = 10;
/** the pill's gap above a finger (the fingertip covers about this much above the touch point) and a pointer */
const FINGER_GAP = 44;
const POINTER_GAP = 14;

interface Tip {
  text: string;
  x: number;
  y: number;
  touch: boolean;
}

/**
 * The proposition an event is over. A disabled button (a proof row when no card is picking) takes its
 * descendants' pointer events as its own target, so inside one the proposition is found by position.
 */
const readingEl = (t: EventTarget | null, x?: number, y?: number): Element | null => {
  const el = t instanceof Element ? t : t instanceof Node ? t.parentElement : null;
  if (!el) return null;
  const hit = el.closest('[data-reading]');
  if (hit || x === undefined || y === undefined || !el.matches(':disabled')) return hit;
  const inside = [...el.querySelectorAll('[data-reading]')].filter((c) => {
    const r = c.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  });
  return inside[inside.length - 1] ?? null;
};
const readingOf = (el: Element) => el.getAttribute('data-reading') ?? '';
/** on the pill itself (its ×): not a press elsewhere, not a hover away */
const inPill = (t: EventTarget | null | undefined) => t instanceof Element && !!t.closest('.readtip');

export function ReadingTip() {
  const [tip, setTip] = useState<Tip | null>(null);
  const hideRef = useRef<() => void>(() => setTip(null));
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let linger: ReturnType<typeof setTimeout> | undefined;
    // the press being timed (touch / pen)
    let press: { x: number; y: number; el: Element; id: number } | null = null;
    // the proposition under the mouse, and where the mouse is
    let hoverEl: Element | null = null;
    let mouse = { x: 0, y: 0 };
    let shown: 'touch' | 'mouse' | null = null;
    // a long press was shown: swallow the click its release makes (until this time)
    let swallowUntil = 0;

    const clear = () => {
      if (timer) clearTimeout(timer);
      timer = undefined;
    };
    const hide = () => {
      clear();
      if (linger) clearTimeout(linger);
      linger = undefined;
      if (shown) setTip(null);
      shown = null;
    };
    const show = (el: Element, x: number, y: number, touch: boolean) => {
      const text = readingOf(el);
      if (!text || !el.isConnected) return;
      shown = touch ? 'touch' : 'mouse';
      setTip({ text, x, y, touch });
    };
    const isTouch = (e: PointerEvent) => e.pointerType === 'touch' || e.pointerType === 'pen';
    hideRef.current = hide;

    const onDown = (e: PointerEvent) => {
      if (inPill(e.target)) {
        // a press on the pill (its ×): the pill waits for the click
        if (linger) clearTimeout(linger);
        linger = undefined;
        return;
      }
      hide();
      swallowUntil = 0;
      press = null;
      if (!isTouch(e)) {
        hoverEl = null; // a mouse press is a click: no hover pill until the mouse moves on
        return;
      }
      const el = readingEl(e.target, e.clientX, e.clientY);
      if (!el) return;
      press = { x: e.clientX, y: e.clientY, el, id: e.pointerId };
      timer = setTimeout(() => {
        timer = undefined;
        if (!press) return;
        show(press.el, press.x, press.y, true);
        swallowUntil = Infinity; // until the release, then a short window for its click
      }, LONG_PRESS_MS);
    };
    const onMove = (e: PointerEvent) => {
      if (isTouch(e)) {
        if (press && e.pointerId === press.id && Math.hypot(e.clientX - press.x, e.clientY - press.y) > SLOP && !shown) {
          clear();
          press = null;
        }
        return;
      }
      mouse = { x: e.clientX, y: e.clientY };
      if (e.buttons || inPill(e.target)) return; // dragging or pressing: no hover; on the pill: it stays
      const el = readingEl(e.target, e.clientX, e.clientY);
      if (el === hoverEl) return;
      hoverEl = el;
      hide();
      if (el)
        timer = setTimeout(() => {
          timer = undefined;
          if (hoverEl === el) show(el, mouse.x, mouse.y, false);
        }, HOVER_MS);
    };
    const onUp = (e: PointerEvent) => {
      if (!isTouch(e)) return;
      clear();
      press = null;
      if (shown === 'touch') {
        swallowUntil = Date.now() + 800;
        linger = setTimeout(hide, LINGER_MS);
      }
    };
    const onCancel = (e: PointerEvent) => {
      if (!isTouch(e)) return;
      clear();
      press = null;
      // the browser took the gesture (a scroll): the pill goes; a shown long press still swallows its click
      if (shown === 'touch') {
        swallowUntil = Date.now() + 800;
        hide();
      }
    };
    const onOut = (e: PointerEvent) => {
      if (isTouch(e) || inPill(e.relatedTarget)) return;
      // the mouse left the window, or left the proposition for something that is not one
      if (!e.relatedTarget || !readingEl(e.relatedTarget)) {
        if (hoverEl && (!e.relatedTarget || !hoverEl.contains(e.relatedTarget as Node))) {
          hoverEl = null;
          hide();
        }
      }
    };
    const onClick = (e: MouseEvent) => {
      if (inPill(e.target)) return;
      if (swallowUntil && Date.now() <= swallowUntil) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
      }
      swallowUntil = 0;
    };
    const onContext = (e: MouseEvent) => {
      // a long press on a proposition: no native menu or callout (a mouse's right click is left alone)
      if ((press || shown === 'touch') && readingEl(e.target, e.clientX, e.clientY)) e.preventDefault();
    };
    const onScroll = () => {
      if (shown || timer) {
        clear();
        press = null;
        if (shown) hide();
      }
    };
    const onKey = () => hide();

    const opts = { capture: true } as const;
    document.addEventListener('pointerdown', onDown, opts);
    document.addEventListener('pointermove', onMove, opts);
    document.addEventListener('pointerup', onUp, opts);
    document.addEventListener('pointercancel', onCancel, opts);
    document.addEventListener('pointerout', onOut, opts);
    document.addEventListener('click', onClick, opts);
    document.addEventListener('contextmenu', onContext, opts);
    document.addEventListener('keydown', onKey, opts);
    window.addEventListener('scroll', onScroll, opts);
    window.addEventListener('resize', onKey);
    window.addEventListener('blur', onKey);
    return () => {
      clear();
      if (linger) clearTimeout(linger);
      document.removeEventListener('pointerdown', onDown, opts);
      document.removeEventListener('pointermove', onMove, opts);
      document.removeEventListener('pointerup', onUp, opts);
      document.removeEventListener('pointercancel', onCancel, opts);
      document.removeEventListener('pointerout', onOut, opts);
      document.removeEventListener('click', onClick, opts);
      document.removeEventListener('contextmenu', onContext, opts);
      document.removeEventListener('keydown', onKey, opts);
      window.removeEventListener('scroll', onScroll, opts);
      window.removeEventListener('resize', onKey);
      window.removeEventListener('blur', onKey);
    };
  }, []);
  return tip ? createPortal(<TipPill tip={tip} onClose={() => hideRef.current()} />, document.body) : null;
}

/** where the pill goes: above the point, centred on it, inside the viewport; below only if there is no room above */
export function placeTip(t: { x: number; y: number; touch: boolean }, size: { w: number; h: number }, view: { w: number; h: number }): { left: number; top: number; below: boolean } {
  const M = 8;
  const gap = t.touch ? FINGER_GAP : POINTER_GAP;
  const left = Math.max(M, Math.min(t.x - size.w / 2, view.w - size.w - M));
  let top = t.y - gap - size.h;
  let below = false;
  if (top < M) {
    // no room above: beside-and-below, clear of the fingertip
    top = Math.min(t.y + gap + (t.touch ? 24 : 6), view.h - size.h - M);
    below = true;
  }
  return { left, top, below };
}

function TipPill({ tip, onClose }: { tip: Tip; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const p = placeTip(tip, { w: r.width, h: r.height }, { w: window.innerWidth, h: window.innerHeight });
    setPos({ left: p.left, top: p.top });
  }, [tip]);
  return (
    <div
      ref={ref}
      className={`readtip${tip.touch ? ' touch' : ''}${prefersReducedMotion() ? ' still' : ''}`}
      aria-hidden="true"
      data-testid="readtip"
      style={pos ? { left: pos.left, top: pos.top } : { left: 0, top: 0, visibility: 'hidden' }}
    >
      <span className="readtip-text">{tip.text}</span>
      {/* the pill is aria-hidden (its text is already in the proposition's name), so its × stays out of the tab order; Esc, like any key, hides it */}
      <button type="button" className="coach-close readtip-close" aria-label="Close tip" title="Close tip" tabIndex={-1} onClick={onClose}>
        <span aria-hidden="true">×</span>
      </button>
    </div>
  );
}
