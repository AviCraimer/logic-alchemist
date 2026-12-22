import { type KeyboardEvent as ReactKeyboardEvent, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type Formula, equals, key } from '../core/formula';
import { FROZEN_REFUSAL, WET_REFUSAL, cursor, hiddensInReach, whiteOf } from '../core/game';
import { CHALLENGES, challengeOf } from '../levels/challenges';
import { challengeMarkSvg } from '../art/challengeMark';
import { SealBuilder } from './SealBuilder';
import { pickTickSvg, pickerHeadSvg } from '../art/w4Picker';
import { bundleIconSvg } from '../art/w4Instruments';
import { caputMortuumSvg } from '../art/caputMortuum';
import { type Tint, TINTS, discoveryRosetteSvg, fanfareSvg, tintedGlassSvg } from '../art/w5Value';
import { w8ToolIconSvg } from '../art/w8Tools';
import { darkChamberSvg, qualitiesTokenSvg, type Element as W6Element, type Quality } from '../art/w6Lunar';
import { forgerMaskIconSvg } from '../art/w5Forger';
import { SealTileArt } from './SealTileArt';
import { lineCount, stars, starsWhy, strategyHint, wetCount } from '../core/game';
import { WET_COPY, wetBlotSvg } from '../art/w7Ink';
import { shortTitle } from '../levels/opus7';
import { FAMILY_NAME, FAMILY_VALUES, type Family, INSTRUMENT, MATERIAL_NAME, type MaterialKey, SIGNS, UNARY, atomFromKey, factParts, genericTest, readFormula, scratchOf, truth } from '../core/world';
import { FORGERIES, FORGERY_DATA, levelById, LEVELS } from '../levels';
import { FORGERY_11, LETTERS } from '../levels/opus11';
import { letterIconSvg } from '../art/q11Letter';
import { ForgeryReveal } from './Opus11Story';
import { FORGERY_9 } from '../levels/opus9';
import { MasterStamp, TomeInscribe } from './TomeScreens';
import { WIN_LINES } from '../levels/opus5';
import { UnderParStamp } from './Opus5Screens';
import { checkProof, isUncounted, justificationText, stepNo } from '../core/proof';
import { current, decipheredNow, hintUsed, recallable, unwrittenResults, useStore } from '../state/store';
import { FormulaArt, InstrIcon, Species, Star, Tag, useDeciphered, useRead } from './Art';
import { sourceName } from './ProofSheet';
import { mismatchText } from './RecipeCard';
import { RECIPES } from '../core/recipes';
import { type CoachView, hasShowMeHow } from '../levels/tutorial';
import { newInstruments } from './World4Screens';
import { recallShown } from '../levels/whatsNew';
import { prefersReducedMotion } from './fireSequence';
import { CloseTip, CoachDock, onEscClose } from './Coach';
import { GridRowDiv } from './rowGrid';
import { SECRET_LEVEL, WET_WAY_CHALLENGE, proofWetWay, dryWayMarks } from '../levels/opus8';
import { secretShown } from './Opus8Screens';
import { WAYS_COPY, dryWayIcon, dryWayMarkSvg, wetWayIcon, wetWayMarkSvg } from './opus8Art';
import { courierRevealDue } from '../state/courier';

// ---------------------------------------------------------------- modal shell
export function Modal({ title, onClose, children, wide, closeCoach, coach }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean; closeCoach?: string; /** the Archivist's note docked under the title, if one is due here */ coach?: CoachView | null }) {
  const ref = useRef<HTMLDivElement>(null);
  // (the caller's onClose is new on every render: the focus is set once, on opening, and stays where the player puts it)
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('button, [tabindex]')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, []);
  return (
    <div className="scrim" onClick={onClose}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} ref={ref} onClick={(e) => e.stopPropagation()}>
        <div className="modalhead">
          <h2>{title}</h2>
          <button type="button" className="btn small" onClick={onClose} aria-label="Close" data-coach={closeCoach}>
            ✕
          </button>
        </div>
        {coach?.kind === 'tip' && coach.anchor === 'dialog' && <CoachDock view={coach} ink={false} />}
        {children}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- a stone on the bench: its tests and its known facts
/**
 * One dialog per stone (lead, Dec 11: everything that puts a line on the sheet lives on the bench). Tapping a stone
 * opens it: the instruments (always listed, with the tests left) and the facts already known about it (Recall, and
 * several at once from 4.7). A test's result replaces the lists until it is added or put back. `focus`: the section
 * brought into view first ('recall' from an old Recall entry point).
 */
