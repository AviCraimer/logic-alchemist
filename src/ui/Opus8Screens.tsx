/**
 * Opus 8 (Via Sicca) screens: the Sealed Doors opening (after 8.1 and 8.5), the Grimoire shortcut
 * earned (8.3 Revivification, 8.4 Rebis, 8.7 Inversion), the finale after 8.10, the intro cards of 8.1 (the door
 * is the level) and B.1 (the secret door), the Liber Mutus toggle, and the secret shelf in the level list.
 * Every screen is skippable and has a reduced-motion path (its animations are CSS only; assets/w8.css).
 */
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { GRIMOIRE, RECIPES } from '../core/recipes';
import { LEVELS, type LevelDef, WORLD_TITLE, levelById } from '../levels';
import { DOOR_OPENS, FINALE_LEVEL, MUTUS_COPY, OPUS8_MAIN, SECRET_KEPT, SECRET_LEVEL, atParCount, hasIntro8, secretUnlocked } from '../levels/opus8';
import { HOWTO } from '../levels/tutorial';
import { type Progress, useStore } from '../state/store';
import { SIGNS } from '../core/world';
import {
  DOOR_OPEN_COPY,
  FINALE_COPY,
  SECRET_COPY,
  SHORTCUT_KEY,
  WAYS_COPY,
  W8_GRIMOIRE,
  doorOpenSvg,
  finaleSvg,
  mutusPlate,
  rectificationEmblem,
  secretDoor,
  shortcutEmblem,
} from './opus8Art';
import { prefersReducedMotion } from './fireSequence';
import { ALKAHEST_COPY } from '../art/w8Alkahest';

const phone = () => typeof window !== 'undefined' && window.innerWidth <= 640;

