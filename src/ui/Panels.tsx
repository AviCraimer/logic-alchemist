import { type ReactNode, useEffect, useRef, useState } from 'react';
import { type Formula, atomsOf, equals, key, subformulas } from '../core/formula';
import { strategyHint } from '../core/game';
import { RECIPES, freeMetas } from '../core/recipes';
import { FAMILY_NAME, type Family, INSTRUMENT, MATERIAL_NAME, type MaterialKey, SIGNS, atomFromKey, factParts, genericTest, readFormula } from '../core/world';
import { FORGERIES, levelById, LEVELS } from '../levels';
import { checkProof, justificationText } from '../core/proof';
import { current, recallable, useStore } from '../state/store';
import { FormulaArt, InstrIcon, Species, Star, Tag, useDeciphered } from './Art';
import { sourceName } from './ProofSheet';

// ---------------------------------------------------------------- modal shell
export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('button, [tabindex]')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [onClose]);
  return (
    <div className="scrim" onClick={onClose}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} ref={ref} onClick={(e) => e.stopPropagation()}>
        <div className="modalhead">
          <h2>{title}</h2>
          <button type="button" className="btn small" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Test (experiment, mode 1)
export function TestDialog({ initial }: { initial?: MaterialKey }) {
  const session = useStore((s) => s.session)!;
  const L = levelById(session.levelId)!;
  const setPanel = useStore((s) => s.setPanel);
  const runTest = useStore((s) => s.runTest);
  const addResult = useStore((s) => s.addTestResult);
  const record = useStore((s) => s.recordFact);
  const [mat, setMat] = useState<MaterialKey | null>(initial ?? (L.materials.length === 1 ? (L.materials[0] as MaterialKey) : null));
  const [result, setResult] = useState<{ fam: Family; fact: Formula | null } | null>(null);
  const left = L.supply - current(session).supplyUsed;
  const close = () => setPanel(null);
  const run = (fam: Family) => {
    if (!mat) return;
    if (!runTest()) return;
    const fact = genericTest(mat, fam);
    if (fact) record(fact);
    setResult({ fam, fact });
  };
  return (
    <Modal title="Run a test" onClose={close}>
      {L.tests.length === 0 ? (
        <p className="muted">No instruments on this bench. Everything you need is already in your codex or on the sheet.</p>
      ) : result ? (
        result.fact ? (
          <div className="discovery">
            <span className="kicker">New fact discovered</span>
            <FormulaArt f={result.fact} unit={70} />
            <span className="big">{readFormula(result.fact)}</span>
            <span className="muted">Saved to {MATERIAL_NAME[mat!]}’s page in your codex.</span>
            <div className="btnrow">
              <button type="button" className="btn primary" onClick={() => addResult(result.fact!, result.fam)}>
                Add as line {current(session).lines.length + 1}
              </button>
              <button type="button" className="btn" onClick={() => setResult(null)} disabled={left <= 0}>
                Keep testing
              </button>
            </div>
          </div>
        ) : (
          <div className="discovery">
            <span className="kicker">No result</span>
            <p>
              The {INSTRUMENT[result.fam]} shows nothing for {MATERIAL_NAME[mat!]}. A “no” cannot be written down yet: that needs the smoked bell jar,
              later in your training.
            </p>
            <button type="button" className="btn" onClick={() => setResult(null)}>
              Back
            </button>
          </div>
        )
      ) : (
        <>
          <p className="muted">
            Tests left in this level: <b>{left}</b>. A test costs one from the supply, even if you don’t add its result as a line.
          </p>
          <h3>1 · A material on the bench</h3>
          <div className="choices">
            {L.materials.map((m) => (
              <button key={m} type="button" className={`matbtn ${mat === m ? 'on' : ''}`} onClick={() => setMat(m as MaterialKey)} aria-pressed={mat === m}>
                <Species k={m} size={52} />
                <span>{MATERIAL_NAME[m as MaterialKey]}</span>
              </button>
            ))}
          </div>
          <h3>2 · An instrument</h3>
          <div className="choices col">
            {L.tests.map((fam) => (
              <button key={fam} type="button" className="instbtn" disabled={!mat || left <= 0} onClick={() => run(fam)}>
                <InstrIcon k={fam} size={30} color="#F2C46D" />
                <span className="grow">
                  <b>{INSTRUMENT[fam]}</b>
                  <span className="muted small">tests {FAMILY_NAME[fam]}</span>
                </span>
              </button>
            ))}
          </div>
        </>
      )}
    </Modal>
  );
}

