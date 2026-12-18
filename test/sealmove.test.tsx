// @vitest-environment jsdom
/**
 * Stage 2: Hermetic Seal is a bench move (it opens a seal), and seal-closing
 * cards (Alembic →I, Calcination ¬I) close the innermost open seal, with their
 * HAVE filled in automatically.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { equals } from '../src/core/formula';
import type { GameState } from '../src/core/game';
import type { Line } from '../src/core/proof';
import { RECIPES } from '../src/core/recipes';
import { ALL_LEVELS, parseC } from '../src/levels';
import { current, migrateProgress, useStore } from '../src/state/store';
import { Play } from '../src/ui/Play';

const S = () => useStore.getState();
const lines = () => current(S().session!).lines;

/** put a hand-made sheet into the current session */
function setSheet(ls: Line[], depth: number) {
  const s = S().session!;
  const st: GameState = { lines: ls, depth, supplyUsed: 0, locked: 0 };
  useStore.setState({ session: { ...s, forgery: null, history: [st], index: 0 } });
}

beforeAll(() => {
  Object.defineProperty(window, 'innerWidth', { value: 390, configurable: true });
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
    observe() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView = () => {};
  (globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});

beforeEach(() => {
  S().resetProgress();
});

describe('recipe names', () => {
  it('uses the final names; Hermetic Seal is no longer a recipe card', () => {
    const names = Object.values(RECIPES).map((r) => r.name);
    expect(names).not.toContain('Hermetic Seal');
    expect(names).not.toContain('Caput Mortuum');
    expect(RECIPES.alembic).toMatchObject({ rule: 'impI', name: 'Alembic' });
    expect(RECIPES.calcination).toMatchObject({ rule: 'notI', name: 'Calcination' });
    expect(RECIPES.philosophersStone.name).toBe('Revivification');
    for (const L of ALL_LEVELS) expect(L.cards as string[]).not.toContain('hermeticSeal');
  });

  it('old saves keep their used cards under the new ids', () => {
    const { progress } = migrateProgress({ progress: { v: 1, levels: { '3.3': { stars: 3, bestLines: 5 } }, codex: [], deciphered: [], cardsUsed: ['conjunction', 'hermeticSeal', 'caputMortuum'] } }, 1);
    expect(progress.cardsUsed).toEqual(['conjunction', 'alembic', 'calcination']);
    expect(progress.levels['3.3']).toEqual({ stars: 3, bestLines: 5 });
  });
});

describe('Alembic closes the innermost open seal', () => {
  it('auto-binds the innermost seal and writes A→B', () => {
    S().openLevel('3.9');
    const p = parseC('cit.yellow');
    const q = parseC('cit.lustrous');
    setSheet(
      [
        { formula: p, depth: 1, source: { kind: 'assume' } },
        { formula: q, depth: 2, source: { kind: 'assume' } },
        { formula: p, depth: 2, source: { kind: 'rule', rule: 'R', lines: [0], subproofs: [] } },
      ],
      2,
    );
    S().selectCard('alembic');
    S().tapSealCard('alembic');
    const ls = lines();
    expect(ls).toHaveLength(4);
    expect(ls[3]!.depth).toBe(1); // only the inner seal closed
    expect(equals(ls[3]!.formula, { kind: 'imp', left: q, right: p })).toBe(true);
    expect(ls[3]!.source).toEqual({ kind: 'rule', rule: 'impI', lines: [], subproofs: [[1, 2]] });
    expect(S().progress.cardsUsed).toContain('alembic');
  });

  it('with no seal open, it does nothing to the proof: the card closes and the bench tile is nudged', () => {
    S().openLevel('3.4');
    const before = lines();
    S().selectCard('alembic');
    S().tapSealCard('alembic');
    expect(lines()).toBe(before);
    expect(S().session!.index).toBe(0);
    expect(S().session!.card).toBeNull();
    expect(S().session!.sealNudge).not.toBeNull();
  });
});

describe('Calcination', () => {
  const L = ALL_LEVELS.find((l) => l.cards.includes('calcination'))!;

  it('closes a seal that reaches the Caput Mortuum (⊥), writing ¬A', () => {
    S().openLevel(L.id);
    const p = parseC('cit.yellow');
    setSheet(
      [
        { formula: { kind: 'not', arg: p }, depth: 0, source: { kind: 'premise' } },
        { formula: p, depth: 1, source: { kind: 'assume' } },
        { formula: { kind: 'bot' }, depth: 1, source: { kind: 'rule', rule: 'notE', lines: [1, 0], subproofs: [] } },
      ],
      1,
    );
    S().tapSealCard('calcination');
    const ls = lines();
    expect(ls).toHaveLength(4);
    expect(ls[3]!.depth).toBe(0);
    expect(equals(ls[3]!.formula, { kind: 'not', arg: p })).toBe(true);
    expect(ls[3]!.source).toEqual({ kind: 'rule', rule: 'notI', lines: [], subproofs: [[1, 2]] });
  });

  it('refuses a seal that does not end in ⊥', () => {
    S().openLevel(L.id);
    const p = parseC('cit.yellow');
    setSheet(
      [
        { formula: p, depth: 1, source: { kind: 'assume' } },
        { formula: p, depth: 1, source: { kind: 'rule', rule: 'R', lines: [0], subproofs: [] } },
      ],
      1,
    );
    S().tapSealCard('calcination');
    expect(lines()).toHaveLength(2);
    expect(S().session!.feedback).toMatchObject({ kind: 'mismatch', why: { kind: 'wrongGlass' } });
  });
});

describe('the Hermetic Seal tile on the bench', () => {
  let div: HTMLDivElement;
  let root: Root;
  const mount = () => {
    div = document.createElement('div');
    document.body.appendChild(div);
    root = createRoot(div);
    act(() => root.render(<Play />));
  };
  afterEach(() => {
    act(() => root.unmount());
    div.remove();
  });
  const tile = () => div.querySelector<HTMLButtonElement>('button[aria-label^="Hermetic Seal: create a new seal"]');

  it('is absent before seals are unlocked', () => {
    S().openLevel('2.1');
    mount();
    expect(tile()).toBeNull();
  });

  it('is the Workbench’s first tile (apparatus, then books, then stones), and the Recipe box has no Hermetic Seal card (nor Alembic: it breaks seals)', () => {
    S().openLevel('3.3');
    mount();
    const t = tile()!;
    expect(t).not.toBeNull();
    const tiles = [...t.closest('.benchgrid')!.children];
    expect(tiles[0]).toBe(t);
    expect(tiles[1]!.classList.contains('booktile')).toBe(true);
    expect(t.classList.contains('benchcard')).toBe(true);
    const rail = div.querySelector('.wb-box')!;
    expect(rail.textContent).not.toContain('Hermetic Seal');
    expect(rail.textContent).not.toContain('Alembic');
  });

  it('opens the seal picker directly, with no card', () => {
    S().openLevel('3.3');
    mount();
    act(() => tile()!.click());
    expect(S().session!.panel).toBe('seal');
    expect(S().session!.card).toBeNull();
    const dlg = div.querySelector('[role="dialog"]')!;
    expect(div.querySelector(`#${dlg.getAttribute('aria-labelledby')}`)?.textContent).toBe('What do you seal in the flask?');
    // the shared picker: five options, nothing written until confirm, Confirm disabled until a pick
    expect(dlg.querySelectorAll('[role="radio"]')).toHaveLength(5);
    const confirm = [...dlg.querySelectorAll('button')].find((b) => b.textContent === 'Seal it')!;
    expect(confirm.disabled).toBe(true);
    act(() => (dlg.querySelectorAll('[role="radio"]')[2] as HTMLButtonElement).click());
    expect(current(S().session!).lines).toHaveLength(0);
    act(() => confirm.click());
    expect(current(S().session!).lines).toHaveLength(1);
    expect(current(S().session!).lines[0]!.source.kind).toBe('assume');
  });

  it('shakes when the Alembic jar is tapped with no seal open (the jar is greyed)', () => {
    S().openLevel('3.4');
    S().selectCard('alembic');
    mount();
    const jar = div.querySelector<HTMLButtonElement>('.card .slot[data-slot="0"]')!;
    expect(jar.classList.contains('nojar')).toBe(true);
    act(() => jar.click());
    expect(S().session!.card).toBeNull();
    expect(lines()).toHaveLength(current(S().session!).locked);
    expect(tile()!.classList.contains('nudged')).toBe(true);
  });

  it('the Alembic card shows the open seal bound, and its jar closes it', () => {
    S().openLevel('3.3');
    S().openSealWith(parseC('gol.lustrous'));
    S().selectCard('pelican');
    S().clickRow(0);
    S().selectCard('alembic');
    mount();
    const jar = div.querySelector<HTMLButtonElement>('.card .slot[data-slot="0"]')!;
    expect(jar.classList.contains('bound')).toBe(true);
    expect(jar.getAttribute('aria-label')).toContain('the seal 1–2');
    act(() => jar.click());
    const ls = lines();
    expect(ls).toHaveLength(3);
    expect(ls[2]!.source).toMatchObject({ kind: 'rule', rule: 'impI', subproofs: [[0, 1]] });
    // the justification reads "→I 1–2 · Alembic"
    const row = div.querySelectorAll('.row:not(.goalrow)')[2]!;
    expect(row.querySelector('.just .rule')!.textContent).toBe('→I 1–2');
    expect(row.querySelector('.just .rname')!.textContent).toBe('Alembic');
  });
});
