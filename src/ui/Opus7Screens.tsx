/**
 * Opus 7 (Turba Lapidum) screens: the speech cards with Take the oath / Copy the words, the Assembly's ruling,
 * the phone's bar of speakers, the session intro, the emblem plates of the recesses, the Roll of the Assembly
 * (a Notebook page) and 7.5's "reuse this retort?" question (OPUS7-DESIGN §1, §4–§6).
 * Animations are presentational and CSS only (a 0.3 s cross-fade when a mask's state changes), with a
 * reduced-motion path (no fade).
 */
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';
import { type GameState, rollLearned } from '../core/game';
import { type Line, structure, subproofEnd } from '../core/proof';
import { MASK_HUE, type HonestyState, type MaskKind, isMask, maskTitle, maskedSpeakerLabel, maskedSpeakerSvg } from '../art/w7Masks';
import { assemblyEmblemSvg, assemblySealSvg, oathIconSvg, rollSlotSvg } from '../art/w7Turba';
import { honestyFactSvg } from '../art/w7Honesty';
import { wetInkIconSvg } from '../art/w7Ink';
import { platePictureSvg } from '../art/w7Plates';
import { type LevelDef, type SpeakerDef, levelById } from '../levels';
import { SESSIONS, SESSION_NEW, plateOf, rulingText, scaffolded, sessionMasks, sessionOf } from '../levels/opus7';
import { INSTRUMENT } from '../core/world';
import { type Progress, current, useStore } from '../state/store';
import { readFormula } from '../core/world';
import { useDeciphered } from './Art';
import { activeSpots } from '../levels/whatsNew';
import { prefersReducedMotion } from './fireSequence';

/** the spotlight classes of an Opus 7 control that is new in this level (src/levels/whatsNew.ts) */
function useSpot(L: LevelDef, id: 'speech' | 'oath' | 'copy'): string {
  const progress = useStore((s) => s.progress);
  const won = useStore((s) => s.session?.won ?? false);
  const sp = activeSpots(L, progress, won).find((x) => x.id === id);
  return sp ? ` spot${sp.primary ? ' spot-first' : ''}${prefersReducedMotion() ? ' still' : ''}` : '';
}

const phone = () => window.innerWidth <= 640;
const Html = ({ html, className = 'art', label }: { html: string; className?: string; label?: string }) =>
  label ? <span className={className} role="img" aria-label={label} dangerouslySetInnerHTML={{ __html: html }} /> : <span className={className} aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />;

// ---------------------------------------------------------------- what the player has proved about each mask
/**
 * A speaker's portrait follows what the player has proved (decision 5, provisional), never the hidden answer:
 * "speaks truly" / "speaks falsely" once it stands on the outer sheet in dry ink, or once a winning sheet put it on
 * the Roll; otherwise unknown.
 */
export function maskState(L: Pick<LevelDef, 'session'>, st: GameState, progress: Pick<Progress, 'roll'>, mask: string): HonestyState {
  if (!L.session) return 'unknown';
  const k = `hon.${L.session}.${mask}`;
  const v = rollLearned(st)[k] ?? progress.roll?.[k];
  return v === true ? 'truly' : v === false ? 'falsely' : 'unknown';
}

/** the portrait medallion; a change of state cross-fades (CSS w7fade; none under reduced motion) */
function Portrait({ mask, size, state }: { mask: MaskKind; size: number; state: HonestyState }) {
  return <Html key={state} className="art w7portrait" html={maskedSpeakerSvg(mask, size, { state, label: maskedSpeakerLabel(mask, state) })} label={maskedSpeakerLabel(mask, state)} />;
}

/** the line a mask's oath went on (index), or -1 */
const oathLine = (lines: readonly Line[], mask: string) => lines.findIndex((l) => l.source.kind === 'oath' && l.source.mask === mask);
/** the line a given testimony is on (Sessions I–III) */
const givenLine = (lines: readonly Line[], sp: SpeakerDef) => {
  const t = sp.testimony;
  return t ? lines.findIndex((l) => l.source.kind === 'premise' && readKey(l) === readKey({ formula: t })) : -1;
};
const readKey = (l: { formula: Line['formula'] }) => JSON.stringify(l.formula);
/** the last line where the mask's words were copied in wet ink */
const lastCopy = (lines: readonly Line[], mask: string) => {
  for (let i = lines.length - 1; i >= 0; i--) {
    const s = lines[i]!.source;
    if (s.kind === 'claim' && s.mask === mask) return i;
  }
  return -1;
};

