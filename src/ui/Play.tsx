import { useEffect, useState } from 'react';
import { RULE_LABEL } from '../core/proof';
import { RECIPES, type RecipeId } from '../core/recipes';
import { MATERIAL_NAME, type MaterialKey, factParts, readFormula } from '../core/world';
import { LEVELS, WORLD_TITLE, levelById } from '../levels';
import { current, recallable, useStore } from '../state/store';
import { FormulaArt, InstrIcon, Species, Star, ToolIcon, useDeciphered } from './Art';
import { BookDialog, ChoosePicker, HintPanel, RecallDialog, SealPicker, TestDialog, Toast, WinOverlay } from './Panels';
import { ProofSheet } from './ProofSheet';
import { RecipeCard } from './RecipeCard';

function useWidth() {
  const [w, setW] = useState(() => window.innerWidth);
  useEffect(() => {
    const on = () => setW(window.innerWidth);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return w;
}

export function Play() {
  const session = useStore((s) => s.session)!;
  const s = useStore();
  const L = levelById(session.levelId)!;
  const st = current(session);
  const deciphered = useDeciphered();
  const width = useWidth();
  const [benchMat, setBenchMat] = useState<MaterialKey | undefined>(undefined);
  const mismatches = session.card ? (session.mismatchesByCard[session.card] ?? 0) : 0;
  const pointerCard: RecipeId | null =
    session.hintTier >= 2
      ? (() => {
          const next = L.solution[st.lines.length];
          if (next?.source.kind === 'assume') return 'hermeticSeal';
          if (next?.source.kind === 'rule') {
            const rule = next.source.rule;
            return L.cards.find((c) => RECIPES[c].rule === rule) ?? null;
          }
          return null;
        })()
      : null;

  // keyboard shortcuts: Ctrl/Cmd+Z undo, Shift+Ctrl/Cmd+Z redo, Escape cancels a picked ingredient
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) s.redo();
        else s.undo();
      } else if (e.key === 'Escape' && !session.panel) s.cancelPick();
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [s, session.panel]);

  const sheetW = width >= 1100 ? width - 240 - 380 - 60 : width - 40;
  const left = L.supply - st.supplyUsed;

  return (
    <div className="play">
      <header className="topbar">
        <button type="button" className="brand" onClick={s.toLevelSelect} aria-label="Back to the level list">
          <Species k="cit" size={30} />
          <span>Logic Alchemist</span>
        </button>
        <span className="crumb">
          World {L.world} · {WORLD_TITLE[L.world]} <span className="sep">/</span> <b>{L.id} {L.title}</b>
        </span>
        <span className="spacer" />
        <span className="linecount" aria-live="polite">
          {st.lines.length} {st.lines.length === 1 ? 'line' : 'lines'} · par {L.par}
        </span>
        <button type="button" className={`btn ${mismatches >= 3 && session.hintTier === 0 ? 'pulse' : ''}`} onClick={() => (session.hintTier === 0 ? s.takeHint() : s.setPanel('hint'))}>
          Hint{session.hintTier > 0 ? ` (${session.hintTier}/3)` : ''}
        </button>
        <button type="button" className="btn" onClick={s.undo} disabled={session.index === 0} aria-keyshortcuts="Control+Z">
          Undo
        </button>
        <button type="button" className="btn" onClick={s.redo} disabled={session.index >= session.history.length - 1}>
          Redo
        </button>
        <button type="button" className="btn" onClick={s.restart}>
          Restart
        </button>
      </header>

      <div className="body">
        <div className="railcol">
        <nav className="rail moves" aria-label="Bench moves">
          <span className="railhead">Bench</span>
          <button type="button" className="railbtn" onClick={() => s.setPanel('test')} disabled={L.tests.length === 0 || session.won}>
            <InstrIcon k={L.tests[0] ?? 'colour'} size={26} color="#F2C46D" />
            <span className="grow">Run test</span>
            <span className="mono muted">{L.tests.length ? `${left} left` : 'none'}</span>
          </button>
          <button type="button" className="railbtn" onClick={() => s.setPanel('recall')} disabled={session.won || L.id === '1.1'}>
            <InstrIcon k="recall" size={26} />
            <span className="grow">Recall</span>
            <span className="mono muted">known fact</span>
          </button>
          {L.book.length > 0 && (
            <button type="button" className="railbtn" onClick={() => s.setPanel('book')} disabled={session.won}>
              <InstrIcon k="book" size={26} color="#E2C27A" />
              <span className="grow">Old book</span>
              <span className="mono muted">{L.book.length} page{L.book.length > 1 ? 's' : ''}</span>
            </button>
          )}
        </nav>
        <nav className="rail recipes" aria-label="Recipe box">
          <span className="railhead">Recipe box</span>
          {L.cards.length === 0 && <span className="muted small pad">No recipes yet. Run a test!</span>}
          {L.cards.map((id) => {
            const r = RECIPES[id];
            const on = session.card === id;
            return (
              <button
                key={id}
                type="button"
                className={`railbtn card-${id} ${on ? 'on' : ''} ${pointerCard === id ? 'pointed' : ''}`}
                aria-pressed={on}
                onClick={() => s.selectCard(on ? null : id)}
                disabled={session.won}
              >
                <ToolIcon k={r.tool} size={26} color={on ? '#F2C46D' : '#F3EEF8'} />
                <span className="grow">{r.name}</span>
                <span className="mono">{RULE_LABEL[r.rule]}</span>
                {!s.progress.cardsUsed.includes(id) && <span className="newdot" aria-label="new" />}
              </button>
            );
          })}
        </nav>
        </div>

        <main className="main">
          <div className="goal" aria-label={`Goal: ${readFormula(L.goal, deciphered)}`}>
            <span className="goallbl">Goal</span>
            <FormulaArt f={L.goal} maxW={Math.max(200, sheetW - 300)} labelled={false} />
            <span className="say">{readFormula(L.goal, deciphered)}</span>
          </div>
          {L.newText && st.lines.length <= st.locked && <p className="intro">{L.newText}</p>}
          <ProofSheet rowMaxW={sheetW} />
        </main>

        <aside className="side" aria-label="Bench and recipe card">
          <section className="bench">
            <div className="benchhead">
              <h2>On the bench</h2>
              <span className="muted small">tests left: <b>{left}</b></span>
            </div>
            <div className="benchgrid">
              {L.materials.map((m) => (
                <button
                  key={m}
                  type="button"
                  className="benchcard"
                  onClick={() => {
                    setBenchMat(m as MaterialKey);
                    const knowsIt = recallable(L, s.progress.codex).some((f) => factParts(f.kind === 'not' ? f.arg : f)?.material === m);
                    s.setPanel(!knowsIt && L.tests.length > 0 && left > 0 ? 'test' : 'recall');
                  }}
                  aria-label={`${MATERIAL_NAME[m as MaterialKey]}: show known facts`}
                >
                  <Species k={m} size={52} />
                  <span>{MATERIAL_NAME[m as MaterialKey]}</span>
                </button>
              ))}
            </div>
          </section>
          <div className="cardslot">
          {session.card ? (
            <RecipeCard id={session.card} compact={width < 1100} />
          ) : (
            <div className="cardplaceholder">
              <p>
                <b>Pick a recipe card</b> from the recipe box. Then click an ingredient on the card, and the row you think fits it. Nothing is highlighted in advance: a
                wrong row just won’t seat.
              </p>
            </div>
          )}
          {session.card && (
            <p className="muted small pad">Press Escape to put down a picked ingredient. Ctrl+Z undoes the last line.</p>
          )}
          </div>
        </aside>
      </div>

      {session.won && <WinOverlay />}
      <Toast />
      {session.panel === 'test' && <TestDialog initial={benchMat} />}
      {session.panel === 'recall' && <RecallDialog initial={benchMat} />}
      {session.panel === 'book' && <BookDialog />}
      {session.panel === 'seal' && <SealPicker />}
      {session.panel === 'choose' && <ChoosePicker />}
      {session.panel === 'hint' && <HintPanel />}
    </div>
  );
}

