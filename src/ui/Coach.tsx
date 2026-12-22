/**
 * The Archivist's notes on screen (TUTORIAL-DESIGN.md §5, §6, §9, §10):
 *  - CoachLayer: the one floating slip (or the 1.1 intro card) and the polite live region;
 *  - CoachDock: on phones, the slip inside the open recipe card, in place of its hint strip;
 *  - placeSlip: the placement rules (pure, tested).
 * Slips never take focus, never block input outside themselves and never change the game.
 * The data and the engine are in src/levels/tutorial.ts.
 */
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { type CoachAnchor, type CoachView, plainText } from '../levels/tutorial';
import { useStore } from '../state/store';
import { fullyVisible, prefersReducedMotion } from './fireSequence';

// ---------------------------------------------------------------- the copy's tiny markup
const SHAPES: Record<string, [string, string]> = { tri: ['△', 'triangle'], sq: ['□', 'square'] };

/** **bold**, *italic*, [tri] / [sq] (shapes with their names for screen readers) */
export function CoachText({ text }: { text: string }) {
  const out: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|\*(.+?)\*|\[(tri|sq)\]/g;
  let at = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > at) out.push(text.slice(at, m.index));
    if (m[1] !== undefined) out.push(<b key={k++}>{m[1]}</b>);
    else if (m[2] !== undefined) out.push(<i key={k++}>{m[2]}</i>);
    else {
      const [ch, name] = SHAPES[m[3]!]!;
      out.push(
        <span key={k++} className="shape" role="img" aria-label={name}>
          {ch}
        </span>,
      );
    }
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push(text.slice(at));
  return <>{out}</>;
}

/** the Archivist's wax seal with a quill nib */
function Seal() {
  return (
    <span className="coach-seal" aria-hidden="true">
      <svg viewBox="0 0 16 16">
        <path d="M4 12.5C6 8 9 4.5 13 3C11.6 6.8 8.6 9.8 5 11.4Z" fill="#f6e7c8" opacity=".95" />
        <path d="M3.2 13.6L5.2 11.2" stroke="#f6e7c8" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    </span>
  );
}

// ---------------------------------------------------------------- placement (design §6)
export type Side = 'top' | 'bottom' | 'left' | 'right';
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}
export interface Placement {
  side: Side;
  x: number;
  y: number;
  /** where the arrow points along the slip's edge */
  ax: number;
  ay: number;
  score: number;
  /** how far the slip moved away from its anchor to clear a box it must keep clear (0: not moved); a stem bridges the gap */
  reach: number;
}

const M = 10;
const GAP = 12;
const PAD = 8;

const overlap = (x: number, y: number, w: number, h: number, q: Box) =>
  Math.max(0, Math.min(x + w, q.right) - Math.max(x, q.left)) * Math.max(0, Math.min(y + h, q.bottom) - Math.max(y, q.top));

/**
 * Try each side in order; score by the area the slip would cover in the avoid set (rows, the goal,
 * seals, the open card, the bottom bar). Covering the anchor itself (plus 8 px) is ruled out.
 * `keep` boxes (what the note talks about, e.g. a mask's words, and the bench's tiles) are never to be
 * covered: a side that would cover one first moves the slip further out along that side, past the box
 * (a stem then bridges the gap to the anchor), and is taken only if nothing better is left.
 * `strict` sides are taken only with a zero score. Ties go to the earlier side.
 */