function scrollToLine(i: number) {
  document.querySelector<HTMLElement>(`.sheet .row[data-line="${i}"]`)?.scrollIntoView({ block: 'center' });
}

// ---------------------------------------------------------------- speech cards
/**
 * The masks' speech cards (wide: the top of the side column, one open at a time; phone: a bar of medallions above
 * the sheet, each opening its compact card). From Session IV a card offers Take the oath (the testimony line, dry)
 * and Copy the words (the words alone, wet ink). In Sessions I–III the testimonies are on the sheet already: the
 * cards are folded and have no buttons. `point`: the mask whose oath the tier-2 hint points at.
 */
export function TurbaCards({ L, compact = false, point = null }: { L: LevelDef; compact?: boolean; point?: string | null }) {
  const session = useStore((s) => s.session)!;
  const progress = useStore((s) => s.progress);
  const scaffold = scaffolded(L);
  const ruling = rulingText(L.id);
  const first = scaffold ? null : (L.speech.find((s) => s.testimony)?.mask ?? null);
  const [open, setOpen] = useState<string | null>(compact ? (scaffold ? null : first) : first);
  // a recipe card in hand folds the speech cards on wide screens (the card needs the room)
  const shown = point ?? (!compact && session.card ? null : open);
  useEffect(() => {
    if (point) setOpen(point);
  }, [point]);
  const st = current(session);
  const toggle = (m: string) => setOpen((o) => (o === m ? null : m));
  const speechSpot = useSpot(L, 'speech');
  if (compact) {
    const sp = L.speech.find((s) => s.mask === shown);
    return (
      <div className={`w7phone${speechSpot}`} data-coach="speech">
        <div className="w7speakers" role="toolbar" aria-label="The masks of this session">
          {L.speech.map((s) =>
            isMask(s.mask) ? (
              <button key={s.mask} type="button" aria-expanded={shown === s.mask} onClick={() => toggle(s.mask)} aria-label={`${maskTitle(s.mask)}: ${shown === s.mask ? 'fold' : 'open'} its card`}>
                <Portrait mask={s.mask} size={44} state={maskState(L, st, progress, s.mask)} />
                <span>{maskTitle(s.mask).replace(/^The /, '')}</span>
              </button>
            ) : null,
          )}
          {ruling && (
            <button type="button" aria-expanded={shown === 'ruling'} onClick={() => toggle('ruling')} aria-label={`The Assembly's ruling: ${shown === 'ruling' ? 'fold' : 'open'} it`}>
              <Html html={assemblySealSvg(44)} />
              <span>Ruling</span>
            </button>
          )}
        </div>
        {sp && <SpeechCard7 L={L} sp={sp} compact onFold={() => setOpen(null)} pointed={point === sp.mask} />}
        {shown === 'ruling' && ruling && <RulingCard text={ruling} />}
      </div>
    );
  }
  return (
    <div className={`w7cards${speechSpot}`} data-coach="speech">
      {L.speech.map((s) =>
        shown === s.mask ? (
          <SpeechCard7 key={s.mask} L={L} sp={s} onFold={() => setOpen(null)} pointed={point === s.mask} />
        ) : (
          <FoldedCard key={s.mask} L={L} sp={s} onOpen={() => setOpen(s.mask)} />
        ),
      )}
      {ruling && <RulingCard text={ruling} />}
    </div>
  );
}

function statusOf(st: GameState, sp: SpeakerDef): string {
  if (sp.given) return 'on your sheet';
  if (!sp.testimony) return 'nothing to weigh';
  const o = oathLine(st.lines, sp.mask);
  return o >= 0 ? `oath · line ${o + 1}` : '';
}

function FoldedCard({ L, sp, onOpen }: { L: LevelDef; sp: SpeakerDef; onOpen: () => void }) {
  const session = useStore((s) => s.session)!;
  const progress = useStore((s) => s.progress);
  const st = current(session);
  if (!isMask(sp.mask)) return null;
  const status = statusOf(st, sp);
  return (
    <section className="w5speech w7speech folded" style={{ '--mask': MASK_HUE[sp.mask] } as CSSProperties} aria-label={`${maskTitle(sp.mask)} says: ${sp.words}`}>
      <div className="w5who">
        <Portrait mask={sp.mask} size={40} state={maskState(L, st, progress, sp.mask)} />
      </div>
      <div className="w7fold">
        <span className="w5name">{maskTitle(sp.mask)}</span>
        <q>{sp.words}</q>
      </div>
      {status && <span className={status.startsWith('oath') ? 'w7taken' : 'w7sees'}>{status}</span>}
      {!scaffolded(L) && (
        <button type="button" className="w7chev" aria-expanded="false" aria-label={`Open ${maskTitle(sp.mask)}’s card`} onClick={onOpen}>
          ▾
        </button>
      )}
    </section>
  );
}

