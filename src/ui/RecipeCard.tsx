import { useEffect, useMemo, useRef, useState } from 'react';
import { type CoachView, HOWTO, howtoFormulas } from '../levels/tutorial';
import { CoachDock, CoachText } from './Coach';
import { useStepNo } from './sheetView';
import { HIDDEN_CAP, eqFor, key } from '../core/formula';
import { cursor } from '../core/game';
import { RULE_LABEL } from '../core/proof';
import { SECRETS, type Ingredient, META_NAME, type Meta, type Mismatch, type Pattern, RECIPES, type RecipeId, autoSealBind, cibationDir, closesSeal, frontOf, innermostOpenSeal, envOf, freeMetas, instantiate, isComplete, metasOf, separationChoices, shapeFor, shownCard } from '../core/recipes';
import { readFormula } from '../core/world';
import { THEME, blob, f1 } from '../art/svg';
import { CARD, layout } from '../art/vessels';
import { type Fired, backOf, current, dryNow, useStore } from '../state/store';
import { FormulaArt, PatternArt, ShapeIcon, ToolIcon, patternNode, useDeciphered } from './Art';
import { FIX_CARD, VOL_CARD } from '../art/q11Copy';
import { hiddenPouchSvg } from '../art/qHidden';
import { DryChip, FoldedCorner, pouchesFull, TURN_MS, FADE_MS, TurnstileSwitch, WAY_HINT, useCardWay } from './Workbench2';
import { prefersReducedMotion } from './fireSequence';
import { arrowSvg } from '../art/wb2';
import { wetIconSvg } from '../art/w8Ways';
import { rectificationHow } from './opus8Art';

const SHAPE_CH: Record<Meta, string> = { tri: '△', sq: '□', pent: '⬠', rho: '◊' };

/**
 * `done`: the card has just fired and is being put down (see fireSequence.ts). It shows the
 * binding it fired with and, in its MAKE slot, the line it wrote, and takes no input.
 */
/** why a line won't seat, in words: shown in the card's hint strip and said to screen readers */
export function mismatchText(why: Mismatch, ing?: Ingredient): string {
  // Opus 11: Fixation needs a red jar, Volatilisation a step about some stone
  const need = ing?.kind === 'line' ? ing.pattern.kind : null;
  if (why.kind === 'wrongGlass' && need === 'exjar') return FIX_CARD.notRed;
  if (why.kind === 'wrongGlass' && need === 'about') return VOL_CARD.noStone;
  switch (why.kind) {
    case 'outOfReach':
      return 'That step is inside a broken seal.';
    case 'notASeal':
      return 'This blank needs a seal: tap a step inside an indented flask.';
    case 'sealTooShort':
      return 'You can’t break a seal at its own first step. Use Pelican to repeat it.';
    case 'clash':
      return `Won’t seat: ${SHAPE_CH[why.meta]} already holds a different fact.`;
    default: {
      const p: Pattern | undefined = ing?.kind === 'line' ? ing.pattern : undefined;
      const what = p?.kind === 'and' ? 'a conjunction' : p?.kind === 'imp' ? 'an alembic' : p?.kind === 'iff' ? 'a twin alembic' : p?.kind === 'or' ? 'a dumbbell' : p?.kind === 'not' ? 'a calcined step' : 'the right shape';
      return `Won’t seat: that step isn’t ${what}.`;
    }
  }
}

/**
 * `coach`: on phones, the Archivist's note docked in the card in place of its hint strip (src/ui/Coach.tsx).
 */
