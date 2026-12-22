/**
 * The curriculum's checker (engine.py) and the game's must give the same verdict, step for step, on the same proofs, so that the two
 * can't drift apart. test/fixtures/crosscheck.json holds the proofs and engine.py's verdicts; tools/crosscheck-checker.py writes it.
 */
import { describe, expect, it } from 'vitest';
import { type Sameness } from '../src/core/formula';
import { checkProof } from '../src/core/proof';
import { rowToLine } from '../src/levels';
import fixture from './fixtures/crosscheck.json';

interface Case { kind: string; note: string; same: string; bench: string[]; bad: number; twin: boolean; proof: [number, string, string, (number | [number, number])[]][] }
const CASES = fixture.cases as unknown as Case[];
const SAME: Record<string, Sameness> = { strict: false, orderfree: true, bind: 'bind', bind2: 'bind2' };
/** the first step the game rejects (1-based), 0 if it accepts the proof */
const verdict = (c: Case): number => {
  const d = checkProof(c.proof.map(([d, f, rule, cites]) => rowToLine({ d, f, rule, cites })), { orderFree: SAME[c.same], stones: c.bench });
  return d.length ? d[0]!.line + 1 : 0;
};
const group = (g: string) => CASES.filter((c) => c.kind.split(' ')[0] === g);

describe('the game’s checker agrees with the curriculum’s', () => {
  it('the fixture is worth something: many proofs of each kind, valid and invalid, every quantifier rule rejected somewhere', () => {
    for (const g of ['model', 'negtest', 'broken', 'walk']) expect(group(g).length, g).toBeGreaterThan(25);
    expect(CASES.filter((c) => !c.bad).length).toBeGreaterThan(300);
    expect(CASES.filter((c) => c.bad).length).toBeGreaterThan(1000);
    const by = (r: string) => CASES.filter((c) => c.bad && c.proof[c.bad - 1]![2] === r).length;
    for (const r of ['EI', 'EIN', 'AE', 'AI', 'R', '>I']) expect(by(r), r).toBeGreaterThan(20);
  });
  for (const g of ['model', 'negtest', 'feat', 'broken', 'walk'])
    it(`${g}: the same first wrong step, or none`, () => {
      const off = group(g)
        // EXPORT-FORMAT E2.2, the one known difference (next test)
        .filter((c) => !c.twin && verdict(c) !== c.bad)
        .map((c) => `${c.kind} [${c.same}] engine.py: ${c.bad}, game: ${verdict(c)}\n${c.proof.map((r, i) => `  ${i + 1} ${'|'.repeat(r[0])}${r[1]} ; ${r[2]} ${JSON.stringify(r[3])}`).join('\n')}`);
      expect(off.slice(0, 3).join('\n'), `${off.length} differ`).toBe('');
    });
});

describe('the one known difference (EXPORT-FORMAT E2.2)', () => {
  it('a lid whose two bottles are interchangeable: engine.py knows a bottle by what Fixation writes, the game by its place, so the game gives each its own pouch', () => {
    const twins = CASES.filter((c) => c.twin);
    expect(twins.length).toBeGreaterThan(0);
    // sound either way: "some stone glows, and some stone glows" may be fixed onto two pouches
    for (const c of twins) expect(verdict(c) === 0 || verdict(c) === c.bad, c.kind).toBe(true);
  });
});

describe('the fixture is up to date', () => {
  it('engine.py has not changed since the verdicts were written (checked where the curriculum is at hand)', async () => {
    const [fsName, cryptoName] = ['node:fs', 'node:crypto'];
    const fs = (await import(/* @vite-ignore */ fsName)) as { existsSync(p: string): boolean; readFileSync(p: string): Uint8Array };
    const { createHash } = (await import(/* @vite-ignore */ cryptoName)) as { createHash(a: string): { update(b: Uint8Array): { digest(e: string): string } } };
    const path = '/home/claude/outputs/claude/curriculum/v2/engine.py';
    if (!fs.existsSync(path)) return;
    expect(createHash('sha256').update(fs.readFileSync(path)).digest('hex'), 'run tools/crosscheck-checker.py').toBe(fixture.engine);
  });
});
