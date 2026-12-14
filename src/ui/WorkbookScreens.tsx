/**
 * Opus 10.1 Tome Tinkering, the workbook (TINKER-DESIGN.md; PREDICATE-PROPOSAL §9.10): no goal, no par, no stars.
 *  - WorkbookBar: in place of the goal bar: the workbook mark, the kick and note, and Close the workbook.
 *  - Quill: in a 36 px gutter at the right of each step: ready (gold), drafted (a loose leaf), struck (with the reason).
 *  - DraftTray, "Loose leaves": the statements set aside, each with Put back.
 *  - CloseWorkbook: choose the leaves to inscribe (scrap pages first when the tome is full); the facts deduced go to
 *    the codex either way. LeaveWorkbook: leaving without closing keeps nothing, so it asks first.
 */
import { useState } from 'react';
import { INSCRIBE_REASONS, WORKBOOK_COPY, leafSvg, quillSvg, workbookTileSvg } from '../art/qTinker';
import { key } from '../core/formula';
import { readFormula } from '../core/world';
import { parse } from '../core/parse';
import { type QuillView, TOME_CAP, activePages, countedOf, countsAs, INSCRIBE_WHY, pageFormula, quillOf, roman } from '../levels/tome';
import { factsLearned } from '../core/game';
import { current, useStore } from '../state/store';
import { FormulaArt } from './Art';
import { Modal } from './Panels';
import { stepNo } from '../core/proof';

const Html = ({ html, cls = 'art' }: { html: string; cls?: string }) => <span className={cls} aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />;

export const quillWhy = (q: QuillView): string =>
  q.state !== 'struck' ? '' : q.why === 'onPage' ? INSCRIBE_WHY.onPage : q.why === 'untrusted' ? INSCRIBE_WHY.untrusted : INSCRIBE_REASONS[q.why];

export function WorkbookBar() {
  const setPanel = useStore((s) => s.setPanel);
  const n = useStore((s) => (s.session?.drafts ?? []).length);
  return (
    <div className="q10wbbar" role="group" aria-label="Workbook">
      <Html html={workbookTileSvg(40)} cls="art q10wbmark" />
      <span className="q10wbtext">
        <b className="q10wbkick">{WORKBOOK_COPY.barKick}</b>
        <span className="q10wbnote">{WORKBOOK_COPY.barNote}</span>
      </span>
      <button type="button" className="btn primary q10wbclose" onClick={() => setPanel('workbook')}>
        {WORKBOOK_COPY.close}
        {n > 0 && <span className="q10pill">{n}</span>}
      </button>
    </div>
  );
}

/** the quill in a step's gutter (book and tome steps keep an empty gutter, so the rows align) */
export function Quill({ row }: { row: number }) {
  const session = useStore((s) => s.session)!;
  const tome = useStore((s) => s.progress.tome);
  const toggle = useStore((s) => s.toggleDraft);
  const note = useStore((s) => s.noteWhy);
  const lines = current(session).lines;
  const q = quillOf(lines, row, tome, session.drafts ?? []);
  if (!q) return <span className="q10quillgap" aria-hidden="true" />;
  const n = stepNo(lines, row);
  const why = quillWhy(q);
  const label =
    q.state === 'ready' ? `Set step ${n} aside for your tome` : q.state === 'drafted' ? `Step ${n} is a loose leaf: put it back` : `Step ${n} cannot be inscribed: ${why}`;
  return (
    <button
      type="button"
      className={`q10quill ${q.state}`}
      aria-label={label}
      title={q.state === 'struck' ? why : label}
      aria-pressed={q.state === 'struck' ? undefined : q.state === 'drafted'}
      aria-disabled={q.state === 'struck' ? true : undefined}
      onClick={(e) => {
        e.stopPropagation();
        if (q.state === 'struck') note(why);
        else toggle(row);
      }}
    >
      <Html html={quillSvg(q.state, 22)} />
    </button>
  );
}

/** "Loose leaves": the statements set aside (under the bench; on phones the same drawer, below the proof) */
export function DraftTray() {
  const session = useStore((s) => s.session)!;
  const toggle = useStore((s) => s.toggleDraft);
  const [open, setOpen] = useState(true);
  const lines = current(session).lines;
  const leaves = (session.drafts ?? []).map((k) => lines.findIndex((l) => l.depth === 0 && key(l.formula) === k)).filter((i) => i >= 0);
  return (
    <section className={`q10tray${open ? ' open' : ''}`} aria-label={WORKBOOK_COPY.tray}>
      <button type="button" className="q10trayhead" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Html html={leafSvg(20, { count: leaves.length })} />
        <span>{WORKBOOK_COPY.tray}</span>
        <span className="q10pill">{leaves.length}</span>
        <span className="q10traytoggle" aria-hidden="true">
          {open ? '▾' : '▸'}
        </span>
      </button>
      {open &&
        (leaves.length === 0 ? (
          <p className="muted small q10trayempty">{WORKBOOK_COPY.trayEmpty}</p>
        ) : (
          <ul className="q10leaves">
            {leaves.map((i) => (
              <li key={i} className="q10leaf">
                <span className="q10leafno">step {stepNo(lines, i)}</span>
                <FormulaArt f={lines[i]!.formula} card unit={20} maxW={220} maxH={90} />
                <button type="button" className="btn small" onClick={() => toggle(i)} aria-label={`Put back step ${stepNo(lines, i)}`}>
                  {WORKBOOK_COPY.trayRemove}
                </button>
              </li>
            ))}
          </ul>
        ))}
    </section>
  );
}

