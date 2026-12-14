/**
 * Opus 5 (Caput Corvi) screens: the Forger's speech card (5.4), the Three Doors (5.7), the one-off screens
 * after a win (the 5.3 discussion card, a Grimoire shortcut earned, the Sealed Door after 5.6) and the
 * Grimoire page. Every screen is skippable and has a reduced-motion path (its animations are CSS only).
 */
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { type Formula, atomsOf, equals, evaluate, key } from '../core/formula';
import { forgerPortraitSvg } from '../art/w5Forger';
import { grimoireClaspSvg, grimoireEmblemSvg, grimoireTabSvg, sealedDoorSvg, underParStampSvg } from '../art/w5Grimoire';
import { type DoorState, DOOR_PLAQUE, discussIconSvg, imaginedStoneSvg, threeDoorSvg, verdictMarkSvg } from '../art/w5Doors';
import { alch, species } from '../art/materials';
import { SIGNS, factParts } from '../core/world';
import { GRIMOIRE, RECIPES, type RecipeId } from '../core/recipes';
import { readFormula } from '../core/world';
import { LEVELS, type LevelDef, levelById } from '../levels';
import { DISCUSSION, DOORS, SEALED_DOORS, type Speech, counterExample } from '../levels/opus5';
import { HOWTO, howtoFormulas } from '../levels/tutorial';
import { type Progress, underParVia, useStore } from '../state/store';
import { FormulaArt, ToolIcon, useDeciphered } from './Art';
import { CARD, layout, nodeOf } from '../art/vessels';
import { CoachText } from './Coach';
import { AfterWin6, afterWinKeys6 } from './Opus6Screens';
import { AfterWin8, DryShortcutEarned, afterWinKeys8, isDryShortcut } from './Opus8Screens';
import { ElixirWash, LeavesReveal } from './Opus9Screens';
import { LEAVES_LEVEL, leavesLive } from '../levels/opus10';
import { TomeGift } from './TomeScreens';
import { ELIXIR_LEVEL } from '../levels/opus9';
import { RUNS_8 } from '../levels/opus8';
import { DOOR_OPEN_COPY, doorBadge, dryWayIcon, twoWaysEmblem, wetWayIcon } from './opus8Art';

// ---------------------------------------------------------------- the masked portrait
/**
 * The Forger's masked portrait: the designer's medallion (src/art/w5Forger.ts). The placeholder below is
 * kept as a fallback: swap this one line back to use it.
 */
const portraitSvg = (size: number) => forgerPortraitSvg(size);
export { placeholderMaskSvg };

function placeholderMaskSvg(size: number): string {
  return (
    `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true" style="display:block">` +
    `<circle cx="32" cy="32" r="30" fill="#1C1626" stroke="#5E4E7A" stroke-width="2"/>` +
    `<path d="M10 30Q12 52 32 58Q52 52 54 30Q50 16 32 14Q14 16 10 30Z" fill="#2C2238"/>` +
    `<path d="M8 26Q32 12 56 26Q56 40 44 44Q32 38 20 44Q8 40 8 26Z" fill="#3A2F4C" stroke="#B9A0FF" stroke-width="2" stroke-linejoin="round"/>` +
    `<ellipse cx="21" cy="29" rx="6" ry="3.6" fill="#0E0A14" stroke="#B9A0FF" stroke-width="1.2"/>` +
    `<ellipse cx="43" cy="29" rx="6" ry="3.6" fill="#0E0A14" stroke="#B9A0FF" stroke-width="1.2"/>` +
    `<circle cx="22.5" cy="28.4" r="1.3" fill="#F2C46D"/><circle cx="44.5" cy="28.4" r="1.3" fill="#F2C46D"/>` +
    `<path d="M24 50Q32 54 40 50" fill="none" stroke="#8C7FA8" stroke-width="1.6" stroke-linecap="round"/>` +
    `</svg>`
  );
}

export function Portrait({ size }: { size: number }) {
  return <span className="art portrait" aria-hidden="true" dangerouslySetInnerHTML={{ __html: portraitSvg(size) }} />;
}

