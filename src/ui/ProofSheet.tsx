import { type ReactNode, useEffect, useRef, useState } from 'react';
import { type Line, RULE_LABEL, justificationText, structure, subproofEnd } from '../core/proof';
import { RECIPES, type RecipeId } from '../core/recipes';
import { nextModelLine, openSeals } from '../core/game';
import { readFormula } from '../core/world';
import { levelById } from '../levels';
import { current, useStore } from '../state/store';
import { FormulaArt, Lock, ToolIcon, useDeciphered } from './Art';

/** the recipe name shown beside each rule's justification (e.g. "→I · Alembic"); the first card for a rule names it */
const RULE_NAME: Partial<Record<string, string>> = Object.fromEntries(
  (Object.keys(RECIPES) as RecipeId[]).reverse().map((id) => [RECIPES[id].rule, RECIPES[id].name]),
);

export function sourceName(l: Line): string {
  switch (l.source.kind) {
    case 'premise':
      return 'given';
    case 'book':
      return 'old book';
    case 'test':
      return 'experiment';
    case 'recall':
      return 'known fact';
    case 'assume':
      return 'Hermetic Seal';
    case 'rule':
      return RULE_NAME[l.source.rule] ?? RULE_LABEL[l.source.rule];
  }
}

/**
 * `arriving`: the row a recipe card has just written, while it plays its arrival glow
 * (`still`: reduced motion, a static highlight instead). Rows are never marked before a click.
 */
export function ProofSheet({ arriving = null, still = false }: { rowMaxW?: number; arriving?: number | null; still?: boolean }) {
  const session = useStore((s) => s.session)!;
  const L = levelById(session.levelId)!;
  const st = current(session);
  const lines = st.lines;
  const structureInfo = structure(lines);
  const open = new Set(openSeals(st));
  const innermost = st.depth > 0 ? structureInfo.openAtEnd[st.depth - 1] : undefined;

  const renderRange = (from: number, to: number, depth: number): ReactNode[] => {
    const out: ReactNode[] = [];
    let i = from;
    while (i <= to) {
      const l = lines[i]!;
      if (l.source.kind === 'assume' && l.depth === depth + 1) {
        const end = subproofEnd(structureInfo, i);
        out.push(
          <SealBox key={`s${i}`} start={i} end={end} depth={depth + 1} open={open.has(i)} innermost={innermost === i} locked={i < st.locked}>
            {renderRange(i, end, depth + 1)}
          </SealBox>,
        );
        i = end + 1;
      } else {
        out.push(<Row key={i} index={i} line={l} closed={!isAccessible(i)} arrival={arriving === i ? (still ? 'still' : 'glow') : null} />);
        i++;
      }
    }
    return out;
  };
  const isAccessible = (i: number) => (structureInfo.enclosing[i] ?? []).every((s) => open.has(s));

  // tier-3 hint: the model's next line, drawn in outline
  const ghost = session.hintTier >= 3 ? nextModelLine(st, L.solution) : null;

  return (
    <div className="sheet" role="list" aria-label="Proof sheet">
      {renderRange(0, lines.length - 1, 0)}
      {lines.length === 0 && <p className="empty">The sheet is empty. Start with a move from the bench or a recipe card.</p>}
      {ghost?.kind === 'next' && <GhostRow line={ghost.line} n={lines.length + 1} />}
      {ghost?.kind === 'diverged' && !session.won && (
        <p className="ghostnote">Your sheet has left the model route at line {ghost.at + 1}. Undo back to line {ghost.at} to see the next model line.</p>
      )}
      <GoalRow />
    </div>
  );
}

function Row({ index, line, closed, arrival }: { index: number; line: Line; closed: boolean; arrival: 'glow' | 'still' | null }) {
  const session = useStore((s) => s.session)!;
  const clickRow = useStore((s) => s.clickRow);
  const deciphered = useDeciphered();
  const lines = current(session).lines;
  const fb = session.feedback?.kind === 'mismatch' && session.feedback.row === index ? session.feedback : null;
  const boundAs = session.binding?.bound.findIndex((t) => t && ((t.kind === 'line' && t.index === index) || (t.kind === 'seal' && t.start <= index && index <= t.end)));
  const picking = session.picked !== null && !!session.card && !session.won;
  const st = current(session);
  const isNewest = index === (st.lastAdded ?? lines.length - 1);
  const reading = readFormula(line.formula, deciphered);
  const just = justificationText(lines, index);
  const cls = [
    'row',
    isNewest ? 'newest' : '',
    closed ? 'closed' : '',
    picking ? 'pickable' : '',
    fb ? (fb.why.kind === 'outOfReach' ? 'sealedbounce' : 'fog') : '',
    boundAs !== undefined && boundAs >= 0 ? 'bound' : '',
    arrival ? `arrived ${arrival}` : '',
  ].join(' ');
  const act = () => clickRow(index);
  return (
    <div
      role="listitem"
      data-line={index}
      className={cls}
      key={fb ? fb.at : undefined}
    >
      <button
        type="button"
        className="rowbtn"
        onClick={act}
        disabled={!picking}
        aria-label={`Line ${index + 1}: ${reading}. ${just}, ${sourceName(line)}.${picking ? ' Press to bind the picked ingredient to this row.' : ''}`}
      >
        <span className="num">{index + 1}</span>
        <span className="formula">
          <FormulaArt f={line.formula} labelled={false} />
        </span>
        <span className="say">{reading}</span>
        <span className="just">
          <span className="rule">{just}</span>
          <span className="rname">{sourceName(line)}</span>
        </span>
      </button>
      {closed && fb && (
        <span className="waxlock" aria-hidden="true">
          <Lock size={14} color="#F6E7C8" />
        </span>
      )}
    </div>
  );
}