/** Close the workbook: the inscribe dialog (with the scrap picker when the tome is full) */
export function CloseWorkbook() {
  const session = useStore((s) => s.session)!;
  const tome = useStore((s) => s.progress.tome);
  const setPanel = useStore((s) => s.setPanel);
  const close = useStore((s) => s.closeWorkbook);
  const lines = current(session).lines;
  const leaves = (session.drafts ?? []).filter((k) => lines.some((l) => l.depth === 0 && key(l.formula) === k));
  const [chosen, setChosen] = useState<string[]>(leaves);
  const [scraps, setScraps] = useState<string[]>([]);
  const active = activePages(tome);
  const free = TOME_CAP - active.length + scraps.length;
  const over = Math.max(0, chosen.length - free);
  const facts = factsLearned(current(session));
  const counted = countedOf(tome).map((c) => parse(c));
  const toggle = (k: string) => setChosen((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c, k]));
  const toggleScrap = (id: string) => setScraps((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  return (
    <Modal title={WORKBOOK_COPY.closeTitle} onClose={() => setPanel(null)} wide>
      <p className="muted small">{WORKBOOK_COPY.closeBody}</p>
      {facts.length > 0 && (
        <p className="small q10facts">
          To your codex: {facts.length} {facts.length === 1 ? 'fact' : 'facts'} ({facts.slice(0, 3).map((f) => readFormula(f)).join('; ')}
          {facts.length > 3 ? '; …' : ''}).
        </p>
      )}
      {leaves.length === 0 ? (
        <p className="muted">{WORKBOOK_COPY.trayEmpty}</p>
      ) : (
        <ul className="q10closelist">
          {leaves.map((k) => {
            const f = parse(k);
            const why = countsAs(f, counted);
            return (
              <li key={k}>
                <label className="q10closeitem">
                  <input type="checkbox" checked={chosen.includes(k)} onChange={() => toggle(k)} />
                  <FormulaArt f={f} card unit={20} maxW={260} maxH={90} />
                  <span className="small">
                    {readFormula(f)}
                    {why === 'padding' && <em className="muted"> · one step from a page: it does not raise your count</em>}
                    {why === 'again' && <em className="muted"> · already counted</em>}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      )}
      {chosen.length > TOME_CAP - active.length && (
        <section className="q10full" aria-label={WORKBOOK_COPY.fullTitle}>
          <h3>{WORKBOOK_COPY.fullTitle}</h3>
          <p className="muted small">{WORKBOOK_COPY.fullBody}</p>
          <ul className="q10closelist">
            {active.map((p, i) => (
              <li key={p.id}>
                <label className="q10closeitem">
                  <input type="checkbox" checked={scraps.includes(p.id)} onChange={() => toggleScrap(p.id)} aria-label={`Scrap page ${roman(i + 1)}`} />
                  <span className="q10pageno">{roman(i + 1)}</span>
                  <FormulaArt f={pageFormula(p)} card unit={18} maxW={220} maxH={70} />
                  <span className="muted small">
                    {p.cited.length === 1 ? 'used in 1 win' : `used in ${p.cited.length} wins`}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          {over > 0 && <p className="small q10over">Scrap {over} more {over === 1 ? 'page' : 'pages'} to make room, or untick a leaf.</p>}
        </section>
      )}
      <div className="btnrow">
        <button type="button" className="btn" onClick={() => close({ inscribe: [], scrap: [] })}>
          {WORKBOOK_COPY.closeNone}
        </button>
        <button type="button" className="btn primary" disabled={chosen.length === 0 || over > 0} onClick={() => close({ inscribe: chosen, scrap: scraps })}>
          {WORKBOOK_COPY.closeAct.replace('{n}', String(chosen.length)).replace(/ pages$/, chosen.length === 1 ? ' page' : ' pages')}
        </button>
      </div>
    </Modal>
  );
}

/** leaving the workbook without closing it keeps nothing: asked first */
export function LeaveWorkbook() {
  const setPanel = useStore((s) => s.setPanel);
  const toLevelSelect = useStore((s) => s.toLevelSelect);
  return (
    <Modal title={WORKBOOK_COPY.close} onClose={() => setPanel(null)}>
      <p>{WORKBOOK_COPY.leaveWarn}</p>
      <div className="btnrow">
        <button type="button" className="btn" onClick={() => (setPanel(null), toLevelSelect())}>
          Leave
        </button>
        <button type="button" className="btn primary" onClick={() => setPanel('workbook')}>
          {WORKBOOK_COPY.close}
        </button>
      </div>
    </Modal>
  );
}

/** the level list's line for 10.1: "n inscribed · no goal", and the badge when new tools arrived */
export const inscribedLabel = (n: number) => `${WORKBOOK_COPY.inscribed.replace('{n}', String(n))} · no goal`;