// ---------------------------------------------------------------- speech card (5.4)
/**
 * A masked speaker and one line of speech, beside the sheet like the open book (wide: top of the side column;
 * phone: a compact card above the sheet, which ✕ hides and the topbar chip brings back). Nothing on it is
 * ever written on the sheet: the way to weigh the words is to seal them ([Seal his words] opens the picker).
 */
export function SpeechCard({ speech, compact = false, onHide, onSeal }: { speech: Speech; compact?: boolean; onHide?: () => void; onSeal?: () => void }) {
  return (
    <aside className={`w5speech speechcard ${compact ? 'compact' : ''}`} aria-label={`${speech.speaker} speaks: ${speech.words}`} data-coach="speech">
      <span className="w5who">
        <Portrait size={compact ? 56 : 76} />
        {!compact && <span className="w5name">{speech.speaker}</span>}
      </span>
      <span className="w5main">
        {compact && <span className="w5name">{speech.speaker}</span>}
        <span className="w5bubble">
          <q className="words">{speech.words}</q>
        </span>
      </span>
      <span className="w5foot">
        <span className="grow">{compact ? 'Not in your proof. To test his words, seal them.' : 'His words are not in your proof. To test them, seal them.'}</span>
        {onSeal && (
          <button type="button" className="btn small w5sealbtn" onClick={onSeal}>
            Seal his words
          </button>
        )}
      </span>
      {onHide && (
        <button type="button" className="w5close" onClick={onHide} aria-label="Hide the Forger’s card">
          ✕
        </button>
      )}
    </aside>
  );
}

// ---------------------------------------------------------------- Three Doors (5.7)
function useModalFocus(onEscape?: () => void) {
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

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/**
 * Choose the one valid goal among three. The valid door swings open on gold light and starts the level with it
 * as the goal; a wrong door opens on violet mist and shows a counter-example: an imagined stone for which the
 * page holds and the door fails. Doors are buttons; the verdict is announced.
 */
export function ThreeDoors({ L }: { L: LevelDef }) {
  const setDoors = useStore((s) => s.setDoors);
  const toSelect = useStore((s) => s.toLevelSelect);
  const deciphered = useDeciphered();
  const doors = DOORS[L.id]!;
  const [chosen, setChosen] = useState<number | null>(null);
  const pickDoor = useStore((s) => s.pickDoor);
  const ref = useModalFocus();
  const valid = (f: Formula) => equals(f, L.goal);
  const ce = useMemo(() => (chosen !== null && !valid(doors[chosen]!) ? counterExample(L.book, doors[chosen]!) : null), [chosen]);
  const pick = chosen !== null ? doors[chosen]! : null;
  const phone = window.innerWidth <= 640;
  const dw = phone ? 104 : 140;
  const state = (i: number): DoorState => (chosen === null ? 'closed' : chosen === i ? (valid(doors[i]!) ? 'right' : 'wrong') : 'dim');
  return (
    <div className="scrim doorsscrim">
      <div className="modal wide doors" role="dialog" aria-modal="true" aria-labelledby="doors-title" ref={ref}>
        <div className="modalhead">
          <h2 id="doors-title">Three doors</h2>
          <span className="small gold">Only one follows from the page</span>
        </div>
        <div className="doorpage">
          <span className="kick">The old book’s page</span>
          {L.book.map((b) => (
            <span key={key(b)} className="doorbook">
              <FormulaArt f={b} maxW={Math.min(300, window.innerWidth - 80)} maxH={70} />
              <span className="muted small">{readFormula(b, deciphered)}</span>
            </span>
          ))}
        </div>
        <div className="w5doors" role="radiogroup" aria-labelledby="doors-title">
          {doors.map((d, i) => (
            <button
              key={key(d)}
              type="button"
              role="radio"
              aria-checked={chosen === i}
              aria-label={`Door ${['I', 'II', 'III'][i]}: ${readFormula(d, deciphered)}`}
              className={`w5doorbtn door ${state(i)} ${chosen === i ? 'picked' : ''} ${i === 0 ? 'autofocus' : ''}`}
              onClick={() => {
                setChosen(i);
                pickDoor(L.id, i);
              }}
            >
              <span className="w5doorart" style={{ width: dw, height: dw * 1.4 }}>
                <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: threeDoorSvg(state(i), dw) }} />
                {(state(i) === 'closed' || state(i) === 'dim') && (
                  <span
                    className="w5plaque"
                    style={{ left: DOOR_PLAQUE.x * dw, top: DOOR_PLAQUE.y * dw * 1.4, width: DOOR_PLAQUE.w * dw, height: DOOR_PLAQUE.h * dw * 1.4 }}
                  >
                    <InkArt f={d} maxW={DOOR_PLAQUE.w * dw - 6} maxH={DOOR_PLAQUE.h * dw * 1.4 - 4} />
                  </span>
                )}
              </span>
              <span className="w5num">Door {['I', 'II', 'III'][i]}</span>
              <span className="w5say">{readFormula(d, deciphered)}</span>
            </button>
          ))}
        </div>
        <div className="doorverdict" aria-live="polite">
          {pick === null ? (
            <p className="muted">Tap a door. A wrong door is not a failure: it shows you a stone that proves it wrong.</p>
          ) : valid(pick) ? (
            <p className="w5right">
              <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: verdictMarkSvg('holds', 22) }} />
              <span>
                <b className="gold">Door {['I', 'II', 'III'][chosen!]} holds.</b> Whatever the stone, if the page is true, so is this. Prove it.
              </span>
            </p>
          ) : ce ? (
            <CounterExample n={chosen!} values={ce} page={L.book} door={pick} deciphered={deciphered} onAgain={() => setChosen(null)} />
          ) : null}
        </div>
        <div className="btnrow">
          <button type="button" className="btn" onClick={toSelect}>
            Back to the levels
          </button>
          <button type="button" className="btn primary" disabled={!pick || !valid(pick)} onClick={() => setDoors('done')}>
            Go through
          </button>
        </div>
      </div>
    </div>
  );
}

