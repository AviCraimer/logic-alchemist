import { useMemo } from 'react';
import { eqFor, key } from '../core/formula';
import { cursor } from '../core/game';
import { RULE_LABEL } from '../core/proof';
import { type Ingredient, META_NAME, type Meta, RECIPES, type RecipeId, autoSealBind, closesSeal, innermostOpenSeal, envOf, freeMetas, isComplete, metasOf, separationChoices } from '../core/recipes';
import { readFormula } from '../core/world';
import { THEME, blob, f1 } from '../art/svg';
import { CARD, layout } from '../art/vessels';
import { type Fired, current, useStore } from '../state/store';
import { FormulaArt, PatternArt, ShapeIcon, ToolIcon, patternNode, useDeciphered } from './Art';

const SHAPE_CH: Record<Meta, string> = { tri: '△', sq: '□', pent: '⬠', rho: '◊' };

/**
 * `done`: the card has just fired and is being put down (see fireSequence.ts). It shows the
 * binding it fired with and, in its MAKE slot, the line it wrote, and takes no input.
 */
export function RecipeCard({ id, compact = false, onClose, done, closing = false }: { id: RecipeId; compact?: boolean; onClose?: () => void; done?: Fired; closing?: boolean }) {
  const r = RECIPES[id];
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
  const isNew = !done && !cardsUsed.includes(id);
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
      if (noSeal) return 'The sealed flask: no seal is open. Open one with the Hermetic Seal on your bench first.';
      const s = innermostOpenSeal(st.lines, cur);
      const at = s ? `the seal ${s.start + 1}–${s.end + 1}` : 'the seal you are working in';
      return `The sealed flask: ${at}. Press to close it with ${r.name}.`;
    }
    const t = active?.bound[i];
    if (t) return `Ingredient ${i + 1}, bound to ${t.kind === 'line' ? `row ${t.index + 1}` : `the seal ${t.start + 1}–${t.end + 1}`}. Press to release.`;
    const shapes = [...metasOf(ing.kind === 'line' ? ing.pattern : ing.assume)].map((m) => META_NAME[m]).join(' and ');
    return `Ingredient ${i + 1}${ing.kind === 'seal' ? ': a sealed flask' : `: ${shapes}`}. Press, then click the row you think fits.`;
  };

  return (
    <article
      className={`card ${compact ? 'compact' : ''} ${isNew ? 'new' : ''} ${done ? 'done' : ''} ${closing ? 'closing' : ''}`}
      aria-label={`Recipe card: ${r.name}, ${RULE_LABEL[r.rule]}`}
      {...(done ? { 'aria-hidden': true, inert: true } : {})}
    >
      {isNew && <span className="ribbon">NEW</span>}
      <header>
        <ToolIcon k={r.tool} size={24} color={THEME.INKC} />
        <span className="name">{r.name}</span>
        <span className="tag">{RULE_LABEL[r.rule]}</span>
        {onClose && (
          <button type="button" className="cardclose" onClick={onClose} aria-label={`Close the ${r.name} card`}>
            ×
          </button>
        )}
      </header>
      <div className="have">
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
                aria-label={ingredientLabel(ing, i)}
                onClick={() => (sealCard ? tapSealCard(id) : pick(i))}
                disabled={session.card !== id || session.won || (id === 'twinRetorts' && i > 0)}
              >
                {ing.kind === 'line' ? (
                  <PatternArt p={ing.pattern} env={env} maxW={compact ? 150 : 190} maxH={110} />
                ) : (
                  <SealedFlask ing={ing} env={env} />
                )}
                {active?.bound[i] && (
                  <span className="chip">
                    {active.bound[i]!.kind === 'line'
                      ? `row ${(active.bound[i] as { index: number }).index + 1}`
                      : `${(active.bound[i] as { start: number }).start + 1}–${(active.bound[i] as { end: number }).end + 1}`}
                  </span>
                )}
              </button>
            </span>
          ))}
        </div>
      </div>
      <div className="bar" aria-hidden="true">
        <span />
        <svg width="16" height="12" viewBox="0 0 16 12">
          <path d="M1 1L8 10L15 1" fill="none" stroke={THEME.INKC} strokeWidth="2" />
        </svg>
      </div>
      <div className="make">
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
      {!compact && <p className="explain">{r.explain}</p>}
      {made && <p className="cardhint madehint">Written on your sheet as line {done!.row + 1}.</p>}
      {!compact && r.note && <p className="redink">{r.note}</p>}
      {sealCard && session.card === id && !session.won && (
        <p className="cardhint" aria-live="polite">
          {noSeal ? 'No seal is open. Open one with the Hermetic Seal on your bench.' : 'Tap the flask to close the seal you are working in.'}
        </p>
      )}
      {id === 'twinRetorts' && session.card === id && !session.won && (
        <p className="cardhint" aria-live="polite">
          Click the dumbbell (∨) row: each of its bulbs starts a retort. Work in both; when their gold seals match, close both.
        </p>
      )}
      {!sealCard && id !== 'twinRetorts' && session.card === id && !complete && session.picked !== null && (
        <p className="cardhint" aria-live="polite">
          Now click the row you think fits <ShapeIcon m={firstMeta(r.have[session.picked]!)} size={14} ink={THEME.INKC} />
          {r.have[session.picked]!.kind === 'seal' ? ' (any row inside the seal)' : ''}.
        </p>
      )}
      {session.card === id && complete && r.make.length > 1 && session.makeIndex === null && id !== 'dissolution' && (
        <p className="cardhint" aria-live="polite">
          {naryParts ? 'Every ingredient is bound. Click the fact you want to take out.' : `Every ingredient is bound. Click the ${r.make.map((p) => (p.kind === 'meta' ? SHAPE_CH[p.m] : '')).join(' or ')} you want to keep.`}
        </p>
      )}
      {session.card === id && complete && id === 'dissolution' && session.makeIndex === null && (
        <p className="cardhint" aria-live="polite">
          Every ingredient is bound. Tap the dumbbell with your free choice on the side you want.
        </p>
      )}
    </article>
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
    const wax = blob(w / 2, 10, neck * 1.5, 8, 41, 9, 0.12);
    const dots = [0, 1].map((i) => `<circle cx="${f1(w / 2)}" cy="${f1(42 + A.h + 8 + i * 7)}" r="2" fill="${THEME.INKM}"/>`).join('');
    const svg =
      `<path d="${body}" fill="#FFFFFF" fill-opacity=".25" stroke="${THEME.INK_GLASS}" stroke-width="2"/><path d="${wax}" fill="${THEME.WAX}" stroke="${THEME.WAXD}" stroke-width="1.2"/>` +
      A.draw((w - A.w) / 2, 36) +
      dots +
      B.draw((w - B.w) / 2, h - 12 - B.h);
    const labels = `<text x="${f1(w + 4)}" y="${f1(36 + A.h / 2 + 4)}" font-family="Kalam, cursive" font-size="12" fill="${THEME.INKM}">assume</text><text x="${f1(w + 4)}" y="${f1(h - 12 - B.h / 2 + 4)}" font-family="Kalam, cursive" font-size="12" fill="${THEME.INKM}">reach</text>`;
    const W = w + 52;
    const k = Math.min(1, 170 / W, 170 / h);
    return `<svg width="${Math.ceil(W * k)}" height="${Math.ceil(h * k)}" viewBox="0 0 ${Math.ceil(W)} ${Math.ceil(h)}" role="img" aria-label="A sealed flask: assume, then reach" style="display:block;overflow:visible">${svg}${labels}</svg>`;
  }, [JSON.stringify(ing), Object.entries(env).map(([m, f]) => `${m}=${f ? key(f as never) : ''}`).join(';'), [...deciphered].join(',')]);
  return <span className="art" dangerouslySetInnerHTML={{ __html: markup }} />;
}
