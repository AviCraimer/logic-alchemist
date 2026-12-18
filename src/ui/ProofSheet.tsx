import { type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { type Formula, type Sameness, instanceTerm, isQuantified, isWhiteStone, key, termsOf } from '../core/formula';
import { type PBox, type RBox, alkahestStopperSvg, distilOverlaySvg, pourBoxesFromMarkup, pourOverlaySvg } from '../art/qPour';
import { varShape } from '../art/qJar';
import { SHEET, nodeOf, svgFor } from '../art/vessels';
import { eqFor } from '../core/formula';
import { type Line, RULE_LABEL, blot, isUncounted, justificationText, stepNo, structure, subproofEnd, wetLines } from '../core/proof';
import { WAYS_COPY, dryWayMarkSvg, mutusIcon } from './opus8Art';
import { alkahestSealMarkSvg } from '../art/w8Alkahest';
import { ALKAHEST_TILE, TOME_NAME } from '../levels/opus9';
import { pageNumber, roman } from '../levels/tome';
import { isMutus, plateNumeral, dryWayMarks } from '../levels/opus8';
import { WET_COPY, blotStainSvg, blotterSvg, wetBlotSvg } from '../art/w7Ink';
import { oathIconSvg, rulingIconSvg } from '../art/w7Turba';
import { SheetCtx, useSheet } from './sheetView';
import { RECIPES, type RecipeId } from '../core/recipes';
import { type GameState, whiteOf, cursor, goalOnlyWet, twinMatches, lineCount, nextModelLine, openSeals, wetCount } from '../core/game';
import { FAMILY_NAME, type Family, MASK_READ, honestyOf, mentionsHonesty, readFormula, termName } from '../core/world';
import { levelById } from '../levels';
import { GIVEN_SOURCE } from '../levels/opus5';
import { BookJust } from './Library';
import { useRowGrid } from './rowGrid';
import { Quill, WorkbookBar } from './WorkbookScreens';
import { activeSpots, spotAnnouncement } from '../levels/whatsNew';
import { REVIVE_SEEN, coinShown, current, sessionCards, useStore } from '../state/store';
import { CloseBar, CloseStrip, Coin, CoinNote, closerMakes } from './Workbench2';
import { FormulaArt, Lock, ToolIcon, useDeciphered, useRead } from './Art';
import { SourceChip, SourceConnectors, SourceNote, StartTag, TaggedOrArt, TwinPairClosed, TwinPairOpen, closedPairs, openPairAt, retortRowInfo } from './TwinRetorts';

/** the recipe name shown beside each rule's justification (e.g. "→I · Alembic"); the first card for a rule names it */
const RULE_NAME: Partial<Record<string, string>> = Object.fromEntries(
  (Object.keys(RECIPES) as RecipeId[]).reverse().map((id) => [RECIPES[id].rule, RECIPES[id].name]),
);

export function sourceName(l: Line, levelId?: string): string {
  switch (l.source.kind) {
    case 'premise': {
      // Opus 7: a testimony given in Sessions I–III, or the Assembly's ruling
      const f = l.formula;
      const m = f.kind === 'iff' ? honestyOf(f.left)?.mask : undefined;
      if (m) return `testimony · ${MASK_READ[m]}`;
      if (mentionsHonesty(f)) return 'ruling';
      return (levelId && GIVEN_SOURCE[levelId]) || 'given';
    }
    case 'oath':
      return `testimony · ${MASK_READ[l.source.mask] ?? l.source.mask}`;
    case 'claim':
      return `${MASK_READ[l.source.mask] ?? 'the scribe'} · copied`;
    case 'book':
      return 'book';
    case 'tome':
      return TOME_NAME;
    case 'test':
      return 'experiment';
    case 'recall':
      return 'known fact';
    case 'recalls':
      return l.source.props.map((p) => FAMILY_NAME[p as Family] ?? p).join(' · ');
    case 'assume':
      return l.source.white ? 'Alkahest' : 'Hermetic Seal';
    case 'rule':
      return RULE_NAME[l.source.rule] ?? RULE_LABEL[l.source.rule];
  }
}

/**
 * The line that completes the level, when the goal box shows it: the goal written at the top
 * level as the sheet's last line (a solved level is never added to). Otherwise null, and every
 * line is a row of its own (the goal written inside an open seal is not the goal reached).
 */
export function goalLineIndex(lines: readonly Line[], goal: Line['formula'], won: boolean, orderFree: Sameness = false): number | null {
  const i = lines.length - 1;
  const l = lines[i];
  return won && l && l.depth === 0 && eqFor(orderFree)(l.formula, goal) ? i : null;
}

/** how the goal box is shown: `pending` while the card that wrote it is still up, `celebrate` while it becomes the line */
/** distil (Opus 9): the goal line plays its Distillation before it celebrates */
export type GoalShow = 'pending' | 'celebrate' | 'distil' | null;

/**
 * `arriving`: the row a recipe card has just written, while it plays its arrival glow
 * (`still`: reduced motion, a static highlight instead). Rows are never marked before a click.
 * `goal`: see GoalShow; when the level is solved the goal box becomes the final line.
 */
/**
 * Blotting (Opus 7, OPUS7-DESIGN §3.1): once the goal is reached in dry ink and the win's own show is over, the wet
 * rows are blotted one by one ('blotting'), then the sheet is drawn without them, numbers closed up ('blotted'),
 * with the old numbers struck through for a moment ('renum' true). Reduced motion: no blotter, a short fade.
 */
function useBlot(on: boolean, n: number, still: boolean, key: string): { phase: 'none' | 'blotting' | 'blotted'; renum: boolean } {
  const [phase, setPhase] = useState<'none' | 'blotting' | 'blotted'>('none');
  const [renum, setRenum] = useState(false);
  useEffect(() => {
    if (!on) {
      setPhase('none');
      setRenum(false);
      return;
    }
    setPhase('blotting');
    const t1 = window.setTimeout(
      () => {
        setPhase('blotted');
        setRenum(!still);
      },
      still ? 250 : 150 * (n - 1) + 1350,
    );
    const t2 = window.setTimeout(() => setRenum(false), (still ? 250 : 150 * (n - 1) + 1350) + 1500);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [on, key]);
  return { phase, renum };
}

export function ProofSheet({
  rowMaxW,
  arriving = null,
  still = false,
  goal = null,
  coachOn = false,
  quant = null,
}: {
  rowMaxW?: number;
  arriving?: number | null;
  still?: boolean;
  goal?: GoalShow;
  coachOn?: boolean;
  quant?: { row: number; kind: 'qpour' | 'qdistil'; law: number | null } | null;
}) {
  const session = useStore((s) => s.session)!;
  const L = levelById(session.levelId)!;
  const real = current(session);
  const wetAll = wetLines(real.lines);
  const { phase, renum } = useBlot(session.won && wetAll.size > 0 && goal === null, wetAll.size, still, `${session.levelId}|${session.index}`);
  const blotted = phase === 'blotted' ? blot(real.lines) : null;
  const st: GameState = blotted ? { ...real, lines: blotted.proof, pairs: undefined, lastAdded: undefined } : real;
  const wet = blotted ? new Set<number>() : wetAll;
  const wetOrder = [...wetAll];
  const was: (number | null)[] | null = blotted && renum ? blotted.proof.map((_, k) => {
    const old = blotted.map.indexOf(k);
    return old !== k ? old : null;
  }) : null;
  const lines = st.lines;
  const structureInfo = structure(lines);
  // (rows playing a pour or a distillation: QuantOverlay; the law row's lid bottle hides while its copy travels)
  // Opus 8: the mark of the dry way (B12): a dry step, or a line resting on one, carries it in the margin
  const dryMarks = L.world >= 8 ? dryWayMarks(lines) : null;
  const spread = useDrySpread(dryMarks, lines, session.levelId);
  // Opus 8: book pages are plates of the Liber Mutus (pictures only, unless the words are switched on)
  const plainMutus = useStore((s) => !!s.progress.mutusPlain);
  const sheetRef = useRef<HTMLDivElement>(null);
  // phones: a testimony line too wide for its row is scaled to the row (fitRow)
  const fitW = rowMaxW && typeof window !== 'undefined' && window.innerWidth < 1100 ? rowMaxW : undefined;
  // nested open pairs (Twin Retorts in a mirror seal, a mirror in a mirror): their sticky headers stack
  useLayoutEffect(() => void stackStickyHeads(sheetRef.current));
  useEffect(() => {
    const on = () => stackStickyHeads(sheetRef.current);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  const cur = cursor(st);
  const open = new Set(openSeals(st));
  // every retort of an open pair is open (only one has the cursor)
  for (const p of st.pairs ?? []) for (const x of p.starts) open.add(x);
  const innermost = cur.scope[cur.scope.length - 1];
  // the solved goal is drawn by the goal box itself, not as a row above it
  const goalAt = goalLineIndex(lines, L.goal, session.won, L.orderFree);
  const lastRow = goalAt ?? lines.length;
  const closed = closedPairs(lines);
  const rowInfo = retortRowInfo(st);
  const twins = st.pairs ?? [];
  const orLines = new Map(twins.map((p) => [p.or, (p.active + 1) as 1 | 2]));
  const startOf = new Map<number, { n: 1 | 2; or: number }>();
  // (7.5: a reused retort keeps the label of the pair it was made for)
  for (const p of twins) p.starts.forEach((x, k) => p.reused !== k && startOf.set(x, { n: (k + 1) as 1 | 2, or: p.or }));
  for (const c of closed.values()) {
    startOf.set(c.r1[0], { n: 1, or: c.or });
    startOf.set(c.r2[0], { n: 2, or: c.or });
  }
  const pairsOpen = !!st.pairs?.length;

  const renderRange = (from: number, to: number, depth: number): ReactNode[] => {
    const out: ReactNode[] = [];
    let i = from;
    while (i <= to) {
      const l = lines[i]!;
      if (l.source.kind === 'assume' && l.depth === depth + 1) {
        const pi = openPairAt(st, i);
        const cp = closed.get(i);
        if (pi >= 0) {
          const p = st.pairs![pi]!;
          const end2 = subproofEnd(structureInfo, p.starts[1]);
          out.push(<TwinPairOpen key={`t${i}`} pair={p} index={pi} depth={depth} renderRange={renderRange} />);
          i = end2 + 1;
          continue;
        }
        if (cp) {
          out.push(<TwinPairClosed key={`c${i}`} pair={cp} depth={depth} renderRange={renderRange} />);
          i = cp.r2[1] + 1;
          continue;
        }
        const end = subproofEnd(structureInfo, i);
        out.push(
          <SealBox key={`s${i}`} start={i} end={end} depth={depth + 1} open={open.has(i)} innermost={innermost === i} locked={i < st.locked}>
            {renderRange(i, end, depth + 1)}
          </SealBox>,
        );
        // wet ink inside a closed seal: say whether the seal closes dry (only its last line counts)
        const inner = [...wet].filter((k) => k > i && k <= end);
        if (!open.has(i) && inner.length) out.push(<SealNote key={`sn${i}`} last={end} wetInside={inner} wetLast={wet.has(end)} />);
        i = end + 1;
      } else {
        out.push(
          <Row
            key={i}
            index={i}
            line={l}
            closed={!isAccessible(i)}
            arrival={arriving === i ? (still ? 'still' : 'glow') : null}
            extra={rowInfo.get(i)}
            orActive={orLines.get(i)}
            startOf={startOf.get(i)}
            wet={wet.has(i) ? (l.source.kind === 'claim' ? 'source' : 'smear') : null}
            blotting={phase === 'blotting' && wet.has(i) ? wetOrder.indexOf(i) : null}
            fitW={fitW}
            was={was?.[i] ?? null}
            dryWay={dryMarks?.steps.has(i) ? 'step' : dryMarks?.onWay.has(i) ? 'dust' : null}
            spread={spread.has(i)}
          />,
        );
        i++;
      }
    }
    // the place the next line goes, while Twin Retorts are open (a marker between rows, never a row highlight)
    if (pairsOpen && to === cur.at - 1 && depth === cur.scope.length && !session.won) {
      out.push(
        <div key="insert" className="w4insert" aria-hidden="true">
          next step goes here
        </div>,
      );
    }
    return out;
  };
  const isAccessible = (i: number) => (structureInfo.enclosing[i] ?? []).every((s) => open.has(s));

  // tier-3 hint: the model's next line, drawn in outline
  const ghost = session.hintTier >= 3 ? nextModelLine(st, L.solution) : null;

  return (
    <SheetCtx.Provider value={{ st, was }}>
    <div className={`sheet ${pairsOpen || closed.size ? 'w4ctx' : ''} ${L.world === 1 ? 'words' : ''} ${isMutus(L) && plainMutus ? 'plain' : ''}`} role="list" aria-label="Proof" ref={sheetRef} data-coach="sheet">
      {(pairsOpen || closed.size > 0) && <SourceConnectors sheet={sheetRef} version={`${session.index}|${lines.length}|${JSON.stringify(st.pairs ?? [])}`} />}
      {quant && <QuantOverlay sheet={sheetRef} q={quant} lines={lines} />}
      {renderRange(0, lastRow - 1, 0)}
      {lines.length === 0 && !coachOn && <p className="empty">The proof is empty. Start with an action to get a premise.</p>}
      {ghost?.kind === 'next' && (
        <GhostRow
          line={ghost.line}
          n={isUncounted(ghost.line) ? null : stepNo(lines, lines.length)}
          twin={L.solution.some((l) => l.source.kind === 'rule' && l.source.rule === 'orE' && (l.source.subproofs[0]![0] === ghost.index || ghost.line === l))}
          mirror={L.solution.some((l) => l.source.kind === 'rule' && l.source.rule === 'iffI' && (l.source.subproofs[0]![0] === ghost.index || ghost.line === l))}
        />
      )}
      {ghost?.kind === 'diverged' && !session.won && (
        <p className="ghostnote">Your proof has left the model route at step {stepNo(lines, ghost.at)}. Undo back to step {stepNo(lines, ghost.at) - 1} to see the next model step.</p>
      )}
      {L.workbook ? (
        // Opus 10.1: no goal: the workbook bar stands in its place
        <WorkbookBar />
      ) : (
        <>
          <GoalDivider solved={goalAt !== null && goal !== 'pending'} coin={coinShown(L)} />
          <CoinNote />
          <GoalRow at={goalAt} show={goal} still={still} rowMaxW={rowMaxW} />
        </>
      )}
    </div>
    </SheetCtx.Provider>
  );
}

/**
 * Opus 8: the lines whose dry-way mark has just appeared (a new dry step, or a new line resting on one), for the
 * mark's one pop-in (w8spread, 0.5 s; none under reduced motion). Presentational: marks already on the sheet when it
 * is first drawn (a reload, a level opened) do not pop; an Undo that takes the line away simply drops it. Lines are
 * matched by what they are, not by number, so lines that shift down (a retort written above them) do not pop again.
 */
const NO_SPREAD: ReadonlySet<number> = new Set();
function useDrySpread(dry: { steps: Set<number>; onWay: Set<number> } | null, lines: readonly Line[], scope: string): ReadonlySet<number> {
  const prev = useRef<{ scope: string; sigs: Map<string, number> } | null>(null);
  const [spread, setSpread] = useState<ReadonlySet<number>>(NO_SPREAD);
  const marked = dry ? [...new Set([...dry.steps, ...dry.onWay])].sort((a, b) => a - b) : [];
  const sig = (i: number) => {
    const l = lines[i]!;
    return `${key(l.formula)}|${l.depth}|${l.source.kind === 'rule' ? l.source.rule : l.source.kind}|${dry?.steps.has(i) ? 'step' : 'dust'}`;
  };
  const stamp = marked.map(sig).join(',');
  useLayoutEffect(() => {
    const before = prev.current?.scope === scope ? prev.current.sigs : null;
    const left = new Map(before ?? []);
    const sigs = new Map<string, number>();
    const fresh = new Set<number>();
    for (const i of marked) {
      const k = sig(i);
      sigs.set(k, (sigs.get(k) ?? 0) + 1);
      const n = left.get(k) ?? 0;
      if (n > 0) left.set(k, n - 1);
      else if (before) fresh.add(i);
    }
    prev.current = { scope, sigs };
    setSpread((cur) => (fresh.size === 0 && cur.size === 0 ? cur : fresh.size ? fresh : NO_SPREAD));
    if (!fresh.size) return;
    const t = window.setTimeout(() => setSpread(NO_SPREAD), 700);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stamp, scope]);
  return spread;
}

/** under a closed seal that holds wet ink: it closes dry unless its last line is wet (OPUS7-DESIGN §3) */
function SealNote({ last, wetInside, wetLast }: { last: number; wetInside: number[]; wetLast: boolean }) {
  const others = wetInside.filter((k) => k !== last).map((k) => k + 1);
  const list = others.length > 1 ? `Steps ${others.slice(0, -1).join(', ')} and ${others[others.length - 1]}` : `Step ${others[0]}`;
  return (
    <p className="w7sealnote">
      <span className={wetLast ? 'w7chipwet' : 'w7chipdry'}>{wetLast ? 'wet' : 'dry'}</span>
      <span>
        {wetLast ? WET_COPY.sealWet(last + 1) : WET_COPY.sealDry(last + 1)}
        {!wetLast && others.length > 0 && ` ${list} ${others.length > 1 ? 'are' : 'is'} wet, but the seal does not end on ${others.length > 1 ? 'them' : 'it'}.`}
      </span>
    </p>
  );
}

function Row({
  index,
  line,
  closed,
  arrival,
  extra,
  orActive,
  startOf,
  wet = null,
  blotting = null,
  was = null,
  fitW,
  dryWay = null,
  spread = false,
}: {
  /** Opus 8: the dry-way mark has just appeared on this line: it pops in once (w8spread) */
  spread?: boolean;
  /** Opus 8: on the dry way: a dry step itself ('step': Rectification or a dry shortcut), or a line resting on one ('dust') */
  dryWay?: 'step' | 'dust' | null;
  /** wet ink (Opus 7): the copied words ('source') or a line that cites wet ink ('smear') */
  wet?: 'source' | 'smear' | null;
  /** blotting at the win: this wet row's turn (0, 1, …) */
  blotting?: number | null;
  /** after the blot: the row's number before the numbers closed up */
  was?: number | null;
  /** phones: the row's width, for scaling a too-wide testimony to it (fitRow) */
  fitW?: number;
  index: number;
  line: Line;
  closed: boolean;
  arrival: 'glow' | 'still' | null;
  /** classes from an open Twin Retorts pair (w4start, w4last) and what the row is to it */
  extra?: { cls: string[]; say?: string };
  /** the ∨ line of an open pair: which retort is active (its bulb's tag is gold) */
  orActive?: 1 | 2;
  /** a retort's starting line: which retort, and its ∨ line */
  startOf?: { n: 1 | 2; or: number };
}) {
  const session = useStore((s) => s.session)!;
  const clickRow = useStore((s) => s.clickRow);
  const read = useRead();
  const lines = useSheet(session).lines;
  const wetSet = wet === 'smear' ? wetLines(lines) : null;
  const citesWet = wetSet && line.source.kind === 'rule' ? [...line.source.lines, ...line.source.subproofs.map(([, b]) => b)].filter((k) => wetSet.has(k)).map((k) => stepNo(lines, k)) : [];
  const fb = session.feedback?.kind === 'mismatch' && session.feedback.row === index ? session.feedback : null;
  const boundAs = session.binding?.bound.findIndex((t) => t && ((t.kind === 'line' && t.index === index) || (t.kind === 'seal' && t.start <= index && index <= t.end)));
  const picking = session.picked !== null && !!session.card && !session.won;
  // no lasting "newest" frame (lead decision): a new line gets only its arrival glow, then looks like any other line
  const reading = read(line.formula);
  const fit = useFitRow(line.formula, fitW);
  // Opus 9 (lead, 14 Dec): the Alkahest row is not a step: no number, an Alkahest mark in its gutter
  const unnumbered = isUncounted(line);
  const no = stepNo(lines, index);
  // Opus 9 on phones: a wide line shrinks to its row, but its facts never below 55% (then the row pans instead)
  const gridRef = useRowGrid<HTMLDivElement>(`${key(line.formula)}|${line.source.kind}|${index}`);
  const qMin = useMemo(() => (levelById(session.levelId)!.world >= 9 ? Math.round(svgFor(nodeOf(line.formula), SHEET).w * 0.55) : 0), [key(line.formula), session.levelId]);
  const turba = levelById(session.levelId)!.world === 7;
  const mutusRow = line.source.kind === 'book' && isMutus(levelById(session.levelId)!);
  // Opus 7: testimonies and rulings are givens (OPUS7-DESIGN §7); the copied words read "wet ink · the Lion"
  const just = turba && line.source.kind === 'premise' ? 'given' : justificationText(lines, index);
  const name = sourceName(line, session.levelId);
  const nameIcon =
    mutusRow ? mutusIcon(14) : turba && (line.source.kind === 'oath' || name.startsWith('testimony')) ? oathIconSvg(14, '#c9a04a') : turba && name === 'ruling' ? rulingIconSvg(14, '#9cc7a8') : null;
  // a book page names its page in the button below the row (BookJust: "Tria Prima · p. 7"), not here
  const tome = useStore((s) => s.progress.tome);
  const tomeNo = line.source.kind === 'tome' ? pageNumber(tome, line.source.page) : 0;
  const shownName = line.source.kind === 'tome' ? `${TOME_NAME}${tomeNo ? ` · page ${roman(tomeNo)}` : ''}` : mutusRow ? `Liber Mutus · plate ${plateNumeral(session.levelId)}` : line.source.kind === 'book' ? '' : line.source.kind === 'claim' && index < current(session).locked ? MASK_READ[line.source.mask] ?? name : name;
  const cls = [
    'row',
    line.source.kind === 'assume' ? (line.source.white ? 'wyakrow' : 'w4as') : '',
    ...(extra?.cls ?? []),
    closed ? 'closed' : '',
    picking ? 'pickable' : '',
    fb ? (fb.why.kind === 'outOfReach' ? 'sealedbounce' : 'fog') : '',
    boundAs !== undefined && boundAs >= 0 ? 'bound' : '',
    arrival ? `arrived ${arrival}` : '',
    // Opus 9: the white tincture poured onto a stone (∀E), or distilled under the white jar (∀I)
    arrival && line.source.kind === 'rule' ? (line.source.rule === 'allE' ? 'qpour' : line.source.rule === 'allI' ? 'qdistil' : '') : '',
    wet ? 'w7wet' : '',
    wet === 'smear' ? 'w7taint' : '',
    blotting !== null ? 'w7blotting' : '',
    was !== null ? 'w7renum' : '',
    fit ? 'fitrow' : '',
    // Opus 9 (provisional, lead): a wide line (a law, a white stone's flask) shrinks to fit a phone row instead of scrolling sideways
    levelById(session.levelId)!.world >= 9 || isQuantified(line.formula) ? 'qfit' : '',
    dryWay ? 'w8stoned wydry' : '',
    dryWay === 'step' ? 'w8drop' : '',
    dryWay && spread ? 'w8spread' : '',
    mutusRow ? 'w8plate' : '',
    // Opus 9: a page of the player's own tome is written in their hand
    line.source.kind === 'tome' ? 'q9tomerow' : '',
  ].join(' ');
  const act = () => clickRow(index);
  return (
    <div
      ref={gridRef}
      role="listitem"
      data-line={index}
      className={cls}
      key={fb ? fb.at : undefined}
      {...(wet ? { 'aria-description': 'wet ink: does not count' } : {})}
      style={blotting !== null ? ({ ['--d' as string]: `${blotting * 150}ms` } as React.CSSProperties) : undefined}
    >
      {blotting !== null && (
        <>
          <span className="w7blotter" aria-hidden="true" dangerouslySetInnerHTML={{ __html: blotterSvg(100) }} />
          <span className="w7stain" aria-hidden="true" dangerouslySetInnerHTML={{ __html: blotStainSvg(index + 3) }} />
        </>
      )}
      <button
        type="button"
        className="rowbtn"
        onClick={act}
        disabled={!picking}
        aria-label={`${unnumbered ? 'Not a step' : `Step ${no}`}${extra?.say ? `, ${extra.say}` : ''}${wet ? ', wet ink' : ''}${dryWay ? `, ${WAYS_COPY.markLabel[dryWay]}` : ''}: ${reading}. ${just}, ${startOf ? `starts with bulb ${startOf.n === 1 ? 'I' : 'II'} of step ${stepNo(lines, startOf.or)}` : sourceName(line, session.levelId)}.${orActive ? ' Open in Twin Retorts below.' : ''}${picking ? ' Press to put this step in the picked blank.' : ''}`}
      >
        {wet ? (
          <span className="num">
            <span className="w7blot" aria-hidden="true" dangerouslySetInnerHTML={{ __html: wetBlotSvg(wet, 26) }} />
            <b>{no}</b>
          </span>
        ) : was !== null ? (
          <span className="num">
            <b>{no}</b>
            <span className="w7was" aria-hidden="true">
              {was + 1}
            </span>
          </span>
        ) : dryWay ? (
          <span className="num">
            <b>{no}</b>
            <span className="w8speckbox" aria-hidden="true" dangerouslySetInnerHTML={{ __html: dryWayMarkSvg(15, dryWay) }} title={WAYS_COPY.markLabel[dryWay]} />
          </span>
        ) : unnumbered ? (
          <span className="num qnonum" title="The Alkahest: not a step">
            <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: alkahestSealMarkSvg(16) }} />
          </span>
        ) : (
          <span className="num">{no}</span>
        )}
        <span className="formula" style={qMin ? ({ ['--qmin' as string]: `${qMin}px` } as React.CSSProperties) : undefined}>
          {orActive ? <TaggedOrArt f={line.formula} active={orActive} /> : <FormulaArt f={line.formula} labelled={false} />}
        </span>
        <span className="say">
          {reading}
          {orActive && <SourceNote />}
        </span>
        <span className="just">
          <span className="rule">
            {just}
            {citesWet.length > 0 && <span className="w7chipwet">wet · cites {citesWet.join(', ')}</span>}
          </span>
          <span className="rname">
            {startOf ? (
              <>
                <StartTag n={startOf.n} />
                {`starts with bulb ${startOf.n === 1 ? 'I' : 'II'} of step ${stepNo(lines, startOf.or)}`}
              </>
            ) : (
              <>
                {nameIcon && <span className="art w7nameicon" aria-hidden="true" dangerouslySetInnerHTML={{ __html: nameIcon }} />}
                {shownName}
              </>
            )}
          </span>
        </span>
      </button>
      {orActive && <SourceChip />}
      {/* Opus 10.1: the quill gutter (book and tome steps keep it empty) */}
      {levelById(session.levelId)!.workbook && <Quill row={index} />}
      {/* Opus 9: real buttons over each bottle / white stone (keyboard ←/→, focus lights like hover, ≥ 32 px targets) */}
      {(isQuantified(line.formula) || [...termsOf(line.formula)].some(isWhiteStone)) && <QBinds formula={line.formula} />}
      {/* a page from the level's book: "Tria Prima · p. 7" reopens the book at that page (LIBRARY-DESIGN §4.4) */}
      {line.source.kind === 'book' && !mutusRow && <BookJust levelId={session.levelId} f={line.formula} book={line.source.book} />}
      {/* the coin refused to go wet: each step made directly by a dry rule is ringed (two pulses) */}
      {session.coinNudge?.steps.includes(index) && <span key={session.coinNudge.at} className="wy-ring pulse" aria-hidden="true" />}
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
  const st = useSheet(session);
  const lines = st.lines;
  const hyp = st.lines[start]!.formula;
  const last = st.lines[end]!.formula;
  const canClose = open && innermost && end > start && !session.won;
  // 7.5: the open retort of Twin Retorts that reuse a closed seal is drawn as a plain seal, with its own close bar
  const closeRetorts = useStore((s) => s.closeRetorts);
  const reuseIdx = (st.pairs ?? []).findIndex((p) => p.reused !== undefined && p.starts[1 - p.reused] === start);
  const reusePair = reuseIdx >= 0 ? st.pairs![reuseIdx]! : null;
  const reusedRange = reusePair ? [reusePair.starts[reusePair.reused!], subproofEnd(structure(st.lines), reusePair.starts[reusePair.reused!])] : null;
  // the close menu offers only cards that fit the seal's first and last lines (A2)
  // (Revivification is a Grimoire shortcut from 8.2: in the recipe box when earned)
  // Opus 9: an Alkahest seal (around a White Stone) closes with Distillation alone; Distillation closes nothing else
  const white = whiteOf(st.lines, start);
  // Workbench v2: every way that fits this seal, each with the step it makes. Revivification only once discovered (and
  // when the seal assumes a bell jar); greyed with the coin wet side up
  const closers: RecipeId[] = (white ? (['distillation'] as RecipeId[]) : (['alembic', 'calcination', 'philosophersStone'] as RecipeId[])).filter((id) => {
    if (id === 'philosophersStone' ? !session.secrets.includes(id) : !sessionCards(L, session).includes(id)) return false;
    if (id === 'distillation') return true;
    if (id === 'alembic') return true;
    if (id === 'calcination') return last.kind === 'bot';
    return last.kind === 'bot' && hyp.kind === 'not';
  });
  return (
    <section
      className={`seal d${Math.min(depth, 3)} ${open ? 'open' : 'closedseal'}${white ? ' wyakseal' : ''}`}
      aria-label={
        white
          ? `${open ? '' : 'Broken '}${ALKAHEST_TILE.sealLabel}${end > start ? (stepNo(lines, start) === stepNo(lines, end) ? `, step ${stepNo(lines, end)}` : `, steps ${stepNo(lines, start)} to ${stepNo(lines, end)}`) : ''}`
          : `${open ? 'Seal' : 'Broken seal'}, steps ${stepNo(lines, start)} to ${stepNo(lines, end)}, assuming ${readFormula(hyp, deciphered)}`
      }
    >
      {open && white ? (
        <span className="wax" title="the Alkahest: a white stone" data-coach="seal:wax">
          <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: alkahestSealMarkSvg(30) }} />
          <FormulaArt f={hyp} unit={22} labelled={false} />
        </span>
      ) : open ? (
        <span className="wax" title="the sealed fact" data-coach="seal:wax">
          <FormulaArt f={hyp} unit={20} maxW={90} maxH={46} labelled={false} />
          {locked && <Lock size={12} color="#F6E7C8" />}
        </span>
      ) : white ? (
        // Opus 9: a closed Alkahest seal is stopped with clear glass and the glassblower's knot (qPour)
        <span className="stopper" aria-hidden="true" dangerouslySetInnerHTML={{ __html: alkahestStopperSvg(46) }} />
      ) : (
        <span className="stopper" aria-hidden="true" />
      )}
      {open && <span className="shimmer" aria-hidden="true" />}
      {reusePair && reusedRange && (
        <span className="w7reusetag">
          Retort {reusePair.reused === 0 ? 'II' : 'I'} of step {stepNo(lines, reusePair.or)} · Retort {reusePair.reused === 0 ? 'I' : 'II'} is steps {stepNo(lines, reusedRange[0]!)}–{stepNo(lines, reusedRange[1]!)}
        </span>
      )}
      <div className="sealrows">{children}</div>
      {reusePair && open && (
        <div className="closebar">
          {twinMatches(st, reuseIdx) ? (
            <button type="button" className="btn small primary" onClick={() => closeRetorts(reuseIdx)} disabled={session.won}>
              <ToolIcon k="cases" size={20} color="#1a140a" /> Close both retorts → step {stepNo(lines, Math.max(end, reusedRange![1]!) + 1)}
            </button>
          ) : (
            <span>End this retort as steps {stepNo(lines, reusedRange![0]!)}–{stepNo(lines, reusedRange![1]!)} end, then close both.</span>
          )}
        </div>
      )}
      {canClose && !reusePair && closers.length > 0 && <SealCloseBar closers={closers} onClose={closeWith} />}
    </section>
  );
}

/** the close bar of an open seal: one strip per way that fits; Revivification glints in the first time it is offered */
function SealCloseBar({ closers, onClose }: { closers: RecipeId[]; onClose: (id: RecipeId) => void }) {
  const session = useStore((s) => s.session)!;
  const markSeenKey = useStore((s) => s.markSeenKey);
  const reviveNew = useStore((s) => closers.includes('philosophersStone') && !s.progress.seen?.[REVIVE_SEEN]);
  // the spotlight: a closer this level introduces (3.2's Alembic, 5.4's Calcination) pulses on its strip until used
  const progress = useStore((s) => s.progress);
  const spots = activeSpots(levelById(session.levelId)!, progress, session.won);
  const [isNew] = useState(reviveNew);
  useEffect(() => {
    if (reviveNew) markSeenKey(REVIVE_SEEN);
  }, [reviveNew]);
  return (
    <CloseBar note={isNew ? <>A secret recipe: <b>Revivification</b> gives back the thing itself.</> : undefined}>
      {closers.map((id) => (
        <CloseStrip key={id} kind={id} spot={spots.some((sp) => sp.id === `card:${id}`) ? ' spot' : ''} make={closerMakes(session, id)} off={session.way === 'wet' && id === 'philosophersStone'} isNew={isNew && id === 'philosophersStone'} onClose={() => onClose(id)} />
      ))}
    </CloseBar>
  );
}

function GhostRow({ line, n, twin = false, mirror = false }: { line: Line; n: number | null; twin?: boolean; mirror?: boolean }) {
  const gridRef = useRowGrid<HTMLDivElement>(`${key(line.formula)}|${n}`);
  const deciphered = useDeciphered();
  const src = line.source;
  const what = mirror
    ? src.kind === 'rule'
      ? 'Sublimation: close the mirror'
      : 'Sublimation: open the mirror'
    : twin
    ? src.kind === 'rule'
      ? 'Twin Retorts: close both retorts'
      : 'Twin Retorts: open the retorts on the dumbbell'
    : src.kind === 'rule'
      ? `${RULE_NAME[src.rule] ?? ''} ${RULE_LABEL[src.rule]}`
      : src.kind === 'assume'
        ? src.white
          ? 'Alkahest: create a seal around a white stone'
          : 'Hermetic Seal: create a seal'
        : src.kind === 'test'
          ? 'Run a test'
          : src.kind === 'recall'
            ? 'Recall'
            : src.kind === 'book'
              ? 'Old book'
              : src.kind === 'oath'
                ? `Take the oath: ${MASK_READ[src.mask] ?? src.mask}`
                : src.kind === 'claim'
                  ? 'Copy the words (wet ink)'
                  : 'given';
  return (
    <div ref={gridRef} className="row ghost" role="note" aria-label={`Hint: next ${n === null ? 'move' : `step ${n}`} would be ${readFormula(line.formula, deciphered)}, by ${what}`} style={{ marginLeft: line.depth * 36 }}>
      {n === null ? (
        <span className="num qnonum" title="The Alkahest: not a step">
          <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: alkahestSealMarkSvg(16) }} />
        </span>
      ) : (
        <span className="num">{n}</span>
      )}
      <span className="formula faint">
        <FormulaArt f={line.formula} labelled={false} />
      </span>
      <span className="say">next step, in outline</span>
      <span className="pill">{what}</span>
    </div>
  );
}