function SpeechCard7({ L, sp, compact = false, onFold, pointed = false }: { L: LevelDef; sp: SpeakerDef; compact?: boolean; onFold: () => void; pointed?: boolean }) {
  const session = useStore((s) => s.session)!;
  const progress = useStore((s) => s.progress);
  const takeOath = useStore((s) => s.takeOath);
  const copyWords = useStore((s) => s.copyWords);
  const deciphered = useDeciphered();
  const oathSpot = useSpot(L, 'oath');
  const copySpot = useSpot(L, 'copy');
  const st = current(session);
  if (!isMask(sp.mask)) return null;
  const name = maskTitle(sp.mask);
  const o = oathLine(st.lines, sp.mask);
  const c = lastCopy(st.lines, sp.mask);
  const g = givenLine(st.lines, sp);
  const words = sp.testimony?.kind === 'iff' ? readFormula(sp.testimony.right, deciphered, false) : '';
  return (
    <section className={`w5speech w7speech ${compact ? 'compact' : ''}`} style={{ '--mask': MASK_HUE[sp.mask] } as CSSProperties} aria-label={`${name} says`}>
      <div className="w5who">
        <Portrait mask={sp.mask} size={compact ? 56 : 72} state={maskState(L, st, progress, sp.mask)} />
        {!compact && <span className="w5name">{name}</span>}
      </div>
      <div className="w5main">
        {compact && <span className="w5name">{name}</span>}
        <div className="w5bubble">
          <q>{sp.words}</q>
        </div>
      </div>
      <div className="w7acts">
        {sp.given ? (
          <span className="w7sees">Its testimony is on your sheet{g >= 0 ? `: line ${g + 1}` : ''}.</span>
        ) : !sp.testimony ? (
          <>
            <button type="button" className="w7oath" disabled aria-disabled="true">
              <Html html={oathIconSvg(20, '#8c7fa8')} />
              Nothing here to weigh
            </button>
            <span className="note">{name} speaks of manners, not of facts: there is no testimony to take down.</span>
          </>
        ) : (
          <>
            {o >= 0 ? (
              <button type="button" className="w7oath" aria-disabled="true" onClick={() => scrollToLine(o)} aria-label={`Oath taken: line ${o + 1}. Show it.`}>
                <Html html={oathIconSvg(20, '#8c7fa8')} />
                Oath taken · line {o + 1}
              </button>
            ) : (
              <button
                type="button"
                className={`w7oath ${pointed ? 'pointed' : ''}${oathSpot}`}
                data-coach="oath"
                disabled={session.won}
                onClick={() => takeOath(sp.mask)}
                aria-label={`Take the oath: add “${name.toLowerCase()} speaks truly exactly when ${words}” to your sheet`}
              >
                <Html html={oathIconSvg(20)} />
                Take the oath
              </button>
            )}
            {sp.claim && (
              <button type="button" className={`w7copy${copySpot}`} data-coach="copy" disabled={session.won} onClick={() => copyWords(sp.mask)} aria-label={`Copy the words in wet ink${c >= 0 ? `, last copied on line ${c + 1}` : ''}`}>
                <Html html={wetInkIconSvg(20)} />
                Copy the words {c >= 0 && <span className="muted small">(line {c + 1})</span>}
              </button>
            )}
            {!compact ? (
              <span className="note">
                <b className="gold">The oath</b> writes “{name} speaks truly exactly when …” in dry ink. <b className="w7glossy">Copying</b> writes the words alone, in wet ink: it never counts.
              </span>
            ) : (
              <details className="note w7how">
                <summary>How it works</summary>
                <b className="gold">The oath</b> writes “{name} speaks truly exactly when …” in dry ink. <b className="w7glossy">Copying</b> writes the words alone, in wet ink: it never counts. A mask’s
                honesty is never tested, only deduced.
              </details>
            )}
          </>
        )}
      </div>
      <button type="button" className="w5close" aria-label={`Fold ${name}’s card`} onClick={onFold}>
        ▴
      </button>
    </section>
  );
}

