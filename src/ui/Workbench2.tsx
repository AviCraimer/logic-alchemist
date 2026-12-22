/**
 * Workbench v2 (the designer's WORKBENCH-V2.md, revision 4): the Workbench and the Recipe box.
 *  - Phone: a dock at the bottom: the open tab's tray, then the two tabs (Workbench · Recipe box). A card in hand takes
 *    the box's place; the tabs stay live.
 *  - Desktop: one column beside the proof: the Workbench, the Recipe box (HAVE → MAKE in view), the card in hand under it.
 * Also here: the box's cards (their folded corner turns them in place), the two-way switch (the turnstile inside two
 * circling arrows), the dry chip, the close strips on an apparatus (each with the step it makes), the dry/wet coin on the
 * "still to prove" line, and a back's first discovery.
 */
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { type Formula, HIDDEN_CAP, eqFor } from '../core/formula';
import { hiddensOf } from '../core/pouches';
import { cursor } from '../core/game';
import { RULE_LABEL } from '../core/proof';
import { RECIPES, type Dir, type RecipeId, TWO_WAY, autoSealBind, fire, frontOf, shownCard } from '../core/recipes';
import { readFormula } from '../core/world';
import { WB2, TAB_ICON, TURNSTILE_SVG, arrowSvg, coinFaceSvg, frostSvg, starSvg } from '../art/wb2';
import { dryMarkSvg, wetIconSvg } from '../art/w8Ways';
import { type Session, backOf, boxCards, current, dirOf, dryNow, recipeOfCard, useStore } from '../state/store';
import { type LevelDef, levelById } from '../levels';
import { FormulaArt, PatternArt, ToolIcon, useDeciphered } from './Art';
import { prefersReducedMotion } from './fireSequence';

const Html = ({ html, cls }: { html: string; cls?: string }) => <span className={cls ?? 'art'} aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />;

/** the card turn's clock (the coin's flip too) and its reduced-motion crossfade */
export const TURN_MS = 460;
export const FADE_MS = 220;
/** a long press (the coin, a close strip): its tooltip, never its action */
export const LONG_PRESS_MS = 450;

// ---------------------------------------------------------------- two ways: names (for screen readers) and the card's line
/** the words for each way of a two-way card (aria only: the switch itself has no words) */
export const WAY_NAMES: Partial<Record<RecipeId, Record<Dir, string>>> = {
  rectification: { fwd: 'lift', back: 'cover' },
  inversion: { fwd: 'open', back: 'close' },
  bondCrossL: { fwd: 'forth', back: 'back' },
};
/** the card's instruction line, which changes with the way */
export const WAY_HINT: Partial<Record<RecipeId, Record<Dir, string>>> = {
  rectification: { fwd: 'Tap a step under two jars.', back: 'Tap any step to put two jars over it.' },
  inversion: { fwd: 'Tap a jarred flask or a jarred dumbbell.', back: 'Tap a dumbbell of jars or a flask of jars.' },
  bondCrossL: { fwd: 'Tap the bond, then the step in its left flask.', back: 'Tap the bond, then the step in its right flask.' },
};

/** a long press shows a tooltip; the click that ends it is swallowed */
export function useLongPress(): { tip: boolean; held: () => boolean; handlers: Record<string, (e: React.PointerEvent | React.MouseEvent) => void> } {
  const [tip, setTip] = useState(false);
  const t = useRef<number | null>(null);
  const hide = useRef<number | null>(null);
  const was = useRef(false);
  useEffect(
    () => () => {
      if (t.current) window.clearTimeout(t.current);
      if (hide.current) window.clearTimeout(hide.current);
    },
    [],
  );
  const end = () => {
    if (t.current) window.clearTimeout(t.current);
    t.current = null;
    if (was.current) hide.current = window.setTimeout(() => setTip(false), 1600);
  };
  return {
    tip,
    held: () => {
      const h = was.current;
      was.current = false;
      return h;
    },
    handlers: {
      onPointerDown: () => {
        was.current = false;
        t.current = window.setTimeout(() => {
          was.current = true;
          setTip(true);
        }, LONG_PRESS_MS);
      },
      onPointerUp: end,
      onPointerCancel: end,
      onPointerLeave: end,
      onContextMenu: (e) => e.preventDefault(),
    },
  };
}

