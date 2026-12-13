/**
 * Opus 9 (M4): THE TOME's screens (levels/tome.ts; art and words from q9Opus: tomeTileSvg, tomeSpineSvg, tomeCoverSvg,
 * TOME_COPY; quills from qTinker).
 *  - TomeTile: its bench tile (Book · Tome · Hermetic Seal · Alkahest · speaker · stones).
 *  - TomeDialog: the pages. In a level: "Add to the sheet" (a TOME line), greyed with the reason where a page may not
 *    be cited. In the Library: scrap a page, recover a scrapped one.
 *  - TomeInscribe: on the win bar, the won sheet's lines that may be inscribed, each with its quill (full tome: choose
 *    a page to scrap for it).
 *  - TomeGift: after the first win of 9.6, the blank tome is handed over ("This one is yours. Write it down.") and the
 *    goal is offered as page I.
 *  - MasterStamp: under par with a page of your own.
 */
import { useEffect, useRef, useState } from 'react';
import { eqFor, equals } from '../core/formula';
import { readFormula } from '../core/world';
import { levelById } from '../levels';
import { TOME_NAME } from '../levels/opus9';
import { INSCRIBE_WHY, PAGE_BLOCK, TOME_CAP, activePages, inscribable, inscribeWhy, pageBlock, pageFormula, roman, scrappedPages, type TomePage } from '../levels/tome';
import { TOME_COPY, tomeCoverSvg, tomeTileSvg } from '../art/q9Opus';
import { quillMarkup, quillSvg } from '../art/qTinker';
import { current, useStore } from '../state/store';
import { FormulaArt } from './Art';
import { Modal } from './Panels';

const Html = ({ html, cls = '' }: { html: string; cls?: string }) => <span className={`art ${cls}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />;

/** the Master's stamp: a gold ring with the quill (under par with a page of your own) */
export function masterStampSvg(size = 40): string {
  const ring = `<circle cx="20" cy="20" r="17.5" fill="#2A2233" stroke="#F2C46D" stroke-width="2.4"/><circle cx="20" cy="20" r="13.8" fill="none" stroke="#F2C46D" stroke-width=".8" stroke-dasharray="1.6 1.6"/>`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true" focusable="false" style="display:block;overflow:visible">${ring}${quillMarkup(8, 8, 24, 'ready')}</svg>`;
}
export function MasterStamp({ size = 40 }: { size?: number }) {
  return <span className="art q9master" role="img" aria-label="Master’s stamp: under par with a page of your own" dangerouslySetInnerHTML={{ __html: masterStampSvg(size) }} />;
}

/** the bench tile: shown when the tome is open in this attempt */
export function TomeTile() {
  const setPanel = useStore((s) => s.setPanel);
  const tome = useStore((s) => s.progress.tome);
  const won = useStore((s) => s.session?.won ?? false);
  const n = activePages(tome).length;
  return (
    <button type="button" data-coach="bench:tome" className="benchcard q9tometile" onClick={() => setPanel('tome')} disabled={won} aria-label={`${TOME_NAME}: your tome, ${n} of ${TOME_CAP} pages`}>
      <Html html={tomeTileSvg(52)} />
      <span>{TOME_COPY.tile}</span>
    </button>
  );
}

function PageCard({ p, n, action }: { p: TomePage; n: number; action?: React.ReactNode }) {
  const f = pageFormula(p);
  const uses = p.cited.length;
  return (
    <li className={`q9page${p.state === 'scrapped' ? ' q9scrapped' : ''}`} data-page={p.id}>
      <span className="q9pagenum">{n > 0 ? roman(n) : '·'}</span>
      <span className="q9pageart">
        <FormulaArt f={f} unit={22} maxW={230} maxH={130} card labelled={false} />
      </span>
      <span className="q9pagesay">
        {readFormula(f)}
        <span className="q9pagemeta">
          proved in {p.level} · {p.lines} lines · {uses === 1 ? 'used in 1 win' : `used in ${uses} wins`}
        </span>
        {action}
      </span>
    </li>
  );
}