/**
 * A ruled line in ink between the proof and the goal still to be made ("∴": therefore). From Opus 8 the dry/wet coin is
 * a bead threaded on it near its right end (the line itself stays decorative).
 */
function GoalDivider({ solved, coin }: { solved: boolean; coin?: boolean }) {
  const rule = (
    <svg className="inkrule" viewBox="0 0 200 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d="M1 4.6C18 3.2 34 5.4 52 4.2S88 3 106 4.5S146 5.6 164 3.9S190 4.1 199 4.4" vectorEffect="non-scaling-stroke" />
    </svg>
  );
  return (
    <div className={`goaldivider ${solved ? 'solved' : ''}`} aria-hidden={coin ? undefined : true} data-testid="goal-divider">
      {rule}
      <span className="dlbl" aria-hidden="true">
        <span className="therefore">∴</span> {solved ? 'proved' : 'still to prove'}
      </span>
      {rule}
      {coin && (
        <>
          <Coin />
          <svg className="inkrule wy-tail" viewBox="0 0 20 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <path d="M1 4.4C7 3.9 13 4.8 19 4.3" vectorEffect="non-scaling-stroke" />
          </svg>
        </>
      )}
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
/**
 * The goal's picture never runs wider than the sheet's formula column (decision 3, provisional: 6.9's goal is
 * 1720 px at sheet size; the wide layout B13 comes later). Wide sheets keep room for the reading beside it.
 */
export function goalArtMax(rowMaxW: number | undefined): number | undefined {
  if (!rowMaxW) return undefined;
  return Math.max(200, rowMaxW - 110);
}

/**
 * A goal more than twice as wide as the sheet (only 6.9's, 1720 px): its picture is scaled to the row and takes
 * the whole row, the reading goes under it. Every other goal keeps its size and scrolls in its row, as all
 * formulas do (the leaf minimum is waived for this goal only: decision 3, provisional).
 */
/**
 * Phones: a testimony line ("the Lion speaks truly exactly when …") whose picture is wider than its row (7.4's
 * Lion, 7.11's Peacock) is scaled to the row's width with its reading under it, as 6.9's goal is, instead of
 * scrolling inside the row. Other wide lines keep their size and scroll in their row.
 */
export const FIT_ROW_GUTTER = 60;
export function fitsRow(f: Formula, artW: number, fitW: number | undefined): boolean {
  if (!fitW || f.kind !== 'iff' || !honestyOf(f.left)) return false;
  return artW > fitW - FIT_ROW_GUTTER;
}
function useFitRow(f: Formula, fitW: number | undefined): boolean {
  const deciphered = useDeciphered();
  const session = useStore((s) => s.session)!;
  const flat = !!levelById(session.levelId)?.orderFree;
  return useMemo(() => {
    if (!fitW || f.kind !== 'iff' || !honestyOf(f.left)) return false;
    return fitsRow(f, svgFor(nodeOf(f, flat), { ...SHEET, deciphered }).w, fitW);
  }, [key(f), fitW, deciphered, flat]);
}

function useWideGoal(goal: Line['formula'], rowMaxW: number | undefined): boolean {
  const deciphered = useDeciphered();
  return useMemo(() => {
    if (!rowMaxW) return false;
    // (hotfix 13 Dec: a goal wider than its row is capped to it, rather than scrolling inside the goal box)
    return svgFor(nodeOf(goal, true), { ...SHEET, deciphered }).w > (goalArtMax(rowMaxW) ?? Infinity);
  }, [key(goal), rowMaxW, deciphered]);
}

function GoalRow({ at, show, still, rowMaxW }: { at: number | null; show: GoalShow; still: boolean; rowMaxW?: number }) {
  const session = useStore((s) => s.session)!;
  const deciphered = useDeciphered();
  const L = levelById(session.levelId)!;
  const wide = useWideGoal(L.goal, rowMaxW);
  const gridRef = useRowGrid<HTMLDivElement>(`${key(L.goal)}|${at}|${show}|${wide}`);
  const maxW = wide ? goalArtMax(rowMaxW) : undefined;
  const view = useSheet(session);
  const lines = view.lines;
  const reading = readFormula(L.goal, deciphered);
  // Opus 7: the goal stands on the sheet only in wet ink (it does not count)
  const wetAt = at === null ? goalOnlyWet(view, L.goal) : null;
  const dry = lineCount(view);
  const wet = wetCount(view);
  const solved = at !== null && show !== 'pending';
  // Opus 9: the goal box fits its law like a sheet row (never squeezed by its reading; shrinks no lower than 55%)
  const q9 = L.world >= 9 || isQuantified(L.goal);
  const qStyle = q9 ? ({ ['--qmin' as string]: `${Math.round(svgFor(nodeOf(L.goal), SHEET).w * 0.55)}px` } as React.CSSProperties) : undefined;
  if (solved) {
    const line = lines[at]!;
    const just = justificationText(lines, at);
    // Opus 8: the goal line carries the dry way's mark too (or stays on the wet way)
    const marks = L.world >= 8 ? dryWayMarks(lines) : null;
    const dryWay = marks?.steps.has(at) ? 'step' : marks?.onWay.has(at) ? 'dust' : null;
    const cls = ['row', 'goalrow', 'reached', wide ? 'widegoal' : '', q9 ? 'qfit' : '', show === 'celebrate' ? (still ? 'still' : 'celebrate') : show === 'distil' ? 'qdistil' : '', dryWay ? 'w8stoned wydry' : '', dryWay === 'step' ? 'w8drop' : '']
      .filter(Boolean)
      .join(' ');
    return (
      <div ref={gridRef} className={cls} role="listitem" data-line={at} data-coach="goal" aria-label={`Step ${stepNo(lines, at)}${dryWay ? `, ${WAYS_COPY.markLabel[dryWay]}` : ''}: ${reading}. ${just}, ${sourceName(line)}. Goal reached.`}>
        <GoalCheck />
        <div className="rowbtn">
          <span className="num goalgutter">
            {dryWay && <span className="w8speckbox" aria-hidden="true" dangerouslySetInnerHTML={{ __html: dryWayMarkSvg(15, dryWay) }} />}
            <span className="goalnum">{stepNo(lines, at)}</span>
            <span className="goallbl">Goal</span>
          </span>
          <span className="formula" style={qStyle}>
            <FormulaArt f={L.goal} labelled={false} maxW={maxW} />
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
  const n = at !== null ? at : dry;
  return (
    <>
    <div ref={gridRef} className={`row goalrow unsolved${wide ? ' widegoal' : ''}${wetAt !== null ? ' w7wetgoal' : ''}${q9 ? ' qfit' : ''}`} role="listitem" data-coach="goal" aria-label={`Goal, not reached yet: ${reading}. ${n} ${n === 1 ? 'step' : 'steps'} so far${wet ? `, and ${wet} wet` : ''}, par ${L.par}.`}>
      <div className="rowbtn">
        <span className="num goalgutter">
          <span className="goallbl">Goal</span>
          <span className="goalpar">par {L.par}</span>
          <span className="goalpar">
            {n} {n === 1 ? 'step' : 'steps'}
            {wet > 0 && at === null ? ` · +${wet} wet` : ''}
          </span>
        </span>
        <span className="formula" style={qStyle}>
          <FormulaArt f={L.goal} labelled={false} maxW={maxW} />
        </span>
        <span className="say">{reading}</span>
      </div>
    </div>
    {wetAt !== null && (
      <p className="w7goalmsg" role="note">
        <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: wetBlotSvg('source', 20) }} />
        The goal is in step {stepNo(lines, wetAt)}, but only in wet ink. {WET_COPY.goalWet}
      </p>
    )}
    </>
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
  // on opening a level: one polite note of what it introduces ("New in this level: Separation card."),
  // a moment after the region exists so screen readers hear it; a line written first wins
  useEffect(() => {
    const at = { levelId: session.levelId, index: session.index };
    const t = window.setTimeout(() => {
      const st = useStore.getState();
      const sn = st.session;
      if (!sn || sn.levelId !== at.levelId || sn.index !== at.index) return;
      const say = spotAnnouncement(activeSpots(levelById(at.levelId)!, st.progress, sn.won));
      if (say) setMsg(say);
    }, 400);
    return () => window.clearTimeout(t);
  }, [session.levelId]);
  useEffect(() => {
    const p = prev.current;
    prev.current = { levelId: session.levelId, index: session.index, n };
    if (p.levelId !== session.levelId) return setMsg('');
    if (p.index === session.index) return;
    const dry = lineCount(st);
    const wetN = wetCount(st);
    const count = `${dry} ${dry === 1 ? 'step' : 'steps'}${wetN ? `, ${wetN} wet` : ''}, par ${L.par}.`;
    if (session.index > p.index && n > p.n) {
      const at = st.lastAdded ?? n - 1;
      const line = st.lines[at]!;
      const reached = goalLineIndex(st.lines, L.goal, session.won, L.orderFree) === at ? ' Goal reached!' : '';
      const wet = wetLines(st.lines);
      const no = stepNo(st.lines, at);
      const wetSay = !wet.has(at) ? '' : line.source.kind === 'claim' ? ' Wet ink: it does not count.' : ` Step ${no} is wet: it cites wet ink.`;
      if (isUncounted(line)) return setMsg(`The Alkahest: ${readFormula(line.formula, deciphered)}, in a new seal. Not a step. ${count}`);
      setMsg(`Step ${no} written: ${readFormula(line.formula, deciphered)}. ${justificationText(st.lines, at)}, ${sourceName(line)}.${wetSay}${reached} ${count}`);
    } else setMsg(count);
  }, [session.levelId, session.index, n]);
  return (
    <div className="sr-only" role="status" aria-live="polite" data-testid="line-announcer">
      {msg}
    </div>
  );
}

/** an open pair's box: Twin Retorts or a mirror pair */
const PAIR_BOX = '.w4twin, .w6mirror';

/**
 * Sticky pair headers stack instead of overlapping: a header inside other open pairs sticks below the
 * headers of those pairs (their heights added up) and slides under them when its own pair scrolls away.
 * Returns the tops set, outermost first (for tests).
 */
export function stackStickyHeads(sheet: HTMLElement | null): number[] {
  if (!sheet) return [];
  const tops: number[] = [];
  for (const head of sheet.querySelectorAll<HTMLElement>('.w4twin-head.sticky')) {
    let top = 0;
    let depth = 0;
    const own = head.closest(PAIR_BOX);
    for (let p = own?.parentElement?.closest<HTMLElement>(PAIR_BOX); p && sheet.contains(p); p = p.parentElement?.closest<HTMLElement>(PAIR_BOX)) {
      // a pair's own header is the first sticky header inside it
      const ph = p.querySelector<HTMLElement>('.w4twin-head.sticky');
      if (ph && ph !== head) top += ph.offsetHeight;
      depth++;
    }
    head.style.top = depth ? `${top}px` : '';
    head.style.zIndex = depth ? String(Math.max(1, 4 - depth)) : '';
    tops.push(top);
  }
  return tops;
}

/**
 * Opus 9: the production ∀E pour and ∀I distillation (the designer's qPour overlays), laid over the sheet in its own px
 * from the rows' drawn boxes. Decoration only: the line is already written; it goes when the arrival ends or on a tap.
 */
function QuantOverlay({ sheet, q, lines }: { sheet: React.RefObject<HTMLDivElement | null>; q: { row: number; kind: 'qpour' | 'qdistil'; law: number | null }; lines: readonly Line[] }) {
  const [markup, setMarkup] = useState('');
  useLayoutEffect(() => {
    const root = sheet.current;
    if (!root) return;
    const R = root.getBoundingClientRect();
    const artOf = (i: number) => root.querySelector<SVGSVGElement>(`[data-line="${i}"] .formula svg`);
    /** an svg's place in the overlay: its offset and its scale against its own viewBox */
    const frame = (svg: SVGSVGElement) => {
      const r = svg.getBoundingClientRect();
      const vb = svg.viewBox.baseVal;
      const k = vb && vb.width ? r.width / vb.width : 1;
      return { ox: r.left - R.left + root.scrollLeft, oy: r.top - R.top + root.scrollTop, k, r };
    };
    const map = (fr: ReturnType<typeof frame>) => (b: PBox): PBox => ({ x: fr.ox + b.x * fr.k, y: fr.oy + b.y * fr.k, s: b.s * fr.k });
    const box = (fr: ReturnType<typeof frame>): RBox => ({ x: fr.ox, y: fr.oy, w: fr.r.width, h: fr.r.height });
    const W = root.scrollWidth;
    const H = root.scrollHeight;
    const newSvg = artOf(q.row);
    if (!newSvg) return;
    const nf = frame(newSvg);
    if (q.kind === 'qdistil') {
      const f = lines[q.row]?.formula;
      if (!f || f.kind !== 'all') return;
      const places = pourBoxesFromMarkup(newSvg.outerHTML, '', 'q').places.map(map(nf));
      setMarkup(distilOverlaySvg({ width: W, height: H, places, shape: varShape(f.v) }));
      return;
    }
    const lawLine = q.law !== null ? lines[q.law] : undefined;
    const lawSvg = q.law !== null ? artOf(q.law) : null;
    const inst = lines[q.row]?.formula;
    if (!lawLine || !lawSvg || !inst || lawLine.formula.kind !== 'all') return;
    const law = lawLine.formula;
    const lf = frame(lawSvg);
    const body = svgFor(nodeOf(law.body, false, { [law.v]: 'q' }, 'b'), SHEET).markup;
    const bx = pourBoxesFromMarkup(lawSvg.outerHTML, body, 'q');
    if (!bx.lid) return;
    const stone = instanceTerm(law.body, law.v, inst) || '';
    setMarkup(
      pourOverlaySvg({
        width: W,
        height: H,
        lid: map(lf)(bx.lid),
        places: bx.places.map(map(lf)),
        targets: bx.targets.map(map(nf)),
        instance: box(nf),
        law: box(lf),
        stone: isWhiteStone(stone) ? 'sel' : stone,
        shape: varShape(law.v),
      }),
    );
    const lawRow = root.querySelector(`[data-line="${q.law}"]`);
    lawRow?.classList.add('qpouring');
    return () => lawRow?.classList.remove('qpouring');
  }, [q.row, q.kind, q.law]);
  return markup ? <div className="q9ov" aria-hidden="true" dangerouslySetInnerHTML={{ __html: markup }} /> : null;
}

/**
 * Opus 9 (designer's recommendation, PROD-NOTES §6): an HTML button over each bound bottle or white stone of a row,
 * a sibling of the row button. Tab reaches the row's first one; ←/→ step through them in reading order (the lid bottle
 * first, then its places); Esc leaves. Focus lights the binder exactly as hover does. Each target is at least 32 px.
 */
function QBinds({ formula }: { formula: Formula }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [boxes, setBoxes] = useState<{ bind: string; x: number; y: number; s: number; label: string }[]>([]);
  useLayoutEffect(() => {
    const host = ref.current?.parentElement;
    const svg = host?.querySelector<SVGSVGElement>('.formula svg');
    if (!host || !svg) return;
    const measure = () => {
      const R = host.getBoundingClientRect();
      const hits = [...svg.querySelectorAll<SVGRectElement>('.qhit[data-bind]')];
      const count = (b: string) => hits.filter((h) => h.getAttribute('data-bind') === b).length;
      const firstOf = new Map<string, number>();
      hits.forEach((h, i) => {
        if (!firstOf.has(h.getAttribute('data-bind')!)) firstOf.set(h.getAttribute('data-bind')!, i);
      });
      setBoxes(
        hits.map((h) => {
          const r = h.getBoundingClientRect();
          const b = h.getAttribute('data-bind')!;
          const white = b.startsWith('ws:');
          // a law's binder counts its lid bottle among its hits: the places are the rest
          const places = white ? count(b) : Math.max(0, count(b) - 1);
          const name = white ? termName(b.slice(3)) : (b.length ? bottleName(formula, b) : 'a bottle');
          const label = white ? `${name}, ${places} ${places === 1 ? 'place' : 'places'}` : `${name}, bound by ‘for every stone’, ${places} ${places === 1 ? 'place' : 'places'}`;
          return { bind: b, x: r.left - R.left, y: r.top - R.top, s: r.width, label };
        }),
      );
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [key(formula)]);
  const light = (el: HTMLElement, bind: string, on: boolean) => {
    const svg = el.closest('.row')?.querySelector('.formula svg');
    const scope: ParentNode = bind.startsWith('ws:') ? (el.closest('.sheet') ?? document) : (svg ?? document);
    scope.querySelectorAll(`.qhalo[data-bind="${bind}"]`).forEach((h) => h.classList.toggle('on', on));
  };
  const step = (e: React.KeyboardEvent<HTMLButtonElement>, i: number) => {
    const all = [...(ref.current?.querySelectorAll<HTMLButtonElement>('.qbind') ?? [])];
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      all[(i + (e.key === 'ArrowRight' ? 1 : all.length - 1)) % all.length]?.focus();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      (e.currentTarget as HTMLButtonElement).blur();
    }
  };
  return (
    <span ref={ref} className="qbinds">
      {boxes.map((b, i) => {
        const S = Math.max(32, b.s);
        return (
          <button
            key={i}
            type="button"
            className="qbind"
            data-bind={b.bind}
            tabIndex={i === 0 ? 0 : -1}
            aria-label={b.label}
            style={{ left: b.x + b.s / 2 - S / 2, top: b.y + b.s / 2 - S / 2, width: S, height: S }}
            onFocus={(e) => light(e.currentTarget, b.bind, true)}
            onBlur={(e) => light(e.currentTarget, b.bind, false)}
            onKeyDown={(e) => step(e, i)}
          />
        );
      })}
    </span>
  );
}

/** a bound bottle's name for a screen reader: its letter (x, y, …), found by its binder's place in the formula */
function bottleName(f: Formula, bind: string): string {
  let cur: Formula = f;
  for (const c of bind.slice(1)) {
    if (cur.kind === 'all' && c === 'b') cur = cur.body;
    else if (cur.kind === 'not' && c === 'n') cur = cur.arg;
    else if ((cur.kind === 'and' || cur.kind === 'or' || cur.kind === 'imp' || cur.kind === 'iff') && (c === 'l' || c === 'r')) cur = c === 'l' ? cur.left : cur.right;
    else break;
  }
  return cur.kind === 'all' ? cur.v : 'a bottle';
}
