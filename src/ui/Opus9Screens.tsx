/**
 * Opus 9 (∀) screens: Decantation's stone picker. (The cut scene, the canon stamp and the tome arrive in M3–M4.)
 */
import { applyRecipe, cursor, hiddensInReach, whiteOf } from '../core/game';
import { hiddensOf } from '../core/pouches';
import { hiddenPouchSvg } from '../art/qHidden';
import { POUR_POUCH } from '../art/q11Copy';
import { MATERIAL_NAME, type MaterialKey, readFormula, termName } from '../core/world';
import { parse } from '../core/parse';
import { levelById, stoneMet } from '../levels';
import { CANON_COPY, CUTSCENE_COPY, DECANT_COPY, ELIXIR_COPY } from '../levels/opus9';
import { canonStampSvg, elixirWashSvg } from '../art/q9Opus';
import { WORLD } from '../core/world';
import { useEffect, useRef, useState } from 'react';
import { CUTSCENE_MS, cutsceneSvg } from '../art/q9Cutscene';
import { LEAVES_COPY, REVEAL_MS, revealSvg } from '../art/q9Leaves';
import { prefersReducedMotion } from './fireSequence';
import { varShape, whiteShape } from '../art/qJar';
import { bottleSvg, pearlStoneSvg } from '../art/qTincture';
import { LID_MAX, hiddenNo, lidOf, lidsOpen } from '../core/formula';
import { LID_POUR_COPY, SHAPE_NAME } from '../levels/opus10';
import { current, useStore } from '../state/store';
import { FormulaArt, Species } from './Art';
import type { CoachView } from '../levels/tutorial';
import { Modal } from './Panels';

/** the White Stones whose Alkahest seal is open where the next line goes (innermost first) */
export function whitesInReach(lines: Parameters<typeof cursor>[0]): string[] {
  const scope = cursor(lines).scope;
  return [...scope]
    .reverse()
    .map((i) => whiteOf(lines.lines, i))
    .filter((w): w is string => !!w);
}

/** Decantation: pour the white tincture onto one stone of the bench, or onto a White Stone in reach */
export function PourPicker({ coach = null }: { coach?: CoachView | null }) {
  const session = useStore((s) => s.session)!;
  const setPanel = useStore((s) => s.setPanel);
  const choose = useStore((s) => s.chooseTerm);
  const L = levelById(session.levelId)!;
  const st = current(session);
  const whites = whitesInReach(st);
  // Opus 10 (after 10.2): a law under a shared lid: the player picks the bottle that pours (one per step)
  const bound = session.binding?.bound[0];
  const law = bound && bound.kind === 'line' ? st.lines[bound.index]?.formula : undefined;
  const bottles = lidsOpen('all', L.orderFree) && law ? (lidOf(law)?.vars.slice(0, LID_MAX) ?? []) : [];
  const [bottle, setBottle] = useState<string | null>(bottles[0] ?? null);
  // Opus 11: the pouches in reach, and those of the proof that are not (a note says why)
  const pouches = hiddensInReach(st);
  const away = [...new Set(st.lines.flatMap((l) => hiddensOf(l.formula)))].filter((h) => !pouches.includes(h)).sort((a, b) => hiddenNo(a) - hiddenNo(b));
  const options: { term: string; name: string; art: React.ReactNode }[] = [
    ...whites.map((w) => ({
      term: w,
      name: DECANT_COPY.white,
      art: <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: pearlStoneSvg(whiteShape(w), 44) }} />,
    })),
    // Opus 11: the pouches in reach
    ...pouches.map((h) => ({ term: h, name: termName(h), art: <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: hiddenPouchSvg(hiddenNo(h), 48) }} /> })),
    ...(st.stones ?? L.materials).map((m) => ({ term: m, name: MATERIAL_NAME[m as MaterialKey] ?? m, art: <Species k={m} size={44} /> })),
  ];
  const preview = (term: string) => {
    if (!session.binding) return null;
    const r = applyRecipe(st, session.binding, { makeIndex: 0, free: {}, term, ...(bottles.length > 1 && bottle ? { bottle } : {}) });
    return r.ok ? r.state.lines[r.state.lastAdded ?? r.state.lines.length - 1]?.formula ?? null : null;
  };
  return (
    <Modal title={DECANT_COPY.title} coach={coach} onClose={() => setPanel(null)}>
      <p className="muted small">{pouches.length ? POUR_POUCH.body : DECANT_COPY.body}</p>
      {bottles.length > 1 && (
        <div className="q10bottles" role="radiogroup" aria-label={LID_POUR_COPY.which}>
          <span className="q10bottleq">{LID_POUR_COPY.which}</span>
          {bottles.map((v) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={bottle === v}
              className={`q10bottle${bottle === v ? ' on' : ''}`}
              data-bottle={v}
              onClick={() => setBottle(v)}
              aria-label={LID_POUR_COPY.bottle(SHAPE_NAME[varShape(v)] ?? v)}
            >
              <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: bottleSvg(varShape(v), 'all', 34) }} />
            </button>
          ))}
          <span className="muted small q10bottlenote">{LID_POUR_COPY.whichNote}</span>
        </div>
      )}
      <div className="q9pour" role="list">
        {options.map((o) => {
          const f = preview(o.term);
          return (
            <button key={o.term} type="button" role="listitem" className="q9pouropt" data-term={o.term} onClick={() => choose(o.term, bottles.length > 1 && bottle ? bottle : undefined)} aria-label={`Pour onto ${o.name}`}>
              {o.art}
              <span className="q9pourname">{o.name}</span>
              {f && (
                <span className="q9pourprev" aria-hidden="true">
                  <FormulaArt f={f} unit={20} maxW={150} maxH={70} labelled={false} />
                </span>
              )}
            </button>
          );
        })}
      </div>
      {!options.length && <p className="small">{L.cards.includes('fixation') ? POUR_POUCH.none : DECANT_COPY.none}</p>}
      {away.length > 0 && (
        <p className="q11away small">
          <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: hiddenPouchSvg(hiddenNo(away[0]!), 26, { state: 'dim' }) }} />
          <span>{POUR_POUCH.away(away.map(termName))}</span>
        </p>
      )}
      <div className="btnrow">
        <button type="button" className="btn" onClick={() => setPanel(null)}>
          {DECANT_COPY.cancel}
        </button>
      </div>
    </Modal>
  );
}