// ---------------------------------------------------------------- Recall (known-facts popover)
export function RecallDialog({ initial }: { initial?: MaterialKey }) {
  const session = useStore((s) => s.session)!;
  const codex = useStore((s) => s.progress.codex);
  const L = levelById(session.levelId)!;
  const setPanel = useStore((s) => s.setPanel);
  const recall = useStore((s) => s.recall);
  const deciphered = useDeciphered();
  const known = recallable(L, codex);
  const mats = [...new Set([...L.materials, ...known.map((f) => factParts(f.kind === 'not' ? f.arg : f)?.material).filter(Boolean) as string[]])];
  const [mat, setMat] = useState<string>(initial ?? L.materials[0] ?? mats[0] ?? 'cit');
  const facts = known.filter((f) => factParts(f.kind === 'not' ? f.arg : f)?.material === mat);
  return (
    <Modal title="Recall a known fact" onClose={() => setPanel(null)}>
      <p className="muted">Add a fact you found earlier. It costs no test and is justified as “Recall”. Facts carry over between levels: a material always has the same properties.</p>
      <div className="choices" role="tablist" aria-label="Materials">
        {mats.map((m) => (
          <button key={m} type="button" role="tab" aria-selected={mat === m} className={`matbtn ${mat === m ? 'on' : ''}`} onClick={() => setMat(m)}>
            <Species k={m} size={40} />
            <span>{MATERIAL_NAME[m as MaterialKey]}</span>
          </button>
        ))}
      </div>
      {L.tests.length > 0 && current(session).supplyUsed < L.supply && (
        <button type="button" className="btn small" onClick={() => setPanel('test')}>
          Run a test instead
        </button>
      )}
      <ul className="factlist">
        {facts.length === 0 && <li className="muted">Nothing known about {MATERIAL_NAME[mat as MaterialKey]} yet.</li>}
        {facts.map((f) => {
          const p = factParts(f.kind === 'not' ? f.arg : f)!;
          return (
            <li key={key(f)}>
              <Tag family={p.family} value={p.value} size={36} />
              <span className="grow">
                <b>{readFormula(f, deciphered)}</b>
                <span className="muted small">{FAMILY_NAME[p.family]}</span>
              </span>
              <button type="button" className="btn small" onClick={() => recall(f, p.family)}>
                + Add as line
              </button>
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}

// ---------------------------------------------------------------- Old book
export function BookDialog() {
  const session = useStore((s) => s.session)!;
  const L = levelById(session.levelId)!;
  const setPanel = useStore((s) => s.setPanel);
  const addPage = useStore((s) => s.addBookPage);
  const deciphered = useDeciphered();
  const st = current(session);
  return (
    <Modal title={L.world === 3 ? 'Liber de Igne Secreto is open' : 'An old book is open'} onClose={() => setPanel(null)} wide>
      <p className="muted">Each page you add becomes a line on your sheet. Pages always go on the outermost sheet: if a seal is open, the page lands just above it.</p>
      <ul className="factlist book">
        {L.book.map((f) => {
          const added = st.lines.some((l) => l.source.kind === 'book' && equals(l.formula, f));
          return (
            <li key={key(f)}>
              <span className="wide">
                <FormulaArt f={f} />
              </span>
              <span className="grow">{readFormula(f, deciphered)}</span>
              <button type="button" className="btn small" disabled={added} onClick={() => addPage(f)}>
                {added ? 'on the sheet' : 'Add the premise'}
              </button>
            </li>
          );
        })}
      </ul>
      {L.book.some((f) => atomsOf(f).some((a) => a.kind === 'sign' && !deciphered.has(a.key))) && (
        <p className="muted small">
          Symbols like {L.book.flatMap((f) => atomsOf(f)).filter((a) => a.kind === 'sign').map((a) => (a.kind === 'sign' ? SIGNS[a.key]!.glyph : '')).join(' ')} are
          undeciphered statements. Get one alone on a line, outside every seal, to read it.
        </p>
      )}
    </Modal>
  );
}

// ---------------------------------------------------------------- Seal picker (B1) and free-choice picker (B2)
function candidates(goal: Formula, lines: Formula[], known: Formula[], book: Formula[]): { suggested: Formula[]; other: Formula[] } {
  const suggested: Formula[] = [];
  const add = (arr: Formula[], f: Formula) => {
    if (!arr.some((g) => equals(g, f)) && !suggested.some((g) => equals(g, f))) arr.push(f);
  };
  for (const s of subformulas(goal)) {
    if (s.kind === 'imp') add(suggested, s.left);
    if (s.kind === 'not') add(suggested, s.arg);
  }
  const other: Formula[] = [];
  for (const f of [...lines, ...book, ...known]) for (const s of subformulas(f)) if (s.kind !== 'bot') add(other, s);
  return { suggested, other };
}

export function SealPicker() {
  const session = useStore((s) => s.session)!;
  const codex = useStore((s) => s.progress.codex);
  const L = levelById(session.levelId)!;
  const setPanel = useStore((s) => s.setPanel);
  const openWith = useStore((s) => s.openSealWith);
  const st = current(session);
  const { suggested, other } = candidates(L.goal, st.lines.map((l) => l.formula), recallable(L, codex), L.book);
  return (
    <Modal title="What do you seal in the flask?" onClose={() => setPanel(null)} wide>
      <p className="muted">The sealed fact is an assumption: inside the seal you may use it, but nothing made inside can leave. To make “if A then B”, seal A.</p>
      <FormulaList title="Suggested from the goal" items={suggested} onPick={openWith} action="Seal this" />
      <FormulaList title="Other parts of the sheet, the book and known facts" items={other} onPick={openWith} action="Seal this" />
    </Modal>
  );
}

export function ChoosePicker() {
  const session = useStore((s) => s.session)!;
  const codex = useStore((s) => s.progress.codex);
  const L = levelById(session.levelId)!;
  const setPanel = useStore((s) => s.setPanel);
  const chooseFree = useStore((s) => s.chooseFree);
  const st = current(session);
  if (!session.card) return null;
  const metas = freeMetas(RECIPES[session.card], session.makeIndex ?? 0);
  const m = metas.find((x) => !session.free[x]);
  if (!m) return null;
  const { suggested, other } = candidates(L.goal, st.lines.map((l) => l.formula), recallable(L, codex), L.book);
  return (
    <Modal title="Choose what goes in the dotted slot" onClose={() => setPanel(null)} wide>
      <FormulaList title="From the goal" items={[...suggested, ...subformulas(L.goal)].filter((f, i, a) => a.findIndex((g) => equals(g, f)) === i)} onPick={(f) => chooseFree(m, f)} action="Choose" />
      <FormulaList title="Anything else you have seen" items={other} onPick={(f) => chooseFree(m, f)} action="Choose" />
    </Modal>
  );
}

function FormulaList({ title, items, onPick, action }: { title: string; items: Formula[]; onPick: (f: Formula) => void; action: string }) {
  const deciphered = useDeciphered();
  if (items.length === 0) return null;
  return (
    <>
      <h3>{title}</h3>
      <ul className="factlist">
        {items.map((f) => (
          <li key={key(f)}>
            <span className="wide">
              <FormulaArt f={f} />
            </span>
            <span className="grow">{readFormula(f, deciphered)}</span>
            <button type="button" className="btn small" onClick={() => onPick(f)}>
              {action}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

// ---------------------------------------------------------------- hints (three tiers, only when asked)
export function HintPanel() {
  const session = useStore((s) => s.session)!;
  const L = levelById(session.levelId)!;
  const setPanel = useStore((s) => s.setPanel);
  const take = useStore((s) => s.takeHint);
  const t = session.hintTier;
  const firstCard = L.solution.find((l) => l.source.kind === 'rule' || l.source.kind === 'assume');
  return (
    <Modal title="Hints" onClose={() => setPanel(null)}>
      <p className="muted small">Any hint removes the third star. Hints never block progress.</p>
      <ol className="hints">
        <li className={t >= 1 ? '' : 'locked'}>
          <b>Strategy.</b> {t >= 1 ? strategyHint(L.goal) : '…'}
        </li>
        <li className={t >= 2 ? '' : 'locked'}>
          <b>Tactic.</b> {t >= 2 ? `${L.hint}${firstCard ? ' The recipe box (or the Hermetic Seal on your bench) points at a move you will need.' : ''}` : '…'}
        </li>
        <li className={t >= 3 ? '' : 'locked'}>
          <b>Next move.</b> {t >= 3 ? 'The next line of a model proof is drawn in outline at the bottom of your sheet.' : '…'}
        </li>
      </ol>
      <div className="btnrow">
        {t < 3 && (
          <button type="button" className="btn primary" onClick={take}>
            {t === 0 ? 'Show a hint' : 'Show the next hint'}
          </button>
        )}
        <button type="button" className="btn" onClick={() => setPanel(null)}>
          Back to the bench
        </button>
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------- win
export function WinOverlay() {
  const session = useStore((s) => s.session)!;
  const progress = useStore((s) => s.progress);
  const open = useStore((s) => s.openLevel);
  const toSelect = useStore((s) => s.toLevelSelect);
  const restart = useStore((s) => s.restart);
  const undo = useStore((s) => s.undo);
  const L = levelById(session.levelId)!;
  const lines = current(session).lines.length;
  const got = lines > L.par ? 1 : session.hintTier > 0 ? 2 : 3;
  const idx = LEVELS.findIndex((l) => l.id === L.id);
  const next = LEVELS[idx + 1];
  const deciphered = useDeciphered();
  return (
    <div className="winbar" role="region" aria-label="Level complete">
      <div className="winstars" aria-label={`${got} of 3 stars`}>
        {[1, 2, 3].map((i) => (
          <Star key={i} on={i <= got} size={30} />
        ))}
      </div>
      <div className="grow">
        <b className="wintitle">Goal reached: {readFormula(L.goal, deciphered)}</b>
        <span className="muted">
          {lines} {lines === 1 ? 'line' : 'lines'} · par {L.par}
          {lines > L.par ? ' · can you do it in fewer?' : session.hintTier > 0 ? ' · at par, with a hint' : ' · at par, no hints'}
          {progress.levels[L.id] && progress.levels[L.id]!.stars > got ? ` · best: ${progress.levels[L.id]!.stars}★` : ''}
        </span>
      </div>
      <button type="button" className="btn" onClick={undo}>
        Undo
      </button>
      <button type="button" className="btn" onClick={restart}>
        Replay
      </button>
      {next ? (
        <button type="button" className="btn primary" onClick={() => open(next.id)} autoFocus>
          Next: {next.id} {next.title}
        </button>
      ) : (
        <button type="button" className="btn primary" onClick={toSelect} autoFocus>
          Back to the levels
        </button>
      )}
    </div>
  );
}

export function Toast() {
  const fb = useStore((s) => s.session?.feedback);
  const dismiss = useStore((s) => s.dismissFeedback);
  const notebook = useStore((s) => s.progress.deciphered.filter((k) => k in SIGNS).length);
  useEffect(() => {
    if (!fb || fb.kind === 'mismatch') return;
    const t = setTimeout(dismiss, fb.kind === 'note' ? 3500 : 9000);
    return () => clearTimeout(t);
  }, [fb, dismiss]);
  if (!fb) return null;
  if (fb.kind === 'mismatch') {
    const msg =
      fb.why.kind === 'outOfReach'
        ? 'Sealed: that row is inside a closed flask.'
        : fb.why.kind === 'notASeal'
          ? 'This ingredient needs a seal: click a row inside an indented flask.'
          : fb.why.kind === 'sealTooShort'
            ? 'A seal cannot close on its own first line. Use Pelican to repeat it.'
            : 'Won’t seat.';
    return (
      <div className="sr-only" role="status" aria-live="assertive">
        {msg}
      </div>
    );
  }
  if (fb.kind === 'decipher') {
    const s = SIGNS[fb.sign]!;
    return (
      <div className="toast gold" role="status" aria-live="polite">
        <b>Deciphered! {s.glyph}</b> means “{readFormula(atomFromMeans(s.means))}”. Notebook {notebook}/16.
        <button type="button" className="btn small" onClick={dismiss}>
          OK
        </button>
      </div>
    );
  }
  return (
    <div className={`toast ${fb.kind === 'archivist' ? 'archivist' : ''}`} role="status" aria-live="polite">
      {fb.kind === 'archivist' && <b>The Archivist: </b>}
      {fb.text}
      <button type="button" className="btn small" onClick={dismiss}>
        OK
      </button>
    </div>
  );
}

const atomFromMeans = (m: string) => atomFromKey(m);

// ---------------------------------------------------------------- the Forger's proof (board B4), shown before 3.8
export function ForgeryScreen() {
  const session = useStore((s) => s.session)!;
  const setForgery = useStore((s) => s.setForgery);
  const deciphered = useDeciphered();
  const lines = FORGERIES[session.levelId]!;
  const bad = checkProof(lines).map((d) => d.line);
  const [tapped, setTapped] = useState<number | null>(null);
  const spotted = session.forgery === 'spotted';
  const tap = (i: number) => {
    setTapped(i);
    if (bad.includes(i)) setForgery('spotted');
  };
  const sealStart = lines.findIndex((l) => l.source.kind === 'assume');
  const leak = bad[0] ?? -1;
  const leakFrom = lines[leak]?.source.kind === 'rule' ? (lines[leak]!.source as { lines: readonly number[] }).lines[0]! : -1;
  return (
    <div className="scrim">
      <div className="modal wide forgery" role="dialog" aria-modal="true" aria-label="The Forger's decipherment">
        <div className="modalhead">
          <h2>
            <ForgerMask /> The Forger’s “decipherment”
          </h2>
          <span className="small gold">Tap the line that cheats</span>
        </div>
        <p className="muted small">The Forger claims to have read the sign. Lines 2–3 sit inside a Hermetic Seal: there the Forger only supposes the sealed fact. One line breaks the rules of the seal.</p>
        <div className="sheet">
          {(() => {
            const row = (l: (typeof lines)[number], i: number) => (
              <div key={`${i}-${tapped === i ? tapped : ''}`} className={['row', tapped === i ? (bad.includes(i) ? 'caught' : 'fog') : ''].join(' ')}>
                <button type="button" className="rowbtn" onClick={() => tap(i)} disabled={spotted} aria-label={`Line ${i + 1}: ${readFormula(l.formula, deciphered)}, ${justificationText(lines, i)}, ${sourceName(l)}`}>
                  <span className="num">{i + 1}</span>
                  <span className="formula">
                    <FormulaArt f={l.formula} labelled={false} />
                  </span>
                  <span className="say">{i === sealStart ? 'sealed' : readFormula(l.formula, deciphered)}</span>
                  <span className="just">
                    <span className="rule">{justificationText(lines, i)}</span>
                    <span className="rname">{sourceName(l)}</span>
                  </span>
                </button>
              </div>
            );
            // group the lines inside the seal into a drawn (closed) Hermetic Seal, like the proof sheet
            const out: ReactNode[] = [];
            for (let i = 0; i < lines.length; ) {
              if (lines[i]!.depth > 0) {
                let j = i;
                while (j < lines.length && lines[j]!.depth > 0) j++;
                const hyp = lines[i]!.formula;
                out.push(
                  <section key={`seal-${i}`} className="seal d1 closedseal" aria-label={`Closed seal, lines ${i + 1} to ${j}, assuming ${readFormula(hyp, deciphered)}`}>
                    <span className="stopper" aria-hidden="true" />
                    <div className="sealrows">{lines.slice(i, j).map((l, k) => row(l, i + k))}</div>
                  </section>,
                );
                i = j;
              } else {
                out.push(row(lines[i]!, i));
                i++;
              }
            }
            return out;
          })()}
        </div>
        <p className="forgerynote" aria-live="polite">
          {spotted
            ? `Caught! Line ${leak + 1} uses ${sourceName(lines[leak]!)} to copy line ${leakFrom + 1} out of a seal that is already closed. Line ${leakFrom + 1} only holds while the seal's assumption is supposed, so a fact made inside a sealed flask stays inside it.`
            : tapped !== null
              ? `Line ${tapped + 1} follows the rules. Look for a line that uses something it cannot reach.`
              : ' '}
        </p>
        <div className="btnrow">
          <button type="button" className="btn primary" disabled={!spotted} onClick={() => setForgery('done')}>
            Now decipher it honestly
          </button>
        </div>
      </div>
    </div>
  );
}

function ForgerMask() {
  return (
    <svg width="34" height="34" viewBox="0 0 44 44" aria-hidden="true" style={{ display: 'inline-block', verticalAlign: 'middle' }}>
      <path d="M4 16Q22 6 40 16Q40 30 30 34Q22 30 14 34Q4 30 4 16Z" fill="#2A2238" stroke="#B9A0FF" strokeWidth="2" />
      <ellipse cx="15" cy="20" rx="4" ry="2.6" fill="#B9A0FF" />
      <ellipse cx="29" cy="20" rx="4" ry="2.6" fill="#B9A0FF" />
    </svg>
  );
}
