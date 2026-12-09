import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { type Formula, and, atom, bot, entails, equals, imp, key, not, or, show } from '../src/core/formula';
import { parse } from '../src/core/parse';
import { type Line, checkProof, justificationText, structure } from '../src/core/proof';
import {
  RECIPES,
  type Binding,
  type Env,
  type Meta,
  type RecipeId,
  bind,
  emptyBinding,
  fire,
  freeMetas,
} from '../src/core/recipes';

// ---------------------------------------------------------------- arbitraries
const atoms = ['p', 'q', 'r', 's'].map((n) => atom(n));
const arbFormula: fc.Arbitrary<Formula> = fc.letrec<{ f: Formula }>((tie) => ({
  f: fc.oneof(
    { depthSize: 'small', withCrossShrink: true },
    fc.constantFrom(...atoms),
    fc.constant(bot),
    tie('f').map(not),
    fc.tuple(fc.constantFrom('and', 'or', 'imp', 'iff' as const), tie('f'), tie('f')).map(
      ([kind, left, right]) => ({ kind, left, right }) as Formula,
    ),
  ),
})).f;

describe('formulas', () => {
  it('show/parse round-trips (unicode and ascii)', () => {
    fc.assert(
      fc.property(arbFormula, (f) => {
        expect(equals(parse(show(f)), f)).toBe(true);
        expect(equals(parse(show(f, { ascii: true })), f)).toBe(true);
      }),
    );
  });
  it('parses predicate atoms and precedence', () => {
    const f = parse('colour(citrine, yellow) & shine(citrine) -> ~p | q');
    expect(f.kind).toBe('imp');
    expect(show(f)).toBe('(colour(citrine, yellow) ∧ shine(citrine)) → (¬p ∨ q)');
  });
  it('-> is right-associative', () => {
    expect(equals(parse('p -> q -> r'), imp(atom('p'), imp(atom('q'), atom('r'))))).toBe(true);
  });
  it('key is injective on equal/unequal formulas', () => {
    fc.assert(fc.property(arbFormula, arbFormula, (a, b) => (key(a) === key(b)) === equals(a, b)));
  });
});

// ---------------------------------------------------------------- checker basics
const P = atom('p');
const Q = atom('q');
const prem = (formula: Formula): Line => ({ formula, depth: 0, source: { kind: 'premise' } });

describe('checker', () => {
  it('accepts a simple →I proof and rejects a scope leak', () => {
    const good: Line[] = [
      prem(imp(P, Q)),
      { formula: P, depth: 1, source: { kind: 'assume' } },
      { formula: Q, depth: 1, source: { kind: 'rule', rule: 'impE', lines: [0, 1], subproofs: [] } },
      { formula: imp(P, Q), depth: 0, source: { kind: 'rule', rule: 'impI', lines: [], subproofs: [[1, 2]] } },
    ];
    expect(checkProof(good)).toEqual([]);
    expect(justificationText(good, 3)).toBe('→I 2–3');
    // the Forger: carry Q out of the closed seal
    const forged: Line[] = [...good, { formula: Q, depth: 0, source: { kind: 'rule', rule: 'R', lines: [2], subproofs: [] } }];
    expect(checkProof(forged).map((d) => d.line)).toEqual([4]);
  });
  it('rejects a wrong rule application', () => {
    const bad: Line[] = [prem(and(P, Q)), { formula: atom('r'), depth: 0, source: { kind: 'rule', rule: 'andE', lines: [0], subproofs: [] } }];
    expect(checkProof(bad)).toHaveLength(1);
  });
  it('sibling seals are separate subproofs', () => {
    const lines: Line[] = [
      prem(or(P, Q)),
      { formula: P, depth: 1, source: { kind: 'assume' } },
      { formula: or(Q, P), depth: 1, source: { kind: 'rule', rule: 'orI', lines: [1], subproofs: [] } },
      { formula: Q, depth: 1, source: { kind: 'assume' } },
      { formula: or(Q, P), depth: 1, source: { kind: 'rule', rule: 'orI', lines: [3], subproofs: [] } },
      { formula: or(Q, P), depth: 0, source: { kind: 'rule', rule: 'orE', lines: [0], subproofs: [[1, 2], [3, 4]] } },
    ];
    expect(checkProof(lines)).toEqual([]);
    expect(structure(lines).enclosing.map((e) => e.length)).toEqual([0, 1, 1, 1, 1, 0]);
  });
});