/** the Opus 9 cut scene before 9.1 (first play): skippable; skipped or with reduced motion, the end frame and the button */
export function Cutscene9() {
  const setIntroCard = useStore((s) => s.setIntroCard);
  const [reduced] = useState(prefersReducedMotion);
  const [ended, setEnded] = useState(reduced);
  const svg = useRef(cutsceneSvg());
  const doneRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (ended) {
      doneRef.current?.focus();
      return;
    }
    const t = window.setTimeout(() => setEnded(true), CUTSCENE_MS);
    return () => window.clearTimeout(t);
  }, [ended]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIntroCard('done');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setIntroCard]);
  const caps = CUTSCENE_COPY.captions;
  return (
    <div className={`cutscene${reduced ? ' reduced' : ''}${ended && !reduced ? ' ended' : ''}`} role="dialog" aria-modal="true" aria-label="Opus 9 begins: the Alkahest">
      {!ended && (
        <button type="button" className="btn small csskip" onClick={() => setEnded(true)}>
          {CUTSCENE_COPY.skip} ›
        </button>
      )}
      <span className="art" dangerouslySetInnerHTML={{ __html: svg.current }} style={{ display: 'contents' }} />
      <div className="caps" aria-live="polite">
        {caps.map((c, i) => (
          <p key={i} className={`cs-cap${i === caps.length - 1 ? ' last' : ''}`} style={{ ['--i' as string]: i } as React.CSSProperties}>
            {c}
          </p>
        ))}
      </div>
      <button type="button" ref={doneRef} className="btn primary csdone" onClick={() => setIntroCard('done')}>
        {CUTSCENE_COPY.done}
      </button>
    </div>
  );
}