export function RecipeCard({ id, compact = false, onClose, done, closing = false, coach = null }: { id: RecipeId; compact?: boolean; onClose?: () => void; done?: Fired; closing?: boolean; coach?: CoachView | null }) {
  const sn = useStepNo();
  const r = RECIPES[id];
  const [flipped, setFlipped] = useState(false);
  const tipSeen = useStore((s) => s.tipSeen);
  // Cibation forth and back are one card: one How it works
  const howto = !done ? HOWTO[shownCard(id)] : undefined;
  const dir = cibationDir(id);
  const way = useCardWay(id);
  const setCardDir = useStore((s) => s.setCardDir);
  const turnCard = useStore((s) => s.turnCard);
  // the card's front (a back is turned by its front's corner), and whether it has a back to turn to
  const front = frontOf(shownCard(id)) ?? shownCard(id);
  const hasBack = useStore((s) => !!s.session && !!backOf(front, s.session));
  const onBack = front !== shownCard(id);
  // the turn: 460 ms around the vertical axis when the face changes (reduced motion: a 220 ms crossfade)
  const [turning, setTurning] = useState(0);
  const lastFace = useRef(shownCard(id));
  useEffect(() => {
    if (lastFace.current === shownCard(id)) return;
    lastFace.current = shownCard(id);
    setTurning(Date.now());
    const t = window.setTimeout(() => setTurning(0), (prefersReducedMotion() ? FADE_MS : TURN_MS) + 40);
    return () => window.clearTimeout(t);
  }, [shownCard(id)]);
  const openRebisPicker = useStore((s) => s.openRebisPicker);
  const session = useStore((s) => s.session);
  const pick = useStore((s) => s.pickIngredient);
  const chooseMake = useStore((s) => s.chooseMake);
  const tapSealCard = useStore((s) => s.tapSealCard);
  const cardsUsed = useStore((s) => s.progress.cardsUsed);
  const deciphered = useDeciphered();
  if (!session) return null;
  const st = current(session);
  // seal-closing cards (Alembic, Calcination…): HAVE is the innermost open seal, filled in automatically
  const sealCard = closesSeal(id);
  const cur = cursor(st);
  const auto = sealCard && !done ? autoSealBind(st.lines, cur, id, eqFor(st.orderFree)) : null;
  const noSeal = sealCard && !done && cur.scope.length === 0;
  const active = done ? done.binding : sealCard ? (auto?.ok ? auto.binding : null) : session.card === id ? session.binding : null;
  const made = done ? st.lines[done.row] : undefined;
  const envRes = active ? envOf(st.lines, active, eqFor(st.orderFree)) : null;
  const env = envRes && envRes.ok ? envRes.env : {};
  const complete = active ? isComplete(active) : false;
  const fb = session.feedback?.kind === 'mismatch' && session.card === id && !done ? session.feedback : null;
  const isNew = !done && !cardsUsed.includes(shownCard(id));
  // the wet way: a face that is dry by itself (Rebis) is greyed in hand
  const wetOff = session.way === 'wet' && dryNow(id) && !way.card;
  // the dry badge, once, beside the code: only when the way selected is dry (Inversion: once fitted to a jarred flask)
  const dryBadge = dryNow(id) && (id !== 'inversion' || (session.card === id && !!session.binding?.bound[0]));
  // Opus 11: ten pouches in the proof: Fixation is greyed, with the reason
  const capped = !done && id === 'fixation' && pouchesFull(session);
  const otherDir = way.dir === 'fwd' ? 'back' : 'fwd';
  const held = !!way.card && session.way === 'wet' && dryNow(shapeFor(way.card, otherDir));
  // order-free levels: Separation on a flask of three or more offers each of its facts
  const parts = !done && active && complete && session.card === id ? separationChoices(st.lines, active, st.orderFree) : null;
  const naryParts = parts && parts.length > 2 ? parts : null;
  const freeAll = new Set<Meta>();
  r.make.forEach((_, i) => freeMetas(r, i).forEach((m) => freeAll.add(m)));

  const slotState = (i: number) => {
    if (fb && fb.ingredient === i) {
      if (fb.why.kind === 'clash') return 'clash';
      if (fb.why.kind === 'outOfReach') return 'sealed';
      return 'bad';
    }
    if (noSeal) return 'nojar';
    if (active?.bound[i]) return 'bound';
    const ing = r.have[i]!;
    const metas = ing.kind === 'line' ? metasOf(ing.pattern) : metasOf(ing.reach, metasOf(ing.assume));
    // the shapes are already known from other bindings, but the row still has to be picked
    const inferred = active !== null && metas.size > 0 && [...metas].every((m) => env[m] !== undefined);
    if (session.card === id && session.picked === i) return inferred ? 'active inferred' : 'active';
    return inferred ? 'inferred' : 'idle';
  };

  const ingredientLabel = (ing: Ingredient, i: number) => {
    if (sealCard) {
      if (noSeal) return id === 'distillation' ? 'The Alkahest seal: you’re not working inside one. Create one with the Alkahest on your bench first.' : 'The sealed flask: you’re not working inside one. Create one with the Hermetic Seal on your bench first.';
      const s = innermostOpenSeal(st.lines, cur);
      const at = s ? `the seal ${sn(s.start)}–${sn(s.end)}` : 'the seal you are working in';
      return `The sealed flask: ${at}. Press to break it with the ${r.name} card.`;
    }
    const t = active?.bound[i];
    if (t) return `Ingredient ${i + 1}, bound to ${t.kind === 'line' ? `step ${sn(t.index)}` : `the seal ${sn(t.start)}–${sn(t.end)}`}. Press to release.`;
    const shapes = [...metasOf(ing.kind === 'line' ? ing.pattern : ing.assume)].map((m) => META_NAME[m]).join(' and ');
    return `Ingredient ${i + 1}${ing.kind === 'seal' ? ': a sealed flask' : `: ${shapes}`}. Press, then tap the step you think fits.`;
  };

  return (
    <article
      className={`card rcard ${onBack ? 'rcback' : ''} ${hasBack && !done ? 'turnable' : ''} ${turning ? 'rcturning' : ''} ${wetOff ? 'wetoff' : ''} ${capped ? 'q11capped' : ''} ${compact ? 'compact' : ''} ${isNew ? 'new' : ''} ${done ? 'done' : ''} ${closing ? 'closing' : ''}`}
      aria-label={`Recipe card: ${r.name}, ${RULE_LABEL[r.rule]}${onBack ? ', secret recipe' : ''}`}
      data-coach={done ? undefined : 'card'}
      {...(done ? { 'aria-hidden': true, inert: true } : {})}
    >
      <header>
        <span className="ic">
          <ToolIcon k={r.tool} size={26} color={onBack ? '#F2C46D' : THEME.INKC} />
        </span>
        <span className="name">{r.name}</span>
        {way.card && <TurnstileSwitch card={way.card} dir={way.dir} held={held} disabled={!!done || session.card !== id || session.won} onToggle={() => setCardDir(way.card!, otherDir)} />}
        {dryBadge && <DryChip />}
        <span className="tag">{RULE_LABEL[r.rule]}</span>
        {onClose && (
          <button type="button" className="cardclose rc-x" data-coach="card:close" onClick={onClose} aria-label={`Close the ${r.name} card`}>
            ×
          </button>
        )}
      </header>
      {flipped && howto ? (
        <HowToSide id={shownCard(id)} onBack={() => setFlipped(false)} />
      ) : (
      <>
      {onBack && (
        <div className="rc-kick">
          {/* as in p-mid-hand: ✦ SECRET RECIPE · its law */}
          <span aria-hidden="true">✦</span>
          <span>Secret recipe{SECRETS.find((x) => x.id === id) ? ` · ${SECRETS.find((x) => x.id === id)!.law}` : ''}</span>
        </div>
      )}
      {wetOff && (
        <div className="wetbar">
          <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: wetIconSvg(14, '#1B2F96') }} />
          <span>Not on the wet way</span>
        </div>
      )}
      {capped && (
        <div className="wetbar q11capbar">
          <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: hiddenPouchSvg(HIDDEN_CAP, 20, { ground: 'card' }) }} />
          <span>{FIX_CARD.capBar}</span>
        </div>
      )}
      <div className={`rc-body${r.have.length > 1 ? ' two' : ''}`}>
      <div className="have pn">
        <span className="lbl">HAVE</span>
        <div className="items">
          {r.have.map((ing, i) => (
            <span key={i} className="item">
              {i > 0 && <span className="plus">+</span>}
              <button
                type="button"
                className={`slot ${slotState(i)}`}
                aria-pressed={session.card === id && session.picked === i}
                data-slot={i}
                data-coach={`card:slot:${i}`}
                aria-label={ingredientLabel(ing, i)}
                onClick={() => (sealCard ? tapSealCard(id) : pick(i))}
                disabled={session.card !== id || session.won || (id === 'twinRetorts' && i > 0) || id === 'rebis'}
              >
                {ing.kind === 'line' ? (
                  <PatternArt p={ing.pattern} env={env} maxW={compact ? 150 : 190} maxH={110} />
                ) : (
                  <SealedFlask ing={ing} env={env} />
                )}
                {active?.bound[i] && (
                  <span className="chip">
                    {active.bound[i]!.kind === 'line'
                      ? `step ${sn((active.bound[i] as { index: number }).index)}`
                      : `${sn((active.bound[i] as { start: number }).start)}–${sn((active.bound[i] as { end: number }).end)}`}
                  </span>
                )}
              </button>
            </span>
          ))}
        </div>
      </div>
      <span className="arr" aria-hidden="true" dangerouslySetInnerHTML={{ __html: arrowSvg(22) }} />
      <div className="make pn" data-coach="card:make">
        <span className="lbl">MAKE</span>
        <div className="items">
          {made ? (
            <span className="item">
              <span className="slot made" data-made={done!.row}>
                <FormulaArt f={made.formula} labelled={false} maxW={compact ? 220 : 260} maxH={110} />
                <span className="sparks" aria-hidden="true">
                  <i>✦</i>
                  <i>✦</i>
                  <i>✧</i>
                  <i>✦</i>
                </span>
              </span>
            </span>
          ) : naryParts ? (
            naryParts.map((f, i) => (
              <span key={i} className="item">
                {i > 0 && <span className="orword">or</span>}
                {session.makeIndex === null ? (
                  <button type="button" className="slot choose-me" onClick={() => chooseMake(i)} aria-label={`Take out ${readFormula(f, deciphered)}`}>
                    <FormulaArt f={f} labelled={false} maxW={110} maxH={80} />
                  </button>
                ) : (
                  <span className="slot preview">
                    <FormulaArt f={f} labelled={false} maxW={110} maxH={80} />
                  </span>
                )}
              </span>
            ))
          ) : id === 'rebis' && session.card === id && !done ? (
            // Rebis (Workbench v2): choose the thing; the step A ∨ ¬A is written at once
            <span className="item">
              <button type="button" className="slot choose-me" onClick={openRebisPicker} disabled={session.won} aria-label="Choose the thing: the step is the thing or its bell jar">
                <PatternArt p={r.make[0]!} env={env} maxW={150} maxH={100} />
              </button>
            </span>
          ) : id === 'dissolution' ? (
            complete && session.card === id && session.makeIndex === null ? (
              // both arrangements, drawn as they will be written: tap the one you want
              r.make.map((p, i) => (
                <span key={i} className="item">
                  {i > 0 && <span className="orword">or</span>}
                  <button
                    type="button"
                    className="slot choose-me"
                    onClick={() => chooseMake(i)}
                    aria-label={`Your choice goes in the ${i === 1 ? 'left' : 'right'} bulb`}
                  >
                    <PatternArt p={p} env={env} maxW={150} maxH={100} choose={['sq']} />
                  </button>
                </span>
              ))
            ) : (
              <PatternArt p={r.make[session.card === id ? (session.makeIndex ?? 0) : 0]!} env={{ ...env, ...session.free }} maxW={200} maxH={110} choose={['sq']} />
            )
          ) : (
            r.make.map((p, i) => {
              const choosing = complete && r.make.length > 1 && session.makeIndex === null && session.card === id;
              return (
                <span key={i} className="item">
                  {i > 0 && <span className="orword">or</span>}
                  {choosing ? (
                    <button type="button" className="slot choose-me" onClick={() => chooseMake(i)} aria-label={`Keep ${p.kind === 'meta' && env[p.m] ? readFormula(env[p.m]!, deciphered) : 'this side'}`}>
                      <PatternArt p={p} env={env} maxW={150} maxH={100} />
                    </button>
                  ) : (
                    <span className={`slot ${complete ? 'preview' : 'idle'}`}>
                      <PatternArt p={p} env={env} maxW={150} maxH={100} choose={[...freeAll]} />
                    </span>
                  )}
                </span>
              );
            })
          )}
          {!made && r.make.length > 1 && id === 'separation' && <span className="redink">you choose which</span>}
        </div>
      </div>
      </div>
      <div className="rc-sayrow">
      {made && <p className="cardhint madehint">Written in your proof as step {sn(done!.row)}.</p>}
      {sealCard && session.card === id && !session.won && !coach && (
        <p className="cardhint" aria-live="polite">
          {id === 'distillation'
            ? noSeal
              ? 'You’re not working inside a seal. Create one with the Alkahest on your bench.'
              : 'Tap the Alkahest seal to break the one you are working in.'
            : noSeal
              ? 'You’re not working inside a seal. Create one with the Hermetic Seal on your bench.'
              : 'Tap the flask to break the seal you are working in.'}
        </p>
      )}
      {id === 'rebis' && session.card === id && !session.won && !coach && !wetOff && (
        <p className="cardhint" aria-live="polite">
          Tap MAKE and choose the thing: the step written is the thing or its bell jar. Take it into the Twin Retorts to work each case.
        </p>
      )}
      {id === 'twinRetorts' && session.card === id && !session.won && !coach && (
        <p className="cardhint" aria-live="polite">
          Tap the dumbbell&nbsp;(∨) step: each of its bulbs starts a retort. Work in both; when their gold seals match, close both.
        </p>
      )}
      {!sealCard && id !== 'twinRetorts' && id !== 'rebis' && session.card === id && !complete && fb && !coach && (
        <p className="cardhint mismatch" aria-live="polite">
          {mismatchText(fb.why, r.have[fb.ingredient])}
        </p>
      )}
      {!sealCard && id !== 'twinRetorts' && id !== 'rebis' && session.card === id && !complete && session.picked !== null && !fb && !coach && (
        <p className="cardhint" aria-live="polite">
          {way.card && WAY_HINT[way.card] && !active?.bound.some(Boolean) ? (
            // a two-way card: its line changes with the way
            <>{WAY_HINT[way.card]![way.dir]}</>
          ) : id === 'volatilisation' ? (
            <>{VOL_CARD.hint}</>
          ) : id === 'fixation' ? (
            <>{capped ? FIX_CARD.capNote : FIX_CARD.hint}</>
          ) : dir && session.picked === 1 ? (
            <>
              {dir === 'forth' ? 'Forth' : 'Back'}: now tap the step that fits <ShapeIcon m={dir === 'forth' ? 'tri' : 'sq'} size={14} ink={THEME.INKC} />,{' '}
              the {dir === 'forth' ? 'left' : 'right'}-hand side.
            </>
          ) : dir ? (
            <>Now tap the bond: a twin alembic (↔) step. Then the side you feed it.</>
          ) : (
            <>
              Now tap the step you think fits <ShapeIcon m={firstMeta(r.have[session.picked]!)} size={14} ink={THEME.INKC} />
              {r.have[session.picked]!.kind === 'seal' ? ' (any step inside the seal)' : ''}.
            </>
          )}
        </p>
      )}
      {session.card === id && complete && r.make.length > 1 && session.makeIndex === null && id !== 'dissolution' && !coach && (
        <p className="cardhint" aria-live="polite">
          {naryParts ? 'Every blank is filled. Tap the fact you want to take out.' : `Every blank is filled. Tap the ${r.make.map((p) => (p.kind === 'meta' ? SHAPE_CH[p.m] : '')).join(' or ')} you want to keep.`}
        </p>
      )}
      {session.card === id && complete && id === 'dissolution' && session.makeIndex === null && !coach && (
        <p className="cardhint" aria-live="polite">
          Every blank is filled. Tap the dumbbell with your free choice on the side you want.
        </p>
      )}
      {/* How it works: a small link at the end of the instruction line (no big button over the card) */}
      {howto && (
        <button
          type="button"
          className="howto-link rc-howto"
          data-coach="card:howto"
          onClick={() => {
            tipSeen('howto');
            setFlipped(true);
          }}
        >
          How it works
        </button>
      )}
      </div>
      </>
      )}
      {coach && <CoachDock view={coach} />}
      {hasBack && !done && <FoldedCorner card={front} onBack={onBack} size="full" onTurn={() => turnCard(front)} />}
    </article>
  );
}