export function placeSlip(
  a: Box,
  w: number,
  h: number,
  sides: readonly Side[],
  avoid: readonly Box[],
  vw: number,
  vh: number,
  strict: readonly Side[] = [],
  keep: readonly Box[] = [],
): Placement {
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  const pad = { left: a.left - PAD, top: a.top - PAD, right: a.right + PAD, bottom: a.bottom + PAD };
  const kept = (x: number, y: number) => keep.find((q) => overlap(x, y, w, h, q) > 0);
  let best: Placement | null = null;
  sides.forEach((side, i) => {
    let x = 0;
    let y = 0;
    const cx = (a.left + a.right) / 2;
    const cy = (a.top + a.bottom) / 2;
    if (side === 'top') [x, y] = [cx - w / 2, a.top - h - GAP];
    if (side === 'bottom') [x, y] = [cx - w / 2, a.bottom + GAP];
    if (side === 'left') [x, y] = [a.left - w - GAP, cy - h / 2];
    if (side === 'right') [x, y] = [a.right + GAP, cy - h / 2];
    x = clamp(x, M, Math.max(M, vw - w - M));
    y = clamp(y, M, Math.max(M, vh - h - M));
    // slide out past any box to keep clear, as long as the slip stays on screen
    const [x0, y0] = [x, y];
    for (let n = 0, q = kept(x, y); q && n < 8; n++, q = kept(x, y)) {
      const [nx, ny] =
        side === 'top' ? [x, Math.min(y, q.top - h - GAP)] : side === 'bottom' ? [x, Math.max(y, q.bottom + GAP)] : side === 'left' ? [Math.min(x, q.left - w - GAP), y] : [Math.max(x, q.right + GAP), y];
      if (nx < M || ny < M || nx + w > vw - M || ny + h > vh - M) {
        [x, y] = [x0, y0];
        break;
      }
      [x, y] = [nx, ny];
    }
    const hitsAnchor = overlap(x, y, w, h, pad) > 0;
    const hitsKeep = !!kept(x, y);
    const cover = avoid.reduce((t, q) => t + overlap(x, y, w, h, q), 0);
    if (strict.includes(side) && cover > 0) return;
    const reach = Math.abs(x - x0) + Math.abs(y - y0);
    const score = (hitsAnchor ? 1e9 : 0) + (hitsKeep ? 1e6 : 0) + cover + i * 50 + reach;
    if (!best || score < best.score) best = { side, x, y, score, reach, ax: clamp(cx - x, 18, w - 18), ay: clamp(cy - y, 16, h - 16) };
  });
  return best ?? { side: 'bottom', x: M, y: M, ax: w / 2, ay: 0, score: 1e9, reach: 0 };
}

/**
 * What a slip must keep clear (besides its anchor): the bench's tiles and the masks' medallions (moves a note's step often
 * needs next), and, for an anchor inside a mask's speech card, that mask's portrait and words (the
 * content the note talks about). The anchor's own box and anything holding it are never listed.
 */
/**
 * Light (parchment) surfaces: a slip anchored inside one takes the DARK variant (.coach.ink: dark ink ground,
 * light text, gold accents), so it never reads as part of the page under it (lead, 14 Dec). Decided by the
 * anchor's container, never by pixels. A surface may also opt in with data-surface="light".
 */
export const LIGHT_SURFACES = '[data-surface="light"], .card, .libbook, .libcardread, .w5page, .w5discuss, .w7plate, .w7bookplate';
export const onLightSurface = (el: Element | null | undefined) => !!el?.closest(LIGHT_SURFACES);

export const KEEP_CLEAR = '.bench .benchcard, .w7speakers button';
export const KEEP_CONTEXT: [string, string][] = [['.w5speech', '.w5who, .w5bubble, .w7fold']];

/** the sides to try for an anchor (wide: ≥ 1100 px) */
export function sidesFor(anchor: CoachAnchor, narrow: boolean): { sides: Side[]; strict?: Side[]; dockBottom?: boolean } {
  const kind = anchor.split(':')[0]!;
  if (narrow) {
    if (kind === 'rail') return { sides: ['top'] };
    if (kind === 'top') return { sides: ['bottom'] };
    if (anchor === 'goal' || anchor === 'sheet' || anchor === 'seal:wax' || anchor === 'twin:head') return { sides: ['bottom'], strict: ['bottom'], dockBottom: true };
    if (kind === 'win') return { sides: ['top'] };
    return { sides: ['bottom', 'top'] };
  }
  if (kind === 'rail') return { sides: ['right', 'bottom'] };
  if (kind === 'top') return { sides: ['bottom', 'left'] };
  if (kind === 'bench') return { sides: ['left', 'bottom', 'top'], strict: ['left'] };
  if (kind === 'win') return { sides: ['top'] };
  // the wax sits on its seal's rim: beside it covers fewer lines than below it
  if (anchor === 'seal:wax' || anchor === 'twin:head') return { sides: ['bottom', 'top', 'right', 'left'] };
  return { sides: ['bottom', 'top'] };
}

