import { type ReactNode, useEffect, useRef, useState } from 'react';
import { equals } from '../core/formula';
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
 * The line that completes the level, when the goal box shows it: the goal written at the top
 * level as the sheet's last line (a solved level is never added to). Otherwise null, and every
 * line is a row of its own (the goal written inside an open seal is not the goal reached).
 */
export function goalLineIndex(lines: readonly Line[], goal: Line['formula'], won: boolean): number | null {
  const i = lines.length - 1;
  const l = lines[i];
  return won && l && l.depth === 0 && equals(l.formula, goal) ? i : null;
}

/** how the goal box is shown: `pending` while the card that wrote it is still up, `celebrate` while it becomes the line */
export type GoalShow = 'pending' | 'celebrate' | null;

/**
 * `arriving`: the row a recipe card has just written, while it plays its arrival glow
 * (`still`: reduced motion, a static highlight instead). Rows are never marked before a click.
 * `goal`: see GoalShow; when the level is solved the goal box becomes the final line.
 */
export function ProofSheet({ arriving = null, still = false, goal = null }: { rowMaxW?: number; arriving?: number | null; still?: boolean; goal?: GoalShow }) {
  const session = useStore((s) => s.session)!;
  const L = levelById(session.levelId)!;
  const st = current(session);
  const lines = st.lines;
  const structureInfo = structure(lines);
  const open = new Set(openSeals(st));
  const innermost = st.depth > 0 ? structureInfo.openAtEnd[st.depth - 1] : undefined;
  // the solved goal is drawn by the goal box itself, not as a row above it
  const goalAt = goalLineIndex(lines, L.goal, session.won);
  const lastRow = goalAt ?? lines.length;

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
      {renderRange(0, lastRow - 1, 0)}
      {lines.length === 0 && <p className="empty">The sheet is empty. Start with a move from the bench or a recipe card.</p>}
      {ghost?.kind === 'next' && <GhostRow line={ghost.line} n={lines.length + 1} />}
      {ghost?.kind === 'diverged' && !session.won && (
        <p className="ghostnote">Your sheet has left the model route at line {ghost.at + 1}. Undo back to line {ghost.at} to see the next model line.</p>
      )}
      <GoalDivider solved={goalAt !== null && goal !== 'pending'} />
      <GoalRow at={goalAt} show={goal} still={still} />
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
  // the gold "newest" frame marks the player's latest step; given premises are never framed as one
  const isNewest = index === (st.lastAdded ?? lines.length - 1) && line.source.kind !== 'premise';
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

/** A ruled line in ink between the proof and the goal still to be made ("∴": therefore). Decorative. */
function GoalDivider({ solved }: { solved: boolean }) {
  const rule = (
    <svg className="inkrule" viewBox="0 0 200 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d="M1 4.6C18 3.2 34 5.4 52 4.2S88 3 106 4.5S146 5.6 164 3.9S190 4.1 199 4.4" vectorEffect="non-scaling-stroke" />
    </svg>
  );
  return (
    <div className={`goaldivider ${solved ? 'solved' : ''}`} aria-hidden="true" data-testid="goal-divider">
      {rule}
      <span className="dlbl">
        <span className="therefore">∴</span> {solved ? 'proved' : 'still to prove'}
      </span>
      {rule}
    </div>
  );
}

/** the check in the solved goal's upper-left corner (decorative: the box's name says it) */
function GoalCheck() {
  return (
    <span className="goalcheck" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="18" height="18" focusable="false">
        <path className="tick" d="M5.5 12.8L10 17.2L18.6 7.4" pathLength={1} />
      </svg>
    </span>
  );
}

/**
 * The goal, as the last row of the sheet: new lines appear above it, under the divider.
 * Unsolved, it is faded (not there yet). The move that writes it at the top level does not add a
 * row: the goal box becomes that line (number, justification, check), celebrating once if `show`
 * says so. A solved level seen again (redo, review) shows it solved, without the celebration.
 */
function GoalRow({ at, show, still }: { at: number | null; show: GoalShow; still: boolean }) {
  const session = useStore((s) => s.session)!;
  const deciphered = useDeciphered();
  const L = levelById(session.levelId)!;
  const lines = current(session).lines;
  const reading = readFormula(L.goal, deciphered);
  const solved = at !== null && show !== 'pending';
  if (solved) {
    const line = lines[at]!;
    const just = justificationText(lines, at);
    const cls = ['row', 'goalrow', 'reached', show === 'celebrate' ? (still ? 'still' : 'celebrate') : ''].join(' ');
    return (
      <div className={cls} role="listitem" data-line={at} aria-label={`Line ${at + 1}: ${reading}. ${just}, ${sourceName(line)}. Goal reached.`}>
        <GoalCheck />
        <div className="rowbtn">
          <span className="num goalgutter">
            <span className="goalnum">{at + 1}</span>
            <span className="goallbl">Goal</span>
          </span>
          <span className="formula">
            <FormulaArt f={L.goal} labelled={false} />
          </span>
          <span className="say">{reading}</span>
          <span className="just">
            <span className="rule">{just}</span>
            <span className="rname">{sourceName(line)}</span>
          </span>
        </div>
        {show === 'celebrate' && !still && (
          <span className="goalsparks" aria-hidden="true">
            {['✦', '✧', '✦', '✧', '✦', '✦', '✧'].map((c, i) => (
              <i key={i}>{c}</i>
            ))}
          </span>
        )}
      </div>
    );
  }
  // while the card that wrote it is still up, the goal keeps its unsolved look (its line is not shown yet)
  const n = at !== null ? at : lines.length;
  return (
    <div className="row goalrow unsolved" role="listitem" aria-label={`Goal, not reached yet: ${reading}. ${n} ${n === 1 ? 'line' : 'lines'} so far, par ${L.par}.`}>
      <div className="rowbtn">
        <span className="num goalgutter">
          <span className="goallbl">Goal</span>
          <span className="goalpar">par {L.par}</span>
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
      const reached = goalLineIndex(st.lines, L.goal, session.won) === at ? ' Goal reached!' : '';
      setMsg(`Line ${at + 1} written: ${readFormula(line.formula, deciphered)}. ${justificationText(st.lines, at)}, ${sourceName(line)}.${reached} ${count}`);
    } else setMsg(count);
  }, [session.levelId, session.index, n]);
  return (
    <div className="sr-only" role="status" aria-live="polite" data-testid="line-announcer">
      {msg}
    </div>
  );
}