/** the back of the card: a worked example with real facts from an earlier level (never the current answer) */
export function HowToSide({ id, onBack }: { id: RecipeId; onBack: () => void }) {
  const h = HOWTO[id]!;
  const f = useMemo(() => howtoFormulas(h), [id]);
  return (
    <div className="howto" role="group" aria-label={`How ${RECIPES[id].name} works`}>
      {/* Rectification (Opus 8): the designer's picture, the two jars lifted off together (its lift loops gently) */}
      {id === 'rectification' && <span className="art w8how" aria-hidden="true" dangerouslySetInnerHTML={{ __html: rectificationHow(160) }} />}
      <p className="cap">
        <b>How it works.</b> {h.caption}
      </p>
      <div className="strip">
        <span className="hside">
          {f.seal ? (
            [f.seal, ...(f.seal2 ? [f.seal2] : [])].map((sl, i) => (
              <span key={i} className="hseal">
                <span className="hlbl">{f.seal2 ? (id === 'rebis' ? (i === 0 ? 'Retort I: assume' : 'Retort II: assume') : i === 0 ? 'forth: assume' : 'back: assume') : id === 'distillation' ? 'the white stone' : 'assume'}</span>
                <FormulaArt f={sl.assume} maxW={110} maxH={f.seal2 ? 40 : 50} labelled={false} card />
                <span className="hlbl">reach</span>
                <FormulaArt f={sl.reach} maxW={110} maxH={f.seal2 ? 40 : 50} labelled={false} card />
              </span>
            ))
          ) : (
            f.have.map((g, i) => (
              <span key={i} className="hitem">
                {i > 0 && <span className="plus">+</span>}
                <FormulaArt f={g} maxW={f.have.length > 1 ? 90 : 140} maxH={60} labelled={false} card />
              </span>
            ))
          )}
        </span>
        <span className="arrow" aria-hidden="true">
          →
        </span>
        <span className="hside">
          <FormulaArt f={f.make} maxW={130} maxH={64} labelled={false} card />
        </span>
      </div>
      <p className="cap">
        <i>From {/^[\d.B]+$/.test(h.from) ? `level ${h.from}` : h.from}:</i> {h.bindings ? <CoachText text={h.bindings} /> : null}
      </p>
      <div className="hfoot">
        {h.note && <span className="note">{h.note}</span>}
        <button type="button" className="howto-link back" onClick={onBack}>
          Back to the card
        </button>
      </div>
    </div>
  );
}