/** the anchors that live in the open recipe card: on phones their slip is docked inside it */
export const inCard = (a: CoachAnchor) => a === 'card' || a.startsWith('card:');

/** the written pointer of a bottom-docked slip on phones */
const DOCK_POINTER: Partial<Record<CoachAnchor, string>> = {
  goal: '↑ the goal',
  sheet: '↑ your proof',
  'seal:wax': '↑ the wax seal',
  'twin:head': '↑ the retorts',
};

/** anchors that get the still gold ring when they are not spotlit (never a row: no anchor is a row) */
const RING = (a: CoachAnchor) => !['goal', 'sheet', 'card', 'card:make', 'bench', 'win:stars', 'picker', 'twin:head'].includes(a) && !a.startsWith('card:slot');

export const anchorSelector = (a: CoachAnchor) => (a.startsWith('line:') ? `.sheet [data-line="${a.slice(5)}"]` : `[data-coach="${a}"]`);

// ---------------------------------------------------------------- the slip
function Slip({ view, docked, pointer, style, side, arrow, slipRef, ink }: {
  view: Extract<CoachView, { kind: 'step' | 'rescue' | 'tip' }>;
  docked?: boolean;
  pointer?: string;
  style?: React.CSSProperties;
  side?: Side;
  arrow?: boolean;
  slipRef?: React.Ref<HTMLElement>;
  /** the dark variant: the slip sits on a light surface (see LIGHT_SURFACES) */
  ink?: boolean;
}) {
  const ack = useStore((s) => s.coachAck);
  const skip = useStore((s) => s.skipTutorial);
  const mute = useStore((s) => s.muteTips);
  const closeTip = useStore((s) => s.closeTip);
  const close = () => {
    const hadFocus = !!(document.activeElement && (document.activeElement as HTMLElement).closest?.('.coach'));
    closeTip(view.id, view.kind);
    if (hadFocus) refocus(view.anchor);
  };
  return (
    <aside
      ref={slipRef}
      onKeyDown={onEscClose(close)}
      className={`coach${view.kind === 'rescue' ? ' rescue' : ''}${docked ? ' docked' : ''}${ink ? ' ink' : ''}`}
      role="note"
      aria-label="The Archivist"
      data-side={side}
      data-step={view.id}
      style={style}
    >
      <CloseTip onClose={close} />
      <div className="coach-body">
        <Seal />
        <div className="coach-main">
          {pointer && (
            <span className="coach-up" aria-hidden="true">
              {pointer}
            </span>
          )}
          <div className="coach-text" id="coach-text">
            <CoachText text={view.text} />
          </div>
        </div>
      </div>
      <div className="coach-foot">
        {view.count && (
          <span className="coach-count" aria-label={`Step ${view.count[0]} of ${view.count[1]}`}>
            {view.count[0]} / {view.count[1]}
          </span>
        )}
        {view.ack && (
          <button type="button" className="coach-ok" onClick={() => ack(view.id)}>
            {view.ack}
          </button>
        )}
        <button type="button" className="coach-skip" onClick={view.foot === 'tips' ? mute : skip}>
          {view.foot === 'tips' ? 'No more tips' : 'Skip tutorial'}
        </button>
      </div>
      {arrow && <span className="coach-stem" aria-hidden="true" />}
      {arrow && <span className="coach-arrow" aria-hidden="true" />}
    </aside>
  );
}

/**
 * The × on a slip or note: closes THAT one only ("No more tips" stays as it is). A real button
 * (aria-label "Close tip", 32 px or more); Esc on a focused slip does the same (see onEscClose).
 */
