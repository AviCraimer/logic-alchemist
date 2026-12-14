/**
 * Sublimation (↔I) on the proof sheet, Opus 6 "Speculum Lunae" (OPUS6-DESIGN.md §1): the MIRROR PAIR.
 *
 * Two seals that run opposite ways: seal forth assumes A and must reach B, seal back assumes B and must reach A.
 * Each seal shows a red start capsule (its assumption) and a gold mark capsule (what it must reach), the two
 * B's face each other across the mirror, and the Moon's phase shows progress: new (no mark reached), half (one),
 * full (both: "Close the mirror → line N"). Wide (≥ 600 px container): the seals side by side under the mirror
 * band (the Twin Retorts balance contract). Stacked: A red on forth's top border, the mirror surface between the
 * seals, A gold on back's bottom border.
 *
 * Presentational only: the state is GameState.pairs (a pair with `bond`). The Moon waxes (CSS, cancel-safe) and
 * the full Moon breathes; reduced motion draws every state still.
 */
import { useSheet } from './sheetView';
import { type KeyboardEvent, type MouseEvent, type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { type Formula, key } from '../core/formula';
import { type GameState, type TwinPair, cursor, isMirror, mirrorHit, mirrorMark, retortLast, retortRange } from '../core/game';
import type { Proof } from '../core/proof';
import { stepNo, structure } from '../core/proof';
import { levelById } from '../levels';
import {
  MIRROR_CAPTION,
  type MirrorSide,
  type MirrorState,
  closedMirrorSvg,
  mirrorBandSvg,
  mirrorFigureLabel,
  mirrorLinkSvg,
  mirrorPhase,
  mirrorSideBadgeSvg,
  mirrorState,
  mirrorStatusText,
  moonPhaseSvg,
  startSealSvg,
  targetSealSvg,
} from '../art/w6Mirror';
import { eqFor } from '../core/formula';
import { useStore } from '../state/store';
import { FormulaArt, ToolIcon, useDeciphered, useOrderFree, useRead } from './Art';
import { SHEET, nodeOf, svgFor } from '../art/vessels';
import { Svg, onSealActivate, scaled, useArt } from './TwinRetorts';
import { prefersReducedMotion } from './fireSequence';

const SIDE: readonly MirrorSide[] = ['forth', 'back'];

/** what the sheet needs to know about rows in open mirror pairs: the starts (red), the lines that reach a mark (gold) */
export function mirrorRowInfo(st: GameState): Map<number, { cls: string[]; say?: string; side?: MirrorSide }> {
  const out = new Map<number, { cls: string[]; say?: string; side?: MirrorSide }>();
  for (const p of st.pairs ?? []) {
    if (!isMirror(p)) continue;
    ([0, 1] as const).forEach((k) => {
      out.set(p.starts[k], { cls: ['w4start'], say: `starting step of seal ${SIDE[k]}`, side: SIDE[k] });
      const hit = mirrorHit(st, p, k);
      if (hit !== null) out.set(hit, { cls: ['w6hit'], say: `step that reaches the mark of seal ${SIDE[k]}` });
    });
  }
  return out;
}

export interface ClosedMirror {
  bond: Formula;
  r1: [number, number];
  r2: [number, number];
  /** the ↔I line */
  result: number;
}

/** closed mirror pairs: a ↔I line whose two seals sit side by side, by seal forth's start */
export function closedMirrors(lines: Proof): Map<number, ClosedMirror> {
  const out = new Map<number, ClosedMirror>();
  lines.forEach((l, k) => {
    const s = l.source;
    if (s.kind !== 'rule' || s.rule !== 'iffI' || s.subproofs.length !== 2) return;
    const [[a, b], [c, d]] = s.subproofs as [[number, number], [number, number]];
    if (c === b + 1 && d < k) out.set(a, { bond: l.formula, r1: [a, b], r2: [c, d], result: k });
  });
  return out;
}

/** the head: "Sublimation toward the goal · two seals, each the other's mirror", with a mini of the bond */
function MirrorHead({ bond, closed }: { bond: Formula; closed?: boolean }) {
  const session = useStore((s) => s.session)!;
  const L = levelById(session.levelId)!;
  const read = useRead();
  const art = useArt(bond);
  const toGoal = eqFor(true)(bond, L.goal);
  return (
    <div className={`w4twin-head ${closed ? '' : 'sticky'}`} data-coach={closed ? undefined : 'mirror:head'}>
      <ToolIcon k="sublime" size={22} color={closed ? '#8c7fa8' : '#C9D3E6'} />
      <span className="w4headtxt">
        {closed ? (
          <>
            <b>Sublimation</b>
            <span className="w4headmore"> · closed: each seal reached the other’s start</span>
          </>
        ) : (
          <>
            <b>{toGoal ? 'Sublimation toward the goal' : 'Sublimation'}</b>
            <span className="w4headmore"> · two seals, each the other’s mirror</span>
          </>
        )}
      </span>
      {!closed && art && <span className="w6headmini" data-reading={read(bond)} dangerouslySetInnerHTML={{ __html: scaled(art, 34) }} />}
    </div>
  );
}

// ---------------------------------------------------------------- the open mirror pair
export function MirrorPairOpen({ pair, index, depth, renderRange }: { pair: TwinPair; index: number; depth: number; renderRange: (from: number, to: number, depth: number) => ReactNode[] }) {
  const session = useStore((s) => s.session)!;
  const setActive = useStore((s) => s.setActiveRetort);
  const closeMirror = useStore((s) => s.closeMirrorPair);
  const read = useRead();
  const st = useSheet(session);
  const lines = st.lines;
  const struct = structure(lines);
  const bond = pair.bond!;
  const A = bond.kind === 'iff' ? bond.left : bond;
  const B = bond.kind === 'iff' ? bond.right : bond;
  const hits = [mirrorHit(st, pair, 0), mirrorHit(st, pair, 1)] as const;
  const state: MirrorState = mirrorState(hits[0] !== null, hits[1] !== null);
  const artA = useArt(A);
  const artB = useArt(B);
  const ra = read(A);
  const rb = read(B);
  const ranges = [retortRange(lines, pair, 0, struct), retortRange(lines, pair, 1, struct)] as const;
  const cur = cursor(st);
  const onPath = (side: 0 | 1) => cur.scope.includes(pair.starts[side]);
  const closeLine = stepNo(lines, ranges[1][1] + 1);
  const buttons = [hits[0] !== null ? { line: hits[0], reading: rb } : null, hits[1] !== null ? { line: hits[1], reading: ra } : null] as [
    { line: number; reading: string } | null,
    { line: number; reading: string } | null,
  ];

  // the band follows the pair's width; the Moon waxes from the previous state
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(600);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setW(el.getBoundingClientRect().width || 600);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const prev = useRef<MirrorState>(state);
  const reduced = prefersReducedMotion();
  const from = !reduced && prev.current !== state ? prev.current : undefined;
  useEffect(() => {
    prev.current = state;
  });
  const xl = (w - 24) / 4 / w;
  const band = useMemo(
    () => (artA && artB ? mirrorBandSvg(w, { state, a: artA, b: artB, xl, xr: 1 - xl, ...(from ? { from } : {}), buttons }) : ''),
    [w, state, artA, artB, from, buttons[0]?.line, buttons[1]?.line],
  );
  const link = useMemo(
    () => (artB ? mirrorLinkSvg({ state, b: artB, ...(from ? { from } : {}), button: buttons[0] }) : ''),
    [state, artB, from, buttons[0]?.line],
  );
  const switched = session.switched && session.switched.pair === index ? session.switched : null;
  const done = state === 'both';
  // the seals sit side by side only if every line fits a half-width column; else they stack (6.9 on wide screens)
  const flat = useOrderFree();
  const deciphered = useDeciphered();
  const widest = useMemo(() => {
    let m = 0;
    for (let k = ranges[0][0]; k <= ranges[1][1]; k++) {
      const l = lines[k]!;
      m = Math.max(m, svgFor(nodeOf(l.formula, flat), { ...SHEET, deciphered }).w + 22 * (l.depth - depth - 1));
    }
    return m;
  }, [lines, ranges[0][0], ranges[1][1], flat, deciphered, depth]);
  const stack = widest > (w - 24) / 2 - 70;

  const seal = (side: 0 | 1) => {
    const active = pair.active === side && !done;
    const [a, b] = ranges[side];
    const name = SIDE[side]!;
    const mark = mirrorMark(pair, side)!;
    const hit = hits[side];
    const startR = read(lines[a]!.formula);
    const markR = read(mark);
    const label = `Seal ${name}, starts with ${startR}, must reach ${markR}; ${hit !== null ? `reached in step ${stepNo(lines, hit)}` : 'not reached yet'}${active ? '. Active: new steps go here' : ''}`;
    const activate = (e: MouseEvent | KeyboardEvent) => {
      if ('key' in e && e.key !== 'Enter' && e.key !== ' ') return;
      // a click on a row while a card is binding belongs to the row (the store switches seals if it must)
      const s = useStore.getState().session;
      if ((e.target as Element).closest('.row') && s?.card && s.picked !== null) return;
      if ((e.target as Element).closest('.w4sealbtn')) return;
      if ('key' in e) {
        if ((e.target as Element) !== e.currentTarget) return;
        e.preventDefault();
      }
      if (pair.active !== side || !onPath(side)) setActive(index, side);
    };
    const isActive = pair.active === side;
    return (
      <section
        key={`${side}-${switched?.side === side ? switched.at : ''}`}
        className={`seal d${Math.min(depth + 1, 3)} open w4retort w6side ${active ? 'active' : 'idle'} ${hit !== null ? 'reached' : ''} ${switched && switched.side === side ? 'switched' : ''}`}
        aria-label={label}
        aria-current={isActive ? 'true' : undefined}
        role={isActive ? 'group' : 'button'}
        tabIndex={isActive ? undefined : 0}
        onClick={activate}
        onKeyDown={activate}
        data-mirror={name}
      >
        <div className="sealrows">
          <div className="w4rhead">
            <span className="w4rlabel">
              <Svg markup={mirrorSideBadgeSvg(name, 30, { active })} />
              Seal {name}
            </span>
            {/* the active seal is marked by its gold frame and the "next line goes here" marker: no header chip (as Twin Retorts) */}
            {!done && !isActive && <span className="w4tap">tap to work here</span>}
          </div>
          <div className="w4rhead w6aimrow">
            <span className="w6aim">
              {hit !== null ? 'reached' : 'reach'} <FormulaArt f={mark} maxH={22} maxW={90} labelled={false} />
              <b>{markR}</b>
            </span>
          </div>
          {renderRange(a, b, depth + 1)}
        </div>
      </section>
    );
  };

  const sideText = done ? (
    <>
      <b>Full moon</b>
      <span>both marks reached</span>
      <button type="button" className="btn small primary" onClick={() => closeMirror(index)} disabled={session.won}>
        Close the mirror → step {closeLine}
      </button>
    </>
  ) : (
    <>
      <b>{state === 'none' ? 'New moon' : 'Half moon'}</b>
      <span>{state === 'forth' ? 'forth has reached its mark' : state === 'back' ? 'back has reached its mark' : 'no mark reached yet'}</span>
    </>
  );

  return (
    <div className={`w6mirror ${done ? 'full' : ''} ${stack ? 'w6stack' : ''}`} role="group" aria-label={`Sublimation: a mirror pair for ${read(bond)}`} ref={ref} data-pair={index} data-state={state}>
      <MirrorHead bond={bond} />
      <div className="w6band" onClick={onSealActivate} onKeyDown={onSealActivate}>
        <Svg markup={band} />
        <span className={`w6bcap ${state}`}>{MIRROR_CAPTION[state]}</span>
      </div>
      <div className="w6pair">
        <div className="w6cap top">{artA && <Svg markup={startSealSvg({ content: artA, side: 'forth', maxRx: 84 })} />}</div>
        {seal(0)}
        <div className="w6link" onClick={onSealActivate} onKeyDown={onSealActivate}>
          <Svg markup={link} />
          <div className={`w6linkside ${state}`}>{sideText}</div>
        </div>
        {seal(1)}
        <div className="w6cap bottom" onClick={onSealActivate} onKeyDown={onSealActivate}>
          {artA && <Svg markup={targetSealSvg({ content: artA, side: 'back', reached: hits[1] !== null, lit: done, maxRx: 84, button: buttons[1], label: mirrorFigureLabel(state, 'link') })} />}
        </div>
      </div>
      <div className={`w4close ${done ? 'ready' : ''}`} aria-live="polite">
        <span className="w6moonico" aria-hidden="true">
          <Svg markup={moonPhaseSvg(mirrorPhase(state), 30)} />
        </span>
        <span className="sr-only">{mirrorStatusText(state, ra, rb)}</span>
        <span className="grow" aria-hidden="true">
          {done ? (
            <>
              Full moon: forth reaches {artB && <Svg markup={scaled(artB, 24)} reading={rb} />}
              <b>{rb}</b> and back reaches {artA && <Svg markup={scaled(artA, 24)} reading={ra} />}
              <b>{ra}</b>
            </>
          ) : (
            mirrorStatusText(state, ra, rb)
          )}
        </span>
        {done && (
          <button type="button" className="btn primary" onClick={() => closeMirror(index)} disabled={session.won} aria-label={`Close the mirror → step ${closeLine}`}>
            <ToolIcon k="sublime" size={20} color="#1a140a" /> Close the mirror → step {closeLine}
          </button>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- the closed mirror pair: two folded bands
export function MirrorPairClosed({ pair, depth, renderRange }: { pair: ClosedMirror; depth: number; renderRange: (from: number, to: number, depth: number) => ReactNode[] }) {
  const session = useStore((s) => s.session)!;
  const read = useRead();
  const lines = useSheet(session).lines;
  const [open, setOpen] = useState<[boolean, boolean]>([false, false]);
  const artEnd = [useArt(lines[pair.r1[1]]!.formula), useArt(lines[pair.r2[1]]!.formula)] as const;
  const band = (side: 0 | 1) => {
    const [a, b] = side === 0 ? pair.r1 : pair.r2;
    const name = SIDE[side]!;
    const expanded = open[side];
    const art = artEnd[side];
    const seal = art ? targetSealSvg({ content: art, side: name, reached: true, locked: true, ry: 22, maxRx: 52 }) : '';
    const toggle = (e: MouseEvent | KeyboardEvent) => {
      if ('key' in e && e.key !== 'Enter' && e.key !== ' ') return;
      if ((e.target as Element).closest('.row')) return;
      e.preventDefault();
      setOpen((o) => (side === 0 ? [!o[0], o[1]] : [o[0], !o[1]]));
    };
    return (
      <section
        key={side}
        className={`seal d${Math.min(depth + 1, 3)} closedseal w4retort w4folded`}
        tabIndex={0}
        role="button"
        aria-expanded={expanded}
        aria-label={`Seal ${name}, broken, steps ${stepNo(lines, a)} to ${stepNo(lines, b)}: from ${read(lines[a]!.formula)} to ${read(lines[b]!.formula)}. Press to ${expanded ? 'fold' : 'unfold'}.`}
        onClick={toggle}
        onKeyDown={toggle}
      >
        <span className="stopper" aria-hidden="true" />
        <div className="w4fold">
          <span className="w4rlabel">
            <Svg markup={mirrorSideBadgeSvg(name, 30, { closed: true })} />
            <span className="w4lbl2">
              <b>Seal {name}</b>
              <span className="w4lines">
                steps {stepNo(lines, a)}–{stepNo(lines, b)} {expanded ? '▴' : '▾'}
              </span>
            </span>
          </span>
          <span className="w4from">
            <FormulaArt f={lines[a]!.formula} maxH={34} maxW={90} labelled={false} />
            <span className="w4arrow" aria-hidden="true" />
          </span>
          <span className="w4fseal" dangerouslySetInnerHTML={{ __html: seal }} />
        </div>
        {expanded && <div className="sealrows w4unfolded">{renderRange(a, b, depth + 1)}</div>}
      </section>
    );
  };
  return (
    <div className="w6mirror w4twin w4closedpair w6closed" role="group" aria-label={`Sublimation, closed: forth and back both reached their marks, giving ${read(pair.bond)}`} data-bond={key(pair.bond)}>
      <MirrorHead bond={pair.bond} closed />
      <div className="w4pair">
        {band(0)}
        <div className="w4clink" aria-hidden="true">
          <span className="w4clink-h" dangerouslySetInnerHTML={{ __html: closedMirrorSvg('h', 56) }} />
          <span className="w4clink-v" dangerouslySetInnerHTML={{ __html: closedMirrorSvg('v', 40) }} />
        </div>
        {band(1)}
      </div>
    </div>
  );
}

/** the mini badge in a mirror seal's starting line ("Seal forth starts here") */
export function MirrorStartTag({ side }: { side: MirrorSide }) {
  return <Svg markup={mirrorSideBadgeSvg(side, 18)} className="art w4tagwrap" />;
}

void retortLast;