/** a formula drawn in ink on parchment (the door plaques) */
function InkArt({ f, maxW, maxH }: { f: Formula; maxW: number; maxH: number }) {
  const deciphered = useDeciphered();
  const markup = useMemo(() => {
    const b = layout(nodeOf(f), { ...CARD, unit: 26, deciphered });
    const k = Math.min(1, maxW / b.w, maxH / b.h);
    return `<svg width="${Math.ceil(b.w * k)}" height="${Math.ceil(b.h * k)}" viewBox="0 0 ${Math.ceil(b.w)} ${Math.ceil(b.h)}" aria-hidden="true" style="display:block">${b.draw(0, 0)}</svg>`;
  }, [key(f), maxW, maxH, [...deciphered].join(',')]);
  return <span className="art" dangerouslySetInnerHTML={{ __html: markup }} />;
}

/** the imagined stone: the stone the facts are about, ghosted in a thought-cloud, carrying its true sign in colour */
function imaginedMarkup(values: { atom: Formula; value: boolean }[]): string {
  const stone = values.map((v) => (v.atom.kind === 'atom' ? factParts(v.atom)?.material : undefined)).find(Boolean) ?? 'eme';
  const sign = values.find((v) => v.value && v.atom.kind === 'sign')?.atom;
  const over = sign && sign.kind === 'sign' ? alch(SIGNS[sign.key]!.alch, SIGNS[sign.key]!.numeral, 52, 52, 44, 44) : undefined;
  return imaginedStoneSvg(species(stone, 4, 4, 84, 84), 120, over ? { over } : {});
}

