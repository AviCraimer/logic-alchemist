/**
 * Opus 9 (∀) screens: Decantation's stone picker. (The cut scene, the canon stamp and the tome arrive in M3–M4.)
 */
import { applyRecipe, cursor, whiteOf } from '../core/game';
import { MATERIAL_NAME, type MaterialKey } from '../core/world';
import { levelById } from '../levels';
import { DECANT_COPY } from '../levels/opus9';
import { pearlStoneSvg } from '../art/qTincture';
import { whiteShape } from '../art/qJar';
import { current, useStore } from '../state/store';
import { FormulaArt, Species } from './Art';
import { Modal } from './Panels';

/** the White Stones whose Alkahest seal is open where the next line goes (innermost first) */
export function whitesInReach(lines: Parameters<typeof cursor>[0]): string[] {
  const scope = cursor(lines).scope;
  return [...scope]
    .reverse()
    .map((i) => whiteOf(lines.lines, i))
    .filter((w): w is string => !!w);
}

/** Decantation: pour the white tincture onto one stone of the bench, or onto a White Stone in reach */
export function PourPicker() {
  const session = useStore((s) => s.session)!;
  const setPanel = useStore((s) => s.setPanel);
  const choose = useStore((s) => s.chooseTerm);
  const L = levelById(session.levelId)!;
  const st = current(session);
  const whites = whitesInReach(st);
  const options: { term: string; name: string; art: React.ReactNode }[] = [
    ...whites.map((w) => ({
      term: w,
      name: DECANT_COPY.white,
      art: <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: pearlStoneSvg(whiteShape(w), 44) }} />,
    })),
    ...L.materials.map((m) => ({ term: m, name: MATERIAL_NAME[m as MaterialKey] ?? m, art: <Species k={m} size={44} /> })),
  ];
  const preview = (term: string) => {
    if (!session.binding) return null;
    const r = applyRecipe(st, session.binding, { makeIndex: 0, free: {}, term });
    return r.ok ? r.state.lines[r.state.lastAdded ?? r.state.lines.length - 1]?.formula ?? null : null;
  };
  return (
    <Modal title={DECANT_COPY.title} onClose={() => setPanel(null)}>
      <p className="muted small">{DECANT_COPY.body}</p>
      <div className="q9pour" role="list">
        {options.map((o) => {
          const f = preview(o.term);
          return (
            <button key={o.term} type="button" role="listitem" className="q9pouropt" data-term={o.term} onClick={() => choose(o.term)} aria-label={`Pour onto ${o.name}`}>
              {o.art}
              <span className="q9pourname">{o.name}</span>
              {f && (
                <span className="q9pourprev" aria-hidden="true">
                  <FormulaArt f={f} unit={20} maxW={150} maxH={70} labelled={false} />
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="btnrow">
        <button type="button" className="btn" onClick={() => setPanel(null)}>
          {DECANT_COPY.cancel}
        </button>
      </div>
    </Modal>
  );
}