// ---------------------------------------------------------------- small marks
export function DryChip() {
  return (
    <span className="drychip" title="A step of the dry way">
      <Html html={dryMarkSvg(15, { kind: 'step' })} />
      <span>dry</span>
    </span>
  );
}

/**
 * The two-way switch (Cibation, Rectification, Inversion): the turnstile inside two circling arrows. A tap turns the
 * whole sign half a circle (360 ms), resting on ⊣. No words on screen; aria gives the way. `held`: the coin is wet
 * side up and the other way is dry (Rectification): the knob wears the wet drops and refuses to turn.
 */
export function TurnstileSwitch({ card, dir, held, disabled, onToggle }: { card: RecipeId; dir: Dir; held?: boolean; disabled?: boolean; onToggle: () => void }) {
  const names = WAY_NAMES[card] ?? { fwd: 'forth', back: 'back' };
  const other = dir === 'fwd' ? 'back' : 'fwd';
  return (
    <button
      type="button"
      className={`tsw${held ? ' held' : ''}`}
      role="switch"
      aria-checked={dir === 'back'}
      data-dir={dir === 'back' ? 1 : 0}
      data-coach="card:switch"
      disabled={disabled}
      aria-label={`Which way ${RECIPES[card].name} runs: ${names[dir]}. ${held ? `The coin is wet side up: ${names[other]} is not on the wet way` : `Press for ${names[other]}`}`}
      onClick={onToggle}
    >
      <span className="tsw-sign" dangerouslySetInnerHTML={{ __html: TURNSTILE_SVG }} />
      {held && (
        <span className="tsw-lock" aria-hidden="true">
          <Html html={wetIconSvg(11, WB2.wetInk)} />
        </span>
      )}
    </button>
  );
}

/** the folded corner: the only control that turns a card (48 px hit area on a full card, 26 px on a box card) */
export function FoldedCorner({ card, onBack, size, onTurn }: { card: RecipeId; onBack: boolean; size: 'full' | 'mini'; onTurn: () => void }) {
  const back = useStore((s) => (s.session ? backOf(card, s.session) : null));
  const other = onBack ? RECIPES[card].name : back ? RECIPES[back].name : '';
  return (
    <button
      type="button"
      className={size === 'full' ? 'rc-turn' : 'mc-turn'}
      data-coach={size === 'full' ? 'card:turn' : undefined}
      aria-label={`Turn the card over: ${other}`}
      onClick={(e) => {
        e.stopPropagation();
        onTurn();
      }}
    >
      <span className="flap">{!onBack && <Html html={starSvg(size === 'full' ? 9 : 7)} cls="" />}</span>
    </button>
  );
}

// ---------------------------------------------------------------- the Recipe box
/** what a box card shows: its face, on its way */
function boxFace(card: RecipeId, p: ReturnType<typeof useStore.getState>['progress'], s: Session) {
  const id = recipeOfCard(card, p, s);
  const face = shownCard(id);
  const back = backOf(card, s);
  const onBack = !!back && face === back;
  const twoWay = !!TWO_WAY[face];
  const dry = dryNow(id);
  const off = s.way === 'wet' && dry && !twoWay;
  return { id, face, back, onBack, twoWay, dry, off, capped: card === 'fixation' && pouchesFull(s), r: RECIPES[id] };
}
/** Opus 11: ten different pouches stand in the proof: Fixation finds no new one (a step that already gave a pouch still may) */
export const pouchesFull = (s: Session): boolean => new Set(current(s).lines.flatMap((l) => hiddensOf(l.formula))).size >= HIDDEN_CAP;

/**
 * A card in the Recipe box. Phone: name, icon and code (rows of four). Desktop (`wide`): the same card with HAVE → MAKE
 * in view. The folded corner turns it where it stands; a tap picks it up.
 */