function CounterExample({ n, values, page, door, deciphered, onAgain }: { n: number; values: { atom: Formula; value: boolean }[]; page: Formula[]; door: Formula; deciphered: ReadonlySet<string>; onAgain: () => void }) {
  const val = (k: string) => values.find((v) => key(v.atom) === k)?.value ?? false;
  const facts: Formula[] = values.map((v) => (v.value ? v.atom : { kind: 'not', arg: v.atom }));
  const said = facts.map((f) => lower(readFormula(f, deciphered))).join(', and ');
  const row = (label: string, f: Formula, holds: boolean) => (
    <li key={label} className={`w5vrow ${holds ? 'holds' : 'fails'}`}>
      <span className="w5src">{label}</span>
      <FormulaArt f={f} maxH={40} maxW={110} labelled={false} />
      <span className="grow">{readFormula(f, deciphered)}</span>
      <span className="art" role="img" aria-label={holds ? 'holds' : 'fails'} dangerouslySetInnerHTML={{ __html: verdictMarkSvg(holds ? 'holds' : 'fails', 24) }} />
    </li>
  );
  void atomsOf;
  return (
    <div className="w5counter counterex">
      <h3>Door {['I', 'II', 'III'][n]} opens onto an imagined stone</h3>
      <span className="art w5imagined" aria-hidden="true" dangerouslySetInnerHTML={{ __html: imaginedMarkup(values) }} />
      <div className="w5rows">
        <p className="w5imagine">Imagine a stone where {said}.</p>
        <ul className="cxlist">
          {page.map((p) => row('The page', p, evaluate(p, val)))}
          {row(`Door ${['I', 'II', 'III'][n]}`, door, evaluate(door, val))}
        </ul>
        <p className="muted small">The page can be true while this door is false, so the page does not prove it. Your door fails for this stone.</p>
        <button type="button" className="btn primary w5again" onClick={onAgain}>
          Choose another door
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- one-off screens after a win
/** the one-off screens a win of this level brings, in order, as `seen` keys */
export function afterWinKeys(L: LevelDef): string[] {
  const out: string[] = [];
  // Opus 8: a Sealed Door opens first (8.1, 8.4); the finale comes last (8.9)
  const k8 = afterWinKeys8(L);
  out.push(...k8.filter((k) => k.startsWith('dooropen:')));
  if (DISCUSSION[L.id]) out.push(`talk:${L.id}`);
  for (const g of GRIMOIRE) if (g.earnedIn === L.id) out.push(`grimoire:${g.id}`);
  for (const d of SEALED_DOORS) if (d.after === L.id) out.push(`door:${d.id}`);
  // Opus 6: the twist's and the boss's cards (src/levels/opus6.ts)
  out.push(...afterWinKeys6(L));
  out.push(...k8.filter((k) => !k.startsWith('dooropen:')));
  // Opus 9: the first law washes the white elixir over every stone
  if (L.id === ELIXIR_LEVEL) out.push(`elixir:${L.id}`);
  // Opus 9: the tome is handed over (9.6)
  if (L.unlocksTome) out.push(`tome:${L.id}`);
  // Opus 9's closing reward (9.10): the missing leaves of Leges Lapidum are restored
  if (L.id === LEAVES_LEVEL && leavesLive()) out.push(`leaves:${L.id}`);
  return out;
}

/** the first one-off screen still owed after this level's win, or null */
export function owedScreen(L: LevelDef, p: Progress): string | null {
  return afterWinKeys(L).find((k) => !p.seen?.[k]) ?? null;
}

function OneOff({ kicker, title, children, onDone, done = 'Got it', skip, art, cls = '' }: { kicker: string; title: string; children: ReactNode; onDone: () => void; done?: string; skip?: boolean; art?: ReactNode; cls?: string }) {
  const ref = useModalFocus(onDone);
  return (
    // tapping the scrim does nothing: a stray tap cannot skip it unseen
    <div className="scrim">
      <div className={`modal oneoff ${cls}`} role="dialog" aria-modal="true" aria-labelledby="oneoff-title" ref={ref}>
        <header className="oneoffhead">
          {art}
          <div className="grow">
            <span className="w4kick">{kicker}</span>
            <h2 id="oneoff-title">{title}</h2>
          </div>
        </header>
        {children}
        <div className="btnrow">
          {skip && (
            <button type="button" className="btn" onClick={onDone}>
              Skip
            </button>
          )}
          <button type="button" className="btn primary autofocus" onClick={onDone}>
            {done}
          </button>
        </div>
      </div>
    </div>
  );
}

export function AfterWinScreen({ k, onDone }: { k: string; onDone: () => void }) {
  const [kind, id] = k.split(':') as [string, string];
  if (kind === 'talk') return <DiscussionCard id={id} onDone={onDone} />;
  if (kind === 'twist' || kind === 'foreshadow' || kind === 'greatwork') return <AfterWin6 k={k} onDone={onDone} />;
  if (kind === 'dooropen' || kind === 'finale') return <AfterWin8 k={k} onDone={onDone} />;
  if (kind === 'elixir') return <ElixirWash onDone={onDone} />;
  if (kind === 'tome') return <TomeGift onDone={onDone} />;
  if (kind === 'leaves') return <LeavesReveal onDone={onDone} />;
  if (kind === 'grimoire' && isDryShortcut(id)) return <DryShortcutEarned id={id} onDone={onDone} howStrip={<HowStrip id={id as RecipeId} />} />;
  if (kind === 'grimoire') {
    const g = GRIMOIRE.find((x) => x.id === id)!;
    const r = RECIPES[g.id];
    return (
      <OneOff
        kicker={`Grimoire · earned in ${g.earnedIn}`}
        title={r.name}
        onDone={onDone}
        cls="grimoireearned"
        art={<span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: grimoireEmblemSvg(64) }} />}
      >
        <p>
          You have just proved <b>{g.law.toLowerCase()}</b> the long way: <span className="mono">{g.rule}</span>. It goes into your Grimoire as a
          shortcut card.
        </p>
        <HowStrip id={g.id} />
        <p className="muted small">From the next level on (and on replays), {r.name} sits in your recipe box under Grimoire. Par never counts it: a level finished in fewer steps than par earns an under-par stamp.</p>
      </OneOff>
    );
  }
  const d = SEALED_DOORS.find((x) => x.id === id)!;
  return (
    <OneOff kicker="Grimoire · a Sealed Door" title="A Sealed Door" onDone={onDone} done="Leave it sealed" cls="sealeddoor w5door">
      <span className="art w5doorpic" aria-hidden="true" dangerouslySetInnerHTML={{ __html: sealedDoorSvg(150) }} />
      <span className="w5law">{d.law}</span>
      <p>{d.says}</p>
      <p className="gold">Beyond your art for now. The seal will break in Opus {d.opensIn.split('.')[0]}.</p>
      <p className="muted small">You will find it in your Grimoire, under Sealed Doors.</p>
    </OneOff>
  );
}