/** after the first law (9.1): the white elixir washes over every stone's codex page at once */
export function ElixirWash({ onDone }: { onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('.autofocus')?.focus();
  }, []);
  const won = useStore((s) => s.progress.levels);
  const stones = Object.keys(WORLD).filter((m) => stoneMet(m, won));
  const phone = typeof window !== 'undefined' && window.innerWidth <= 640;
  const size = phone ? 30 : 40;
  return (
    <div className="scrim">
      <div className="modal oneoff q9elixir" role="dialog" aria-modal="true" aria-labelledby="q9elixir-title" ref={ref}>
        <span className="w4kick">{ELIXIR_COPY.kicker}</span>
        <h2 id="q9elixir-title">{ELIXIR_COPY.title}</h2>
        <div className="q9washstage" aria-hidden="true">
          <div className="q9washstones">
            {stones.map((k) => (
              <Species key={k} k={k} size={size} />
            ))}
            <span className="q9unmet" title="a stone not yet met" />
          </div>
          <span className="art q9wash" dangerouslySetInnerHTML={{ __html: elixirWashSvg(phone ? 340 : 560, phone ? 150 : 200) }} />
        </div>
        <p>{ELIXIR_COPY.body}</p>
        <p className="q9canonline">
          <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: canonStampSvg(40) }} />
          {ELIXIR_COPY.canon}
        </p>
        <div className="btnrow">
          <button type="button" className="btn primary autofocus" onClick={onDone}>
            {ELIXIR_COPY.done}
          </button>
        </div>
      </div>
    </div>
  );
}

/** the Notebook's Canon: every law distilled on the outer sheet of a winning proof, stamped "proved for every stone" */
export function CanonContent() {
  const canon = useStore((s) => s.progress.canon ?? []);
  return (
    <div className="q9canon">
      <p className="muted small">{canon.length ? CANON_COPY.lead : CANON_COPY.empty}</p>
      <ol className="q9canonlist">
        {canon.map((c) => {
          let f;
          try {
            f = parse(c.law);
          } catch {
            return null;
          }
          return (
            <li key={c.law} className="q9canonentry">
              <span className="art q9stamp" aria-hidden="true" dangerouslySetInnerHTML={{ __html: canonStampSvg(44) }} />
              <span className="q9canonlaw">
                <FormulaArt f={f} unit={22} maxW={240} maxH={150} card labelled={false} />
              </span>
              <span className="q9canonsay">
                {readFormula(f)}
                <span className="q9canonmeta">
                  {CANON_COPY.stamp} · {CANON_COPY.provedIn(c.level)}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/**
 * Opus 9's closing reward, after 9.10's first win (lead, 14 Dec): the missing leaves of Leges Lapidum drift back into
 * the binding (q9Leaves.revealSvg, 3.6 s; reduced motion: the end frame at once). Shown once (after-win key
 * `leaves:9.10`, remembered in progress.seen); its line appears as text under the art from about 2.8 s.
 */
export function LeavesReveal({ onDone }: { onDone: () => void }) {
  const [reduced] = useState(prefersReducedMotion);
  const [ended, setEnded] = useState(reduced);
  const [line, setLine] = useState(reduced);
  const svg = useRef(revealSvg());
  const doneRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (ended) return;
    const a = window.setTimeout(() => setLine(true), 2800);
    const b = window.setTimeout(() => setEnded(true), REVEAL_MS);
    return () => (window.clearTimeout(a), window.clearTimeout(b));
  }, [ended]);
  useEffect(() => {
    doneRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onDone();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onDone]);
  return (
    <div className={`scrim lvreveal${reduced ? ' reduced' : ''}${ended && !reduced ? ' ended' : ''}`}>
      <div className="modal lvrevealcard" role="dialog" aria-modal="true" aria-labelledby="lvreveal-title">
        <span className="w4kick">Opus 9 · the closing reward</span>
        <h2 id="lvreveal-title" className="sr-only">
          {LEAVES_COPY.restored}
        </h2>
        <span className="art lvrevealart" dangerouslySetInnerHTML={{ __html: svg.current }} />
        <p className={`lvrevealline${line ? ' on' : ''}`} aria-live="polite">
          {line ? LEAVES_COPY.restored : ''}
        </p>
        <div className="btnrow">
          {!ended && (
            <button type="button" className="btn" onClick={() => (setEnded(true), setLine(true))}>
              Skip ›
            </button>
          )}
          <button type="button" ref={doneRef} className="btn primary" onClick={onDone}>
            Read on
          </button>
        </div>
      </div>
    </div>
  );
}
