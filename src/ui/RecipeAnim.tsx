/**
 * The recipe animations on the proof (art/rAnim.ts): measures the rows as they are drawn and lays the overlay over them,
 * as QuantOverlay does for the tincture cards. Decoration only: the step is already written. It is mounted while the
 * fire sequence is in its 'recipe' phase, and tells the sequence how long it will play.
 */
import { useLayoutEffect, useState } from 'react';
import { type Apart, type Dst, type Frame, type Played, type RBox, type RecipeAnim, type Src, type Stage, RA_MS, conjunctionOverlay, settle, dissolutionOverlay, pelicanOverlay, projectionOverlay, retortsOverlay, separationOverlay, takeApart } from '../art/rAnim';
import { sealFit } from '../art/w4Retorts';
import { SHEET, type Style, nodeOf } from '../art/vessels';
import { type Formula, conjunctsOf, eqFor, key } from '../core/formula';
import { type Line, stepNo } from '../core/proof';
import { levelById } from '../levels';
import { type Fired, useStore } from '../state/store';
import { useDeciphered } from './Art';

/** the cards that play an animation of their own on the proof */
export const isRecipeAnim = (card: string | null | undefined): card is RecipeAnim => !!card && card in RA_MS;
/** how long the proof takes to scroll the new step into view */
const SCROLL_MS = 440;

/** the nearest box that scrolls the proof up and down */
function scrollerOf(el: HTMLElement): HTMLElement {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    const oy = getComputedStyle(p).overflowY;
    if ((oy === 'auto' || oy === 'scroll') && p.scrollHeight > p.clientHeight + 1) return p;
  }
  return (document.scrollingElement as HTMLElement) ?? document.documentElement;
}

/** scrolls by `by` px over `ms`, easing out; returns a function that ends it: at once where it was going, or where it is */
function easeScroll(el: HTMLElement, by: number, ms: number): (arrive: boolean) => void {
  if (Math.abs(by) < 1) return () => {};
  let raf = 0;
  let from: number | null = null;
  const t0 = performance.now();
  const step = (now: number) => {
    const t = Math.min(1, Math.max(0, (now - t0) / Math.max(1, ms)));
    from ??= el.scrollTop;
    el.scrollTop = from + by * (1 - (1 - t) ** 3);
    raf = t < 1 ? requestAnimationFrame(step) : 0;
  };
  raf = requestAnimationFrame(step);
  return (arrive) => {
    if (!raf) return;
    cancelAnimationFrame(raf);
    if (arrive) el.scrollTop = (from ?? el.scrollTop) + by;
  };
}

/** what stands in a vessel, as formulas, in the order takeApart lists its parts */
function partsOf(f: Formula, a: Apart): Formula[] {
  if (a.kind === 'andN') return conjunctsOf(f);
  if (f.kind === 'and' || f.kind === 'or' || f.kind === 'imp' || f.kind === 'iff') return [f.left, f.right];
  return f.kind === 'not' ? [f.arg] : [];
}