/** 5.3's discussion card: a question to talk over, then (if asked) the alchemist's answer; skippable */
function DiscussionCard({ id, onDone }: { id: string; onDone: () => void }) {
  const d = DISCUSSION[id]!;
  const [shown, setShown] = useState(false);
  const ref = useModalFocus(onDone);
  return (
    <div className="scrim">
      <div className="card w5discuss" role="dialog" aria-modal="true" aria-labelledby="talk-title" ref={ref}>
        <span className="talkribbon">Talk it over</span>
        <header>
          <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: d.ways ? twoWaysEmblem(44) : discussIconSvg(30, '#2a1f17') }} />
          <span className="name">{d.ways ? d.kicker : 'A question for the table'}</span>
        </header>
        <p className="w5q" id="talk-title">
          {d.title}
        </p>
        {d.recipe && (
          <span className="talkrecipe">
            <InkArt f={d.recipe} maxW={260} maxH={90} />
          </span>
        )}
        <ul>
          {d.prompts.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        {shown && (
          <div className="w5ans" aria-live="polite">
            {(d.ways ? d.paras.slice(0, 1) : d.paras).map((p, i) => (
              <p key={i}>{p}</p>
            ))}
            {/* 8.3: the two Ways, the wet (Brouwer's) and the dry (Hilbert's) */}
            {d.ways && (
              <div className="wyways">
                {d.ways.map((w) => (
                  <div key={w.way} className={`wyway ${w.way}`}>
                    <b>
                      <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: w.way === 'wet' ? wetWayIcon(16) : dryWayIcon(16) }} />
                      {w.title} <i>{w.latin}</i>
                    </b>
                    <p>{w.text}</p>
                  </div>
                ))}
              </div>
            )}
            {d.coda && <p className="muted small">{d.coda}</p>}
          </div>
        )}
        <div className="btnrow">
          {!shown && (
            <button type="button" className="btn dark" onClick={() => setShown(true)}>
              Show the alchemist’s answer
            </button>
          )}
          <button type="button" className="btn dark autofocus" onClick={onDone}>
            {shown ? (d.ok ?? 'Got it') : 'We talked it over'}
          </button>
        </div>
      </div>
    </div>
  );
}