export function CloseTip({ onClose, className }: { onClose: () => void; className?: string }) {
  return (
    <button type="button" className={`coach-close${className ? ` ${className}` : ''}`} aria-label="Close tip" title="Close tip" onClick={onClose}>
      <span aria-hidden="true">×</span>
    </button>
  );
}

/** Esc inside a focused tip closes it (and goes no further: an open card underneath stays open) */
export function onEscClose(close: () => void) {
  return (e: React.KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    e.stopPropagation();
    e.preventDefault();
    close();
  };
}

/** after a × the focus goes back to what the slip pointed at (or stays on the page) */
function refocus(anchor?: CoachAnchor) {
  const el = anchor ? document.querySelector<HTMLElement>(anchorSelector(anchor)) : null;
  if (el && el.getClientRects().length) el.focus?.({ preventScroll: true });
}

/** phones: the slip inside the open recipe card, in place of the card's hint strip */
export function CoachDock({ view, ink = true }: { view: CoachView; ink?: boolean }) {
  if (view.kind === 'intro') return null;
  // docked inside the recipe card: always on its parchment (in a dialog the ground is dark: the light slip)
  return <Slip view={view} docked pointer={view.pointer} ink={ink} />;
}

/** the 1.1 intro card: a parchment card above the bottom bar on a light dim (no focus is taken) */
function Intro({ view }: { view: Extract<CoachView, { kind: 'intro' }> }) {
  const ack = useStore((s) => s.coachAck);
  const skip = useStore((s) => s.skipTutorial);
  const close = () => ack(view.id);
  return (
    <>
      <div className="coach-dim" aria-hidden="true" />
      <section className="coach-intro" role="note" aria-labelledby="coach-intro-title" data-step={view.id} onKeyDown={onEscClose(close)}>
        <CloseTip onClose={close} />
        <span className="kicker">{view.intro.kicker}</span>
        <h2 id="coach-intro-title">{view.intro.title}</h2>
        <p>
          <CoachText text={view.intro.text} />
        </p>
        <div className="btnrow">
          <button type="button" className="go" onClick={() => ack(view.id)}>
            Show me
          </button>
          <button type="button" className="later" onClick={skip}>
            Skip tutorial
          </button>
        </div>
      </section>
    </>
  );
}

/** the one polite live region: "The Archivist: …. Step 2 of 5.", 400 ms after the slip changes */
function CoachAnnouncer({ view }: { view: CoachView | null }) {
  const [msg, setMsg] = useState('');
  const say = !view
    ? ''
    : view.kind === 'intro'
      ? `The Archivist: ${view.intro.title}. ${plainText(view.intro.text, true)}`
      : `The Archivist: ${plainText(view.text, true)}${view.count ? ` Step ${view.count[0]} of ${view.count[1]}.` : ''}`;
  useEffect(() => {
    if (!say) return;
    const t = window.setTimeout(() => setMsg(say), 400);
    return () => window.clearTimeout(t);
  }, [say]);
  return (
    <div className="sr-only" role="status" aria-live="polite" data-testid="coach-announcer">
      {msg}
    </div>
  );
}

interface Pos {
  host: HTMLElement | null;
  style: React.CSSProperties;
  side?: Side;
  arrow: boolean;
  pointer?: string;
  ok: boolean;
  /** the anchor sits on a light surface: the dark slip */
  light?: boolean;
}

/**
 * The floating slip: finds its anchor, describes it (aria-describedby), rings it if it is not
 * spotlit, scrolls it into view if needed, and places itself (portaled into a dialog when the
 * anchor is inside one, so aria-modal does not hide it). With no anchor on screen there is no slip.
 */
