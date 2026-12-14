/**
 * World 4's one-off screens: the order-free flasks tutorial (after the first win of 4.6, and again from
 * "Laws of the glass"), the "New test unlocked" banner, and the win dock that stacks the banner above the
 * win bar (WORLD4-DESIGN §3.3–3.4, §5).
 */
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { touchstoneSvg, jewellersFileSvg, bundleIconSvg, unlockRaysSvg } from '../art/w4Instruments';
import { FAMILY_VALUES, type Family } from '../core/world';
import { LEVELS, type LevelDef, parseC } from '../levels';
import { FormulaArt, InstrIcon, Tag } from './Art';
import { darkChamberSvg } from '../art/w6Lunar';
import { prefersReducedMotion } from './fireSequence';
import { TUT_SCENES, TUT_STILL, TUT_TWO } from './tutorialArt';

const STAGE_LOOPS_MS = 18000;

/**
 * The order-free tutorial. mode 'reward': kicker "Unlocked · reward for 4.6", button Got it (and the win
 * dock rises after). mode 'review': kicker "Law of the glass · since 4.6", button Close.
 */
export function OrderFreeTutorial({ mode, onDone }: { mode: 'reward' | 'review'; onDone: () => void }) {
  const reduced = prefersReducedMotion();
  const stage = useRef<HTMLButtonElement>(null);
  const ok = useRef<HTMLButtonElement>(null);
  const [run, setRun] = useState(0);
  // three loops, then the still pairs; a tap replays
  useEffect(() => {
    if (reduced) return;
    const el = stage.current;
    if (!el) return;
    el.classList.remove('run', 'rest');
    void el.offsetWidth;
    el.classList.add('run');
    const t = window.setTimeout(() => {
      el.classList.remove('run');
      el.classList.add('rest');
    }, STAGE_LOOPS_MS);
    return () => window.clearTimeout(t);
  }, [run, reduced]);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ok.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDone();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [onDone]);
  return (
    // tapping the scrim does nothing: a stray tap cannot skip it unseen
    <div className="scrim w4t-scrim">
      <div className="modal w4t" role="dialog" aria-modal="true" aria-labelledby="w4t-title" aria-describedby="w4t-lede">
        <header className="w4t-head">
          <span className="w4kick">{mode === 'reward' ? 'Unlocked · reward for 4.6' : 'Law of the glass · since 4.6'}</span>
          <h2 id="w4t-title">Order-free conjunctions</h2>
          <p id="w4t-lede" className="w4t-lede">
            Not a new recipe: a law of the glass. From now on, ∧&nbsp;conjunctions with the same facts match, in any order and any grouping.
          </p>
        </header>
        {reduced ? (
          <div className="w4t-stage rest" role="img" aria-label="Before and after: a conjunction of red, fire-aligned and middling-grade equals one of middling-grade, fire-aligned and red; a conjunction inside a conjunction equals one conjunction of all three facts." dangerouslySetInnerHTML={{ __html: TUT_STILL }} />
        ) : (
          <button ref={stage} className="w4t-stage" type="button" aria-label="Replay the demonstration" aria-describedby="w4t-desc" onClick={() => setRun((r) => r + 1)}>
            <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: TUT_SCENES + TUT_STILL }} />
            <span className="w4t-dots" aria-hidden="true">
              <i className="d1" />
              <i className="d2" />
            </span>
            <span className="w4t-replay" aria-hidden="true">
              ↻ tap to replay
            </span>
          </button>
        )}
        <p id="w4t-desc" className="sr-only">
          Animation, about 6 seconds, repeating. First: a conjunction holding three facts about the Salamander stone (red, fire-aligned, middling-grade), and a conjunction holding the same three facts in reverse order. The second conjunction’s facts slide into line, the two conjunctions click together and a gold equals sign lights. Then: a conjunction holding a conjunction of the first two facts, plus the third. The inner conjunction dissolves and everything settles into one conjunction of three facts, which matches the nested one.
        </p>
        <ul className="w4t-notes">
          <li>
            <span dangerouslySetInnerHTML={{ __html: TUT_TWO + '</span>' }} style={{ display: 'contents' }} />
            <span>Two facts as well.</span>
          </li>
          <li>
            <span className="w4t-ic" aria-hidden="true">
              ✓
            </span>
            <span>Works inside every recipe: Separation, Conjunction, Projection, Twin Retorts.</span>
          </li>
          <li>
            <span className="w4t-ic" aria-hidden="true">
              ↔
            </span>
            <span>Your steps keep the order you wrote. Dumbbells&nbsp;(∨) still keep their sides.</span>
          </li>
        </ul>
        <footer className="w4t-foot">
          <span className="muted small">{mode === 'reward' ? 'See it again any time: Recipe box › Laws of the glass.' : 'Laws of the glass hold in every level from 4.7 on.'}</span>
          <button ref={ok} className="btn primary w4t-ok" type="button" onClick={onDone}>
            {mode === 'reward' ? 'Got it' : 'Close'}
          </button>
        </footer>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- the "New test unlocked" banner