export function BoxCard({ card, wide, pointed, spot, tag, onPick }: { card: RecipeId; wide: boolean; pointed?: boolean; spot?: string; tag?: ReactNode; onPick: (card: RecipeId, on: boolean) => void }) {
  const s = useStore((x) => x.session)!;
  const p = useStore((x) => x.progress);
  const turnCard = useStore((x) => x.turnCard);
  const f = boxFace(card, p, s);
  const on = !!s.card && (shownCard(s.card) === f.face || shownCard(s.card) === card);
  const unused = !p.cardsUsed.includes(card);
  // the card turns where it stands (a 460 ms turn; reduced motion: a crossfade)
  const [flipping, setFlipping] = useState(0);
  useEffect(() => {
    if (!flipping) return;
    const t = window.setTimeout(() => setFlipping(0), (prefersReducedMotion() ? FADE_MS : TURN_MS) + 40);
    return () => window.clearTimeout(t);
  }, [flipping]);
  const label = `${f.r.name}, ${RULE_LABEL[f.r.rule]}${f.onBack ? ', secret recipe' : ''}${f.dry && !f.twoWay ? ', a step of the dry way' : ''}${f.off ? ', not on the wet way' : ''}${f.capped ? ', all ten pouches are in use' : ''}${unused ? ', new' : ''}`;
  const dryMark = f.dry && (!f.twoWay || f.face === 'rectification') ? <span className="mc-dry">{f.off ? <Html html={wetIconSvg(12, '#8FB0FF')} cls="" /> : <Html html={dryMarkSvg(13, { kind: 'step' })} cls="" />}</span> : null;
  return (
    <span className={`mc${wide ? ' md' : ''}${f.onBack ? ' back' : ''}${f.back ? ' turnable' : ''}${on ? ' sel' : ''}${f.off || f.capped ? ' off' : ''}${flipping ? ' flipping' : ''}`} data-id={card}>
      <button
        type="button"
        data-coach={`rail:${card}`}
        className={`mc-s card-${card}${f.onBack ? ` card-${f.face}` : ''} ${on ? 'on' : ''} ${pointed ? 'pointed' : ''}${spot ?? ''}`}
        aria-pressed={on}
        aria-label={label}
        disabled={s.won}
        onClick={() => onPick(card, on)}
      >
        {wide ? (
          <>
            <span className="md-hd">
              <span className="mc-ic">
                <ToolIcon k={f.r.tool} size={18} color={f.onBack ? WB2.goldHi : WB2.ink} />
              </span>
              <span className="mc-n">{f.r.name}</span>
              {dryMark}
              <span className="mc-t">{RULE_LABEL[f.r.rule]}</span>
            </span>
            <span className="md-st">
              <span className="md-h">
                {f.r.have.length ? (
                  f.r.have.map((h, i) => (
                    <span key={i} className="md-i">
                      {i > 0 && <span className="plus">+</span>}
                      {h.kind === 'line' ? <PatternArt p={h.pattern} env={{}} maxW={f.r.have.length > 1 ? 34 : 56} maxH={32} /> : null}
                    </span>
                  ))
                ) : (
                  <span className="nothing">nothing</span>
                )}
              </span>
              <span className="md-a" dangerouslySetInnerHTML={{ __html: arrowSvg(14) }} />
              <span className="md-m">
                {f.r.make.map((m, i) => (
                  <span key={i} className="md-i">
                    {i > 0 && <span className="orw">or</span>}
                    <PatternArt p={m} env={{}} maxW={f.r.make.length > 1 ? 20 : 52} maxH={32} />
                  </span>
                ))}
              </span>
            </span>
          </>
        ) : (
          <>
            <span className="mc-n">{f.r.name}</span>
            <span className="mc-ic">
              <ToolIcon k={f.r.tool} size={20} color={f.onBack ? WB2.goldHi : WB2.ink} />
            </span>
            <span className="mc-t">{RULE_LABEL[f.r.rule]}</span>
            {dryMark}
          </>
        )}
        {tag}
      </button>
      {f.back && (
        <FoldedCorner
          card={card}
          onBack={f.onBack}
          size="mini"
          onTurn={() => {
            turnCard(card);
            setFlipping(Date.now());
          }}
        />
      )}
    </span>
  );
}

export function RecipeBox({ L, wide, pointerCard, spotFor, onPick }: { L: LevelDef; wide: boolean; pointerCard: RecipeId | null; spotFor: (card: RecipeId) => { cls: string; tag: ReactNode }; onPick: (card: RecipeId, on: boolean) => void }) {
  const s = useStore((x) => x.session)!;
  const cards = boxCards(L, s);
  if (!cards.length) return <p className="wb-empty">Recipe cards will appear here. For now, test the stone on your Workbench.</p>;
  return (
    <div className={`wb-box${wide ? ' wide' : ''}`}>
      {cards.map((c) => {
        const sp = spotFor(c);
        return <BoxCard key={c} card={c} wide={wide} pointed={pointerCard === c || (!!pointerCard && frontOf(pointerCard) === c)} spot={sp.cls} tag={sp.tag} onPick={onPick} />;
      })}
    </div>
  );
}