function HowStrip({ id }: { id: RecipeId }) {
  const h = HOWTO[id];
  const f = useMemo(() => (h ? howtoFormulas(h) : null), [id]);
  if (!h || !f) return null;
  return (
    <div className="howto grimoirestrip" aria-label={`${RECIPES[id].name}: ${h.caption}`}>
      <div className="strip">
        <span className="hside">
          {/* a seal ingredient (Revivification, Rebis): its first and last lines */}
          {f.seal &&
            [f.seal, ...(f.seal2 ? [f.seal2] : [])].map((sl, i) => (
              <span key={`s${i}`} className="hseal">
                <span className="hlbl">{f.seal2 ? (i === 0 ? 'Retort I: assume' : 'Retort II: assume') : 'assume'}</span>
                <FormulaArt f={sl.assume} maxW={110} maxH={f.seal2 ? 40 : 50} labelled={false} />
                <span className="hlbl">reach</span>
                <FormulaArt f={sl.reach} maxW={110} maxH={f.seal2 ? 40 : 50} labelled={false} />
              </span>
            ))}
          {f.have.map((g, i) => (
            <span key={i} className="hitem">
              {i > 0 && <span className="plus">+</span>}
              <FormulaArt f={g} maxW={f.have.length > 1 ? 120 : 160} maxH={60} labelled={false} />
            </span>
          ))}
        </span>
        <span className="arrow" aria-hidden="true">
          →
        </span>
        <span className="hside">
          <FormulaArt f={f.make} maxW={130} maxH={64} labelled={false} />
        </span>
      </div>
      <p className="cap">
        {h.caption} {h.bindings ? <CoachText text={h.bindings} /> : null}
      </p>
    </div>
  );
}

/** the Sealed Door (the designer's oak door with a ¬¬ wax seal) */
export function SealedDoorArt({ size }: { size: number }) {
  return <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: sealedDoorSvg(size) }} />;
}

// ---------------------------------------------------------------- the Grimoire page
/** the challenge runs a Grimoire shortcut makes possible (lines with the shortcut; par stays as it is) */
export const RUNS: Partial<Record<RecipeId, { level: string; lines: number; replay?: boolean }[]>> = {
  descension: [{ level: '5.7', lines: 4 }],
  precipitation: [
    { level: '5.8', lines: 3, replay: true },
    // Opus 7, where Precipitation earns its keep (curriculum challenges)
    { level: '7.6', lines: 8 },
    { level: '7.7', lines: 11 },
    { level: '7.9', lines: 9 },
    { level: '7.12', lines: 16 },
  ],
  // Opus 8: the dry way's shortcuts (curriculum §6, checked in stars.py)
  ...(RUNS_8 as Partial<Record<RecipeId, { level: string; lines: number; replay?: boolean }[]>>),
};

/**
 * The Grimoire (the Library's challenge and record book). `focus`: a shortcut whose page is brought into view (the
 * Notebook's Grimoire Recipes link there). Each challenge run is a link that opens its level (store goToLevel).
 */