function firstMeta(ing: Ingredient): Meta {
  const s = metasOf(ing.kind === 'line' ? ing.pattern : ing.assume);
  return [...s][0] ?? 'tri';
}

/** a hermetically sealed flask: assume (top) … reach (bottom), after recipes.py sealed() */
function SealedFlask({ ing, env }: { ing: Extract<Ingredient, { kind: 'seal' }>; env: Record<string, unknown> }) {
  const deciphered = useDeciphered();
  const markup = useMemo(() => {
    const style = { ...CARD, unit: 26, deciphered };
    const A = layout(patternNode(ing.assume, env as never), style);
    const B = layout(patternNode(ing.reach, env as never), style);
    const inner = Math.max(A.w, B.w, 40);
    const w = inner + 26;
    const h = A.h + B.h + 74;
    const neck = w * 0.22;
    const body = `M${f1(w / 2 - neck)} ${f1(14)}V${f1(24)}Q${f1(4)} ${f1(30)} ${f1(4)} ${f1(46)}V${f1(h - 14)}Q${f1(4)} ${f1(h - 3)} ${f1(18)} ${f1(h - 3)}H${f1(w - 18)}Q${f1(w - 4)} ${f1(h - 3)} ${f1(w - 4)} ${f1(h - 14)}V${f1(46)}Q${f1(w - 4)} ${f1(30)} ${f1(w / 2 + neck)} ${f1(24)}V${f1(14)}Z`;
    // Opus 9: an Alkahest seal is clear glass with a prismatic sheen and no wax; its first line is the white stone
    const alk = ing.assume.kind === 'white';
    const wax = blob(w / 2, 10, neck * 1.5, 8, 41, 9, 0.12);
    const dots = [0, 1].map((i) => `<circle cx="${f1(w / 2)}" cy="${f1(42 + A.h + 8 + i * 7)}" r="2" fill="${THEME.INKM}"/>`).join('');
    const svg =
      (alk
        ? `<path d="${body}" fill="#EAF6FA" fill-opacity=".55" stroke="#5F7A96" stroke-width="2"/><path d="M${f1(w / 2 - neck)} 18H${f1(w / 2 + neck)}" stroke="#A9CBF2" stroke-width="3" stroke-linecap="round"/><path d="M${f1(w / 2 - neck * 0.6)} 18H${f1(w / 2 + neck * 0.2)}" stroke="#F4B9CB" stroke-width="3" stroke-linecap="round"/>`
        : `<path d="${body}" fill="#FFFFFF" fill-opacity=".25" stroke="${THEME.INK_GLASS}" stroke-width="2"/><path d="${wax}" fill="${THEME.WAX}" stroke="${THEME.WAXD}" stroke-width="1.2"/>`) +
      A.draw((w - A.w) / 2, 36) +
      dots +
      B.draw((w - B.w) / 2, h - 12 - B.h);
    const labels = `<text x="${f1(w + 4)}" y="${f1(36 + A.h / 2 + 4)}" font-family="Kalam, cursive" font-size="12" fill="${THEME.INKM}">${alk ? 'white stone' : 'assume'}</text><text x="${f1(w + 4)}" y="${f1(h - 12 - B.h / 2 + 4)}" font-family="Kalam, cursive" font-size="12" fill="${THEME.INKM}">reach</text>`;
    const W = w + (alk ? 74 : 52);
    const k = Math.min(1, 170 / W, 170 / h);
    return `<svg width="${Math.ceil(W * k)}" height="${Math.ceil(h * k)}" viewBox="0 0 ${Math.ceil(W)} ${Math.ceil(h)}" role="img" aria-label="${alk ? 'An Alkahest seal: the white stone, then reach' : 'A sealed flask: assume, then reach'}" style="display:block;overflow:visible">${svg}${labels}</svg>`;
  }, [JSON.stringify(ing), Object.entries(env).map(([m, f]) => `${m}=${f ? key(f as never) : ''}`).join(';'), [...deciphered].join(',')]);
  // bound: the overlay reads the seal it stands for
  const a = instantiate(ing.assume, env as never);
  const b = instantiate(ing.reach, env as never);
  const reading = a && b ? `A seal: assume ${readFormula(a, deciphered)}, reach ${readFormula(b, deciphered)}` : undefined;
  return <span className="art" data-reading={reading} dangerouslySetInnerHTML={{ __html: markup }} />;
}