// ---------------------------------------------------------------- the Workbench
/** tests left, in one place: the Workbench tab on a phone, the Workbench header on desktop */
export function TestsChip({ n, long }: { n: number; long: boolean }) {
  return (
    <span className="wb-tests" aria-label={`${n} ${n === 1 ? 'test' : 'tests'} left`}>
      {long ? 'tests left: ' : 'tests: '}
      <b>{n}</b>
    </span>
  );
}

function Tab({ k, on, name, extra, onClick }: { k: 'bench' | 'box'; on: boolean; name: string; extra?: ReactNode; onClick: () => void }) {
  return (
    <button type="button" role="tab" aria-selected={on} className={`wb-tab${on ? ' on' : ''}`} data-tab={k} data-coach={`tab:${k}`} onClick={onClick}>
      <span className="wb-ti" dangerouslySetInnerHTML={{ __html: TAB_ICON[k] }} />
      <span className="wb-tn">{name}</span>
      {extra}
    </button>
  );
}

/**
 * The phone's dock: the open tab's tray, then the two tabs. Both trays stay in the document (the closed one hidden), so
 * a card can be held while the Workbench is open. `hand`: the card in hand (it takes the box's place).
 */
export function Dock({ tab, setTab, bench, box, hand, tests, dockRef }: { tab: 'bench' | 'box'; setTab: (t: 'bench' | 'box') => void; bench: ReactNode; box: ReactNode; hand: ReactNode; tests: number | null; dockRef?: React.Ref<HTMLElement> }) {
  const inHand = tab === 'box' && !!hand;
  return (
    <nav className={`wb-dock ${tab}${inHand ? ' inhand' : ''}`} aria-label="Workbench and recipe box" ref={dockRef}>
      <div className="wb-tray" role="tabpanel">
        <span className="wb-grab" aria-hidden="true" />
        <div className="wb-pane" data-coach="bench" hidden={tab !== 'bench'}>
          {bench}
        </div>
        <div className="wb-pane" hidden={tab !== 'box' || !!hand}>
          {box}
        </div>
        {hand && (
          <div className="wb-hand" hidden={tab !== 'box'}>
            {hand}
          </div>
        )}
      </div>
      <div className="wb-tabs" role="tablist" aria-label="Workbench and recipe box">
        <Tab k="bench" on={tab === 'bench'} name="Workbench" extra={tests !== null ? <TestsChip n={tests} long={false} /> : null} onClick={() => setTab('bench')} />
        <Tab k="box" on={tab === 'box'} name="Recipe box" onClick={() => setTab('box')} />
      </div>
    </nav>
  );
}

/** desktop: one column beside the proof: the Workbench, the Recipe box, and the card in hand under it */
/**
 * A mouse press belongs to the button it began on. When a card has just fired the column is still moving (the card in hand is put
 * down and the box grows), so the button can slide away between press and release, and the browser would drop the click. The
 * button captures the pointer; a press dragged off lets it go again, so it still cancels.
 */
const DRAG = 12;
function holdPress(e: React.PointerEvent) {
  if (e.pointerType !== 'mouse' || e.button !== 0) return;
  const b = (e.target as Element).closest<HTMLElement>('button:not(:disabled)');
  if (!b?.setPointerCapture) return;
  const { pointerId, clientX, clientY } = e;
  b.setPointerCapture(pointerId);
  const move = (m: PointerEvent) => {
    if (Math.hypot(m.clientX - clientX, m.clientY - clientY) > DRAG && b.hasPointerCapture(pointerId)) b.releasePointerCapture(pointerId);
  };
  const end = () => {
    window.removeEventListener('pointermove', move, true);
    window.removeEventListener('pointerup', end, true);
    window.removeEventListener('pointercancel', end, true);
  };
  window.addEventListener('pointermove', move, true);
  window.addEventListener('pointerup', end, true);
  window.addEventListener('pointercancel', end, true);
}

