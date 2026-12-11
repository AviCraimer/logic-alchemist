/**
 * Opus 6 (Speculum Lunae) screens: the twist and boss intro cards (6.8 The Liar's Crystal, 6.9 The Great
 * Work), shown on entering the level until it is first won, and the one-off cards after their wins
 * (OPUS6-DESIGN §6–§7). Every card is a modal dialog with a focused button; no animation.
 */
import { useEffect, useRef } from 'react';
import { greatWorkEmblemSvg, liarsCrystalSvg } from '../art/w6Lunar';
import { speakerMedallionSvg } from '../art/w5Forger';
import type { LevelDef } from '../levels';
import { AFTER_WIN_6, LEVEL_INTRO } from '../levels/opus6';
import { useStore } from '../state/store';

const phone = () => window.innerWidth <= 640;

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

/** the twist / boss intro card, on entering the level (until it is first won) */
export function LevelIntro({ L }: { L: LevelDef }) {
  const c = LEVEL_INTRO[L.id]!;
  const setIntro = useStore((s) => s.setIntroCard);
  const toSelect = useStore((s) => s.toLevelSelect);
  const go = () => setIntro('done');
  const ref = useFocus(go);
  const art = c.kind === 'boss' ? greatWorkEmblemSvg(phone() ? 110 : 150) : liarsCrystalSvg(phone() ? 120 : 170, 'offer');
  return (
    // tapping the scrim does nothing: a stray tap cannot skip it unseen
    <div className="scrim">
      <div className={`w6intro ${c.kind === 'boss' ? 'boss' : ''}`} role="dialog" aria-modal="true" aria-labelledby="w6intro-title" ref={ref}>
        <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: art }} />
        <div>
          <span className="w6kick">{c.kicker}</span>
          <h2 id="w6intro-title">{c.title}</h2>
          {c.quote && (
            <p className="w6quote">
              <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: speakerMedallionSvg('forger', 40) }} />
              <q>{c.quote}</q>
            </p>
          )}
          <p>{c.body}</p>
          {c.chips && (
            <div className="w6stats">
              {c.chips.map((x) => (
                <span key={x}>{x}</span>
              ))}
            </div>
          )}
          <div className="w6foot">
            {c.back && (
              <button type="button" className="btn" onClick={toSelect}>
                {c.back}
              </button>
            )}
            <button type="button" className="btn primary autofocus" onClick={go}>
              {c.go}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** the one-off cards after a first win of 6.8 / 6.9, as `seen` keys */
export function afterWinKeys6(L: LevelDef): string[] {
  return (AFTER_WIN_6[L.id] ?? []).map((c) => c.key);
}

/** one after-win card: 6.8's "The mirror cracks" and its Turba foreshadowing, 6.9's Great Work done */
export function AfterWin6({ k, onDone }: { k: string; onDone: () => void }) {
  const c = Object.values(AFTER_WIN_6)
    .flat()
    .find((x) => x.key === k)!;
  const ref = useFocus(onDone);
  const art =
    c.art === 'cracked' ? liarsCrystalSvg(phone() ? 110 : 150, 'cracked') : c.art === 'emblem' ? greatWorkEmblemSvg(phone() ? 110 : 150) : speakerMedallionSvg('hooded', 56);
  if (c.art === 'hooded')
    return (
      <div className="scrim">
        <div className="w6intro w6short" role="dialog" aria-modal="true" aria-labelledby="w6aw-title" ref={ref}>
          <div className="w6foreshadow">
            <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: art }} />
            <span>
              <span className="w6kick" id="w6aw-title">
                {c.kicker}.
              </span>{' '}
              {c.body}
            </span>
          </div>
          <div className="w6foot">
            <button type="button" className="btn primary autofocus" onClick={onDone}>
              {c.done}
            </button>
          </div>
        </div>
      </div>
    );
  return (
    <div className="scrim">
      <div className={`w6intro ${c.art === 'emblem' ? 'boss' : ''}`} role="dialog" aria-modal="true" aria-labelledby="w6aw-title" ref={ref}>
        <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: art }} />
        <div>
          <span className="w6kick">{c.kicker}</span>
          <h2 id="w6aw-title">{c.title}</h2>
          <p>{c.body}</p>
          <div className="w6foot">
            <button type="button" className="btn primary autofocus" onClick={onDone}>
              {c.done}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** the Great Work emblem on the boss's node in the level list (40 px) */
export function BossEmblem({ size = 40 }: { size?: number }) {
  return <span className="art w6bossnode" aria-hidden="true" dangerouslySetInnerHTML={{ __html: greatWorkEmblemSvg(size) }} />;
}
