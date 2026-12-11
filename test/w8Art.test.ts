// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { CLEAR, STONE, W8_TOOLS, W8_TOOL_PATHS, bellJarMarkup, notSealMarkup, purificationEmblemSvg, purifyHowSvg, w8ToolIconSvg } from '../src/art/w8Tools';
import { DOOR_OPEN_COPY, DOOR_OPEN_STATES, doorBadgeSvg, sealedDoorOpenSvg } from '../src/art/w8Doors';
import { W8_GRIMOIRE, W8_SHORTCUTS, shortcutEmblemSvg, shortcutOf } from '../src/art/w8Grimoire';
import {
  FINALE_COPY,
  MUTUS_ICON_PATH,
  MUTUS_PLATES,
  MUTUS_PLATE_OF,
  PURE_ICON_PATH,
  SECRET_COPY,
  SECRET_STATES,
  STONE_COPY,
  isPure,
  mutusIconSvg,
  mutusPlateSvg,
  opus8EmblemSvg,
  philosophersStoneSvg,
  pureIconSvg,
  pureMarkSvg,
  secretDoorSvg,
  stoneGemSvg,
  stoneLines,
  stoneSpeckSvg,
  type StoneLine,
} from '../src/art/w8Stone';

/** parses as SVG, one root <svg>, no nested <svg>, sane numbers, no ids, no text, no images */
function wellFormed(s: string, o: { hidden?: boolean } = { hidden: true }): Element {
  expect(s.startsWith('<svg ')).toBe(true);
  expect(s.endsWith('</svg>')).toBe(true);
  expect(s).not.toMatch(/NaN|undefined|Infinity|null/);
  expect(s).not.toMatch(/\sid="|<image|url\(#|<text|clip-path|<script/);
  const doc = new DOMParser().parseFromString(s.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '), 'image/svg+xml');
  expect(doc.getElementsByTagName('parsererror').length).toBe(0);
  const root = doc.documentElement;
  expect(root.tagName).toBe('svg');
  expect(root.getElementsByTagName('svg').length).toBe(0);
  if (o.hidden) expect(root.getAttribute('aria-hidden')).toBe('true');
  return root;
}
const det = (f: () => string) => expect(f()).toBe(f());
const pathOk = (d: string) => {
  expect(d).toMatch(/^M/);
  expect(d).not.toMatch(/NaN|undefined/);
  expect(d).toMatch(/^[MLHVQCAZ0-9.\s-]+$/);
};

describe('w8Tools', () => {
  it('four rail icons in the ToolIcon idiom (48 grid, stroke 2.8, no fill)', () => {
    expect(W8_TOOLS).toEqual(['purify', 'revive', 'rebis', 'invert']);
    for (const k of W8_TOOLS) {
      pathOk(W8_TOOL_PATHS[k]);
      for (const size of [48, 26, 20]) {
        const root = wellFormed(w8ToolIconSvg(k, size));
        expect(root.getAttribute('viewBox')).toBe('0 0 48 48');
        expect(root.getAttribute('width')).toBe(String(size));
        const p = root.getElementsByTagName('path')[0]!;
        expect(p.getAttribute('stroke-width')).toBe('2.8');
        expect(p.getAttribute('fill')).toBe('none');
      }
    }
    expect(new Set(W8_TOOLS.map((k) => W8_TOOL_PATHS[k])).size).toBe(4);
  });
  it('the How it works picture: two jars on the left, two lifted on the right, classed for the loop', () => {
    const s = purifyHowSvg(160);
    const root = wellFormed(s);
    expect(root.getAttribute('viewBox')).toBe('0 0 160 96');
    expect(root.querySelectorAll('g.w8lift').length).toBe(1);
    expect(root.querySelectorAll('g.w8shine').length).toBe(1);
    // the knob of each jar is a rect: 2 left + 2 lifted (+ 2 bases)
    expect(root.querySelectorAll('g.w8lift rect').length).toBe(2);
    wellFormed(purifyHowSvg(240, { label: 'Two bell jars give back the thing itself' }), { hidden: false });
    det(() => purifyHowSvg(160));
  });
  it('emblem at every size; jar and seal helpers are plain markup', () => {
    for (const size of [160, 64, 32]) wellFormed(purificationEmblemSvg(size));
    expect(bellJarMarkup(50, 80, 40, 50)).toMatch(/^<path /);
    expect(notSealMarkup(10, 10, 5)).toContain('#8E2B22');
    expect(STONE).not.toBe('#8E2B22'); // the Stone's red is not the wax (assumption) red
    expect(CLEAR).toMatch(/^#[0-9A-F]{6}$/);
  });
});

describe('w8Doors', () => {
  it('both doors, every state, wide and small, well formed and deterministic', () => {
    for (const door of [1, 2] as const)
      for (const state of DOOR_OPEN_STATES)
        for (const w of [200, 150, 34]) {
          const s = sealedDoorOpenSvg(w, { door, state });
          const root = wellFormed(s);
          expect(root.getAttribute('data-state')).toBe(state);
          expect(root.getAttribute('data-door')).toBe(String(door));
          expect(root.getAttribute('viewBox')).toBe('0 0 100 130');
          det(() => sealedDoorOpenSvg(w, { door, state }));
        }
  });
  it('the opening markup carries every animated layer; the stills carry none', () => {
    const root = wellFormed(sealedDoorOpenSvg(150, { state: 'opening' }));
    for (const c of ['w8light', 'w8gift', 'w8leaf', 'w8leafopen', 'w8wax', 'w8waxL', 'w8waxR', 'w8stamp', 'w8crack']) expect(root.querySelectorAll(`g.${c}`).length).toBe(1);
    for (const st of ['sealed', 'cracked', 'open'] as const) expect(sealedDoorOpenSvg(150, { state: st })).not.toMatch(/class="w8(leaf|wax|light)/);
  });
  it('the two doors differ only where they should (stamp and gift)', () => {
    expect(sealedDoorOpenSvg(150, { door: 1, state: 'sealed' })).not.toBe(sealedDoorOpenSvg(150, { door: 2, state: 'sealed' }));
    expect(sealedDoorOpenSvg(150, { door: 1, state: 'open' })).not.toBe(sealedDoorOpenSvg(150, { door: 2, state: 'open' }));
    // a bad state falls back to sealed
    expect(sealedDoorOpenSvg(150, { state: 'ajar' as never })).toContain('data-state="sealed"');
  });
  it('badges and copy', () => {
    for (const d of [1, 2] as const) for (const o of [true, false]) wellFormed(doorBadgeSvg(d, o));
    wellFormed(doorBadgeSvg(1, true, 34, { label: 'The Sealed Door, open' }), { hidden: false });
    expect(DOOR_OPEN_COPY[1].law).toBe('¬¬A ⊢ A');
    expect(DOOR_OPEN_COPY[2].law).toBe('A → B ⊢ ¬A ∨ B');
    for (const c of Object.values(DOOR_OPEN_COPY)) for (const v of Object.values(c)) expect(v).not.toMatch(/World/);
  });
});

describe('w8Grimoire', () => {
  it('three shortcuts, earned in 8.2, 8.3 and 8.6', () => {
    expect(W8_SHORTCUTS).toEqual(['revive', 'rebis', 'invert']);
    expect(W8_GRIMOIRE.map((g) => g.earnedIn)).toEqual(['8.2', '8.3', '8.6']);
    expect(shortcutOf('philosophersStone')?.name).toBe('Revivification');
    expect(shortcutOf('rebis')?.abbr).toBe('LEM');
    expect(shortcutOf('nope')).toBeNull();
  });
  it('emblems at every size, each its own picture', () => {
    const big = W8_SHORTCUTS.map((k) => shortcutEmblemSvg(k, 96));
    expect(new Set(big).size).toBe(3);
    for (const k of W8_SHORTCUTS)
      for (const size of [160, 96, 40, 28]) {
        const root = wellFormed(shortcutEmblemSvg(k, size));
        expect(root.getAttribute('data-shortcut')).toBe(k);
        det(() => shortcutEmblemSvg(k, size));
      }
  });
});

describe('w8Stone: the Stone mark', () => {
  // 8.2's par proof: 1 book, 2 recall, 3–5 seal, 6 Calcination 3–5, 7 Purification 6
  const p82: StoneLine[] = [{ n: 1 }, { n: 2 }, { n: 3 }, { n: 4, cites: [1, 3] }, { n: 5, cites: [4, 2] }, { n: 6, rule: 'notI', seals: [[3, 5]] }, { n: 7, rule: 'DNE', cites: [6] }];
  it('8.2: only the last line is touched (the Pure challenge holds)', () => {
    const { drops, touched } = stoneLines(p82);
    expect([...drops]).toEqual([7]);
    expect([...touched]).toEqual([7]);
    expect(touched.size).toBe(1);
  });
  it('8.8: the drop inside the seal touches 8–12, as the curriculum says', () => {
    const p88: StoneLine[] = [
      { n: 1 }, { n: 2 }, { n: 3 }, { n: 4 }, { n: 5, cites: [3, 4] }, { n: 6, cites: [5, 2] },
      { n: 7, rule: 'notI', seals: [[4, 6]] }, { n: 8, rule: 'DNE', cites: [7] }, { n: 9, rule: 'impI', seals: [[3, 8]] },
      { n: 10, cites: [9, 1] }, { n: 11, rule: 'notI', seals: [[2, 10]] }, { n: 12, rule: 'DNE', cites: [11] },
    ];
    const { drops, touched } = stoneLines(p88);
    expect([...drops].sort((a, b) => a - b)).toEqual([8, 12]);
    expect([...touched].sort((a, b) => a - b)).toEqual([8, 9, 10, 11, 12]);
    expect(isPure(p88, 6)).toBe(true);
    expect(isPure(p88, 12)).toBe(false);
  });
  it('Revivification and Rebis are drops; Inversion only in its classical shape; a seal counts through its last line', () => {
    expect(stoneLines([{ n: 1, rule: 'IP' }]).drops.has(1)).toBe(true);
    expect(stoneLines([{ n: 1, rule: 'LEM' }]).drops.has(1)).toBe(true);
    expect(stoneLines([{ n: 1, rule: 'DEM' }]).drops.has(1)).toBe(false);
    expect(stoneLines([{ n: 1, rule: 'DEM', classical: true }]).drops.has(1)).toBe(true);
    // a drop inside a seal, not on its last line, does not touch the seal's conclusion
    const t = stoneLines([{ n: 1 }, { n: 2, rule: 'DNE', cites: [1] }, { n: 3, cites: [1] }, { n: 4, rule: 'impI', seals: [[1, 3]] }]).touched;
    expect(t.has(4)).toBe(false);
    expect(isPure([{ n: 1 }, { n: 2, cites: [1] }])).toBe(true);
  });
  it('speck, gem and Pure mark are well formed', () => {
    for (const size of [28, 15, 12]) {
      wellFormed(stoneSpeckSvg(size));
      wellFormed(stoneSpeckSvg(size, { kind: 'drop' }));
    }
    expect(stoneSpeckSvg(12)).toContain('touched');
    expect(stoneSpeckSvg(12, { kind: 'drop' })).toContain('drop');
    wellFormed(stoneSpeckSvg(12, { label: STONE_COPY.speckLabel.touched }), { hidden: false });
    for (const size of [96, 48, 20]) wellFormed(stoneGemSvg(size));
    for (const size of [96, 56, 24]) wellFormed(pureMarkSvg(size));
    wellFormed(pureIconSvg(16));
    pathOk(PURE_ICON_PATH);
    expect(STONE_COPY.chipTouched(6)).toBe('touched · rests on 6');
  });
});

describe('w8Stone: the Liber Mutus, the finale, B.1', () => {
  it('plates: every key, no words, plate mark; level map', () => {
    for (const k of MUTUS_PLATES) {
      const root = wellFormed(mutusPlateSvg(k, 240));
      expect(root.getAttribute('data-plate')).toBe(k);
      expect(root.getAttribute('viewBox')).toBe('0 0 120 96');
      det(() => mutusPlateSvg(k, 240));
    }
    expect(new Set(MUTUS_PLATES.map((k) => mutusPlateSvg(k))).size).toBe(MUTUS_PLATES.length);
    expect(MUTUS_PLATE_OF['8.7']).toBe('ouroboros');
    expect(MUTUS_PLATE_OF['B.1']).toBe('blank');
    pathOk(MUTUS_ICON_PATH);
    wellFormed(mutusIconSvg(16));
  });
  it('the finale is classed for its slow motion; the emblem has a lod and a dim state', () => {
    const root = wellFormed(philosophersStoneSvg(320));
    for (const c of ['w8rays', 'w8glow', 'w8serpent']) expect(root.querySelectorAll(`g.${c}`).length).toBe(1);
    wellFormed(philosophersStoneSvg(200, { label: "The Philosopher's Stone" }), { hidden: false });
    for (const size of [96, 64, 40, 28]) wellFormed(opus8EmblemSvg(size));
    expect(opus8EmblemSvg(40, { dim: true })).toContain('opacity=".45"');
    expect(FINALE_COPY.tally(16, 3, 2)).toEqual(['16/16 signs', '3 under par', '2 pure proofs']);
  });
  it('the secret door in its three states', () => {
    for (const s of SECRET_STATES)
      for (const w of [150, 40]) {
        const root = wellFormed(secretDoorSvg(w, s));
        expect(root.getAttribute('data-state')).toBe(s);
      }
    expect(secretDoorSvg(150, 'found')).toContain('w8seam');
    expect(secretDoorSvg(150, 'hidden')).not.toContain('w8seam');
    for (const v of Object.values(SECRET_COPY)) expect(v).not.toMatch(/World/);
  });
});