export function ToolColumn({ bench, box, hand, tests, extra }: { bench: ReactNode; box: ReactNode; hand: ReactNode; tests: number | null; extra?: ReactNode }) {
  return (
    <aside className="wb-col" aria-label="Workbench and recipe box" onPointerDownCapture={holdPress}>
      <section className="wb-sec" data-coach="bench">
        <h2>
          <span className="wb-ti" dangerouslySetInnerHTML={{ __html: TAB_ICON.bench }} />
          <span>Workbench</span>
          {tests !== null && <TestsChip n={tests} long />}
        </h2>
        {bench}
      </section>
      <section className="wb-sec boxsec">
        <h2>
          <span className="wb-ti" dangerouslySetInnerHTML={{ __html: TAB_ICON.box }} />
          <span>Recipe box</span>
        </h2>
        {box}
      </section>
      {hand && (
        <section className="wb-sec handsec" aria-label="The card in hand">
          <div className="wb-hand">{hand}</div>
        </section>
      )}
      {extra}
    </aside>
  );
}

// ---------------------------------------------------------------- breaking a seal: the close strips
export type CloserKind = RecipeId | 'retorts';
/**
 * The step a closer would write for the innermost open seal (the proof's own art), or null. `kept` (Opus 11): it may not, because a
 * pouch would leave the seal it was found in, and why.
 */
export function closerMakes(s: Session, id: RecipeId): { make: Formula | null; kept?: { pouch: string; reason: string } } {
  const st = current(s);
  const cur = cursor(st);
  const b = autoSealBind(st.lines, cur, id, eqFor(st.orderFree));
  if (!b?.ok) return { make: null };
  const r = fire(st.lines, cur, b.binding, { makeIndex: 0, free: {} }, { orderFree: st.orderFree, ...(st.stones ? { stones: st.stones } : {}) });
  if (r.ok) return { make: r.line.formula };
  return r.kept ? { make: r.kept.formula, kept: { pouch: r.kept.pouch, reason: r.reason } } : { make: null };
}

/**
 * One choice on an apparatus's close bar: a strip of card stock with the rule on the left and, on the right, a small
 * picture of the step it will make. A long press (hover, keyboard focus) shows the step in words. `off`: a dry rule with
 * the coin wet side up. `isNew`: its first appearance (it glints in, once).
 */
export function CloseStrip({ kind, make, off, kept, isNew, onClose, label, spot = '' }: { kind: CloserKind; make: Formula | null; off?: boolean; /** Opus 11: why this way is refused (a pouch may not leave its seal): the strip is greyed, the bar's note says it */ kept?: string; isNew?: boolean; onClose: () => void; label?: string; spot?: string }) {
  const deciphered = useDeciphered();
  const lp = useLongPress();
  const r = kind === 'retorts' ? null : RECIPES[kind];
  const name = r ? r.name : 'Close both retorts';
  const tag = r ? RULE_LABEL[r.rule] : '∨E';
  const tool = r ? r.tool : 'cases';
  const secret = kind === 'philosophersStone';
  const words = make ? readFormula(make, deciphered) : '';
  const say = words.charAt(0).toUpperCase() + words.slice(1);
  const [glint] = useState(!!isNew);
  return (
    <span className={`cl${secret ? ' secret' : ''}${off ? ' off' : ''}${kept ? ' q11kept' : ''}${isNew ? ' isnew' : ''}${glint ? ' glint' : ''}${lp.tip ? ' tip' : ''}${spot}`} data-k={kind}>
      <button
        type="button"
        className={`cl-b closer`}
        data-closer={kind}
        data-coach={kind === 'retorts' ? undefined : `rail:${kind}`}
        aria-disabled={off || !!kept || undefined}
        aria-label={`${label ?? name}, ${tag}${secret ? ', a step of the dry way' : ''}${off ? ', not on the wet way' : ''}${kept ? `. Not now: ${kept}` : make ? `. Makes: ${say}` : ''}`}
        {...lp.handlers}
        onClick={() => {
          if (lp.held() || kept) return;
          onClose();
        }}
      >
        <span className="cl-ic">
          <ToolIcon k={tool} size={20} color={secret && !off ? WB2.goldHi : WB2.ink} />
        </span>
        <span className="cl-n">{name}</span>
        {secret && <span className="cl-dry">{off ? <Html html={wetIconSvg(13, WB2.wetInk)} cls="" /> : <Html html={dryMarkSvg(14, { kind: 'step' })} cls="" />}</span>}
        <span className="cl-t">{tag}</span>
        <span className="cl-a" dangerouslySetInnerHTML={{ __html: arrowSvg(14) }} />
        {make && (
          <span className="cl-m">
            <FormulaArt f={make} maxW={84} maxH={34} labelled={false} card />
          </span>
        )}
      </button>
      {make && (
        <span className="cl-tip" role="tooltip">
          {say}
        </span>
      )}
      {isNew && <span className="mc-new">NEW</span>}
    </span>
  );
}