export function LevelSelect() {
  const progress = useStore((s) => s.progress);
  const open = useStore((s) => s.openLevel);
  const reset = useStore((s) => s.resetProgress);
  const worlds = [1, 2, 3];
  return (
    <div className="select">
      <header className="selecthead">
        <Species k="cit" size={64} />
        <div>
          <h1>Logic Alchemist</h1>
          <p className="muted">Stage 1 · Worlds 1–3. Experiment on stones, combine what you find with recipe cards, and prove the goal.</p>
        </div>
      </header>
      {worlds.map((w) => (
        <section key={w} className="world">
          <h2>
            World {w} · {WORLD_TITLE[w]}
          </h2>
          <div className="levelgrid">
            {LEVELS_BY_WORLD(w).map((L) => {
              const p = progress.levels[L.id];
              return (
                <button key={L.id} type="button" className={`levelbtn ${p ? 'done' : ''}`} onClick={() => open(L.id)}>
                  <span className="lid">{L.id}</span>
                  <span className="ltitle">{L.title}</span>
                  <span className="lgoal">
                    <FormulaArt f={L.goal} unit={22} maxW={200} maxH={80} labelled={false} />
                  </span>
                  <span className="lstars" aria-label={`${p?.stars ?? 0} of 3 stars`}>
                    {[1, 2, 3].map((i) => (
                      <Star key={i} on={(p?.stars ?? 0) >= i} size={16} />
                    ))}
                    <span className="muted small"> par {L.par}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
      <footer className="selectfoot">
        <span className="muted small">All levels are open for play-testing. Progress is saved in this browser.</span>
        <button
          type="button"
          className="btn small"
          onClick={() => {
            if (window.confirm('Forget all stars, codex facts and deciphered signs?')) reset();
          }}
        >
          Reset progress
        </button>
      </footer>
    </div>
  );
}

const LEVELS_BY_WORLD = (w: number) => LEVELS.filter((l) => l.world === w);