function Html({ html, cls = '' }: { html: string; cls?: string }) {
  return <span className={`art ${cls}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />;
}

function useFocus(onEscape?: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('.autofocus, button')?.focus();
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

// ---------------------------------------------------------------- after a win
/** the Opus 8 one-off screens a first win of this level brings, in order (`seen` keys) */
export function afterWinKeys8(L: LevelDef): string[] {
  const out: string[] = [];
  const d = DOOR_OPENS[L.id];
  if (d) out.push(`dooropen:${d.door}`);
  if (L.id === FINALE_LEVEL) out.push(`finale:${L.id}`);
  return out;
}

export function AfterWin8({ k, onDone }: { k: string; onDone: () => void }) {
  const [kind] = k.split(':') as [string, string];
  if (kind === 'dooropen') return <DoorOpens n={k.endsWith('door2') ? 2 : 1} onDone={onDone} />;
  return <Finale onDone={onDone} />;
}

/** a Sealed Door opens: the oak door swings in on gold light, and its gift stands in the doorway */
function DoorOpens({ n, onDone }: { n: 1 | 2; onDone: () => void }) {
  const c = DOOR_OPEN_COPY[n];
  const ref = useFocus(onDone);
  const w = phone() ? 130 : 170;
  return (
    <div className="scrim">
      <div className="modal oneoff sealeddoor w5door w8opened" role="dialog" aria-modal="true" aria-labelledby="w8door-title" ref={ref}>
        <header className="oneoffhead">
          <div className="grow">
            <span className="w4kick">{c.kicker}</span>
            <h2 id="w8door-title">{c.title}</h2>
          </div>
        </header>
        <Html cls="w5doorpic" html={doorOpenSvg(w, n, prefersReducedMotion() ? 'open' : 'opening')} />
        <span className="w5law w8lawflip">
          <s>sealed</s> {c.law}
        </span>
        <p>{c.lead}</p>
        <p className="w8payoff">{c.payoff}</p>
        {n === 1 && (
          <p className="w8gifttext w8giftcard">
            <Html html={rectificationEmblem(34)} />
            {c.gift}
          </p>
        )}
        {n === 2 && <p className="w8gifttext">{c.gift}</p>}
        <p className="muted small">Your Notebook marks the door open.</p>
        <div className="btnrow">
          <button type="button" className="btn primary autofocus" onClick={onDone}>
            {c.done}
          </button>
        </div>
      </div>
    </div>
  );
}

/** the finale after 8.10: the Alkahest, the universal solvent (lead, Dec 12; art and copy behind FINALE_COPY / finaleSvg), with the tally of the whole Work */
function Finale({ onDone }: { onDone: () => void }) {
  const progress = useStore((s) => s.progress);
  const ref = useFocus(onDone);
  const signs = progress.deciphered.filter((k) => SIGNS[k]).length;
  const under = LEVELS.filter((L) => (progress.levels[L.id]?.bestLines ?? Infinity) < L.par).length;
  const wetWay = (progress.wetWay ?? []).length;
  const size = phone() ? Math.min(260, window.innerWidth - 80) : 300;
  const unlocked = secretUnlocked(progress.levels, (id) => levelById(id)?.par);
  const openLevel = useStore((s) => s.openLevel);
  return (
    <div className="scrim">
      <div className="modal oneoff w8finale" role="dialog" aria-modal="true" aria-labelledby="w8finale-title" ref={ref}>
        <span className="w4kick">{FINALE_COPY.kicker}</span>
        <Html html={finaleSvg(size)} />
        <h2 id="w8finale-title">{FINALE_COPY.title}</h2>
        <p className="w8motto">{FINALE_COPY.motto}</p>
        <p>{FINALE_COPY.body}</p>
        <div className="w8tally">
          {FINALE_COPY.tally(signs, under, wetWay).map((t) => {
            const [num, ...what] = t.split(' ');
            return (
              <span key={t}>
                <b>{num}</b> {what.join(' ')}
              </span>
            );
          })}
        </div>
        <p className="muted small">{unlocked ? SECRET_COPY.found : SECRET_COPY.hiddenHint}</p>
        <div className="btnrow">
          <button type="button" className="btn" onClick={onDone}>
            Got it
          </button>
          {/* Opus 9 begins with the Alkahest: the finale hands over to 9.1 (its cut scene plays on first entry) */}
          {levelById('9.1') && LEVELS.some((l) => l.id === '9.1') && (
            <button
              type="button"
              className="btn primary autofocus"
              onClick={() => {
                onDone();
                openLevel('9.1');
              }}
            >
              {ALKAHEST_COPY.scene.done}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- a Grimoire shortcut earned (Opus 8)
/** is this one of the dry way's shortcuts (Revivification, Rebis, Inversion)? */
export const isDryShortcut = (id: string) => !!SHORTCUT_KEY[id];

export function DryShortcutEarned({ id, onDone, howStrip }: { id: string; onDone: () => void; howStrip: ReactNode }) {
  const g = GRIMOIRE.find((x) => x.id === id)!;
  const r = RECIPES[g.id];
  const info = W8_GRIMOIRE.find((x) => x.recipe === id);
  const ref = useFocus(onDone);
  return (
    <div className="scrim">
      <div className="modal oneoff grimoireearned w8earned" role="dialog" aria-modal="true" aria-labelledby="w8earned-title" ref={ref}>
        <header className="oneoffhead">
          <Html cls="w8emblem" html={shortcutEmblem(SHORTCUT_KEY[id]!, phone() ? 64 : 84)} />
          <div className="grow">
            <span className="w4kick">Secret recipe · earned in {g.earnedIn}</span>
            <h2 id="w8earned-title">{r.name}</h2>
            {info && (
              <span className="muted small">
                <i>{info.motto[0]}</i> · {info.motto[1]}
              </span>
            )}
          </div>
        </header>
        <p>{info?.earned ?? `You have just proved ${g.law.toLowerCase()} the long way.`}</p>
        <p className="w8proof">
          {g.law}: {g.rule}
        </p>
        {HOWTO[g.id] && howStrip}
        <p className="muted small">
          From the next level on (and on replays), {r.name} is on the back of its card in your recipe box. Par never counts it: a level finished in fewer steps than par earns an under-par stamp. {id === 'inversion' ? 'Only its classical shape, ¬(A ∧ B) to ¬A ∨ ¬B, is on the dry way and carries its mark.' : 'A secret recipe of the dry way: its step carries the dry mark.'}
        </p>
        <div className="btnrow">
          <button type="button" className="btn primary autofocus" onClick={onDone}>
            Keep it
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- intro cards (8.1: the door; B.1: the secret door)
export { hasIntro8 };

export function Intro8({ L }: { L: LevelDef }) {
  const setIntro = useStore((x) => x.setIntroCard);
  const toSelect = useStore((x) => x.toLevelSelect);
  const go = () => setIntro('done');
  const ref = useFocus(go);
  const p = phone();
  if (L.id === SECRET_LEVEL)
    return (
      <div className="scrim">
        <div className="w6intro w8intro w8secretintro" role="dialog" aria-modal="true" aria-labelledby="w8intro-title" ref={ref}>
          <Html html={secretDoor(p ? 96 : 130, 'ajar')} />
          <div>
            <span className="w6kick">A secret · {L.id}</span>
            <h2 id="w8intro-title">{SECRET_COPY.ajarTitle}</h2>
            <p>{SECRET_COPY.ajar}</p>
            <div className="w6stats">
              <span>par {L.par}</span>
              <span>a blank plate</span>
            </div>
            <div className="w6foot">
              <button type="button" className="btn" onClick={toSelect}>
                Not yet
              </button>
              <button type="button" className="btn primary autofocus" onClick={go}>
                {SECRET_COPY.button}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  return (
    <div className="scrim">
      <div className="w6intro w8intro" role="dialog" aria-modal="true" aria-labelledby="w8intro-title" ref={ref}>
        <Html html={doorOpenSvg(p ? 96 : 130, 1, 'cracked')} />
        <div>
          <span className="w6kick">Opus 8 · {WORLD_TITLE[8]} · {MUTUS_COPY.dialog.replace(' is open', '')}</span>
          <h2 id="w8intro-title">The Sealed Door</h2>
          <p className="w8law">¬¬A ⊢ A</p>
          <p>
            The silent book opens on a double jar: the lock of the Sealed Door you found after 5.6. A new card lies beside it: <b>Rectification</b>, the first step of the dry way. {WAYS_COPY.intro81}
          </p>
          <div className="w6stats">
            <span>New: Rectification</span>
            <span>par {L.par}</span>
            <span>a sign to read</span>
          </div>
          <div className="w6foot">
            <button type="button" className="btn primary autofocus" onClick={go}>
              To the bench
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- the Liber Mutus
/** the plate of a level (the Book dialog header) */
export function MutusPlate({ L, width }: { L: LevelDef; width: number }) {
  return <Html cls="w8mutusplate" html={mutusPlate(L.id, width)} />;
}

/** pictures only, or the words too (the plain-reading toggle) */
export function MutusToggle() {
  const plain = useStore((s) => !!s.progress.mutusPlain);
  const set = useStore((s) => s.setMutusPlain);
  return (
    <button type="button" className="w5toggle w8mutustoggle" role="switch" aria-checked={plain} onClick={() => set(!plain)} title="The Liber Mutus has no words: show them anyway">
      <span className={`sw ${plain ? 'on' : 'off'}`} aria-hidden="true" />
      Words under the plates
    </button>
  );
}

// ---------------------------------------------------------------- the level list
/** whether the secret level shows in the level list */
export const secretShown = (p: Pick<Progress, 'levels'> & Partial<Pick<Progress, 'seen'>>) => secretUnlocked(p.levels, (id) => levelById(id)?.par) || !!p.levels[SECRET_LEVEL] || !!p.seen?.[SECRET_KEPT];

/**
 * B.1 in the level list once found and until won: the bookcase with a seam of light down it (the designer's
 * 'found' state), "B.1 · A seam of light". Opening it swings the case out ('ajar': the B.1 intro card). The first
 * time the tile is seen it rises into place once (w8foundnew; reduced motion: no movement).
 */
export function SecretTile({ isNext, current, onOpen }: { isNext: boolean; current: boolean; onOpen: () => void }) {
  const seenFound = useStore((s) => !!s.progress.seen?.['secret:found']);
  const markSeenKey = useStore((s) => s.markSeenKey);
  const [isNew] = useState(() => !seenFound);
  useEffect(() => {
    if (isNew) markSeenKey('secret:found');
  }, [isNew, markSeenKey]);
  return (
    <button
      type="button"
      className={`levelbtn w8secretbtn w8secretnode ${isNext ? 'next' : ''} ${current ? 'current' : ''} ${isNew ? 'w8foundnew' : ''}`}
      data-level={SECRET_LEVEL}
      aria-current={current ? 'true' : undefined}
      aria-label={`${SECRET_LEVEL}, a seam of light. ${SECRET_COPY.found}`}
      onClick={onOpen}
    >
      {isNext && <span className="nexttag">Continue</span>}
      <Html cls="w8secretart" html={secretDoor(54, 'found')} />
      <span className="w8secrettext">
        <span className="lid">{SECRET_LEVEL}</span>
        <span className="ltitle">A seam of light</span>
        <span className="muted small">{SECRET_COPY.found}</span>
      </span>
    </button>
  );
}

/** the secret shelf in the Opus 8 section while B.1 is still hidden: a bookcase and a hint */
export function SecretShelf() {
  const progress = useStore((s) => s.progress);
  const n = atParCount(progress.levels, (id) => levelById(id)?.par);
  return (
    <div className="w8shelf" role="note" aria-label={`${SECRET_COPY.hiddenHint} ${n} of ${OPUS8_MAIN.length} Opus 8 levels at par or under.`}>
      <Html html={secretDoor(46, 'hidden')} />
      <span className="muted small">
        {SECRET_COPY.hiddenHint} <b>{n}/{OPUS8_MAIN.length}</b> at par.
      </span>
    </div>
  );
}
