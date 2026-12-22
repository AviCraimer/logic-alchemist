/**
 * Opus 11's story: the opening scene (before 11.1), the closing reward (after 11.11), the reveal inside 11.5's forgery
 * screen, and the letters above the proof in 11.4 to 11.6. Every scene can be skipped; with reduced motion the last frame
 * is shown at once.
 */
import { useEffect, useRef, useState } from 'react';
import { LETTER_SCENE_MS, letterPaperSvg, letterSceneSvg, washedWordSvg } from '../art/q11Letter';
import { WEDDING_LINES_AT, WEDDING_MS, weddingSvg } from '../art/q11Wedding';
import { SHEET, nodeOf, svgFor } from '../art/vessels';
import { hiddenPouchSvg } from '../art/qHidden';
import type { Formula } from '../core/formula';
import { MATERIAL_NAME } from '../core/world';
import { levelById } from '../levels';
import { FORGERY_11, LETTERS, LETTER_SCENE_COPY, WEDDING_COPY, WEDDING_LEVEL } from '../levels/opus11';
import { useStore } from '../state/store';
import { FormulaArt, Species } from './Art';
import { prefersReducedMotion } from './fireSequence';

const Html = ({ html, cls = 'art' }: { html: string; cls?: string }) => <span className={cls} aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />;

/** before 11.1, until it is first won: the letter, the rain, "some stone", and the title of the Opus */
export function Cutscene11() {
  const setIntroCard = useStore((s) => s.setIntroCard);
  const [reduced] = useState(prefersReducedMotion);
  const [ended, setEnded] = useState(reduced);
  const svg = useRef(letterSceneSvg());
  const doneRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (ended) {
      doneRef.current?.focus();
      return;
    }
    const t = window.setTimeout(() => setEnded(true), LETTER_SCENE_MS);
    return () => window.clearTimeout(t);
  }, [ended]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIntroCard('done');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setIntroCard]);
  const C = LETTER_SCENE_COPY;
  return (
    <div className={`cutscene c11s${reduced ? ' reduced' : ''}${ended && !reduced ? ' ended' : ''}`} role="dialog" aria-modal="true" aria-label={C.label}>
      {!ended && (
        <button type="button" className="btn small csskip" onClick={() => setEnded(true)}>
          {C.skip} ›
        </button>
      )}
      <span className="art" dangerouslySetInnerHTML={{ __html: svg.current }} style={{ display: 'contents' }} />
      <div className="caps" aria-live="polite">
        {C.captions.map((c, i) => (
          <p key={c} className={`cs-cap${i === C.captions.length - 1 ? ' last' : ''}`} style={{ ['--i' as string]: i }}>
            {c}
          </p>
        ))}
      </div>
      <h2 className="c11title">
        <span>{C.kick}</span>
        {C.title}
      </h2>
      <button type="button" ref={doneRef} className="btn primary csdone" onClick={() => setIntroCard('done')}>
        {C.done}
      </button>
    </div>
  );
}

/** after 11.11's first win (key `wedding:11.11`): the statement just proved, seen whole */
export function WeddingReveal({ onDone }: { onDone: () => void }) {
  const [reduced] = useState(prefersReducedMotion);
  const [ended, setEnded] = useState(reduced);
  const [line, setLine] = useState(reduced ? 2 : -1);
  const L = levelById(WEDDING_LEVEL)!;
  const svg = useRef(weddingSvg(svgFor(nodeOf(L.goal, L.orderFree), SHEET)));
  const doneRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (ended) return;
    const ts = [...WEDDING_LINES_AT.map((ms, i) => window.setTimeout(() => setLine(i), ms)), window.setTimeout(() => setEnded(true), WEDDING_MS)];
    return () => ts.forEach((t) => window.clearTimeout(t));
  }, [ended]);
  useEffect(() => {
    doneRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onDone();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onDone]);
  const C = WEDDING_COPY;
  return (
    <div className={`scrim w11s${reduced ? ' reduced' : ''}${ended && !reduced ? ' ended' : ''}`}>
      <div className="modal w11card" role="dialog" aria-modal="true" aria-labelledby="w11-title">
        <span className="w4kick">{C.kick}</span>
        <h2 id="w11-title">{C.title}</h2>
        <span className="art w11stage" dangerouslySetInnerHTML={{ __html: svg.current }} />
        <div className="w11lines" aria-live="polite">
          {reduced ? (
            C.lines.map((x) => <p key={x}>{x}</p>)
          ) : (
            <p key={line} className={line === 2 ? 'last' : ''}>
              {line >= 0 ? C.lines[line] : ''}
            </p>
          )}
        </div>
        <div className="btnrow">
          {!ended && (
            <button type="button" className="btn" onClick={() => (setEnded(true), setLine(2))}>
              {C.skip} ›
            </button>
          )}
          <button type="button" ref={doneRef} className="btn primary" onClick={onDone}>
            {C.done}
          </button>
        </div>
      </div>
    </div>
  );
}

/** a letter's words, with the washed-out name and the smudged word drawn in their places */
function LetterWords({ words }: { words: string }) {
  return (
    <>
      {words.split(/([~#])/).map((w, i) => (w === '~' || w === '#' ? <Html key={i} cls="q11wash" html={washedWordSvg(w === '~' ? 'name' : 'smudge')} /> : w))}
    </>
  );
}

/** the letters a level opens with, above its intro line (11.4, 11.5, 11.6); gone after the first step, like the line */
export function LetterStrip({ levelId }: { levelId: string }) {
  const letters = LETTERS[levelId];
  if (!letters) return null;
  return (
    <div className={`q11letters n${letters.length}`}>
      {letters.map((l, i) => (
        <div key={l.words} className="q11letter" role="img" aria-label={`${l.source}: ${l.say}`}>
          <Html cls="q11paper" html={letterPaperSvg(41 + i * 30)} />
          <p aria-hidden="true">
            <LetterWords words={l.words} />
          </p>
        </div>
      ))}
    </div>
  );
}

/**
 * 11.5, once the cheat is found, under the caught step: both ∃ steps point at one pouch; the second is refused, and gets a
 * pouch of its own. Below, the two stones it could have been.
 */
export function ForgeryReveal({ first, second, why }: { first: Formula; second: Formula; why: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ block: 'end', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, []);
  const C = FORGERY_11;
  const col = (f: Formula, n: 1 | 2, stone: 'cit' | 'sap') => (
    <div className={`q11fc c${n}`}>
      <b className="q11fs">{C.step(n)}</b>
      <FormulaArt f={f} maxW={120} maxH={118} labelled={false} />
      <span className="q11fp">
        <Html html={hiddenPouchSvg(n, 46)} />
        <small>{n === 1 ? C.taken : C.own}</small>
      </span>
      <span className="q11fw">
        <small>{C.could}</small>
        <Species k={stone} size={34} />
        <small>{MATERIAL_NAME[stone]}</small>
      </span>
    </div>
  );
  return (
    <div className="q11reveal" ref={ref} aria-live="polite">
      <h3>{C.head}</h3>
      <div className="q11fg" role="img" aria-label="Pouch one belongs to step 1. Step 2 may not use it: it needs pouch two.">
        {col(first, 1, 'cit')}
        <svg className="q11fx" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">
          <path className="ok" d="M25 2V54" />
          <path className="no" d="M72 2L31 58" />
          <path className="own" d="M75 2V54" />
        </svg>
        <svg className="q11fcross" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="11" />
          <path d="M7 7L17 17M17 7L7 17" />
        </svg>
        {col(second, 2, 'sap')}
      </div>
      <p>{why}</p>
    </div>
  );
}