/** the tome's pages: in a level, add one to the sheet; in the Library (no level, or `manage`), scrap and recover */
export function TomeDialog({ onClose, manage = false }: { onClose: () => void; manage?: boolean }) {
  const tome = useStore((s) => s.progress.tome);
  const session = useStore((s) => s.session);
  const add = useStore((s) => s.addTomePage);
  const scrap = useStore((s) => s.scrapPage);
  const recover = useStore((s) => s.recoverPage);
  const L = session ? levelById(session.levelId) : undefined;
  const inLevel = !manage && !!session && !!L && session.tomeOpen && !session.won;
  const active = activePages(tome);
  const scrapped = scrappedPages(tome);
  const onSheet = new Set(session ? current(session).lines.flatMap((l) => (l.source.kind === 'tome' ? [l.source.page] : [])) : []);
  return (
    <Modal title={`${TOME_NAME} · ${TOME_COPY.gloss}`} onClose={onClose} wide>
      <div className="q9tome">
        <Html cls="q9tomecover" html={tomeCoverSvg(72)} />
        <p className="muted small">
          {active.length} of {TOME_CAP} pages.{' '}
          {inLevel ? 'Each page you add becomes a line on your sheet, above any open seal. Par never counts on your pages.' : TOME_COPY.unlockBody}
        </p>
      </div>
      {active.length === 0 && <p className="muted">{TOME_COPY.free}: inscribe a law from the win card of a level you have won.</p>}
      <ol className="q9pages">
        {active.map((p, i) => {
          const block = L ? pageBlock(p, L, eqFor(L.orderFree)) : null;
          const action = inLevel ? (
            <button type="button" className="btn small primary q9addpage" disabled={!!block || onSheet.has(p.id)} onClick={() => add(p.id)} title={block ? PAGE_BLOCK[block] : undefined}>
              {onSheet.has(p.id) ? 'On your sheet' : 'Add to the sheet'}
            </button>
          ) : manage ? (
            <button type="button" className="btn small q9scrap" onClick={() => scrap(p.id)}>
              {TOME_COPY.scrap}
            </button>
          ) : null;
          return (
            <PageCard
              key={p.id}
              p={p}
              n={i + 1}
              action={
                <>
                  {action}
                  {inLevel && block && <span className="q9block small">{PAGE_BLOCK[block]}</span>}
                </>
              }
            />
          );
        })}
      </ol>
      {manage && scrapped.length > 0 && (
        <>
          <h3 className="q9scraphead">{TOME_COPY.scrapped}</h3>
          <p className="muted small">{TOME_COPY.scrappedNote}</p>
          <ol className="q9pages">
            {scrapped.map((p) => (
              <PageCard
                key={p.id}
                p={p}
                n={0}
                action={
                  <button type="button" className="btn small q9recover" disabled={active.length >= TOME_CAP} onClick={() => recover(p.id)}>
                    {TOME_COPY.recover}
                  </button>
                }
              />
            ))}
          </ol>
        </>
      )}
      <div className="btnrow">
        <button type="button" className="btn" onClick={onClose}>
          Close the tome
        </button>
      </div>
    </Modal>
  );
}

