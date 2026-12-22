import { describe, expect, it } from 'vitest';
import { letterSceneSvg, letterPaperSvg } from '../src/art/q11Letter';
import { weddingSvg } from '../src/art/q11Wedding';
import { SHEET, nodeOf, svgFor } from '../src/art/vessels';
import { checkProof } from '../src/core/proof';
import { equals } from '../src/core/formula';
import { FORGERIES, FORGERY_DATA, RAW_LEVELS, levelById, parseC } from '../src/levels';
import { INTROS } from '../src/levels/intros';
import { LETTERS, LETTER_SCENE_COPY, WEDDING_COPY, WEDDING_LEVEL } from '../src/levels/opus11';

describe('Opus 11 story', () => {
  it('the forgery of 11.5 breaks at its named step and nowhere else', () => {
    expect(checkProof(FORGERIES['11.5']!).map((d) => d.line + 1)).toEqual([FORGERY_DATA['11.5']!.bad]);
    expect(equals(FORGERIES['11.5']!.at(-1)!.formula, parseC(FORGERY_DATA['11.5']!.goal))).toBe(true);
  });
  it('has one letter for each first step a letter brings', () => {
    for (const [id, ls] of Object.entries(LETTERS)) expect(levelById(id)!.givens.length).toBe(ls.length);
  });
  it('has an intro line for every Opus 11 level', () => {
    for (const l of RAW_LEVELS.filter((x) => x.world === 11)) expect(INTROS[l.id], l.id).toBe(l.intro);
  });
  it('draws the wedding from the goal of 11.11 itself', () => {
    const L = levelById(WEDDING_LEVEL)!;
    const pic = svgFor(nodeOf(L.goal, L.orderFree), SHEET);
    const out = weddingSvg(pic);
    // every shape of the statement is in the scene, but the hover halos
    const shapes = (s: string) => [...s.replace(/<g class="qhalo"[\s\S]*?<\/g>/g, '').matchAll(/ d="([^"]+)"/g)].map((m) => m[1]);
    const got = new Set(shapes(out));
    expect(shapes(pic.markup).every((d) => got.has(d))).toBe(true);
  });
  it('is deterministic, with no ids, and speaks of steps and proofs', () => {
    expect(letterSceneSvg()).toBe(letterSceneSvg());
    expect(letterSceneSvg() + letterPaperSvg()).not.toMatch(/\sid=/);
    expect(JSON.stringify([LETTER_SCENE_COPY, WEDDING_COPY, LETTERS, RAW_LEVELS.filter((l) => l.world === 11).map((l) => l.intro)])).not.toMatch(/\bsheet\b|\bline\b|\brose\b|\bpink\b|grimoire/i);
  });
});
