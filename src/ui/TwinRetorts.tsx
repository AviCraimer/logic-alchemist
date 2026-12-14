/**
 * Twin Retorts (∨E) on the proof sheet (WORLD4-DESIGN.md §1): the open pair (two retorts, their gold
 * conclusion seals on a balance (wide) or a gold chain (stacked), the active retort, the close bar),
 * the closed pair (two folded bands with locked seals), and the ∨ line's tagged dumbbell.
 *
 * Everything here is presentational: the state lives in the store (GameState.pairs). Animations
 * (balance swing, chain snap/heal, seal tap → line) never hold up a state change and have reduced-motion paths.
 */
import { useSheet } from './sheetView';
import React, { type KeyboardEvent, type MouseEvent, type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { type Formula, eqFor, key } from '../core/formula';
import { type GameState, type TwinPair, cursor, isMirror, retortLast, retortRange } from '../core/game';
import type { Proof } from '../core/proof';
import { stepNo, structure } from '../core/proof';
import { useStepNo } from './sheetView';
import { SHEET, type Style, nodeOf, svgFor } from '../art/vessels';
import { type LinkState, closedPairChainSvg, twinSourceBracketSvg, conclusionSealSvg, dumbbellBulbs, linkStateFor, retortSvg, retortTagSvg, taggedOrSvg, twinLinkSvg } from '../art/w4Retorts';
import { TWIN_CAPTION, type Tilt, twinBalanceSvg, twinFigureLabel, twinState, twinStatusText, twinTilt } from '../art/w4Gauge';
import { useStore } from '../state/store';
import { readFormula } from '../core/world';
import { FormulaArt, ToolIcon, useDeciphered, useOrderFree, useRead } from './Art';
import { prefersReducedMotion } from './fireSequence';

const ROMAN = ['I', 'II'] as const;

/** a formula as {markup, w, h} for the seal art, drawn the way the level draws it */
export function useArt(f: Formula | null, unit = SHEET.unit): { markup: string; w: number; h: number } | null {
  const deciphered = useDeciphered();
  const flat = useOrderFree();
  return useMemo(() => {
    if (!f) return null;
    const st: Style = { ...SHEET, unit, deciphered };
    return svgFor(nodeOf(f, flat), st);
  }, [f ? key(f) : '', unit, deciphered, flat]);
}

export function Svg({ markup, className, reading }: { markup: string; className?: string; reading?: string }) {
  return <span className={className ?? 'art'} data-reading={reading} dangerouslySetInnerHTML={{ __html: markup }} />;
}

/** the pair a line opens: index of the open pair whose Retort I starts at line i */
export function openPairAt(st: GameState, i: number): number {
  // (7.5: Twin Retorts that reuse a closed seal draw their open retort as a plain seal, ProofSheet SealBox)
  return (st.pairs ?? []).findIndex((p) => p.starts[0] === i && p.reused === undefined);
}

export interface ClosedPair {
  or: number;
  r1: [number, number];
  r2: [number, number];
  /** the ∨E line (LEM for a Rebis split) */
  result: number;
  /** Rebis (Opus 8): a closed split on this thing (`or` is −1: no dumbbell line) */
  split?: Formula;
}

/** closed pairs: an ∨E line whose two retorts sit side by side, by Retort I's start */
export function closedPairs(lines: Proof): Map<number, ClosedPair> {
  const out = new Map<number, ClosedPair>();
  lines.forEach((l, k) => {
    const s = l.source;
    if (s.kind !== 'rule' || (s.rule !== 'orE' && s.rule !== 'LEM') || s.subproofs.length !== 2) return;
    const [[a, b], [c, d]] = s.subproofs as [[number, number], [number, number]];
    if (c !== b + 1 || d >= k) return;
    // Rebis (Opus 8): a closed split folds into the same band as Twin Retorts, under its own head
    if (s.rule === 'LEM') out.set(a, { or: -1, r1: [a, b], r2: [c, d], result: k, split: lines[a]!.formula });
    else out.set(a, { or: s.lines[0]!, r1: [a, b], r2: [c, d], result: k });
  });
  return out;
}

/** what the sheet needs to know about rows in open retorts: classes and the row's spoken name */
export function retortRowInfo(st: GameState): Map<number, { cls: string[]; say?: string }> {
  const out = new Map<number, { cls: string[]; say?: string }>();
  const eq = eqFor(st.orderFree);
  const add = (k: number, cls: string, say?: string) => {
    const cur = out.get(k) ?? { cls: [] };
    cur.cls.push(cls);
    if (say) cur.say = say;
    out.set(k, cur);
  };
  for (const p of st.pairs ?? []) {
    if (isMirror(p)) continue; // a mirror pair marks its own rows (MirrorPair.tsx mirrorRowInfo)
    const lasts: [number | null, number | null] = [retortLast(st, p, 0), retortLast(st, p, 1)];
    const matched = lasts[0] !== null && lasts[1] !== null && eq(st.lines[lasts[0]]!.formula, st.lines[lasts[1]]!.formula);
    ([0, 1] as const).forEach((side) => {
      if (p.reused === side) return; // 7.5: a reused retort belongs to the pair it was made for
      add(p.starts[side], 'w4start', `starting step of Retort ${ROMAN[side]}`);
      const l = lasts[side];
      if (l !== null) add(l, matched ? 'w4last w4lastmatch' : 'w4last', `last step of Retort ${ROMAN[side]}`);
    });
  }
  return out;
}

// ---------------------------------------------------------------- seal tap → its retort's last line
/** scroll the sheet to a row, play the arrival (spark, ring, marker pop), and move focus to it */
export function showLine(line: number, from?: Element | null) {
  const row = document.querySelector<HTMLElement>(`.sheet [data-line="${line}"]`);
  if (!row) return;
  const reduced = prefersReducedMotion();
  row.scrollIntoView?.({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
  const land = () => {
    row.classList.remove('w4arrive');
    void row.offsetWidth;
    row.classList.add('w4arrive');
    window.setTimeout(() => row.classList.remove('w4arrive'), reduced ? 1200 : 900);
    row.querySelector<HTMLElement>('.rowbtn')?.focus({ preventScroll: true });
  };
  if (reduced || !from) return land();
  from.classList.add('pressed');
  window.setTimeout(() => from.classList.remove('pressed'), 120);
  // the spark flies from the seal's top edge to the row's gold marker, aimed after the scroll
  window.setTimeout(() => {
    const a = from.getBoundingClientRect();
    const num = row.querySelector('.num')?.getBoundingClientRect() ?? row.getBoundingClientRect();
    const spark = document.createElement('div');
    spark.className = 'w4spark';
    spark.style.left = `${a.left + a.width / 2}px`;
    spark.style.top = `${a.top}px`;
    spark.style.setProperty('--dx', `${num.right - 8 - (a.left + a.width / 2)}px`);
    spark.style.setProperty('--dy', `${num.top + num.height / 2 - a.top}px`);
    spark.addEventListener('animationend', () => spark.remove());
    document.body.appendChild(spark);
    window.setTimeout(() => spark.remove(), 800);
  }, 260);
  window.setTimeout(land, 380);
}

export const onSealActivate = (e: MouseEvent | KeyboardEvent) => {
  if ('key' in e && e.key !== 'Enter' && e.key !== ' ') return;
  const g = (e.target as Element).closest<SVGElement>('.w4sealbtn');
  if (!g) return;
  e.preventDefault();
  e.stopPropagation();
  showLine(Number(g.dataset.line), g);
};

// ---------------------------------------------------------------- the open pair
export function TwinPairOpen({ pair, index, depth, renderRange }: { pair: TwinPair; index: number; depth: number; renderRange: (from: number, to: number, depth: number) => ReactNode[] }) {
  const session = useStore((s) => s.session)!;
  const setActive = useStore((s) => s.setActiveRetort);
  const closeRetorts = useStore((s) => s.closeRetorts);
  const read = useRead();
  const st = useSheet(session);
  const lines = st.lines;
  const struct = structure(lines);
  const eq = eqFor(st.orderFree);
  const lasts = [retortLast(st, pair, 0), retortLast(st, pair, 1)] as const;
  const fl = lasts.map((k) => (k === null ? null : lines[k]!.formula));
  const state = twinState(fl[0] ?? null, fl[1] ?? null, eq);
  const art1 = useArt(fl[0] ?? null);
  const art2 = useArt(fl[1] ?? null);
  const ranges = [retortRange(lines, pair, 0, struct), retortRange(lines, pair, 1, struct)] as const;
  const cur = cursor(st);
  const onPath = (side: 0 | 1) => cur.scope.includes(pair.starts[side]);
  const closeLine = stepNo(lines, ranges[1][1] + 1);
  const reads = fl.map((f) => (f ? read(f) : ''));
  const buttons = lasts.map((k, i) => (k === null ? null : { line: k, reading: reads[i]! })) as [{ line: number; reading: string } | null, { line: number; reading: string } | null];

  // the balance follows the pair's width; it swings from its previous pose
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
  const tilt: Tilt = twinTilt(state, pair.changed);
  const link: LinkState = linkStateFor(state);
  const prev = useRef<{ tilt: Tilt; link: LinkState }>({ tilt, link });
  const reduced = prefersReducedMotion();
  const fromTilt = !reduced && prev.current.tilt !== tilt ? prev.current.tilt : undefined;
  const fromLink = !reduced && prev.current.link !== link ? prev.current.link : undefined;
  useEffect(() => {
    prev.current = { tilt, link };
  });
  const xl = (w - 24) / 4 / w;
  const balance = useMemo(
    () => twinBalanceSvg(w, { state, left: art1, right: art2, xl, xr: 1 - xl, lastChanged: pair.changed, ...(fromTilt !== undefined ? { from: fromTilt } : {}), buttons }),
    [w, state, art1, art2, pair.changed, fromTilt, buttons[0]?.line, buttons[1]?.line],
  );
  const chain = useMemo(
    () => twinLinkSvg({ state, top: art1, bottom: art2, ...(fromLink ? { from: fromLink } : {}), label: twinFigureLabel(state, 'link'), buttons }),
    [state, art1, art2, fromLink, buttons[0]?.line, buttons[1]?.line],
  );
  const switched = session.switched && session.switched.pair === index ? session.switched : null;

  const retort = (side: 0 | 1) => {
    const active = pair.active === side;
    const [a, b] = ranges[side];
    const n = (side + 1) as 1 | 2;
    const startR = read(lines[a]!.formula);
    const label = `Retort ${ROMAN[side]}, starts with ${startR}; ${lasts[side] !== null ? `ends in ${reads[side]}` : 'seal empty'}${active ? '. Active: new steps go here' : ''}`;
    const activate = (e: MouseEvent | KeyboardEvent) => {
      if ('key' in e && e.key !== 'Enter' && e.key !== ' ') return;
      // a click on a row while a card is binding belongs to the row (the store switches retorts if it must)
      const s = useStore.getState().session;
      if ((e.target as Element).closest('.row') && s?.card && s.picked !== null) return;
      if ('key' in e) {
        if ((e.target as Element) !== e.currentTarget) return;
        e.preventDefault();
      }
      if (!active || !onPath(side)) setActive(index, side);
    };
    return (
      <section
        key={`${side}-${switched?.side === side ? switched.at : ''}`}
        className={`seal d${Math.min(depth + 1, 3)} open w4retort ${active ? 'active' : 'idle'} ${switched && switched.side === side ? 'switched' : ''}`}
        aria-label={label}
        aria-current={active ? 'true' : undefined}
        role={active ? 'group' : 'button'}
        tabIndex={active ? undefined : 0}
        onClick={activate}
        onKeyDown={activate}
        data-retort={n}
      >
        <div className="sealrows">
          <div className="w4rhead">
            <span className="w4rlabel">
              <Svg markup={retortSvg(n, 28, { active })} />
              Retort {ROMAN[side]}
            </span>
            {/* the active retort is marked by its gold frame and the "next line goes here" marker; no header chip */}
            {!active && <span className="w4tap">tap to work here</span>}
          </div>
          {renderRange(a, b, depth + 1)}
        </div>
      </section>
    );
  };

  const sideText =
    state === 'match' ? (
      <>
        <b>Match</b>
        <button type="button" className="btn small primary" onClick={() => closeRetorts(index)} disabled={session.won}>
          Close both → step {closeLine}
        </button>
      </>
    ) : state === 'differ' ? (
      <>
        <b>Not the same</b>
        <span>the two seals differ</span>
      </>
    ) : state === 'empty' ? (
      <>
        <b>Both seals empty</b>
        <span>work in each retort</span>
      </>
    ) : (
      <>
        <b>One side</b>
        <span>Retort {state === 'left' ? 'II' : 'I'} is still empty</span>
      </>
    );

  return (
    <div className={`w4twin ${state === 'match' ? 'matched' : ''}`} role="group" aria-label={pair.split ? 'Rebis: two retorts, on a thing and on its bell jar' : `Twin Retorts on step ${pair.or + 1}`} ref={ref} data-pair={index} data-or={pair.or}>
      {pair.split ? <SplitHead split={pair.split} /> : <TwinHead orLine={pair.or} active={(pair.active + 1) as 1 | 2} />}
      <div className="w4bal" onClick={onSealActivate} onKeyDown={onSealActivate}>
        <Svg markup={balance} />
        <span className={`w4bcap ${state}`}>{TWIN_CAPTION[state]}</span>
      </div>
      <div className="w4pair">
        {retort(0)}
        <div className="w4link" onClick={onSealActivate} onKeyDown={onSealActivate}>
          <Svg markup={chain} />
          <div className={`w4linkside ${state}`}>{sideText}</div>
        </div>
        {retort(1)}
      </div>
      <div className={`w4close ${state === 'match' ? 'ready' : ''}`} aria-live="polite">
        <span className="sr-only">{twinStatusText(state, reads[0], reads[1])}</span>
        <span className="grow" aria-hidden="true">
          {state === 'match' ? (
            <>
              Both retorts end in {art1 && <Svg markup={scaled(art1, 30)} reading={reads[0]} />}
              <b>{reads[0]}</b>
            </>
          ) : state === 'empty' ? (
            <>Both seals are empty. Work in each retort: its last step shows in its seal.</>
          ) : (
            <>
              {art1 ? (
                <>
                  Retort I ends in <Svg markup={scaled(art1, 30)} reading={reads[0]} />
                  <b>{reads[0]}</b>
                </>
              ) : (
                <>Retort I is still empty</>
              )}
              <span className="sep">·</span>
              {art2 ? (
                <>
                  Retort II ends in <Svg markup={scaled(art2, 30)} reading={reads[1]} />
                  <b>{reads[1]}</b>
                </>
              ) : (
                <>Retort II is still empty</>
              )}
            </>
          )}
        </span>
        {state === 'match' && (
          <button type="button" className="btn primary" onClick={() => closeRetorts(index)} disabled={session.won}>
            <ToolIcon k="cases" size={20} color="#1a140a" /> Close both retorts → step {closeLine}
          </button>
        )}
      </div>
    </div>
  );
}

/** a mini of formula art, at most h px tall */
export function scaled(a: { markup: string; w: number; h: number }, h: number): string {
  const k = Math.min(1, h / a.h);
  return a.markup.replace(/^<svg width="[^"]*" height="[^"]*"/, `<svg width="${Math.ceil(a.w * k)}" height="${Math.ceil(a.h * k)}"`);
}

/** the pair's header: "Twin Retorts on line N", sticky on phones, with a mini of the tagged ∨ line */
/** Rebis (Opus 8): the head of a split, on A and on ¬A (no dumbbell line on the sheet) */
function SplitHead({ split, closed }: { split: Formula; closed?: boolean }) {
  const read = useRead();
  return (
    <div className={`w4twin-head ${closed ? '' : 'sticky'} w8splithead`} data-coach={closed ? undefined : 'twin:head'}>
      <ToolIcon k="rebis" size={22} color={closed ? '#8c7fa8' : '#F2C46D'} />
      <span className="w4headtxt">
        <b>Rebis on {read(split)}</b>
        <span className="w4headmore">{closed ? ' · closed: both ended in the same thing' : ' · Retort I seals it, Retort II seals its bell jar'}</span>
      </span>
      {!closed && (
        <span className="w4headmini">
          <FormulaArt f={split} maxH={26} maxW={80} labelled={false} />
        </span>
      )}
    </div>
  );
}

function TwinHead({ orLine, active, closed }: { orLine: number; active?: 1 | 2; closed?: boolean }) {
  const sn = useStepNo();
  const session = useStore((s) => s.session)!;
  const deciphered = useDeciphered();
  const flat = useOrderFree();
  const f = useSheet(session).lines[orLine]!.formula;
  const read = useRead();
  const mini = useMemo(() => {
    const st: Style = { ...SHEET, deciphered };
    const node = nodeOf(f, flat);
    if (node.t !== 'or') return '';
    const art = svgFor(node, st);
    return taggedOrSvg(art, dumbbellBulbs(node, st), { active, closed, scale: Math.min(1, 26 / art.h) });
  }, [key(f), deciphered, flat, active, closed]);
  return (
    <div className={`w4twin-head ${closed ? '' : 'sticky'}`} data-coach={closed ? undefined : 'twin:head'}>
      <ToolIcon k="cases" size={22} color={closed ? '#8c7fa8' : '#F2C46D'} />
      <span className="w4headtxt">
        <b>Twin Retorts on step {sn(orLine)}</b>
        <span className="w4headmore">{closed ? ' · closed: both ended in the same thing' : ' · each retort starts with one bulb of it'}</span>
      </span>
      {!closed && <span className="w4headmini" data-reading={read(f)} dangerouslySetInnerHTML={{ __html: mini }} />}
    </div>
  );
}

// ---------------------------------------------------------------- the closed pair: two folded bands
export function TwinPairClosed({ pair, depth, renderRange }: { pair: ClosedPair; depth: number; renderRange: (from: number, to: number, depth: number) => ReactNode[] }) {
  const session = useStore((s) => s.session)!;
  const read = useRead();
  const lines = useSheet(session).lines;
  const [open, setOpen] = useState<[boolean, boolean]>([false, false]);
  const concl = lines[pair.r1[1]]!.formula;
  const sealArt = useArt(concl);
  const concR = read(concl);
  const seal = useMemo(() => (sealArt ? conclusionSealSvg({ content: sealArt, n: 1, ry: 22, maxRx: 52, locked: true, reading: concR }) : ''), [sealArt, concR]);
  const band = (side: 0 | 1) => {
    const [a, b] = side === 0 ? pair.r1 : pair.r2;
    const n = (side + 1) as 1 | 2;
    const expanded = open[side];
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
        aria-label={`Retort ${ROMAN[side]}, closed, steps ${stepNo(lines, a)} to ${stepNo(lines, b)}: from ${read(lines[a]!.formula)} to ${read(lines[b]!.formula)}. Press to ${expanded ? 'fold' : 'unfold'}.`}
        onClick={toggle}
        onKeyDown={toggle}
      >
        <span className="stopper" aria-hidden="true" />
        <div className="w4fold">
          <span className="w4rlabel">
            <Svg markup={retortSvg(n, 30, { closed: true })} />
            <span className="w4lbl2">
              <b>Retort {ROMAN[side]}</b>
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
 <div
      className={`w4twin w4closedpair ${pair.split ? 'w8closedsplit' : ''}`}
      data-or={pair.or}
      role="group"
      aria-label={pair.split ? `Rebis on ${read(pair.split)}, closed: both retorts end in ${read(concl)}` : `Twin Retorts on step ${stepNo(lines, pair.or)}, closed: both retorts end in ${read(concl)}`}
    >
      {pair.split ? <SplitHead split={pair.split} closed /> : <TwinHead orLine={pair.or} closed />}
      <div className="w4pair">
        {band(0)}
        <div className="w4clink" aria-hidden="true">
          <span className="w4clink-h" dangerouslySetInnerHTML={{ __html: closedPairChainSvg('h', 40) }} />
          <span className="w4clink-v" dangerouslySetInnerHTML={{ __html: closedPairChainSvg('v', 34) }} />
        </div>
        {band(1)}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- the ∨ line while its retorts are open
/** the dumbbell with I / II tags on its bulbs (the active retort's tag gold) */
export function TaggedOrArt({ f, active }: { f: Formula; active: 1 | 2 }) {
  const deciphered = useDeciphered();
  const flat = useOrderFree();
  const markup = useMemo(() => {
    const st: Style = { ...SHEET, deciphered };
    const node = nodeOf(f, flat);
    if (node.t !== 'or') return svgFor(node, st).markup;
    return taggedOrSvg(svgFor(node, st), dumbbellBulbs(node, st), { active });
  }, [key(f), deciphered, flat, active]);
  return <Svg markup={markup} reading={readFormula(f, deciphered, true, { flat: !!flat })} />;
}

/** the note under the ∨ line's reading, and the chip on its edge on narrow screens */
export function SourceNote() {
  return (
    <span className="w4srcnote">
      <Svg markup={retortTagSvg(1, 16)} />
      <Svg markup={retortTagSvg(2, 16)} />
      <span>open in Twin Retorts below</span>
    </span>
  );
}
export function SourceChip() {
  return (
    <span className="w4srcchip" aria-hidden="true">
      <Svg markup={retortTagSvg(1, 14)} />
      <Svg markup={retortTagSvg(2, 14)} />
      in Twin Retorts ↓
    </span>
  );
}

/** the retort tag shown inline in a starting line's source ("(I) starts with bulb I of line N") */
export function StartTag({ n }: { n: 1 | 2 }) {
  return <Svg markup={retortTagSvg(n, 16)} className="art w4tagwrap" />;
}

/**
 * The faint gutter connectors: from each Twin Retorts' ∨ line, down the sheet's left gutter, into the
 * pair's header. Gold while the pair is open, dull once closed. Measured after layout; decorative.
 */
export function SourceConnectors({ sheet, version }: { sheet: React.RefObject<HTMLDivElement | null>; version: string }) {
  const [paths, setPaths] = useState<{ top: number; h: number; y0: number; y1: number; closed: boolean; w: number }[]>([]);
  useLayoutEffect(() => {
    const el = sheet.current;
    if (!el) return;
    const measure = () => {
      const box = el.getBoundingClientRect();
      const gut = parseFloat(getComputedStyle(el).getPropertyValue('--gut')) || 20;
      const out: typeof paths = [];
      el.querySelectorAll<HTMLElement>('.w4twin[data-or]').forEach((tw) => {
        const row = el.querySelector<HTMLElement>(`.row[data-line="${tw.dataset.or}"]`);
        const head = tw.querySelector<HTMLElement>('.w4twin-head');
        if (!row || !head) return;
        const r = row.getBoundingClientRect();
        const hh = head.getBoundingClientRect();
        const top = r.top - box.top;
        const y0 = r.height / 2;
        const y1 = hh.top - box.top + hh.height / 2 - top;
        if (y1 > y0) out.push({ top, h: y1 + 8, y0, y1, closed: tw.classList.contains('w4closedpair'), w: gut });
      });
      setPaths((p) => (JSON.stringify(p) === JSON.stringify(out) ? p : out));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [version]);
  return (
    <>
      {paths.map((p, i) => (
        <div key={i} className="w4srcslot" style={{ top: p.top, width: p.w, height: p.h }} dangerouslySetInnerHTML={{ __html: twinSourceBracketSvg(p.h, { y0: p.y0, y1: p.y1, w: p.w, closed: p.closed }) }} />
      ))}
    </>
  );
}