interface UnlockCopy {
  kicker: string;
  title: string;
  body: string;
  tile: ReactNode;
  chips: ReactNode;
}

const svg = (markup: string, cls = 'art') => <span className={cls} dangerouslySetInnerHTML={{ __html: markup }} />;

const HARD_CHIP: Record<string, string> = { nail: 'yields to the nail', file: 'yields to the file', hard: 'resists the file' };

/** what a win unlocks, as banner copy; null if it unlocks no test and no recall-several-facts */
export function unlockCopy(L: LevelDef): UnlockCopy | null {
  const kicker = `New test unlocked · reward for ${L.id}`;
  const famChips = (fam: Family, label?: (v: string) => string) => (
    <>
      {FAMILY_VALUES[fam].map((v) => (
        <span key={v} className="w4chip">
          <Tag family={fam} value={v} size={34} />
          {label ? label(v) : v}
        </span>
      ))}
    </>
  );
  for (const u of L.unlockAfter) {
    if (u === 'fineness')
      return {
        kicker,
        title: 'The Touchstone: test fineness',
        body: 'Rub a stone on the black touchstone: its streak shows base, middling or fine. Every stone you have met now has one more secret.',
        tile: svg(touchstoneSvg(64, { streak: 'fine' }), 'art w4inst'),
        chips: famChips('fineness'),
      };
    if (u === 'hardness')
      return {
        kicker,
        title: 'The Jeweller’s file: test hardness',
        body: 'Try a stone against a fingernail and a steel file: does it yield to the nail, to the file, or resist both?',
        tile: svg(jewellersFileSvg(64, { mark: 'hard' }), 'art w4inst'),
        chips: famChips('hardness', (v) => HARD_CHIP[v] ?? v),
      };
    if (u === 'bundle')
      return {
        kicker: `Unlocked · reward for ${L.id}`,
        title: 'Recall many facts in one conjunction',
        body: 'In Recall, tick several known facts about one stone and they go in as one step. A conjunction can now hold three or more facts, and Separation takes any one out.',
        tile: svg(bundleIconSvg(54, '#F2C46D'), 'art w4inst'),
        chips: (
          <span className="w4chip">
            <FormulaArt f={parseC('sal.red & sal.fire & sal.middling')} maxH={44} maxW={120} labelled={false} flat />3 facts, 1 step
          </span>
        ),
      };
    // the Dark chamber (reward for 5.10, first used in 6.4): the designer's cabinet picture (OPUS6-DESIGN §4)
    if (u === 'light')
      return {
        kicker,
        title: 'The Dark chamber: test inner light',
        body: 'Sun a stone, then shut it in the dark chamber: does it shine in the dark?',
        tile: svg(darkChamberSvg(80, { result: 'glows' }), 'art w4inst w6inst'),
        chips: (
          <span className="w4chip">
            <Tag family="light" value="glows" size={34} />
            shines in the dark
          </span>
        ),
      };
    const other: Partial<Record<string, [string, string]>> = {
      element: ['The Athanor: test element', 'Heat a stone in the athanor: it answers fire, water, earth or air.'],
      lustre: ['The Agate burnisher: test lustre', 'Burnish a stone with agate: a lustrous one shines back.'],
    };
    const o = other[u];
    if (o)
      return {
        kicker,
        title: o[0],
        body: o[1],
        tile: <span className="art w4inst"><InstrIcon k={u as Family} size={54} color="#F2C46D" /></span>,
        chips: u === 'element' ? famChips('element') : null,
      };
  }
  return null;
}

export function UnlockBanner({ copy, onDone }: { copy: UnlockCopy; onDone: () => void }) {
  return (
    <div className="w4unlock" role="status">
      <div className="w4tile">
        {svg(unlockRaysSvg(128), 'w4rays')}
        {copy.tile}
      </div>
      <div className="w4text grow">
        <span className="w4kick">{copy.kicker}</span>
        <div className="w4title">{copy.title}</div>
        <p className="w4body">{copy.body}</p>
      </div>
      {copy.chips && <div className="w4chips">{copy.chips}</div>}
      <button type="button" className="btn small" onClick={onDone}>
        Got it
      </button>
    </div>
  );
}

/** instruments new in this level (the first level that offers them) and not used yet: they glint */
const INSTR_INTRO = new Map<string, string>();
export function newInstruments(L: LevelDef, used: readonly string[] = []): string[] {
  if (!INSTR_INTRO.size) for (const l of LEVELS) for (const t of l.tests) if (!INSTR_INTRO.has(t)) INSTR_INTRO.set(t, l.id);
  return L.tests.filter((t) => INSTR_INTRO.get(t) === L.id && !used.includes(t));
}