export function StoneDialog({ initial, focus = 'test' }: { initial?: MaterialKey; focus?: 'test' | 'recall' }) {
  const session = useStore((s) => s.session)!;
  const L = levelById(session.levelId)!;
  const codex = useStore((s) => s.progress.codex);
  const setPanel = useStore((s) => s.setPanel);
  const runTest = useStore((s) => s.runTest);
  const addResult = useStore((s) => s.addTestResult);
  const record = useStore((s) => s.recordFact);
  const useInstrument = useStore((s) => s.useInstrument);
  const used = useStore((s) => s.progress.instrumentsUsed);
  const recall = useStore((s) => s.recall);
  const recallMany = useStore((s) => s.recallMany);
  const markSpot = useStore((s) => s.markSpot);
  const noteGlass = useStore((s) => s.noteGlass);
  const deciphered = useDeciphered();
  const read = useRead();
  const known = recallable(L, codex);
  const canRecall = recallShown(L);
  // the bench's stones, then (Recall only) any other stone whose facts are known
  const bench = (current(session).stones ?? L.materials) as MaterialKey[];
  const others = canRecall ? ([...new Set(known.flatMap((f) => scratchOf(f) ?? [materialOf(f) ?? '']).filter(Boolean))] as MaterialKey[]).filter((m) => !bench.includes(m)) : [];
    const [mat, setMatRaw] = useState<MaterialKey | null>(initial ?? (bench.length === 1 ? bench[0]! : (bench[0] ?? null)));
  // this attempt's results not yet on the sheet: opening the dialog on that stone shows its result again
  const unwritten = unwrittenResults(session);
  const [result, setResult] = useState<{ fam: Family; fact: Formula | null; again?: boolean; value?: boolean } | null>(() => {
    const u = unwritten.find((t) => materialOf(t.fact) === mat);
    return u ? { fam: u.family as Family, fact: u.fact, again: true } : null;
  });
  // several facts about one stone at once (from 4.7): the facts in the order ticked, left to right
  const [ticked, setTicked] = useState<Formula[]>([]);
  const setMat = (m: MaterialKey) => {
    setMatRaw(m);
    setTicked([]); // one stone only: switching stones clears the ticks
  };
  const left = L.supply - current(session).supplyUsed;
  const onBench = !!mat && bench.includes(mat);
  const close = () => setPanel(null);
  // the tutorial's steps follow what the dialog shows (not persisted)
  const setCoachFlags = useStore((s) => s.setCoachFlags);
  useEffect(() => {
    setCoachFlags({ testResult: !!result, ...(mat ? { material: mat } : {}) });
  }, [result, mat]);
  const factsRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (focus === 'recall') factsRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, []);
  const run = (fam: Family) => {
    if (!mat) return;
    if (!runTest()) return;
    useInstrument(fam);
    const fact = genericTest(mat, fam);
    if (fact) record(fact, fam);
    setResult({ fam, fact });
  };
  // a value test (tinted glass, from 5.1): one exact question, answered yes (A) or no (¬A under the bell jar)
  const runValue = (fam: Family, value: string) => {
    if (!mat) return;
    if (!runTest()) return;
    useInstrument(fam);
    markSpot('value');
    if (fam === 'colour') noteGlass(value);
    const asked = atomFromKey(`${mat}.${value}`);
    const fact: Formula = truth(asked) ? asked : { kind: 'not', arg: asked };
    record(fact, fam);
    setResult({ fam, fact, value: true });
  };
  const facts = known.filter((f) => materialOf(f) === mat);
  // the scratches you know that name this stone, listed under both of their stones (lead, 21 Dec). One is recalled as a step of its own: a conjunction of recalled
  // facts is about one stone, and a scratch is about two
  const scratches = known.filter((f) => scratchOf(f)?.includes(mat ?? ''));
  // this attempt's test results are not Recall facts yet; their results stay addable from the list above
  const pendingHere = unwritten.some((t) => materialOf(t.fact) === mat && !known.some((k) => equals(k, t.fact)));
  const fam = (f: Formula) => factParts(f.kind === 'not' ? f.arg : f)!.family;
  const multi = L.multiRecall;
  const toggle = (f: Formula) => setTicked((t) => (t.some((g) => equals(g, f)) ? t.filter((g) => !equals(g, f)) : [...t, f]));
  const lineNo = stepNo(current(session).lines, current(session).lines.length);
  const flask: Formula | null = ticked.length >= 2 ? ticked.slice(1).reduce<Formula>((a, g) => ({ kind: 'and', left: a, right: g }), ticked[0]!) : null;
  const families = ticked.map((f) => FAMILY_NAME[fam(f)]).join(' · ');
  const title = mat ? MATERIAL_NAME[mat] : 'The bench';
  return (
    <Modal title={title} onClose={close} closeCoach="test:close">
      {result ? (
        result.fact ? (
          <div className={`discovery ${result.again ? '' : 'fresh'} ${L.valueTests ? (result.fact.kind === 'not' ? 'w5no' : 'w5yes') : ''}`}>
            <span className="kicker">
              {result.again ? 'Your test result' : L.valueTests ? (result.fact.kind === 'not' ? 'No! A discovery.' : 'Yes! A discovery.') : 'New fact discovered'}
            </span>
            {result.fam === 'light' && (
              <span
                className="art w6chamber"
                aria-hidden="true"
                dangerouslySetInnerHTML={{ __html: darkChamberSvg(88, { result: result.fact.kind === 'not' ? 'dark' : 'glows', stone: materialOf(result.fact) ?? mat ?? 'bol' }) }}
              />
            )}
            {L.valueTests && !result.again ? (
              // the same fanfare for a "no" as for a "yes" (the designer's burst has identical geometry for both)
              <span className="w5burst">
                <span className="art w5rays" aria-hidden="true" dangerouslySetInnerHTML={{ __html: fanfareSvg(result.fact.kind === 'not' ? 'no' : 'yes', 210) }} />
                <span className="w5fact">
                  <FormulaArt f={result.fact} unit={64} />
                </span>
                <span className="art w5rosette" aria-hidden="true" dangerouslySetInnerHTML={{ __html: discoveryRosetteSvg(result.fact.kind === 'not' ? 'no' : 'yes', 46) }} />
              </span>
            ) : (
              <FormulaArt f={result.fact} unit={70} />
            )}
            <span className="big">{readFormula(result.fact)}</span>
            <span className="muted">
              {result.again ? 'Tested in this attempt, not yet in your proof. ' : ''}It joins {MATERIAL_NAME[materialOf(result.fact) ?? mat!]}’s page in your codex when you
              complete this level.
            </span>
            <div className="btnrow">
              <button type="button" className="btn primary" data-coach="test:add" onClick={() => addResult(result.fact!, result.fam, result.value)}>
                Add as Step {lineNo}
              </button>
              <button type="button" className="btn" onClick={() => setResult(null)}>
                {result.again ? 'Back' : 'Back to the stone'}
              </button>
            </div>
            {equals(result.fact, L.goal) && <span className="goalnote">This is your goal.</span>}
          </div>
        ) : (
          <div className="discovery">
            <span className="kicker">No result</span>
            {L.valueTests ? (
              <p>
                The {INSTRUMENT[result.fam]} shows nothing for {MATERIAL_NAME[mat!]}. To write down a “no”, hold the stone up to one exact value: the
                answer goes under the smoked bell jar.
              </p>
            ) : (
              <p>
                The {INSTRUMENT[result.fam]} shows nothing for {MATERIAL_NAME[mat!]}. A “no” cannot be written down yet: that needs the smoked bell jar,
                later in your training.
              </p>
            )}
            <button type="button" className="btn" onClick={() => setResult(null)}>
              Back
            </button>
          </div>
        )
      ) : (
        <>
          {bench.length > 1 && (
            <div className="choices stonetabs" role="tablist" aria-label="Stones">
              {bench.map((m, i) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  data-coach={i === 0 ? 'test:material' : undefined}
                  className={`matbtn ${mat === m ? 'on' : ''} ${bench.includes(m) ? '' : 'offbench'}`}
                  onClick={() => setMat(m)}
                  aria-selected={mat === m}
                  aria-label={`${MATERIAL_NAME[m]}${bench.includes(m) ? '' : ': not on the bench (known facts only)'}`}
                >
                  <Species k={m} size={40} />
                  <span>{MATERIAL_NAME[m]}</span>
                </button>
              ))}
            </div>
          )}
          {unwritten.length > 0 && (
            <>
              <h3>Tested, not yet in your proof</h3>
              <ul className="factlist">
                {unwritten.map((t) => {
                  const p = factParts(t.fact.kind === 'not' ? t.fact.arg : t.fact)!;
                  return (
                    <li key={key(t.fact)}>
                      <Tag family={p.family} value={p.value} size={36} reading={readFormula(t.fact)} />
                      <span className="grow">
                        <b>{readFormula(t.fact)}</b>
                        <span className="muted small">{FAMILY_NAME[p.family]} · this attempt</span>
                      </span>
                      <button type="button" className="btn small" onClick={() => addResult(t.fact, t.family)}>
                        + Add as step
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
          {/* the tests: ALWAYS listed (lead), however much is known */}
          <section className="stonesection stonetests" aria-label="Test it">
            <h3>
              Test it <span className="muted small">· {L.tests.length === 0 ? 'no instruments on this bench' : `${left} ${left === 1 ? 'test' : 'tests'} left`}</span>
            </h3>
            {L.tests.length === 0 ? null : (
              <>
                <p className="muted small">A test uses one of your <b>tests left</b>, even if you don’t add its result as a step.{!onBench && mat ? ` ${MATERIAL_NAME[mat]} is not on the bench: it can’t be tested here.` : ''}</p>
                {L.valueTests && <p className="muted small valuelede">Read the stone, or hold it up to one exact value: a tinted glass answers yes, or no under the bell jar.</p>}
                <div className="choices col">
                  {L.tests.map((f, i) => (
                    <div key={f} className={L.valueTests ? 'instgroup' : 'instsolo'}>
                      <button
                        type="button"
                        data-coach={i === 0 ? 'test:instrument' : undefined}
                        className={`instbtn${newInstruments(L, used).includes(f) ? ` spot${prefersReducedMotion() ? ' still' : ''}` : ''}`}
                        disabled={!onBench || left <= 0}
                        onClick={() => run(f)}
                        aria-label={`${INSTRUMENT[f]}: tests ${FAMILY_NAME[f]}${newInstruments(L, used).includes(f) ? ', new' : ''}`}
                      >
                        {f === 'light' ? (
                          <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: darkChamberSvg(40, { stone: mat ?? 'bol' }) }} />
                        ) : (
                          <InstrIcon k={f} size={30} color="#F2C46D" />
                        )}
                        <span className="grow">
                          <b>{INSTRUMENT[f]}</b>
                          <span className="muted small">tests {FAMILY_NAME[f]}</span>
                        </span>
                        {newInstruments(L, used).includes(f) && (
                          <span className="spottag" aria-hidden="true">
                            NEW
                          </span>
                        )}
                      </button>
                      {L.valueTests && (
                        <div className="valuechips" role="group" aria-label={`${INSTRUMENT[f]}: ask one exact value`} data-coach={i === 0 ? 'test:value' : undefined}>
                          {FAMILY_VALUES[f].map((v) => (
                            <button
                              key={v}
                              type="button"
                              className="valuechip"
                              disabled={!onBench || left <= 0}
                              onClick={() => runValue(f, v)}
                              aria-label={`Ask: is ${mat ? MATERIAL_NAME[mat] : 'the stone'} ${valueWord(f, v)}?`}
                            >
                              {f === 'colour' && (TINTS as readonly string[]).includes(v) ? (
                                <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: tintedGlassSvg(v as Tint, 34) }} />
                              ) : (
                                <Tag family={f} value={v} size={28} />
                              )}
                              <span>{valueWord(f, v)}?</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                {left <= 0 && <p className="muted small">No tests left in this level.</p>}
              </>
            )}
          </section>
          {canRecall && mat && (
            <section className="stonesection stonefacts" aria-label="Known facts" ref={factsRef}>
              <h3>
                Known facts <span className="muted small">· Recall: {multi ? 'tick one, or several to pour into one conjunction' : 'costs no test'}</span>
              </h3>
              <div className={multi ? 'w4bundle' : undefined}>
                <ul className="factlist">
                  {facts.length + scratches.length === 0 && <li className="muted">Nothing known about {MATERIAL_NAME[mat]} yet.</li>}
                  {pendingHere && <li className="muted small">You tested {MATERIAL_NAME[mat]} in this attempt: that result is a known fact once you complete the level.</li>}
                  {facts.map((f) => {
                    const p = factParts(f.kind === 'not' ? f.arg : f)!;
                    if (multi) {
                      const on = ticked.some((g) => equals(g, f));
                      return (
                        <li key={key(f)}>
                          <button type="button" className="w4fact" role="checkbox" aria-checked={on} onClick={() => toggle(f)}>
                            <span className="w4box" dangerouslySetInnerHTML={{ __html: on ? CHECK_SVG : '' }} />
                            <Tag family={p.family} value={p.value} size={36} reading={readFormula(f, deciphered)} />
                            <span className="grow">
                              <b>{readFormula(f, deciphered)}</b>
                              <span className="muted small">{FAMILY_NAME[p.family]} · known</span>
                            </span>
                          </button>
                        </li>
                      );
                    }
                    return (
                      <li key={key(f)}>
                        <Tag family={p.family} value={p.value} size={36} reading={readFormula(f, deciphered)} />
                        <span className="grow">
                          <b>{readFormula(f, deciphered)}</b>
                          <span className="muted small">{FAMILY_NAME[p.family]}</span>
                        </span>
                        <button type="button" className="btn small" onClick={() => recall(f, p.family)}>
                          + Add as step
                        </button>
                      </li>
                    );
                  })}
                  {scratches.map((f) => (
                    <li key={key(f)} className="q11scratch">
                      <FormulaArt f={f} unit={26} labelled={false} />
                      <span className="grow">
                        <b>{readFormula(f, deciphered)}</b>
                        <span className="muted small">{SCRATCH_NAME}</span>
                      </span>
                      <button type="button" className="btn small" onClick={() => recall(f, SCRATCH_NAME)} aria-label={`Add as step: ${readFormula(f, deciphered)}`}>
                        + Add as step
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
              <QualitiesPanel mat={mat} known={known} />
              {others.length > 0 && (
                <details className="otherstones" open={!onBench}>
                  <summary>Other stones you know ({others.length})</summary>
                  <div className="choices stonetabs small" role="tablist" aria-label="Other stones you know">
                    {others.map((m) => (
                      <button
                        key={m}
                        type="button"
                        role="tab"
                        className={`matbtn offbench ${mat === m ? 'on' : ''}`}
                        onClick={() => setMat(m)}
                        aria-selected={mat === m}
                        aria-label={`${MATERIAL_NAME[m]}: not on the bench (known facts only)`}
                      >
                        <Species k={m} size={28} />
                        <span>{MATERIAL_NAME[m]}</span>
                      </button>
                    ))}
                  </div>
                </details>
              )}
              {multi && ticked.length > 0 && (
                <div className="w4bundlefoot">
                  {flask && (
                    <div className="w4preview on">
                      <span className="w4lbl">
                        Step {lineNo}
                        <br />
                        will be
                      </span>
                      <span key={key(flask)}>
                        <FormulaArt f={flask} maxH={70} maxW={240} labelled={false} />
                      </span>
                      <span className="w4say">
                        {read(flask)}
                        <span className="muted"> · Recalled facts: {families}</span>
                      </span>
                    </div>
                  )}
                  <div className="w4row">
                    <span className="count">{ticked.length} ticked</span>
                    <button type="button" className="btn" onClick={() => setTicked([])}>
                      Clear
                    </button>
                    {ticked.length === 1 ? (
                      <button type="button" className="btn primary" onClick={() => recall(ticked[0]!, fam(ticked[0]!))}>
                        Add as step
                      </button>
                    ) : (
                      <button type="button" className="btn primary" onClick={() => recallMany(ticked, ticked.map(fam))}>
                        <span dangerouslySetInnerHTML={{ __html: bundleIconSvg(20, '#1a140a') }} />
                        Add as one conjunction (∧)
                      </button>
                    )}
                  </div>
                </div>
              )}
            </section>
          )}
        </>
      )}
    </Modal>
  );
}
/** the old entry points: both open the stone's dialog (the tests first, or its known facts) */
export const TestDialog = ({ initial }: { initial?: MaterialKey }) => <StoneDialog initial={initial} focus="test" />;
export const RecallDialog = ({ initial }: { initial?: MaterialKey }) => <StoneDialog initial={initial} focus="recall" />;

/** what a recalled scratch is called, in its dialog and in its step ("Recall: scratch") */
const SCRATCH_NAME = 'scratch';
const materialOf = (f: Formula) => factParts(f.kind === 'not' ? f.arg : f)?.material as MaterialKey | undefined;

/**
 * The Qualities token on a stone's codex page (OPUS6-DESIGN §5, B8): the square of the elements, with the
 * stone's element lit and its known Qualities in colour. Shown only once a Quality of that stone is known,
 * so it never hints at an answer (provisional, lead to confirm).
 */
function QualitiesPanel({ mat, known }: { mat: string; known: readonly Formula[] }) {
  const mine = known.filter((f) => f.kind === 'atom' && factParts(f)?.material === mat);
  const qualities = mine.filter((f) => factParts(f)!.family === 'quality').map((f) => factParts(f)!.value as Quality);
  if (!qualities.length) return null;
  const element = (mine.find((f) => factParts(f)!.family === 'element') && factParts(mine.find((f) => factParts(f)!.family === 'element')!)!.value) as W6Element | undefined;
  const name = MATERIAL_NAME[mat as MaterialKey];
  const list = qualities.length === 1 ? qualities[0]! : `${qualities.slice(0, -1).join(', ')} and ${qualities[qualities.length - 1]}`;
  const say = element ? `${element.charAt(0).toUpperCase()}${element.slice(1)} is ${list}.` : `${name} is ${list}.`;
  return (
    <div className="w6qual" data-testid="qualities">
      <span
        className="art"
        dangerouslySetInnerHTML={{ __html: qualitiesTokenSvg(window.innerWidth <= 640 ? 96 : 120, { element: element ?? null, known: qualities, label: `Qualities of ${name}: ${list}` }) }}
      />
      <div className="w6qtext">
        <b>Qualities</b>
        <br />
        {say} You deduced them: no instrument reads a Quality.
        <br />
        <span className="w6deduce">deduce only · no instrument</span>
      </div>
    </div>
  );
}

/** a value as asked through a tinted glass: "blue", "fire-aligned", "lustrous" */
function valueWord(fam: Family, v: string): string {
  if (UNARY.has(fam)) return fam === 'light' ? 'shining in the dark' : v;
  if (fam === 'element') return `${v}-aligned`;
  if (fam === 'fineness') return `${v}-grade`;
  if (fam === 'hardness') return v === 'nail' ? 'soft as the nail' : v === 'file' ? 'soft as the file' : 'harder than the file';
  return v;
}

const CHECK_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.6L10 17.4L19 7.4" fill="none" stroke="#1a140a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// the old book panel (BookDialog) is in src/ui/Library.tsx: a level reads its Opus's whole volume

/** the picker's first-option tag: the Forger's mask (5.4) or, in Opus 8, the dry way's crack (the bell jar of the goal: its pattern) */
const SPEECH_TAG_ICON = (world: number) => (world >= 8 ? dryWayIcon(16) : forgerMaskIconSvg(16, '#c9a04a'));

// ---------------------------------------------------------------- the proposition picker (Hermetic Seal and Dissolution)
/**
 * One picker for both (WORLD4-DESIGN §2): five options (the needed proposition and four decoys, in a
 * seeded order kept for the attempt), a preview of the line, and Confirm. Nothing is written until
 * confirm; any pick is allowed (a wrong one goes through, and Undo takes it back).
 */
export function PropositionPicker() {
  const session = useStore((s) => s.session)!;
  const setPanel = useStore((s) => s.setPanel);
  const confirm = useStore((s) => s.confirmPick);
  const read = useRead();
  const picker = session.picker;
  const [sel, setSel] = useState<number | null>(null);
  // the workbook invents laws: its seal may start with an assumption of the player's own, put together from parts
  const canBuild = picker?.use === 'seal' && !!levelById(session.levelId)?.workbook;
  const [building, setBuilding] = useState(false);
  const [built, setBuilt] = useState<Formula | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const close = () => setPanel(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('.w4opt')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, []);
  if (!picker) return null;
  const st = current(session);
  const seal = picker.use === 'seal';
  const multiply = picker.use === 'multiply';
  // (Workbench v2: Sublimation opens no picker: it cites two alembics already in the proof, so there is no mirror pair)
  // Rebis (Opus 8): what to split on; confirming opens two retorts, on it and on its bell jar (lines N and N+1)
  const rebis = picker.use === 'rebis';
  const lineNo = stepNo(st.lines, cursor(st).at);
  const have = picker.have !== undefined ? st.lines[picker.have]!.formula : null;
  const pick = building ? built : sel !== null ? picker.options[sel]! : null;
  const made: Formula | null = pick
    ? rebis
      ? { kind: 'or', left: pick, right: { kind: 'not', arg: pick } }
      : seal || multiply
      ? pick
      : picker.side === 'left'
        ? { kind: 'or', left: pick, right: have! }
        : { kind: 'or', left: have!, right: pick }
    : null;
  const title = rebis ? 'A thing, or its bell jar: which thing?' : seal ? 'What do you seal in the flask?' : multiply ? 'What do you draw from the Caput Mortuum?' : 'What goes in the other bulb?';
  const onKeyOpts = (e: ReactKeyboardEvent) => {
    const n = picker.options.length;
    const cur = sel ?? -1;
    let next: number | null = null;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = (cur + 1) % n;
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = (cur - 1 + n) % n;
    else if (e.key === 'Enter' && pick) {
      e.preventDefault();
      confirm(pick);
      return;
    }
    if (next !== null) {
      e.preventDefault();
      setSel(next);
      ref.current?.querySelectorAll<HTMLElement>('.w4opt')[next]?.focus();
    }
  };
  return (
    <div className="scrim w4sheet">
      <div className="modal w4pick" role="dialog" aria-modal="true" aria-labelledby="w4pick-title" ref={ref}>
        <div className="w4pick-head" data-coach="picker">
          <span
            className="art"
            dangerouslySetInnerHTML={{
              __html: rebis ? w8ToolIconSvg('rebis', 56, '#C9D3E6') : multiply ? caputMortuumSvg(60) : pickerHeadSvg(seal ? 'seal' : 'dissolve', 60, { free: picker.side ?? 'right' }),
            }}
          />
          <div className="grow">
            <h2 id="w4pick-title">{title}</h2>
            <p className="w4pick-sub">
              {rebis
                ? 'A thing or its bell jar: one of them always holds. The step written is your choice or its bell jar; take it into the Twin Retorts to work each case.'
                : seal
                ? 'Inside the seal you may use it as if it were true. Break the seal with a recipe card: everything inside is lost except what the card makes from it.'
                : multiply
                  ? 'Anything at all may come out, true or not: where the dead head lies, nothing can be shown false.'
                  : 'Anything at all may go in, true or not: the dumbbell holds as long as one bulb does.'}
            </p>
          </div>
          <button type="button" className="btn small" aria-label="Close" onClick={close}>
            ✕
          </button>
        </div>
        <div className="w4pick-for">
          {rebis ? (
            <>
              <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: w8ToolIconSvg('rebis', 22, '#C9D3E6') }} />
              <span>{cursor(st).scope.length > 0 ? 'Writes one step inside the seal you’re working in' : 'Writes one step at the bottom of your proof'}</span>
            </>
          ) : seal ? (
            <>
              <SealTileArt size={22} />
              <span>{cursor(st).scope.length > 0 ? 'Creates a new seal inside the one you’re working in' : 'Creates a new seal at the bottom of your proof'}</span>
            </>
          ) : multiply ? (
            <>
              <span>Multiplying step {stepNo(st.lines, picker.have!)}:</span>
              <FormulaArt f={have!} maxH={30} maxW={60} labelled={false} />
            </>
          ) : (
            <>
              <span>Dissolving step {stepNo(st.lines, picker.have!)}:</span>
              <FormulaArt f={have!} maxH={30} maxW={120} labelled={false} />
              <span>
                stays in the <b style={{ color: 'var(--txt)' }}>{picker.side === 'left' ? 'right' : 'left'}</b> bulb
              </span>
            </>
          )}
        </div>
        {canBuild && (
          <div className="sbtabs" role="group" aria-label="How to choose">
            <button type="button" className="sbchip" aria-pressed={!building} onClick={() => setBuilding(false)}>
              Suggestions
            </button>
            <button type="button" className="sbchip" data-build="" aria-pressed={building} onClick={() => setBuilding(true)}>
              Build your own
            </button>
          </div>
        )}
        {canBuild && (
          <div hidden={!building}>
            <SealBuilder stones={[...cursor(st).scope.map((i) => whiteOf(st.lines, i)).filter((w): w is string => !!w).reverse(), ...hiddensInReach(st), ...(st.stones ?? levelById(session.levelId)!.materials)]} onChange={setBuilt} />
          </div>
        )}
        <div className="w4opts" hidden={building} role="radiogroup" aria-labelledby="w4pick-title" onKeyDown={onKeyOpts}>
          {picker.options.map((f, i) => (
            <button
              key={key(f)}
              type="button"
              className={`w4opt ${picker.speech?.index === i ? 'w5forger' : ''}`}
              role="radio"
              aria-checked={sel === i}
              tabIndex={sel === null ? (i === 0 ? 0 : -1) : sel === i ? 0 : -1}
              onClick={() => setSel(i)}
            >
              {picker.speech?.index === i && (
                <span className="w5src speechtag">
                  <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: SPEECH_TAG_ICON(levelById(session.levelId)!.world) }} />
                  {picker.speech.label}
                </span>
              )}
              <span className="w4art">
                <FormulaArt f={f} maxW={window.innerWidth <= 640 ? 112 : 150} maxH={56} labelled={false} />
              </span>
              <span className="w4say">{read(f)}</span>
              <span className="w4tick" dangerouslySetInnerHTML={{ __html: pickTickSvg(sel === i) }} />
            </button>
          ))}
        </div>
        <div className={`w4preview ${made ? 'on' : ''}`} aria-live="polite">
          <span className="w4lbl">
            {`Step ${lineNo}`}
            <br />
            will be
          </span>
          {made ? (
            <>
              <span key={key(made)}>
                <FormulaArt f={made} maxH={64} maxW={220} labelled={false} />
              </span>
              <span className="w4say">
                {read(made)} <span className="muted">· {rebis ? 'LEM · Rebis, a step of the dry way' : seal ? 'AS · Hermetic Seal, a new seal' : multiply ? `⊥E ${picker.have! + 1} · Multiplication` : `∨I ${picker.have! + 1}`}</span>
              </span>
            </>
          ) : (
            <span className="w4say">{rebis ? 'Pick the thing.' : seal ? (building ? 'Choose a stone and what it is.' : 'Pick what to seal.') : multiply ? 'Pick what comes out.' : 'Pick what goes in.'} Nothing is written until you confirm.</span>
          )}
        </div>
        <div className="w4pick-actions">
          <span className="note">Any choice is allowed. Undo takes it back.</span>
          <button type="button" className="btn" onClick={close}>
            Cancel
          </button>
          <button type="button" className="btn primary" disabled={!pick} onClick={() => pick && confirm(pick)}>
            {rebis ? 'Write it' : seal ? 'Seal it' : multiply ? 'Draw it out' : 'Pour it in'}
          </button>
        </div>
      </div>
    </div>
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
  const replay = useStore((s) => s.replayTutorial);
  return (
    <Modal title="Hints" onClose={() => setPanel(null)}>
      <p className="muted small">
        {!hintUsed(session) ? 'Using a hint caps this attempt at two stars. You can always replay the level.' : 'A hint is used: this attempt can earn up to two stars. You can always replay the level.'}
      </p>
      {hasShowMeHow(L) && (
        <button type="button" className="btn showmehow" onClick={() => replay(L.id)}>
          Show me how <span className="muted small">· the Archivist’s notes for this level</span>
        </button>
      )}
      <ol className="hints">
        <li className={t >= 1 ? '' : 'locked'}>
          <b>Strategy.</b> {t >= 1 ? strategyHint(L.goal) : '…'}
        </li>
        <li className={t >= 2 ? '' : 'locked'}>
          <b>Tactic.</b> {t >= 2 ? `${L.hint}${firstCard ? ' The Recipe box (or the Workbench) points at a move you will need.' : ''}` : '…'}
        </li>
        <li className={t >= 3 ? '' : 'locked'}>
          <b>Next move.</b> {t >= 3 ? 'The next step of a model proof is drawn in outline at the bottom of your proof.' : '…'}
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
  const setCourier = useStore((s) => s.setCourier);
  const restart = useStore((s) => s.restart);
  const undo = useStore((s) => s.undo);
  const L = levelById(session.levelId)!;
  // par counts dry lines only (Opus 7: the wet ink is blotted from the finished sheet)
  const lines = lineCount(current(session));
  const wet = wetCount(current(session));
  const hinted = hintUsed(session);
  const got = stars(true, lines, L.par, hinted);
  const idx = LEVELS.findIndex((l) => l.id === L.id);
  // B.1 (the secret level) is next only once it has been found
  const next = LEVELS.slice(idx + 1).find((l) => l.id !== SECRET_LEVEL || secretShown(progress));
  // Opus 8: the dry way's mark on the finished sheet, and the wet-way challenges (8.3, 8.9)
  const marks = L.world >= 8 ? dryWayMarks(current(session).lines) : null;
  // (8.3's goal needs one dry step: a proof with no more than that keeps its stamp, with no word of a challenge, since every proof at par does it)
  const allWet = L.world === 8 && proofWetWay(current(session).lines, L.goal, current(session).orderFree);
  const wetWayNow = !CHALLENGES[L.id] && (allWet || (L.world === 8 && !!WET_WAY_CHALLENGE[L.id]?.met(current(session).lines)));
  const challenge = challengeOf(progress, L.id);
  const deciphered = useDeciphered();
  return (
    <div className="winbar" role="region" aria-label="Level complete">
      <div className="winstars" aria-label={`${got} of 3 stars`} data-coach="win:stars">
        {[1, 2, 3].map((i) => (
          <Star key={i} on={i <= got} size={30} />
        ))}
      </div>
      {/* Opus 8: a win on the wet way stamps in beside the stars */}
      {wetWayNow && <span className="art wywetstamp" role="img" aria-label={WAYS_COPY.wetChip} dangerouslySetInnerHTML={{ __html: wetWayMarkSvg(54) }} />}
      <div className="grow">
        <b className="wintitle">
          {/* a very long goal (6.9) is named by its level title: the goal box above already reads it in full */}
          Goal reached{wet > 0 ? ' in dry ink' : ''}: {readFormula(L.goal, deciphered).length > 110 ? L.title : readFormula(L.goal, deciphered)}
          {lines < L.par && <UnderParStamp size={56} lines={lines} par={L.par} />}
          {lines < L.par && current(session).lines.some((l) => l.source.kind === 'tome') && <MasterStamp size={44} />}
        </b>
        {WIN_LINES[L.id] && <i className="winline">{WIN_LINES[L.id]}</i>}
        {/* what the win added to the Notebook (a stone's aura deepened, a feat earned): one line each */}
        {(session.libNews ?? []).map((t) => {
          // "Perfection Ascends: Emerald is Infused", "Feat: First Proof": the title, then its line
          const [title, ...rest] = t.split(': ');
          return (
            <span key={t} className="libwinnews small">
              <b>{title}</b>
              {rest.length ? ` · ${rest.join(': ')}` : ''}
            </span>
          );
        })}
        <span className="muted">
          {lines} {lines === 1 ? 'step' : 'steps'} · par {L.par}
          {' · '}
          {starsWhy(lines, L.par, hinted)}
          {lines > L.par ? ' · can you do it in fewer?' : hinted ? ' · replay without a hint for three stars' : lines < L.par ? '!' : ''}
          {progress.levels[L.id] && progress.levels[L.id]!.stars > got ? ` · best: ${progress.levels[L.id]!.stars}★` : ''}
        </span>
        {marks && (
          <span className="w8winstone">
            {marks.onWay.size > 0 && (
              <span className="wydrychip">
                <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: dryWayMarkSvg(13, 'step') }} />
                {marks.onWay.size === 1 ? 'one step' : `${marks.onWay.size} steps`} on the dry way
              </span>
            )}
            {wetWayNow && allWet && (
              <span className="wywetchip w8chippure">
                <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: wetWayIcon(13) }} />
                {WAYS_COPY.wetWin}
              </span>
            )}
          </span>
        )}
        {/* the level's star challenge, if the player may see it yet: met or not, never part of the stars */}
        {challenge && (
          <span className={`challenge${challenge.met ? ' met' : ''}`}>
            <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: challengeMarkSvg(15, challenge.met) }} />
            <span>
              <b>{challenge.met ? 'Challenge met:' : 'Challenge:'}</b> {challenge.text}
              {!challenge.met && <i> Not yet.</i>}
            </span>
          </span>
        )}
        {/* Opus 9: the tome: inscribe a line of this won sheet */}
        <TomeInscribe />
        {wet > 0 && (
          <div className="w7blotbar" role="status">
            <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: wetBlotSvg('source', 22) }} />
            {WET_COPY.blotted(wet)}
          </div>
        )}

      </div>
      <button type="button" className="btn" onClick={undo}>
        Undo
      </button>
      <button type="button" className="btn" onClick={restart}>
        Replay
      </button>
      {next ? (
        <button
          type="button"
          className="btn primary"
          // Opus 1 finished: the Courier scroll's reveal comes first (once), then the next level opens
          onClick={() => (L.world === 1 && courierRevealDue(progress) ? setCourier({ mode: 'reveal', then: next.id }) : open(next.id))}
          autoFocus
        >
          Next: {next.id} {shortTitle(next)}
        </button>
      ) : (
        <button type="button" className="btn primary" onClick={toSelect} autoFocus>
          Back to the levels
        </button>
      )}
    </div>
  );
}

/** what a toast on a wide screen must not cover: the masks' and the Forger's words, the ruling, the open card, the bench's tiles */
export const TOAST_KEEP = '.side .w5speech, .side .w7ruling, .side .card, .side .bench .benchcard';
type TBox = { left: number; top: number; right: number; bottom: number };

/**
 * Wide screens: where a toast goes (its top). It sits at the top right (`top`) unless that covers something
 * in `keep`; then it tries just below each of those boxes, then the foot of the screen, and takes the
 * first spot that covers nothing (else the one that covers least). The toast's column is `[left, right]`.
 */
export function placeToast(top: number, left: number, right: number, h: number, keep: readonly TBox[], vh: number, margin = 18): number {
  const cover = (y: number) => keep.reduce((t, q) => t + Math.max(0, Math.min(right, q.right) - Math.max(left, q.left)) * Math.max(0, Math.min(y + h, q.bottom) - Math.max(y, q.top)), 0);
  const tries = [top, ...[...keep].sort((a, b) => a.bottom - b.bottom).map((q) => q.bottom + 10), vh - h - margin].filter((y) => y >= top && y + h <= vh - margin + 0.5);
  let best = top;
  let least = cover(top);
  for (const y of tries) {
    const c = cover(y);
    if (c === 0) return y;
    if (c < least) [best, least] = [y, c];
  }
  return best;
}

/** keeps a wide toast clear of TOAST_KEEP (phones: the CSS docks it above the bottom bar); sets its top directly */
function useToastPlace(ref: React.RefObject<HTMLDivElement | null>, key: unknown) {
  useLayoutEffect(() => {
    const place = () => {
      const el = ref.current;
      if (!el) return;
      if (window.innerWidth < 1100) {
        el.style.top = '';
        return;
      }
      const r = el.getBoundingClientRect();
      // the CSS top (where the toast sits when nothing is in the way), measured while no inline top is set
      const base = el.style.top ? Number(el.dataset.baseTop) : r.top;
      el.dataset.baseTop = String(base);
      const keep = [...document.querySelectorAll<HTMLElement>(TOAST_KEEP)].filter((e) => e.getClientRects().length > 0).map((e) => e.getBoundingClientRect());
      const y = placeToast(base, r.left, r.right, r.height, keep, window.innerHeight);
      el.style.top = Math.abs(y - base) < 0.5 ? '' : `${y}px`;
    };
    place();
    window.addEventListener('resize', place);
    // the side column settles (a card put down, speech cards unfolding): follow it
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(place) : null;
    document.querySelectorAll('.side > *').forEach((e) => ro?.observe(e));
    return () => {
      window.removeEventListener('resize', place);
      ro?.disconnect();
    };
  }, [key]);
}

export function Toast() {
  const fb = useStore((s) => s.session?.feedback);
  const toastRef = useRef<HTMLDivElement>(null);
  useToastPlace(toastRef, fb);
  const sessionCard = useStore((s) => s.session?.card);
  // a wet-only level: the coin can't be flipped, so the wet way's refusal does not tell the player to flip it
  const frozen = useStore((s) => !!s.session && levelById(s.session.levelId)?.way === 'wet');
  const dismiss = useStore((s) => s.dismissFeedback);
  const notebook = useStore((s) => decipheredNow(s.progress, s.session ?? null).filter((k) => k in SIGNS).length);
  useEffect(() => {
    if (!fb || fb.kind === 'mismatch') return;
    // (a long note stays long enough to read)
    const t = setTimeout(dismiss, fb.kind === 'note' ? 3500 + Math.max(0, fb.text.length - 60) * 50 : 9000);
    return () => clearTimeout(t);
  }, [fb, dismiss]);
  if (!fb) return null;
  if (fb.kind === 'mismatch') {
    const card = sessionCard ? RECIPES[sessionCard] : undefined;
    const msg = mismatchText(fb.why, card?.have[fb.ingredient]);
    return (
      <div className="sr-only" role="status" aria-live="assertive">
        {msg}
      </div>
    );
  }
  if (fb.kind === 'decipher') {
    const s = SIGNS[fb.sign]!;
    return (
      <div className="toast gold" role="status" aria-live="polite" ref={toastRef} onKeyDown={onEscClose(dismiss)}>
        <CloseTip onClose={dismiss} className="toast-close" />
        <b>Deciphered! {s.glyph}</b> means “{readFormula(atomFromMeans(s.means))}”. Notebook {notebook}/16.
        <button type="button" className="btn small" onClick={dismiss}>
          OK
        </button>
      </div>
    );
  }
  return (
    <div className={`toast ${fb.kind === 'archivist' ? 'archivist' : ''}`} role="status" aria-live="polite" ref={toastRef} onKeyDown={onEscClose(dismiss)}>
      <CloseTip onClose={dismiss} className="toast-close" />
      {fb.kind === 'archivist' && <b>The Archivist: </b>}
      {frozen && fb.text === WET_REFUSAL ? FROZEN_REFUSAL : fb.text}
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
  // Opus 9 (9.7): the Forger's law, distilled from gold
  // Opus 11 (11.5): the forgery comes with the curriculum data, and a picture under the caught step explains it
  const data = FORGERY_DATA[session.levelId];
  const q = data ? { ...FORGERY_11, title: data.title, sub: data.sub } : levelById(session.levelId)!.world === 9 ? FORGERY_9 : null;
  const letters = data ? LETTERS[session.levelId] : undefined;
  // the two ∃ steps that were put into one pouch
  const clash = data && spotted ? [lines.findIndex((l, i) => i < (bad[0] ?? 0) && l.source.kind === 'rule' && l.source.rule === 'exE'), bad[0]!].map((i) => (lines[i]!.source as { lines: readonly number[] }).lines[0]!) : [];
  const leak = bad[0] ?? -1;
  const leakFrom = lines[leak]?.source.kind === 'rule' ? (lines[leak]!.source as { lines: readonly number[] }).lines[0]! : -1;
  return (
    <div className="scrim">
      <div className={`modal wide forgery${data ? ' q11forge' : ''}`} role="dialog" aria-modal="true" aria-label={q ? q.title : "The Forger's decipherment"}>
        <div className="modalhead">
          <h2>
            <ForgerMask /> {q ? q.title : 'The Forger’s “decipherment”'}
          </h2>
          <span className="small gold">Tap the step that cheats</span>
        </div>
        <p className="muted small">
          {q ? q.sub : 'The Forger claims to have read the sign. Steps 2–3 sit inside a Hermetic Seal: there the Forger only supposes the sealed fact. One step cheats.'}
        </p>
        <div className="sheet">
          {(() => {
            const row = (l: (typeof lines)[number], i: number) => (
              <GridRowDiv key={`${i}-${tapped === i ? tapped : ''}`} dep={i} className={['row', tapped === i ? (bad.includes(i) ? 'caught' : 'fog') : '', clash.includes(i) ? 'q11src' : ''].join(' ')}>
                <button type="button" className="rowbtn" onClick={() => tap(i)} disabled={spotted} aria-label={`${isUncounted(l) ? 'Not a step' : `Step ${stepNo(lines, i)}`}: ${readFormula(l.formula, deciphered)}, ${justificationText(lines, i)}, ${letters?.[i]?.source ?? sourceName(l)}`}>
                  <span className="num">{isUncounted(l) ? '' : stepNo(lines, i)}</span>
                  <span className="formula">
                    <FormulaArt f={l.formula} labelled={false} />
                  </span>
                  <span className="say">{i === sealStart ? 'sealed' : readFormula(l.formula, deciphered)}</span>
                  <span className="just">
                    <span className="rule">{justificationText(lines, i)}</span>
                    <span className="rname">
                      {letters?.[i] ? (
                        <span className="q11src-l">
                          <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: letterIconSvg(15) }} />
                          {letters[i]!.source}
                        </span>
                      ) : (
                        sourceName(l)
                      )}
                    </span>
                  </span>
                </button>
              </GridRowDiv>
            );
            // group the lines inside the seal into a drawn (closed) Hermetic Seal, like the proof sheet
            const out: ReactNode[] = [];
            for (let i = 0; i < lines.length; ) {
              if (lines[i]!.depth > 0) {
                let j = i;
                while (j < lines.length && lines[j]!.depth > 0) j++;
                const hyp = lines[i]!.formula;
                out.push(
                  <section key={`seal-${i}`} className="seal d1 closedseal" aria-label={`Broken seal, steps ${stepNo(lines, i)} to ${stepNo(lines, j - 1)}, assuming ${readFormula(hyp, deciphered)}`}>
                    <span className="stopper" aria-hidden="true" />
                    <div className="sealrows">{lines.slice(i, j).map((l, k) => row(l, i + k))}</div>
                  </section>,
                );
                i = j;
              } else {
                out.push(row(lines[i]!, i));
                if (clash.length && i === bad[0]) out.push(<ForgeryReveal key="reveal" first={lines[clash[0]!]!.formula} second={lines[clash[1]!]!.formula} why={data!.why} />);
                i++;
              }
            }
            return out;
          })()}
        </div>
        <div className={data ? 'q11ffoot' : undefined} style={data ? undefined : { display: 'contents' }}>
        <p className="forgerynote" aria-live="polite">
          {q
            ? spotted
              ? q.caught(stepNo(lines, leak))
              : tapped !== null
                ? q.wrong(stepNo(lines, tapped))
                : ' '
            : spotted
            ? `Caught! Step ${stepNo(lines, leak)} uses ${sourceName(lines[leak]!)} to copy step ${stepNo(lines, leakFrom)} out of a seal that is already broken. Step ${stepNo(lines, leakFrom)} only holds while the seal's assumption is supposed, so it was lost when the seal was broken.`
            : tapped !== null
              ? `Step ${stepNo(lines, tapped)} follows the rules. Look for a step that uses something it cannot reach.`
              : ' '}
        </p>
        <div className="btnrow">
          <button type="button" className="btn primary" disabled={!spotted} onClick={() => setForgery('done')}>
            {q ? q.done : 'Now decipher it honestly'}
          </button>
        </div>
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