/** the Assembly's ruling (a given, already on the sheet) */
export function RulingCard({ text }: { text: string }) {
  return (
    <section className="w7ruling" aria-label="The Assembly's ruling">
      <Html html={assemblySealSvg(phone() ? 40 : 48)} />
      <div>
        <span className="w7rk">The Assembly rules</span>
        <p>{text}</p>
        <div className="w7rsub">A ruling is a given: it is on your sheet already.</div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- intro cards: the session, the plate
function useFocus(onEscape?: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('.autofocus')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onEscape) onEscape();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return ref;
}

export function Intro7({ L }: { L: LevelDef }) {
  return plateOf(L.id) ? <PlateIntro L={L} /> : <SessionIntro L={L} />;
}

function SessionIntro({ L }: { L: LevelDef }) {
  const s = sessionOf(L.id)!;
  const setIntro = useStore((x) => x.setIntroCard);
  const toSelect = useStore((x) => x.toLevelSelect);
  const go = () => setIntro('done');
  const ref = useFocus(go);
  const masks = sessionMasks(L);
  const p = phone();
  const tests = L.supply > 0 ? `${L.supply} test${L.supply > 1 ? 's' : ''}: ${L.tests.map((t) => INSTRUMENT[t] ?? t).join(', ')}` : 'no tests';
  return (
    <div className="scrim">
      <div className="w7intro" role="dialog" aria-modal="true" aria-labelledby="w7intro-title" ref={ref}>
        <div className="w7head">
          <Html html={assemblyEmblemSvg(p ? 72 : 104, masks)} />
          <div>
            <span className="w7kick">Opus 7 · Turba Lapidum · the Assembly sits</span>
            <h2 id="w7intro-title">
              <span className="w7num">Session {['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][s.n]}</span> · {s.title}
            </h2>
          </div>
        </div>
        <div className="w7masksrow">
          {masks.map((m) => (
            <figure key={m}>
              <Html html={maskedSpeakerSvg(m, p ? 64 : 84)} />
              <figcaption>{maskTitle(m)}</figcaption>
            </figure>
          ))}
          {s.ruling && (
            <figure>
              <Html html={assemblySealSvg(p ? 64 : 84)} />
              <figcaption>A ruling</figcaption>
            </figure>
          )}
        </div>
        <div className="w7chair">
          <span>
            <b>Ottilia, in the chair</b>
            {s.chair}
          </span>
        </div>
        <div className="w7new">
          {(SESSION_NEW[L.id] ?? []).map((x) => (
            <span key={x}>New: {x}</span>
          ))}
          <span>par {L.par}</span>
          <span>{tests}</span>
        </div>
        <div className="w7foot">
          <button type="button" className="btn" onClick={toSelect}>
            Back to the hall
          </button>
          <button type="button" className="btn primary autofocus" onClick={go}>
            Take your seat
          </button>
        </div>
      </div>
    </div>
  );
}

/** a recess level's emblem plate: kicker, picture, motto, verse (the designer's draft copy; a writer's pass is pending) */
function PlateIntro({ L }: { L: LevelDef }) {
  const pl = plateOf(L.id)!;
  const setIntro = useStore((x) => x.setIntroCard);
  const go = () => setIntro('done');
  const ref = useFocus(go);
  const w = phone() ? Math.min(300, window.innerWidth - 64) : 330;
  return (
    <div className="scrim">
      <div className="w7plate" role="dialog" aria-modal="true" aria-labelledby="w7plate-title" ref={ref}>
        <span className="w7pkick">
          Recess · a plate on the hall wall · {L.id} {pl.title}
        </span>
        <span className="w7pic">
          <Html html={platePictureSvg(pl.key, w, { label: `${pl.title}: an engraving` })} />
        </span>
        <h2 className="w7motto" id="w7plate-title">
          {pl.motto}
          <small>“{pl.english}”</small>
        </h2>
        <p className="w7verse">
          {pl.verse.map((v) => (
            <span key={v}>
              {v}
              <br />
            </span>
          ))}
        </p>
        <div className="w7pfoot">
          <span className="grow">
            {L.book.length > 0 ? 'The plate is your book page for this level: it goes on your sheet as line 1 (Book).' : 'The plate’s facts are on your sheet already.'}
          </span>
          <button type="button" className="btn primary autofocus" onClick={go}>
            To the bench
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- the Roll of the Assembly
const STATE_WORD: Record<HonestyState, string> = { truly: 'speaks truly', falsely: 'the Forger', unknown: 'not proved' };

/** the Roll's slot for one mask: the honesty fact (truly), under its bell jar (falsely), or a dimmed roundel */
function RollSlot({ session, mask, state }: { session: string; mask: MaskKind; state: HonestyState }) {
  return (
    <span className="w7slot" aria-label={`Session ${session}, ${maskTitle(mask)}: ${STATE_WORD[state]}`}>
      <Html html={state === 'unknown' ? rollSlotSvg(mask, state, 34) : honestyFactSvg(mask, 30, { negated: state === 'falsely' })} />
      <span>
        <b>{maskTitle(mask)}</b>
        <span className={state === 'truly' ? 't' : state === 'falsely' ? 'f' : ''}>{STATE_WORD[state]}</span>
      </span>
    </span>
  );
}

/** whether the Roll has anything to show yet (an Opus 7 session won) */
export const rollVisible = (p: Progress) => SESSIONS.some((s) => !!p.levels[s.id]);

/** the Roll of the Assembly: a Notebook page, one row per session; a slot fills only once proved on a winning sheet */
export function RollPage({ onClose }: { onClose: () => void }) {
  const progress = useStore((s) => s.progress);
  const ref = useFocus(onClose);
  return (
    <div className="scrim" onClick={onClose}>
      <div className="w5page w7rollpage" role="dialog" aria-modal="true" aria-labelledby="roll-title" ref={ref} onClick={(e) => e.stopPropagation()}>
        <header className="w7rollhead">
          <Html html={assemblyEmblemSvg(phone() ? 40 : 56)} />
          <div className="grow">
            <h2 id="roll-title">The Roll of the Assembly</h2>
            <span className="muted small">Notebook · who was unmasked, session by session</span>
          </div>
          <button type="button" className="btn small autofocus" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>
        <div className="w7legend" aria-hidden="true">
          <span>
            <Html html={honestyFactSvg('lion', 18)} /> speaks truly: a Sage
          </span>
          <span>
            <Html html={honestyFactSvg('lion', 14, { negated: true })} /> speaks falsely: the Forger
          </span>
          <span>
            <Html html={rollSlotSvg('lion', 'unknown', 22)} /> not proved
          </span>
        </div>
        <div className="w7roll">
          {SESSIONS.map((s) => {
            const sat = !!progress.levels[s.id];
            const numeral = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][s.n];
            const L = levelById(s.id);
            return (
              <div key={s.id} className={`w7rs ${sat ? '' : 'locked'}`}>
                <span className="w7rsn">
                  Session {numeral}
                  <small>{s.title}</small>
                </span>
                {sat && L ? (
                  <span className="w7slots">
                    {sessionMasks(L).map((m) => {
                      const v = progress.roll?.[`hon.s${s.n}.${m}`];
                      return <RollSlot key={m} session={numeral!} mask={m} state={v === true ? 'truly' : v === false ? 'falsely' : 'unknown'} />;
                    })}
                  </span>
                ) : (
                  <span className="muted small">The Assembly has not sat yet.</span>
                )}
              </div>
            );
          })}
        </div>
        <p className="muted small">
          The Forger changes masks between sessions: a Lion that was honest in Session I can be the Forger later. Each session is its own page of the Roll.
        </p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- 7.5: reuse a closed retort
export function ReuseRetort() {
  const session = useStore((s) => s.session)!;
  const answer = useStore((s) => s.answerReuse);
  const deciphered = useDeciphered();
  const ro = session.reuseOffer!;
  const st = current(session);
  const ref = useFocus(() => answer(false));
  const sealF = st.lines[ro.seal[0]]!.formula;
  const end = subproofEnd(structure(st.lines), ro.seal[0]);
  return (
    <div className="scrim">
      <div className="modal oneoff w7reuse" role="dialog" aria-modal="true" aria-labelledby="reuse-title" ref={ref}>
        <h2 id="reuse-title">This retort is already made</h2>
        <p>
          Lines {ro.seal[0] + 1}–{end + 1} seal <b>{readFormula(sealF, deciphered)}</b>, bulb {ro.side === 0 ? 'I' : 'II'} of line {ro.or + 1}, and are closed. They can serve as
          Retort {ro.side === 0 ? 'I' : 'II'} again: only Retort {ro.side === 0 ? 'II' : 'I'} is opened.
        </p>
        <div className="btnrow">
          <button type="button" className="btn" onClick={() => answer(false)}>
            Two new retorts
          </button>
          <button type="button" className="btn primary autofocus" onClick={() => answer(true)}>
            Reuse lines {ro.seal[0] + 1}–{end + 1}
          </button>
        </div>
      </div>
    </div>
  );
}

export type { ReactNode };