export function RecipeOverlay({ sheet, fired, lines, onPlan }: { sheet: React.RefObject<HTMLDivElement | null>; fired: Fired; lines: readonly Line[]; onPlan: (ms: number) => void }) {
  const [markup, setMarkup] = useState('');
  /** an argument brought down on a plate: its step number, written beside it */
  const [plate, setPlate] = useState<{ n: number; gentle: boolean; style: React.CSSProperties } | null>(null);
  const deciphered = useDeciphered();
  const levelId = useStore((s) => s.session!.levelId);
  useLayoutEffect(() => {
    const root = sheet.current;
    const card = fired.card;
    if (!root || !isRecipeAnim(card)) return onPlan(0);
    const undos: (() => void)[] = [];
    const play = (): (() => void) | void => {
      const L = levelById(levelId)!;
      const style: Style = { ...SHEET, deciphered };
      const eq = eqFor(L.orderFree);
      const R = root.getBoundingClientRect();
      const box = (r: DOMRect): RBox => ({ x: r.left - R.left + root.scrollLeft, y: r.top - R.top + root.scrollTop, w: r.width, h: r.height });
      const rowOf = (i: number) => root.querySelector<HTMLElement>(`.row[data-line="${i}"]`);
      const goalRow = fired.goal ? root.querySelector<HTMLElement>('.row.goalrow') : null;
      const newRow = goalRow ?? rowOf(fired.row);
      const newSvg = newRow?.querySelector<SVGSVGElement>('.formula svg');
      const made0 = lines[fired.row]?.formula;
      if (!newRow || !newSvg || !made0) return onPlan(0);
      // the goal box draws the goal as it is stated (an order-free flask may hold the same facts in another order)
      const madeF = fired.goal ? L.goal : made0;
      const frame = (svg: SVGSVGElement): Frame => {
        const r = svg.getBoundingClientRect();
        const vb = svg.viewBox.baseVal;
        return { x: r.left - R.left + root.scrollLeft, y: r.top - R.top + root.scrollTop, k: vb && vb.width ? r.width / vb.width : 1 };
      };
      const apart = (f: Formula) => takeApart(nodeOf(f, L.orderFree), style);
      // a step's picture window. A picture wider than its row is cut at the window's edges, and so is everything that
      // plays on it; one that fits is not cut at all, so its window is open to the right edge of the proof
      const port = (row: HTMLElement): RBox => {
        const el = row.querySelector<HTMLElement>('.formula') ?? row;
        const b = box(el.getBoundingClientRect());
        return el.scrollWidth > el.clientWidth + 1 ? b : { ...b, w: Math.max(b.w, root.scrollWidth - b.x) };
      };
      const src = (i: number): (Src & { f: Formula }) | null => {
        const row = rowOf(i);
        const svg = row?.querySelector<SVGSVGElement>('.formula svg');
        const f = lines[i]?.formula;
        return row && svg && f ? { f, apart: apart(f), frame: frame(svg), port: port(row) } : null;
      };
      const made: Dst = { apart: apart(madeF), frame: frame(newSvg) };

      const bound = fired.binding?.bound ?? [];
      const lineAt = (n: number) => (bound[n]?.kind === 'line' ? (bound[n] as { index: number }).index : -1);
      const picOf = (i: number) => rowOf(i)?.querySelector<SVGSVGElement>('.formula svg') ?? null;

      // ---- where the proof settles for the animation, and what is in view there
      // The part of the proof in view once everything has settled: under every box that clips the proof (whether or not it
      // has anything to scroll just now), and above the dock AS IT STANDS ONCE THE CARD IS PUT DOWN (the card is still up
      // at this moment: the dock is measured without it).
      const sc = scrollerOf(root);
      let top = 0;
      let bottom = window.innerHeight;
      for (let p = root.parentElement; p && p !== document.body; p = p.parentElement) {
        if (getComputedStyle(p).overflowY === 'visible') continue;
        const r = p.getBoundingClientRect();
        top = Math.max(top, r.top);
        bottom = Math.min(bottom, r.bottom);
      }
      const dock = document.querySelector<HTMLElement>('.wb-dock');
      let shrink = 0; // the dock gets this much lower when the card goes: the proof's bottom padding goes with it
      if (dock && getComputedStyle(dock).position === 'fixed' && getComputedStyle(dock).display !== 'none') {
        const inHand = dock.classList.contains('inhand');
        const now = dock.getBoundingClientRect().height;
        if (inHand) dock.classList.remove('inhand');
        const settled = dock.getBoundingClientRect();
        if (inHand) dock.classList.add('inhand');
        shrink = Math.max(0, now - settled.height);
        bottom = Math.min(bottom, settled.top);
      }
      const nr = newRow.getBoundingClientRect();
      // the open pairs around the new step: each one's header sticks under the top of the proof once its pair reaches it
      const heads: { pair: DOMRect; h: number }[] = [];
      for (let p = newRow.parentElement?.closest<HTMLElement>('.w4twin'); p && root.contains(p); p = p.parentElement?.closest<HTMLElement>('.w4twin')) {
        const head = p.querySelector<HTMLElement>(':scope > .w4twin-head.sticky');
        if (head) heads.push({ pair: p.getBoundingClientRect(), h: head.offsetHeight });
      }
      const under = (shift: number) => heads.filter((x) => x.pair.top - shift < top + 1).reduce((n, x) => n + x.h, 0);
      const head0 = heads.reduce((n, x) => n + x.h, 0);
      // what the animation plays on, most wanted first (art/rAnim.ts settle): it comes into view with the new step if both fit
      const pairEl = card === 'twinRetorts' ? root.querySelector<HTMLElement>(`.w4closedpair[data-or="${lineAt(0)}"]`) : null;
      const pic0 = picOf(lineAt(0))?.getBoundingClientRect() ?? null;
      const wants: [number, number][] = [];
      let plateH = 0;
      if (card === 'separation' && pic0) {
        // the flask with the room above its neck (the lifted seal, the copy coming out); failing that, the flask
        const room = newSvg.getBoundingClientRect().height + 8;
        wants.push([pic0.top - room, pic0.bottom + 2], [pic0.top - 2, pic0.bottom + 2]);
        plateH = pic0.height + room + 40;
      } else if (card === 'projection' && pic0) {
        // the whole alembic: head, beak and seal, receiver, flame
        wants.push([pic0.top - 4, pic0.bottom + 6]);
        plateH = pic0.height + 40;
      } else if (pairEl) {
        // the closed pair; failing that, what tips or is yanked: its two seals and the chain between them
        const r = pairEl.getBoundingClientRect();
        wants.push([r.top, r.bottom]);
        const ss = [...pairEl.querySelectorAll('.w4fseal svg')].map((e) => e.getBoundingClientRect()).filter((x) => x.height > 0);
        if (ss.length) wants.push([Math.min(...ss.map((x) => x.top)) - 8, Math.max(...ss.map((x) => x.bottom)) + 8]);
      } else {
        // the others play on nothing: their arguments are shown too when everything fits, and not otherwise
        const rs = [0, 1].map((n) => picOf(lineAt(n))?.getBoundingClientRect()).filter((r): r is DOMRect => !!r);
        if (rs.length) wants.push([Math.min(...rs.map((r) => r.top)) - 2, Math.max(...rs.map((r) => r.bottom)) + 2]);
      }
      const band0: [number, number] = [top + head0 + 6, bottom - 10];
      const lim: [number, number] = [-sc.scrollTop, Math.max(0, sc.scrollHeight - sc.clientHeight - shrink - sc.scrollTop)];
      const { by, shown } = settle({ band: band0, step: [nr.top, nr.bottom], wants, lim, plate: plateH });
      // Separation, Projection and the retorts play ON something. If the proof has to move to bring it into view, they
      // wait until it has settled (a short, quick scroll), so nothing plays on a vessel that is still half out of view.
      const w = shown >= 0 ? wants[shown]! : null;
      const plays = card === 'separation' || card === 'projection' || card === 'twinRetorts';
      const moved = Math.abs(by) >= 1;
      const wasHidden = !!w && (w[0] < band0[0] - 0.5 || w[1] > band0[1] + 0.5);
      const scrollMs = plays && moved && wasHidden ? Math.max(200, Math.min(360, 160 + Math.abs(by))) : SCROLL_MS;
      const hold = plays && moved && wasHidden ? Math.round(scrollMs * 0.85) : 0;
      const stage: Stage = {
        width: root.scrollWidth,
        height: root.scrollHeight,
        band: [top + under(by) - R.top + root.scrollTop + by, bottom - R.top + root.scrollTop + by],
        row: box(nr),
        port: port(newRow),
        goal: !!fired.goal,
      };

      let played: Played | null = null;
      if (card === 'pelican') {
        const a = src(lineAt(0));
        if (a) played = pelicanOverlay({ stage, from: a, made });
      } else if (card === 'conjunction') {
        const a = [src(lineAt(0)), src(lineAt(1))].filter((x): x is Src & { f: Formula } => !!x);
        if (a.length === 2) {
          // each fact of the new flask comes from the argument that holds it (the goal box may hold them in another order)
          const want = partsOf(madeF, made.apart);
          const have = a.flatMap((s) => (s.apart.kind === 'and' || s.apart.kind === 'andN' ? partsOf(s.f, s.apart) : [s.f]));
          if (fired.goal && have.length === want.length) {
            const left = have.map((f, i) => ({ f, i }));
            const order = want.map((w) => {
              const at = left.findIndex((h) => eq(h.f, w));
              return at >= 0 ? left.splice(at, 1)[0]!.i : -1;
            });
            played = conjunctionOverlay({ stage, args: a, made, order: order.every((i) => i >= 0) ? order : undefined });
          } else played = conjunctionOverlay({ stage, args: a, made });
        }
      } else if (card === 'separation') {
        const a = src(lineAt(0));
        if (a) {
          const pick = Math.max(0, partsOf(a.f, a.apart).findIndex((p) => key(p) === key(made0)));
          played = separationOverlay({ stage, flask: a, pick, made, hold });
          if (played.apart) {
            // the flask is drawn in the overlay, taken apart: its own picture (the same pixels) waits under it
            const svg = picOf(lineAt(0));
            svg?.classList.add('ra-apart');
            undos.push(() => svg?.classList.remove('ra-apart'));
          }
        }
      } else if (card === 'projection') {
        const a = src(lineAt(0));
        const b = rowOf(lineAt(1))?.querySelector('.formula svg');
        if (a) {
          played = projectionOverlay({ stage, alembic: a, fact: b ? box(b.getBoundingClientRect()) : null, made, hold });
        }
      } else if (card === 'dissolution') {
        const a = src(lineAt(0));
        if (a) {
          const sides = partsOf(madeF, made.apart);
          const side = sides.length === 2 && !eq(sides[0]!, a.f) && eq(sides[1]!, a.f) ? 1 : 0;
          played = dissolutionOverlay({ stage, from: a, made, side });
        }
      } else if (card === 'twinRetorts') {
        // played on the pair as it stands once it is closed: two folded retorts with their gold seals
        const pair = pairEl;
        const seals = pair ? [...pair.querySelectorAll<SVGSVGElement>('.w4fseal svg')] : [];
        const chain = pair ? [...pair.querySelectorAll<HTMLElement>('.w4clink > span')].find((e) => e.getBoundingClientRect().width > 0) : null;
        if (pair && seals.length === 2 && chain) {
          const [s1, s2] = [box(seals[0]!.getBoundingClientRect()), box(seals[1]!.getBoundingClientRect())];
          const stacked = s2.y > s1.y + s1.h * 0.5;
          const grow = sealFit({ content: { markup: '', w: made.apart.w, h: made.apart.h }, n: 1, ry: 22, maxRx: 52 }).k || 1;
          played = retortsOverlay({ stage, seals: [s1, s2], chain: box(chain.getBoundingClientRect()), stacked, grow, made, hold });
          const cls = stacked ? 'ra-yank' : 'ra-tip';
          // (the real bands tip, the real chain is yanked: once the proof has settled)
          const tm = hold ? window.setTimeout(() => pair.classList.add(cls), hold) : (pair.classList.add(cls), 0);
          undos.push(() => {
            window.clearTimeout(tm);
            pair.classList.remove(cls);
          });
        }
      }
      if (!played) return onPlan(0);
      setMarkup(played.markup);
      if (played.plate) {
        const p = played.plate;
        setPlate({ n: stepNo(lines, lineAt(0)), gentle: !!p.gentle, style: { left: p.x + 4, top: p.y + p.h / 2 - 7, ['--dy' as string]: `${p.dy}px`, ['--d' as string]: `${p.leave}ms` } });
      }
      if (played.plate && pic0) {
        // The plate is a complete copy. Where part of the step itself is in view under it, that part's picture waits while
        // the plate is out (one alembic to look at, not one and a half), and comes back as the plate is put away.
        const svg = picOf(lineAt(0));
        if (svg && pic0.bottom - by > top + 1 && pic0.top - by < bottom - 1) {
          svg.classList.add('ra-apart');
          undos.push(() => {
            svg.classList.remove('ra-apart');
            svg.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
          });
        }
      }
      // (a plate is in place after 220 ms: the proof has settled under it by then)
      const endScroll = easeScroll(sc, by, played.plate ? Math.min(200, scrollMs) : scrollMs);
      onPlan(played.ms);
      return () => {
        undos.forEach((u) => u());
        // a skipped animation leaves the new step in view at once; one that was taken back leaves the proof where it is
        endScroll(!!(fired.goal ? root.querySelector('.row.goalrow.reached') : rowOf(fired.row)));
      };
    };
    try {
      return play();
    } catch (e) {
      // decoration only: whatever went wrong, the step is written, and it arrives as it does without an animation
      if (import.meta.env.DEV) console.error('recipe animation', card, e);
      undos.forEach((u) => u());
      setMarkup('');
      setPlate(null);
      onPlan(0);
    }
  }, [fired.seq]);
  return markup ? (
    <div className="q9ov ra-layer" aria-hidden="true">
      <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: markup }} />
      {plate && (
        <span className={plate.gentle ? 'ra-no ra-put' : 'ra-no'} style={plate.style}>
          {plate.n}
        </span>
      )}
    </div>
  ) : null;
}