function SealBox({ start, end, depth, open, innermost, locked, children }: { start: number; end: number; depth: number; open: boolean; innermost: boolean; locked: boolean; children: ReactNode }) {
  const session = useStore((s) => s.session)!;
  const closeWith = useStore((s) => s.closeSealWith);
  const deciphered = useDeciphered();
  const L = levelById(session.levelId)!;
  const st = current(session);
  const hyp = st.lines[start]!.formula;
  const last = st.lines[end]!.formula;
  const canClose = open && innermost && end > start && !session.won;
  // the close menu offers only cards that fit the seal's first and last lines (A2)
  const closers: RecipeId[] = (['alembic', 'calcination', 'philosophersStone'] as RecipeId[]).filter((id) => {
    if (!L.cards.includes(id)) return false;
    if (id === 'alembic') return true;
    if (id === 'calcination') return last.kind === 'bot';
    return last.kind === 'bot' && hyp.kind === 'not';
  });
  return (
    <section
      className={`seal d${Math.min(depth, 3)} ${open ? 'open' : 'closedseal'}`}
      aria-label={`${open ? 'Open' : 'Closed'} seal, lines ${start + 1} to ${end + 1}, assuming ${readFormula(hyp, deciphered)}`}
    >
      {open ? (
        <span className="wax" title="the sealed fact">
          <FormulaArt f={hyp} unit={20} maxW={90} maxH={46} labelled={false} />
          {locked && <Lock size={12} color="#F6E7C8" />}
        </span>
      ) : (
        <span className="stopper" aria-hidden="true" />
      )}
      {open && <span className="shimmer" aria-hidden="true" />}
      <div className="sealrows">{children}</div>
      {canClose && closers.length > 0 && (
        <div className="closebar">
          <span>Close this seal with…</span>
          {closers.map((id) => (
            <button key={id} type="button" className="btn small closer" onClick={() => closeWith(id)}>
              <ToolIcon k={RECIPES[id].tool} size={20} color="#F2C46D" />
              {RECIPES[id].name} <span className="mono">{RULE_LABEL[RECIPES[id].rule]}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function GhostRow({ line, n }: { line: Line; n: number }) {
  const deciphered = useDeciphered();
  const src = line.source;
  const what =
    src.kind === 'rule'
      ? `${RULE_NAME[src.rule] ?? ''} ${RULE_LABEL[src.rule]}`
      : src.kind === 'assume'
        ? 'Hermetic Seal: open a seal'
        : src.kind === 'test'
          ? 'Run a test'
          : src.kind === 'recall'
            ? 'Recall'
            : src.kind === 'book'
              ? 'Old book'
              : 'given';
  return (
    <div className="row ghost" role="note" aria-label={`Hint: next line ${n} would be ${readFormula(line.formula, deciphered)}, by ${what}`} style={{ marginLeft: line.depth * 36 }}>
      <span className="num">{n}</span>
      <span className="formula faint">
        <FormulaArt f={line.formula} labelled={false} />
      </span>
      <span className="say">next line, in outline</span>
      <span className="pill">{what}</span>
    </div>
  );
}

/** The goal, as the last row of the sheet: new lines appear above it. */
function GoalRow() {
  const session = useStore((s) => s.session)!;
  const deciphered = useDeciphered();
  const L = levelById(session.levelId)!;
  const n = current(session).lines.length;
  const reading = readFormula(L.goal, deciphered);
  return (
    <div className={`row goalrow ${session.won ? 'reached' : ''}`} role="listitem" aria-label={`Goal: ${reading}. ${n} ${n === 1 ? 'line' : 'lines'} so far, par ${L.par}.`}>
      <div className="rowbtn">
        <span className="num goalgutter">
          <span className="goallbl">Goal</span>
          <span className="goalpar">{session.won ? '✓' : `par ${L.par}`}</span>
          <span className="goalpar">
            {n} {n === 1 ? 'line' : 'lines'}
          </span>
        </span>
        <span className="formula">
          <FormulaArt f={L.goal} labelled={false} />
        </span>
        <span className="say">{reading}</span>
      </div>
    </div>
  );
}

/**
 * The one live region for the sheet: says the line just written (once), or the line count after undo/redo/restart.
 * (It replaces the top bar's line count as the live region; the count is hidden on phones.)
 */
export function LineAnnouncer() {
  const session = useStore((s) => s.session)!;
  const deciphered = useDeciphered();
  const L = levelById(session.levelId)!;
  const st = current(session);
  const n = st.lines.length;
  const prev = useRef({ levelId: session.levelId, index: session.index, n });
  const [msg, setMsg] = useState('');
  useEffect(() => {
    const p = prev.current;
    prev.current = { levelId: session.levelId, index: session.index, n };
    if (p.levelId !== session.levelId) return setMsg('');
    if (p.index === session.index) return;
    const count = `${n} ${n === 1 ? 'line' : 'lines'}, par ${L.par}.`;
    if (session.index > p.index && n > p.n) {
      const at = st.lastAdded ?? n - 1;
      const line = st.lines[at]!;
      setMsg(`Line ${at + 1} written: ${readFormula(line.formula, deciphered)}. ${justificationText(st.lines, at)}, ${sourceName(line)}. ${count}`);
    } else setMsg(count);
  }, [session.levelId, session.index, n]);
  return (
    <div className="sr-only" role="status" aria-live="polite" data-testid="line-announcer">
      {msg}
    </div>
  );
}