export function CloseBar({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <div className="clbar closebar">
      <span className="clbar-l">Break the seal with</span>
      <div className="clbar-r">{children}</div>
      {note && (
        <p className="clbar-n" aria-live="polite">
          {note}
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- the coin
/**
 * The dry/wet coin (Opus 8 on): a 28 px bead on the "still to prove" line near its right end. A tap flips it (460 ms);
 * a long press (hover, focus) names the way. Frozen on a wet-only level: an ice-blue glaze; a tap makes it shiver.
 */
export function Coin() {
  const s = useStore((x) => x.session)!;
  const flip = useStore((x) => x.flipCoin);
  const L = levelById(s.levelId)!;
  const frozen = L.way === 'wet';
  const wet = s.way === 'wet';
  const lp = useLongPress();
  const [toss, setToss] = useState(0);
  const [shake, setShake] = useState(0);
  const nudgeAt = s.coinNudge?.at ?? 0;
  useEffect(() => {
    if (!nudgeAt) return;
    setShake(nudgeAt);
    const t = window.setTimeout(() => setShake(0), 520);
    return () => window.clearTimeout(t);
  }, [nudgeAt]);
  useEffect(() => {
    if (!toss) return;
    const t = window.setTimeout(() => setToss(0), TURN_MS + 40);
    return () => window.clearTimeout(t);
  }, [toss]);
  const say = frozen ? 'The wet way only: the coin is frozen' : wet ? 'The wet way. Flip the coin to allow the dry way' : 'The dry way. Flip the coin to work the wet way';
  return (
    <span className={`wy ${wet ? 'wet' : 'dry'}${frozen ? ' frozen' : ''}${lp.tip ? ' tip' : ''}${toss ? ' tossing' : ''}${shake ? ' refuse' : ''}`} style={{ ['--z' as string]: '28px' }} data-coach="coin">
      <button
        type="button"
        className="wy-b"
        role="switch"
        aria-checked={wet}
        aria-label={say}
        aria-disabled={frozen || undefined}
        disabled={s.won}
        {...lp.handlers}
        onClick={() => {
          if (lp.held()) return;
          const before = useStore.getState().session?.way;
          flip();
          if (useStore.getState().session?.way !== before) setToss(Date.now());
        }}
      >
        <span className="wy-c">
          <span className="wy-f d" dangerouslySetInnerHTML={{ __html: coinFaceSvg('dry', 28) }} />
          <span className="wy-f w" dangerouslySetInnerHTML={{ __html: coinFaceSvg('wet', 28) }} />
        </span>
        {frozen && <span className="wy-ice" dangerouslySetInnerHTML={{ __html: frostSvg(28) }} />}
      </button>
      <span className="wy-tip" role="tooltip">
        {frozen ? 'The wet way only' : wet ? 'The wet way' : 'The dry way'}
      </span>
    </span>
  );
}

/** under the line: why the coin refused (the dry steps, ringed on the proof), or that it is frozen */
export function CoinNote() {
  const n = useStore((x) => x.session?.coinNudge ?? null);
  if (!n) return null;
  return (
    <div className={`wy-note${n.frozen ? ' ice' : ''}`} role="status">
      {!n.frozen && <Html html={dryMarkSvg(18, { kind: 'step' })} />}
      <span>{n.text}</span>
    </div>
  );
}

// ---------------------------------------------------------------- a back's first discovery
/**
 * The one-time discovery of a card's back: the card rises, turns to its blank back, the recipe inks in, and one line
 * names it. "Keep it" puts it back in the box, front up, with a folded corner now.
 */
export function DiscoveryMoment({ id, onDone }: { id: RecipeId; onDone: () => void }) {
  const front = frontOf(id)!;
  const [phase, setPhase] = useState<'rise' | 'turned' | 'inked' | 'said'>('rise');
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const rm = prefersReducedMotion();
    const T = rm ? FADE_MS : TURN_MS;
    const a = window.setTimeout(() => setPhase('turned'), rm ? 200 : 650);
    const b = window.setTimeout(() => setPhase('inked'), (rm ? 200 : 650) + T + 150);
    const c = window.setTimeout(() => setPhase('said'), (rm ? 200 : 650) + T + 700);
    return () => [a, b, c].forEach((x) => window.clearTimeout(x));
  }, []);
  useEffect(() => {
    if (phase === 'said') btn.current?.focus();
  }, [phase]);
  const f = RECIPES[front];
  const b = RECIPES[id];
  return (
    <div className="scrim wb-disc-scrim">
      <div className={`wb-disc ${phase === 'said' ? 'said' : ''}`} role="dialog" aria-modal="true" aria-labelledby="wb-disc-line">
        <div className={`rc wb-disc-card${phase !== 'rise' ? ' flipped turning' : ''}${phase === 'turned' ? ' unwritten' : ''}`} style={{ ['--w' as string]: '330px' }}>
          <div className="rc-in">
            <section className="rc-face rc-front" aria-hidden={phase !== 'rise'}>
              <CardFaceBody id={front} />
            </section>
            <section className="rc-face rc-back" aria-hidden={phase === 'rise'}>
              <CardFaceBody id={id} back />
            </section>
            <span className="rc-sheen" />
          </div>
        </div>
        <p className="line" id="wb-disc-line">
          A secret recipe is written on the back of <b>{f.name}</b>: <b>{b.name}</b>.
        </p>
        <button type="button" ref={btn} className="btn primary wb-keep" onClick={onDone}>
          Keep it
        </button>
      </div>
    </div>
  );
}

/** a card face for show (no binding): name, code, HAVE → MAKE, its line */
export function CardFaceBody({ id, back }: { id: RecipeId; back?: boolean }) {
  const r = RECIPES[id];
  return (
    <>
      <header>
        <span className="ic">
          <ToolIcon k={r.tool} size={26} color={back ? WB2.goldHi : WB2.ink} />
        </span>
        <span className="nm">{r.name}</span>
        {dryNow(id) && <DryChip />}
        <span className="tg">{RULE_LABEL[r.rule]}</span>
      </header>
      {back && (
        <div className="rc-kick">
          <Html html={starSvg(11)} cls="" />
          <span>Secret recipe</span>
        </div>
      )}
      <div className={`rc-body${r.have.length > 1 ? ' two' : ''}`}>
        <div className="pn have">
          <span className="lbl">HAVE</span>
          {r.have.length ? (
            r.have.map((h, i) => (
              <span key={i} className="sl">
                {i > 0 && <span className="plus">+</span>}
                {h.kind === 'line' ? <PatternArt p={h.pattern} env={{}} maxW={r.have.length > 1 ? 56 : 96} maxH={60} /> : null}
              </span>
            ))
          ) : (
            <span className="nothing">nothing</span>
          )}
        </div>
        <span className="arr" dangerouslySetInnerHTML={{ __html: arrowSvg(22) }} />
        <div className="pn make">
          <span className="lbl">MAKE</span>
          {r.make.map((m, i) => (
            <span key={i} className="sl out">
              {i > 0 && <span className="orw">or</span>}
              <PatternArt p={m} env={{}} maxW={r.make.length > 1 ? 40 : 84} maxH={60} />
            </span>
          ))}
        </div>
      </div>
      <p className="say">{r.explain.split('. ')[0]!.replace(/\.$/, '')}.</p>
    </>
  );
}

/** a two-way card's way, as the card in hand shows it */
export function useCardWay(id: RecipeId): { card: RecipeId | null; dir: Dir } {
  const p = useStore((x) => x.progress);
  const face = shownCard(id);
  if (!TWO_WAY[face]) return { card: null, dir: 'fwd' };
  const dir: Dir = TWO_WAY[face]!.back.includes(id) ? 'back' : 'fwd';
  void dirOf(face, p);
  return { card: face, dir };
}