export function GrimoirePage({ onClose, focus }: { onClose: () => void; focus?: RecipeId }) {
  const progress = useStore((s) => s.progress);
  const goToLevel = useStore((s) => s.goToLevel);
  useEffect(() => {
    if (focus) document.getElementById(`grimoire-${focus}`)?.scrollIntoView?.({ block: 'start' });
  }, [focus]);
  const setOff = useStore((s) => s.setGrimoireOff);
  const ref = useModalFocus(onClose);
  const doors = SEALED_DOORS.filter((d) => progress.levels[d.after] || progress.seen?.[`door:${d.id}`]);
  const on = !progress.grimoireOff;
  // Opus 8: a door's entry flashes gold once (w8fresh), the first time the page is opened after the door opened
  const markSeenKey = useStore((s) => s.markSeenKey);
  const [fresh] = useState(() => new Set(doors.filter((d) => progress.levels[d.opensIn] && !progress.seen?.[freshKey(d.id)]).map((d) => d.id)));
  useEffect(() => {
    for (const id of fresh) markSeenKey(freshKey(id));
  }, [fresh, markSeenKey]);
  return (
    <div className="scrim" onClick={onClose}>
      <div className="w5page grimoirepage" role="dialog" aria-modal="true" aria-labelledby="grimoire-title" ref={ref} onClick={(e) => e.stopPropagation()}>
        <header>
          <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: grimoireEmblemSvg(48) }} />
          <h2 id="grimoire-title">The Grimoire</h2>
          <button type="button" className="w5toggle" role="switch" aria-checked={on} onClick={() => setOff(on)} title="Grimoire cards in your recipe box (turn off to play without shortcuts)">
            <span className={`sw ${on ? 'on' : 'off'}`} aria-hidden="true" />
            Shortcuts in play
          </button>
          <button type="button" className="btn small" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>
        <div className="w5spread">
          {GRIMOIRE.map((g) => {
            const r = RECIPES[g.id];
            const earned = !!progress.levels[g.earnedIn];
            if (!earned)
              return (
                <div key={g.id} className="w5entry w5locked grimoireentry locked">
                  <h3>
                    <ToolIcon k={r.tool} size={28} color="#6e5640" /> ? ? ?
                  </h3>
                  <span className="w5earn">A page not yet written. Earned in {g.earnedIn}.</span>
                </div>
              );
            return (
              <div key={g.id} id={`grimoire-${g.id}`} className={`w5entry grimoireentry earned ${focus === g.id ? 'focused' : ''}`}>
                <h3>
                  <ToolIcon k={r.tool} size={28} color="#2a1f17" /> {r.name} <span className="tag">{RULE_NAME[g.id]}</span>
                </h3>
                <span className="w5rule">{g.rule}</span>
                <span className="w5earn">
                  {g.law}. Earned in {g.earnedIn} {levelById(g.earnedIn)?.title}.
                </span>
                <div className="w5runs">
                  {(RUNS[g.id] ?? []).filter((run) => reached(run.level, progress)).map((run) => {
                    const L = levelById(run.level)!;
                    // the stamp goes only under the shortcut(s) the under-par run used (store underParBy)
                    const via = underParVia(progress, g.id, run.level, L.par, listedRuns(run.level));
                    const best = via ?? undefined;
                    const done = via !== null;
                    return (
                      <button
                        key={run.level}
                        type="button"
                        className="w5run w5runlink"
                        aria-label={`Play ${L.id} ${L.title}${done ? `: under par, ${best} steps` : `: ${run.lines} steps with ${r.name}, par ${L.par}`}`}
                        onClick={() => {
                          onClose();
                          goToLevel(run.level);
                        }}
                      >
                        <span className="grow">
                          {L.id} {L.title}
                          {run.replay ? ' (replay)' : ''}
                        </span>
                        <span className="w5lines">
                          {done ? best : run.lines} steps · par {L.par}
                        </span>
                        {done ? (
                          <span className="art" role="img" aria-label="under par" dangerouslySetInnerHTML={{ __html: underParStampSvg(52, { lines: best, par: L.par }) }} />
                        ) : (
                          <span className="muted small">try it</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
        <div className="w5spread">
          <div className="w5entry">
            <h3>Sealed Doors</h3>
            {doors.length === 0 && <span className="w5earn">None found yet.</span>}
          </div>
          {doors.map((d) => {
            const n = (SEALED_DOORS.indexOf(d) + 1) as 1 | 2;
            // Opus 8: a door opens when the level that opens it is won (Door I in 8.1, Door II in 8.4)
            const opened = !!progress.levels[d.opensIn];
            return (
              <div key={d.id} className={`w5entry grimoireentry door ${opened ? 'w8open' : ''} ${opened && fresh.has(d.id) ? 'w8fresh' : ''}`}>
                <h3>
                  {opened ? <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: doorBadge(n, true, 34) }} /> : <SealedDoorArt size={34} />} The Sealed Door
                  {SEALED_DOORS.length > 1 ? ` ${['I', 'II', 'III'][SEALED_DOORS.indexOf(d)]}` : ''}
                  {opened && <span className="w8openchip">open</span>}
                </h3>
                <span className="w5rule">{d.law}</span>
                {opened ? (
                  <>
                    <span className="w5earn w8was">Beyond your art for now: it opens in Opus {d.opensIn.split('.')[0]}.</span>
                    <span className="w5earn">{DOOR_OPEN_COPY[n].entryOpen}</span>
                  </>
                ) : (
                  <>
                    <span className="w5earn">{d.says}</span>
                    <span className="w5earn">Beyond your art for now: it opens in Opus {d.opensIn.split('.')[0]}.</span>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** the Grimoire card treatment (the designer's fluid frame): clasps in the corners and a tab on top */
export function GrimoireFrame() {
  return (
    <>
      <span className="w5tab" aria-hidden="true" dangerouslySetInnerHTML={{ __html: grimoireTabSvg(36) }} />
      {(['tl', 'tr', 'bl', 'br'] as const).map((c) => (
        <span key={c} className={`w5clasp ${c}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: grimoireClaspSvg(22) }} />
      ))}
      <span className="ribbon w5ribbon">Grimoire shortcut</span>
    </>
  );
}

/** the under-par stamp (win bar, level list) */
export function UnderParStamp({ size, lines, par }: { size: number; lines?: number; par?: number }) {
  return <span className="art underparstamp" role="img" aria-label="under par" dangerouslySetInnerHTML={{ __html: underParStampSvg(size, { ...(lines !== undefined ? { lines } : {}), ...(par !== undefined ? { par } : {}) }) }} />;
}

/** the `seen` key of an opened door's entry once its gold pulse has played on the Grimoire page */
export const freshKey = (doorId: string) => `grimoire:open:${doorId}`;

/** every shortcut that lists a level among its challenge runs, with that run's lines */
export function listedRuns(level: string): { id: RecipeId; lines: number }[] {
  return (Object.entries(RUNS) as [RecipeId, { level: string; lines: number }[]][]).flatMap(([id, rs]) => rs.filter((r) => r.level === level).map((r) => ({ id, lines: r.lines })));
}

export const RULE_NAME: Partial<Record<RecipeId, string>> = { descension: 'MT', precipitation: 'DS', philosophersStone: 'IP', rebis: 'LEM', inversion: 'DeM' };

/** a challenge run is listed once its level is won or is the next to play (no spoilers of later Opera) */
export function reached(id: string, p: Progress): boolean {
  if (p.levels[id]) return true;
  const i = LEVELS.findIndex((l) => l.id === id);
  return i <= 0 || !!p.levels[LEVELS[i - 1]!.id];
}

/** whether the Grimoire page has anything to show yet (an Opus 5 level won) */
export function grimoireVisible(p: Progress): boolean {
  return GRIMOIRE.some((g) => p.levels[g.earnedIn]) || SEALED_DOORS.some((d) => p.levels[d.after]);
}
