/**
 * Opus 11 (∃) screens: Volatilisation's place picker, Fixation's bottle picker (a shared red lid), and the red lid's
 * unlock card (designer, design/opus11; the engine's fire() makes every step and its previews).
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { type Formula, type Sameness } from '../core/formula';
import { fixable } from '../core/pouches';
import { placesOf, volatilise } from '../core/places';
import { applyRecipe } from '../core/game';
import { readFormula, termName } from '../core/world';
import { SHEET, layout, nodeOf } from '../art/vessels';
import { bottleSvg } from '../art/qTincture';
import { varShape } from '../art/qJar';
import { EXCHANGE_FRAMES } from '../art/qLids';
import { PLACE_PICK, RED_LIDS, RED_LID_POUR } from '../art/q11Copy';
import { LID_POUR_COPY, SHAPE_NAME } from '../levels/opus10';
import { parseC } from '../levels';
import { current, useStore } from '../state/store';
import { FormulaArt, useDeciphered, useOrderFree } from './Art';
import type { CoachView } from '../levels/tutorial';
import { Modal } from './Panels';
import { prefersReducedMotion } from './fireSequence';
import { markFade } from './rowGrid';

/** the progress.seen key of the red lid card */
export const RED_LIDS_SEEN = 'redlids';

/** the places' boxes in the step's own drawing: each place swapped for a lone bottle, laid out exactly as the picture */
export function placeBoxes(f: Formula, flat: Sameness, unit: number): { w: number; h: number; markup: string; boxes: { x: number; y: number; s: number }[] } {
  const st = { ...SHEET, unit, places: true };
  const b = layout(nodeOf(f, flat), st);
  const markup = b.draw(0, 0);
  const boxes = [...markup.matchAll(/<rect class="qplace" x="([\d.-]+)" y="([\d.-]+)" width="([\d.]+)"/g)].map((m) => ({ x: +m[1]!, y: +m[2]!, s: +m[3]! }));
  return { w: b.w, h: b.h, markup, boxes };
}

/** Volatilisation on a step where a stone stands more than once, or that names several stones */
export function PlacePicker({ coach = null }: { coach?: CoachView | null }) {
  const session = useStore((s) => s.session)!;
  const setPanel = useStore((s) => s.setPanel);
  const choose = useStore((s) => s.choosePlaces);
  const deciphered = useDeciphered();
  const flat = useOrderFree();
  const t = session.binding?.bound[0];
  const f = t?.kind === 'line' ? current(session).lines[t.index]!.formula : null;
  const terms = useMemo(() => (f ? placesOf(f) : []), [f]);
  const one = new Set(terms).size === 1;
  // nothing is chosen at first: each place that goes up is the player's own tap
  const [on, setOn] = useState<ReadonlySet<number>>(new Set());
  // a step too wide for the dialog scrolls in it, with the proof's soft fade at a cut edge
  const stage = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const fade = () => markFade(el);
    fade();
    el.addEventListener('scroll', fade, { passive: true });
    window.addEventListener('resize', fade);
    return () => {
      el.removeEventListener('scroll', fade);
      window.removeEventListener('resize', fade);
    };
  }, [f]);
  if (!f) return null;
  const room = Math.min(window.innerWidth, 560) - 76;
  const base = placeBoxes(f, flat, 34);
  // the step is drawn large enough for a finger (a place is .82 of the unit), as far as the dialog's width allows
  const unit = Math.max(34, Math.min(58, 34 * Math.min(room / base.w, 250 / base.h)));
  const pic = placeBoxes(f, flat, unit);
  const active = [...on].map((i) => terms[i]!)[0];
  const tap = (i: number) => {
    // one stone goes up at a time: a tap on another stone starts again with it
    if (active && terms[i] !== active) return setOn(new Set([i]));
    const n = new Set(on);
    if (n.has(i)) n.delete(i);
    else n.add(i);
    setOn(n);
  };
  const made = on.size ? volatilise(f, on) : null;
  const read = made ? readFormula(made, deciphered, true, { flat: !!flat }) : '';
  return (
    <Modal title={PLACE_PICK.title} coach={coach} onClose={() => setPanel(null)}>
      <p className="muted small q11pp-say">{one ? PLACE_PICK.bodyOne(termName(terms[0]!)) : PLACE_PICK.bodyMany}</p>
      <div className="q11pp-stage" ref={stage}>
        <div className="q11pp-art" style={{ width: pic.w, height: pic.h }}>
          <svg width={pic.w} height={pic.h} viewBox={`0 0 ${pic.w} ${pic.h}`} aria-hidden="true" style={{ display: 'block', overflow: 'visible' }} dangerouslySetInnerHTML={{ __html: pic.markup }} />
          {pic.boxes.map((b, i) => {
            const same = terms.map((x, k) => (x === terms[i] ? k : -1)).filter((k) => k >= 0);
            const S = Math.max(44, b.s * 1.12);
            // the finger's area stays 44 px; the ring itself draws in so that two neighbours never touch
            const near = Math.min(...pic.boxes.filter((_, k) => k !== i).map((o) => Math.hypot(o.x - b.x, o.y - b.y)));
            const inset = Math.max(0, (S - near + 4) / 2);
            return (
              <button
                key={i}
                type="button"
                className={`q11place${on.has(i) ? ' on' : ''}${active && terms[i] !== active ? ' other' : ''}`}
                aria-pressed={on.has(i)}
                aria-label={PLACE_PICK.place(termName(terms[i]!), same.indexOf(i) + 1, same.length, on.has(i))}
                style={{ left: b.x + b.s / 2 - S / 2, top: b.y + b.s * 0.52 - S / 2, width: S, height: S, ['--in' as string]: `${inset}px` }}
                onClick={() => tap(i)}
              />
            );
          })}
        </div>
      </div>
      <div className="q11pp-makes" aria-live="polite">
        <span className="q11pp-lbl">{PLACE_PICK.makes}</span>
        {made ? (
          <>
            <FormulaArt f={made} maxW={150} maxH={150} labelled={false} />
            <span className="q11pp-read">{read}</span>
          </>
        ) : (
          <span className="q11pp-read">{PLACE_PICK.none}</span>
        )}
      </div>
      <div className="btnrow">
        <button type="button" className="btn" onClick={() => setPanel(null)}>
          {PLACE_PICK.cancel}
        </button>
        <button type="button" className="btn primary" disabled={!made} onClick={() => made && choose([...on].sort((a, b) => a - b))}>
          {PLACE_PICK.go}
        </button>
      </div>
    </Modal>
  );
}