// ---------------------------------------------------------------- binding engine
describe('recipe binding', () => {
  const lines: Line[] = [prem(imp(P, Q)), prem(and(P, Q)), prem(P)];
  it('binds, mismatches by wrong glass, and clashes', () => {
    let b: Binding = emptyBinding('projection');
    const wrong = bind(lines, 0, b, 0, 1); // flask is not an alembic
    expect(wrong).toEqual({ ok: false, why: { kind: 'wrongGlass' } });
    const ok = bind(lines, 0, b, 0, 0);
    expect(ok.ok).toBe(true);
    if (!ok.ok) return;
    b = ok.binding;
    const clash = bind(lines, 0, b, 1, 1); // △ is already p; p ∧ q clashes
    expect(clash).toEqual({ ok: false, why: { kind: 'clash', meta: 'tri' } });
    const ok2 = bind(lines, 0, b, 1, 2);
    expect(ok2.ok).toBe(true);
    if (!ok2.ok) return;
    const r = fire(lines, 0, ok2.binding, { makeIndex: 0, free: {} });
    expect(r.ok && equals(r.line.formula, Q)).toBe(true);
  });
  it('a closed seal is out of reach', () => {
    const ls: Line[] = [
      { formula: P, depth: 1, source: { kind: 'assume' } },
      { formula: P, depth: 1, source: { kind: 'rule', rule: 'R', lines: [0], subproofs: [] } },
      { formula: imp(P, P), depth: 0, source: { kind: 'rule', rule: 'impI', lines: [], subproofs: [[0, 1]] } },
    ];
    expect(bind(ls, 0, emptyBinding('pelican'), 0, 1)).toEqual({ ok: false, why: { kind: 'outOfReach' } });
  });
  it('a seal cannot close on its own assumption', () => {
    const ls: Line[] = [{ formula: P, depth: 1, source: { kind: 'assume' } }];
    expect(bind(ls, 1, emptyBinding('hermeticSeal'), 0, 0)).toEqual({ ok: false, why: { kind: 'sealTooShort' } });
  });
});

// ---------------------------------------------------------------- soundness property
/** Random play through the binding engine: every line it makes checks, and top-level lines follow from the premises. */
describe('random play is sound', () => {
  const recipeIds = Object.keys(RECIPES) as RecipeId[];
  it('engine output always passes the independent checker', () => {
    fc.assert(
      fc.property(
        fc.array(fc.constantFrom(...atoms, imp(P, Q), and(P, Q), or(P, Q), not(P)), { minLength: 1, maxLength: 3 }),
        fc.array(fc.tuple(fc.nat(30), fc.array(fc.nat(30), { maxLength: 3 }), fc.nat(3), fc.nat(5)), { maxLength: 25 }),
        (premises, moves) => {
          let lines: Line[] = premises.map(prem);
          let depth = 0;
          for (const [rIdx, rows, mk, assumeIdx] of moves) {
            // sometimes open a seal
            if (rIdx % 7 === 0 && depth < 2) {
              lines = [...lines, { formula: [P, Q, and(P, Q), not(Q), imp(Q, P), bot][assumeIdx]!, depth: depth + 1, source: { kind: 'assume' } }];
              depth++;
              continue;
            }
            const id = recipeIds[rIdx % recipeIds.length]!;
            let b = emptyBinding(id);
            let okAll = true;
            RECIPES[id].have.forEach((_, i) => {
              if (!okAll) return;
              const res = bind(lines, depth, b, i, (rows[i] ?? 0) % lines.length);
              if (res.ok) b = res.binding;
              else okAll = false;
            });
            if (!okAll) continue;
            const makeIndex = mk % RECIPES[id].make.length;
            const free: Env = {};
            for (const m of freeMetas(RECIPES[id], makeIndex)) free[m as Meta] = atoms[mk % atoms.length]!;
            const r = fire(lines, depth, b, { makeIndex, free });
            if (!r.ok) continue;
            lines = [...lines, r.line];
            depth = r.line.depth;
          }
          expect(checkProof(lines)).toEqual([]);
          for (const l of lines) if (l.depth === 0) expect(entails(premises, l.formula)).toBe(true);
        },
      ),
      { numRuns: 300 },
    );
  });
});
