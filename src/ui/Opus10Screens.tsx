/**
 * Opus 10 screens. The unlock card after 10.2's exchange law (LIDS-DESIGN: "Opus 10 · a new freedom / Order-free",
 * the nested jar turning into the merged jar, [Show me] plays the tutorial moment, about 0.9 s; reduced motion: a
 * 0.25 s cross-fade). The workbook's screens (10.1) are in WorkbookScreens.tsx.
 */
import { useEffect, useRef, useState } from 'react';
import { EXCHANGE_FRAMES, LID_COPY } from '../art/qLids';
import { isBindToken, parseC } from '../levels';
import { FormulaArt } from './Art';
import { prefersReducedMotion } from './fireSequence';

/** the unlock tokens a curriculum may use for orderless binding */
export const isBindUnlock = isBindToken;
/** the progress.seen key of the lids card */
export const LIDS_SEEN = 'lids';

const EXAMPLE = 'A x A y (x.fire & y.hot)';

export function LidUnlockCard({ onDone, mode = 'reward' }: { onDone: () => void; mode?: 'reward' | 'review' }) {
  const reduced = prefersReducedMotion();
  const [run, setRun] = useState(0);
  const [frame, setFrame] = useState(0);
  const ok = useRef<HTMLButtonElement>(null);
  const f = parseC(EXAMPLE);
  // the tutorial moment: the five frames of EXCHANGE_FRAMES over about 0.9 s (reduced motion: one 0.25 s cross-fade)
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
    const prev = document.activeElement as HTMLElement | null;
    ok.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onDone();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [onDone]);
  const merged = run > 0 && frame >= EXCHANGE_FRAMES.length - 2;
  const playing = run > 0 && frame < EXCHANGE_FRAMES.length - 1;
  return (
    <div className="scrim q10lids-scrim">
      <div className="modal q10lids" role="dialog" aria-modal="true" aria-labelledby="q10lids-title" aria-describedby="q10lids-body">
        <span className="w4kick">{mode === 'reward' ? LID_COPY.unlockKick : 'Law of the glass · since 10.2'}</span>
        <h2 id="q10lids-title">{LID_COPY.unlockTitle}</h2>
        <p id="q10lids-body">{LID_COPY.unlockBody}</p>
        <div className={`q10lids-stage${reduced ? ' still' : ''}${run > 0 ? ' run' : ''}${merged ? ' merged' : ''}`} data-frame={run > 0 ? frame : -1} key={run}>
          <span className="q10lids-nested" aria-hidden={merged}>
            <FormulaArt f={f} flat={true} unit={26} maxW={260} labelled={false} />
          </span>
          <span className="q10lids-arrow" aria-hidden="true">
            →
          </span>
          <span className="q10lids-one" aria-hidden={!merged && run > 0}>
            <FormulaArt f={f} flat="bind" unit={26} maxW={260} labelled={false} />
          </span>
        </div>
        <p className="q10lids-cap muted small" aria-live="polite">
          {run > 0 ? EXCHANGE_FRAMES[frame]!.cap : 'Two jars, one inside the other, become one jar with two bottles on its lid.'}
        </p>
        <footer className="w4t-foot">
          <button type="button" className="btn" onClick={() => setRun((r) => r + 1)} disabled={playing}>
            {LID_COPY.unlockAct}
          </button>
          <button ref={ok} type="button" className="btn primary" onClick={onDone}>
            {mode === 'reward' ? 'Got it' : 'Close'}
          </button>
        </footer>
      </div>
    </div>
  );
}