export function CoachLayer({ view, narrow }: { view: CoachView | null; narrow: boolean }) {
  const tipSeen = useStore((s) => s.tipSeen);
  const docked = !!view && view.kind !== 'intro' && (view.anchor === 'dialog' || (narrow && inCard(view.anchor)));
  const floating = view && view.kind !== 'intro' && !docked ? view : null;
  const slipRef = useRef<HTMLElement>(null);
  const [pos, setPos] = useState<Pos>({ host: null, style: { visibility: 'hidden' }, arrow: true, ok: false });
  const hostRef = useRef<HTMLElement | null>(null);
  hostRef.current = pos.host;
  const anchor: CoachAnchor | null = view && view.kind !== 'intro' ? view.anchor : null;
  const viewKey = view ? `${view.id}|${view.kind === 'intro' ? '' : view.text}` : '';

  // an in-card tip (or the How it works pointer) that has been shown and has gone is remembered as seen
  const prevTip = useRef<string | null>(null);
  useEffect(() => {
    const prev = prevTip.current;
    const id = view && view.kind === 'tip' && (view.id.startsWith('incard:') || view.id.startsWith('note:') || view.id === 'howto') ? view.id : null;
    if (prev && prev !== id) tipSeen(prev);
    prevTip.current = id;
  }, [view?.id]);
  useEffect(() => () => void (prevTip.current && tipSeen(prevTip.current)), []);

  // the anchor: described by the slip's text, ringed if not spotlit, brought into view
  useEffect(() => {
    if (!anchor) return;
    let el: HTMLElement | null = null;
    let raf = 0;
    let tries = 0;
    const attach = () => {
      el = document.querySelector<HTMLElement>(anchorSelector(anchor));
      if (!el) {
        if (tries++ < 30) raf = requestAnimationFrame(attach);
        return;
      }
      const prev = el.getAttribute('aria-describedby');
      if (!prev?.split(' ').includes('coach-text')) el.setAttribute('aria-describedby', `${prev ? `${prev} ` : ''}coach-text`);
      if (RING(anchor) && !el.classList.contains('spot')) el.classList.add('coach-target');
      if (anchor !== 'sheet' && !(docked && inCard(anchor)) && !fullyVisible(el)) el.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    };
    attach();
    return () => {
      cancelAnimationFrame(raf);
      if (!el) return;
      const rest = (el.getAttribute('aria-describedby') ?? '').split(' ').filter((x) => x && x !== 'coach-text');
      if (rest.length) el.setAttribute('aria-describedby', rest.join(' '));
      else el.removeAttribute('aria-describedby');
      el.classList.remove('coach-target');
    };
  }, [anchor, docked, viewKey]);

  // placement: measured after layout, re-placed on scroll, resize and size changes (and for a moment while things settle)
  useLayoutEffect(() => {
    if (!floating) return;
    let raf = 0;
    let frames = 0;
    let last = '';
    const place = () => {
      const el = document.querySelector<HTMLElement>(anchorSelector(floating.anchor));
      const slip = slipRef.current;
      // in a dialog: the slip is portaled into it; a slip whose anchor is behind an open dialog waits
      // (any open aria-modal dialog that does not hold the anchor: the Library's book too, 14 Dec)
      const modal = el?.closest<HTMLElement>('.modal') ?? null;
      const scrimOpen = document.querySelector('.scrim');
      const covered = !!el && [...document.querySelectorAll('[aria-modal="true"]')].some((d) => !d.contains(el) && d.getClientRects().length > 0);
      if (!el || (scrimOpen && !modal) || covered || el.getClientRects().length === 0) {
        if (last !== 'hidden') {
          last = 'hidden';
          setPos({ host: modal, style: { visibility: 'hidden' }, arrow: true, ok: false });
        }
        return;
      }
      if (modal !== hostRef.current) {
        // move into (or out of) the dialog first; the effect runs again once it is there
        hostRef.current = modal;
        setPos({ host: modal, style: { visibility: 'hidden' }, arrow: true, ok: false });
        return;
      }
      if (!slip) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      // card anchors on wide screens: the slip goes below the whole card, never over the sheet
      const target = !narrow && inCard(floating.anchor) ? (el.closest('.card') ?? el) : el;
      const r = target.getBoundingClientRect();
      const avoid = [...document.querySelectorAll<HTMLElement>('.sheet .row, .goalrow, .seal, .card, .recipebar, .w4twin')]
        .filter((e) => e !== target && !e.contains(target) && !target.contains(e) && !(modal && !modal.contains(e)))
        .map((e) => e.getBoundingClientRect());
      const keepEls = [...document.querySelectorAll<HTMLElement>(KEEP_CLEAR)];
      for (const [ctx, sel] of KEEP_CONTEXT) {
        const host = target.closest(ctx);
        if (host) keepEls.push(...host.querySelectorAll<HTMLElement>(sel));
      }
      const keep = keepEls
        .filter((e) => e !== target && !e.contains(target) && !target.contains(e) && !(modal && !modal.contains(e)) && e.getClientRects().length > 0)
        .map((e) => e.getBoundingClientRect());
      const rule = sidesFor(floating.anchor, narrow);
      const w = narrow ? vw - 24 : Math.min(300, Math.max(200, slip.offsetWidth));
      const h = slip.offsetHeight;
      let p = placeSlip(r, w, h, rule.sides, avoid, vw, vh, rule.strict, keep);
      let style: React.CSSProperties;
      let arrow = true;
      let pointer: string | undefined;
      if (rule.dockBottom && (p.score >= 1e9 || (rule.strict?.includes(p.side) === false) || p.score > 0)) {
        // phones: sit above the bottom bar with a written pointer
        const bar = document.querySelector('.recipebar')?.getBoundingClientRect();
        const bottom = bar && bar.top < vh ? bar.top : vh;
        style = { left: 12, top: Math.max(M, bottom - h - 10), width: vw - 24, maxWidth: 'none' };
        arrow = false;
        // the step's own pointer first (9.1: "↑ the white stone"), else the anchor's
        pointer = ('pointer' in floating && floating.pointer) || DOCK_POINTER[floating.anchor];
        p = { ...p, side: 'top' };
      } else {
        style = {
          left: p.x,
          top: p.y,
          ...(narrow ? { width: w, maxWidth: 'none' } : {}),
          ['--ax' as string]: `${p.ax}px`,
          ['--ay' as string]: `${p.ay}px`,
          ...(p.reach > 0.5 ? { ['--reach' as string]: `${Math.round(p.reach)}px` } : {}),
        };
      }
      const light = onLightSurface(el);
      const key = JSON.stringify([style, p.side, arrow, modal ? 1 : 0, light]);
      if (key === last) return;
      last = key;
      setPos({ host: modal, style, side: p.side, arrow, pointer, ok: true, light });
    };
    const loop = () => {
      place();
      if (frames++ < 45) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const on = () => {
      frames = 0;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener('scroll', on, true);
    window.addEventListener('resize', on);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(on) : null;
    for (const sel of [anchorSelector(floating.anchor), '.cardsheet', '.recipebar', '.sheet']) {
      const e = document.querySelector(sel);
      if (e) ro?.observe(e);
    }
    if (slipRef.current) ro?.observe(slipRef.current);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', on, true);
      window.removeEventListener('resize', on);
      ro?.disconnect();
    };
  }, [viewKey, narrow, pos.host, !!floating]);

  // a fixed slip inside a transformed dialog: shift by the difference between where it is and where it should be
  useLayoutEffect(() => {
    const slip = slipRef.current;
    if (!slip || !pos.ok || !pos.host) return;
    const want = { x: Number(pos.style.left), y: Number(pos.style.top) };
    const got = slip.getBoundingClientRect();
    const dx = got.left - want.x;
    const dy = got.top - want.y;
    if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
      slip.style.left = `${want.x - dx}px`;
      slip.style.top = `${want.y - dy}px`;
    }
  });

  let node: ReactNode = null;
  if (view?.kind === 'intro') node = <Intro view={view} />;
  else if (floating) {
    const slip = (
      <Slip
        view={floating}
        slipRef={slipRef}
        side={pos.side}
        arrow={pos.arrow}
        pointer={pos.pointer}
        ink={pos.light}
        style={pos.ok ? pos.style : { ...pos.style, left: 0, top: 0, visibility: 'hidden' }}
      />
    );
    node = pos.host ? createPortal(slip, pos.host) : slip;
  }
  return (
    <>
      {node}
      <CoachAnnouncer view={view} />
    </>
  );
}
