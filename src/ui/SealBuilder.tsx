/**
 * The workbook's own assumption (10.1; lead, 21 Dec): put together from parts instead of picked from the ready-made ones. A part is a
 * stone in reach (white stone, pouch, bench) with a property, "not" before it if wanted; two parts join with and, or, if … then; and
 * what is made can be joined to a further part. It only builds a formula: the picker around it previews and seals it.
 */
import { useEffect, useMemo, useState } from 'react';
import { type Formula, hiddenNo, isHidden, isWhiteStone } from '../core/formula';
import { FAMILY_NAME, FAMILY_VALUES, type Family, atomFromKey, readFormula, termName } from '../core/world';
import { hiddenPouchSvg } from '../art/qHidden';
import { whiteShape } from '../art/qJar';
import { pearlStoneSvg } from '../art/qTincture';
import { FormulaArt, Species } from './Art';

type Join = 'and' | 'or' | 'imp';
interface Part {
  stone: string | null;
  value: string | null;
  not: boolean;
}
const JOINS: [Join, string][] = [
  ['and', 'and'],
  ['or', 'or'],
  ['imp', 'if … then'],
];
const WORD: Record<string, string> = { glows: 'shines in the dark', hard: 'resists the file', file: 'yields to the file', nail: 'yields to the nail' };
const factOf = (p: Part): Formula | null => {
  if (!p.stone || !p.value) return null;
  const f = atomFromKey(`${p.stone}.${p.value}`);
  return p.not ? { kind: 'not', arg: f } : f;
};
const StoneArt = ({ t }: { t: string }) =>
  isWhiteStone(t) || isHidden(t) ? (
    <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: isHidden(t) ? hiddenPouchSvg(hiddenNo(t), 30) : pearlStoneSvg(whiteShape(t), 30) }} />
  ) : (
    <Species k={t} size={30} />
  );

export function SealBuilder({ stones, onChange }: { stones: readonly string[]; onChange: (f: Formula | null) => void }) {
  const blank = (stone: string | null = stones[0] ?? null): Part => ({ stone, value: null, not: false });
  /** what the first place holds once parts were joined, and are now joined to a further one */
  const [made, setMade] = useState<Formula | null>(null);
  const [parts, setParts] = useState<[Part, Part]>([blank(), blank()]);
  const [join, setJoin] = useState<Join | null>(null);
  const [at, setAt] = useState<0 | 1>(0);
  const [notAll, setNotAll] = useState(false);
  const left = made ?? factOf(parts[0]);
  const right = factOf(parts[1]);
  const whole = useMemo<Formula | null>(() => {
    const f: Formula | null = join ? (left && right ? { kind: join, left, right } : null) : left;
    return f && join && notAll ? { kind: 'not', arg: f } : f;
  }, [made, parts, join, notAll]);
  useEffect(() => onChange(whole), [whole]);

  const edit = (p: Partial<Part>) => setParts(([a, b]) => (at === 0 ? [{ ...a, ...p }, b] : [a, { ...b, ...p }]));
  const part = parts[at];
  const chooseJoin = (j: Join) => {
    if (join === j) {
      setJoin(null);
      setAt(0);
      setNotAll(false);
      return;
    }
    // the second part starts on the first one's stone: most laws speak of one stone
    if (!join && !parts[1].value) setParts(([a, b]) => [a, { ...b, stone: a.stone }]);
    setJoin(j);
    if (left) setAt(1);
  };
  const further = () => {
    setMade(whole);
    setParts([blank(), blank(parts[1].stone)]);
    setJoin('and');
    setNotAll(false);
    setAt(1);
  };
  const startAgain = () => {
    setMade(null);
    setParts([blank(), blank()]);
    setJoin(null);
    setNotAll(false);
    setAt(0);
  };
  const place = (i: 0 | 1, f: Formula | null) => (
    <button type="button" className="sbpart" data-part={i} aria-pressed={at === i} disabled={i === 0 && !!made} onClick={() => setAt(i)} aria-label={`${i === 0 ? 'First' : 'Second'} part: ${f ? readFormula(f) : 'not chosen yet'}`}>
      {f ? <FormulaArt f={f} maxW={window.innerWidth < 360 ? 66 : 92} maxH={50} labelled={false} /> : <span className="sbempty">{i === 0 ? 'first part' : 'second part'}</span>}
    </button>
  );
  return (
    <div className="sbuild">
      <div className="sbline">
        {place(0, left)}
        <div className="sbjoins" role="group" aria-label="Join two parts">
          {JOINS.map(([j, w]) => (
            <button key={j} type="button" className="sbchip" data-join={j} aria-pressed={join === j} disabled={!!made && join === j} onClick={() => chooseJoin(j)}>
              {w}
            </button>
          ))}
        </div>
        {join && place(1, right)}
      </div>
      <div className="sbstones" role="group" aria-label="Which stone">
        {stones.map((t) => (
          <button key={t} type="button" className="sbstone" data-stone={t} aria-pressed={part.stone === t} aria-label={termName(t)} title={termName(t)} onClick={() => edit({ stone: t })}>
            <StoneArt t={t} />
          </button>
        ))}
      </div>
      <p className="sbname" aria-live="polite">
        <span>
          {join && <span className="muted">{at === 0 ? 'First part: ' : 'Second part: '}</span>}
          <b>{part.stone ? termName(part.stone) : 'choose a stone'}</b>
        </span>
        <button type="button" className="sbchip" data-not="" aria-pressed={part.not} onClick={() => edit({ not: !part.not })}>
          not
        </button>
      </p>
      <div className="sbprops">
        {(Object.keys(FAMILY_VALUES) as Family[]).map((fam) => (
          <div key={fam} className="sbfam" role="group" aria-label={FAMILY_NAME[fam]}>
            <span className="sbfamn">{FAMILY_NAME[fam]}</span>
            <span className="sbvals">
              {FAMILY_VALUES[fam].map((v) => (
                <button key={v} type="button" className="sbchip" data-value={v} aria-pressed={part.value === v} onClick={() => edit({ value: v })}>
                  {WORD[v] ?? v}
                </button>
              ))}
            </span>
          </div>
        ))}
      </div>
      {join && (
        <div className="sbmore">
          <button type="button" className="sbchip" data-more="not" aria-pressed={notAll} onClick={() => setNotAll(!notAll)}>
            not (the whole)
          </button>
          <button type="button" className="sbchip" data-more="further" disabled={!whole} onClick={further}>
            join a further part
          </button>
          <button type="button" className="sbchip" data-more="again" onClick={startAgain}>
            start again
          </button>
        </div>
      )}
    </div>
  );
}