/** Fixation from a shared red lid: one bottle pours per step (Decantation's question, asked of the red bottles) */
export function RedBottlePicker() {
  const session = useStore((s) => s.session)!;
  const setPanel = useStore((s) => s.setPanel);
  const choose = useStore((s) => s.chooseBottle);
  const st = current(session);
  const b = session.binding?.bound[0];
  const law = b?.kind === 'line' ? st.lines[b.index]!.formula : null;
  const vars = law ? fixable(law, st.orderFree) : [];
  return (
    <Modal title={RED_LID_POUR.title} onClose={() => setPanel(null)}>
      <p className="muted small">{RED_LID_POUR.body}</p>
      <div className="q11bots" role="list">
        {vars.map((v) => {
          const r = applyRecipe(st, session.binding!, { makeIndex: 0, free: {}, bottle: v });
          const f = r.ok ? r.state.lines[r.state.lastAdded ?? r.state.lines.length - 1]!.formula : null;
          return (
            <button key={v} type="button" role="listitem" className="q11bot" aria-label={LID_POUR_COPY.bottle(SHAPE_NAME[varShape(v)] ?? v)} data-bottle={v} onClick={() => choose(v)}>
              <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: bottleSvg(varShape(v), 'ex', 48) }} />
              <span className="q11arrow" aria-hidden="true">
                →
              </span>
              {f && <FormulaArt f={f} maxW={190} maxH={130} labelled={false} />}
            </button>
          );
        })}
      </div>
      <div className="btnrow">
        <button type="button" className="btn" onClick={() => setPanel(null)}>
          {PLACE_PICK.cancel}
        </button>
      </div>
    </Modal>
  );
}

const EXAMPLE = 'E x E y (x.fire & y.hot)';
/** the red shared lid's unlock moment: Opus 10's card, in red, on the same five frames */
export function RedLidUnlockCard({ onDone, mode = 'reward' }: { onDone: () => void; mode?: 'reward' | 'review' }) {
  const reduced = prefersReducedMotion();
  const [run, setRun] = useState(0);
  const [frame, setFrame] = useState(0);
  const ok = useRef<HTMLButtonElement>(null);
  const f = parseC(EXAMPLE);
  useEffect(() => {
    if (run === 0) return;
    setFrame(0);
    if (reduced) {
      const t = window.setTimeout(() => setFrame(EXCHANGE_FRAMES.length - 1), 250);
      return () => window.clearTimeout(t);
    }
    const ts = EXCHANGE_FRAMES.map((fr, i) => window.setTimeout(() => setFrame(i), fr.t * 1000));
    return () => ts.forEach((t) => window.clearTimeout(t));
  }, [run, reduced]);
  useEffect(() => {
    ok.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onDone();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onDone]);
  const merged = run > 0 && frame >= EXCHANGE_FRAMES.length - 2;
  const playing = run > 0 && frame < EXCHANGE_FRAMES.length - 1;
  return (
    <div className="scrim q10lids-scrim">
      <div className="modal q10lids q11lids" role="dialog" aria-modal="true" aria-labelledby="q11lids-title" aria-describedby="q11lids-body">
        <span className="w4kick">{mode === 'reward' ? RED_LIDS.kick : RED_LIDS.reviewKick}</span>
        <h2 id="q11lids-title">{RED_LIDS.title}</h2>
        <p id="q11lids-body">{RED_LIDS.body}</p>
        <div className={`q10lids-stage${reduced ? ' still' : ''}${run > 0 ? ' run' : ''}${merged ? ' merged' : ''}`} data-frame={run > 0 ? frame : -1} key={run}>
          <span className="q10lids-nested" aria-hidden={merged}>
            <FormulaArt f={f} flat={true} unit={20} maxW={122} labelled={false} />
          </span>
          <span className="q10lids-arrow" aria-hidden="true">
            →
          </span>
          <span className="q10lids-one" aria-hidden={!merged && run > 0}>
            <FormulaArt f={f} flat="bind2" unit={20} maxW={122} labelled={false} />
          </span>
        </div>
        <p className="q10lids-cap muted small" aria-live="polite">
          {run > 0 ? EXCHANGE_FRAMES[frame]!.cap : RED_LIDS.idle}
        </p>
        <p className="q11lids-mixed muted small">{RED_LIDS.mixed}</p>
        <footer className="w4t-foot">
          <button type="button" className="btn" onClick={() => setRun((r) => r + 1)} disabled={playing}>
            Show me
          </button>
          <button ref={ok} type="button" className="btn primary" onClick={onDone}>
            {mode === 'reward' ? 'Got it' : 'Close'}
          </button>
        </footer>
      </div>
    </div>
  );
}