/** on the win bar: the won sheet's lines that may go in the tome, each with its quill */
export function TomeInscribe() {
  const session = useStore((s) => s.session)!;
  const tome = useStore((s) => s.progress.tome);
  const inscribe = useStore((s) => s.inscribeLine);
  const [replacing, setReplacing] = useState<number | null>(null);
  const L = levelById(session.levelId)!;
  if (!tome || !session.won) return null;
  const lines = current(session).lines;
  const rows = inscribable(lines, tome, L.goal);
  // what this sheet already put in the tome
  const done = lines.map((_, i) => i).filter((i) => lines[i]!.depth === 0 && activePages(tome).some((p) => p.level === L.id && equals(pageFormula(p), lines[i]!.formula)));
  if (!rows.length && !done.length) return null;
  const full = activePages(tome).length >= TOME_CAP;
  return (
    <div className="q9inscribe" role="group" aria-label={`Inscribe in ${TOME_NAME}`}>
      <span className="q9inscribehead">
        <Html html={quillSvg('ready', 18)} /> {TOME_NAME}
      </span>
      {done.map((i) => (
        <span key={`d${i}`} className="q9inscribed small">
          <Html html={quillSvg('drafted', 16)} /> {readFormula(lines[i]!.formula)} · page {roman(activePages(tome).findIndex((p) => equals(pageFormula(p), lines[i]!.formula)) + 1)}
        </span>
      ))}
      {rows.map((i) => (
        <span key={i} className="q9inscribeline">
          <button type="button" className="btn small q9quill" onClick={() => (full ? setReplacing(i) : inscribe(i))} aria-label={`Inscribe line ${i + 1}: ${readFormula(lines[i]!.formula)}`}>
            <Html html={quillSvg('ready', 16)} /> Inscribe
          </button>
          <span className="small">
            line {i + 1}: {readFormula(lines[i]!.formula)}
          </span>
        </span>
      ))}
      {replacing !== null && (
        <Modal title="The tome is full" onClose={() => setReplacing(null)}>
          <p className="muted small">Twelve pages are written. Choose a page to scrap for this one: {TOME_COPY.scrappedNote}</p>
          <ol className="q9pages">
            {activePages(tome).map((p, k) => (
              <PageCard
                key={p.id}
                p={p}
                n={k + 1}
                action={
                  <button
                    type="button"
                    className="btn small q9replace"
                    onClick={() => {
                      inscribe(replacing, p.id);
                      setReplacing(null);
                    }}
                  >
                    Scrap it for the new page
                  </button>
                }
              />
            ))}
          </ol>
        </Modal>
      )}
    </div>
  );
}

/** why a line of a won sheet is not offered (tests and debugging) */
export const whyNot = inscribeWhy;
export { INSCRIBE_WHY };

/** after the first win of 9.6: the blank tome is handed over, and the goal offered as page I */
export function TomeGift({ onDone }: { onDone: () => void }) {
  const session = useStore((s) => s.session)!;
  const tome = useStore((s) => s.progress.tome);
  const inscribe = useStore((s) => s.inscribeLine);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('.autofocus')?.focus();
  }, []);
  const L = levelById(session.levelId)!;
  const lines = current(session).lines;
  const goalRow = lines.findIndex((l, i) => l.depth === 0 && equals(l.formula, L.goal) && inscribeWhy(lines, i, tome) === null);
  return (
    <div className="scrim">
      <div className="modal oneoff q9gift" role="dialog" aria-modal="true" aria-labelledby="q9gift-title" ref={ref}>
        <span className="w4kick">{TOME_COPY.unlockKick}</span>
        <h2 id="q9gift-title">{TOME_COPY.unlockTitle}</h2>
        <Html cls="q9giftcover" html={tomeCoverSvg(120)} />
        <p>
          <b>{TOME_NAME}</b>, {TOME_COPY.gloss}. {TOME_COPY.unlockBody}
        </p>
        <p className="muted small">It sits on your bench beside the book, and on your shelf. Par never counts on it; under par with a page of your own earns the Master’s stamp.</p>
        {goalRow >= 0 && (
          <p className="q9giftlaw">
            <FormulaArt f={L.goal} unit={22} maxW={280} maxH={140} labelled={false} />
          </p>
        )}
        <div className="btnrow">
          <button type="button" className="btn" onClick={onDone}>
            Not now
          </button>
          {goalRow >= 0 && (
            <button
              type="button"
              className="btn primary autofocus"
              onClick={() => {
                inscribe(goalRow);
                onDone();
              }}
            >
              {TOME_COPY.inscribe}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
