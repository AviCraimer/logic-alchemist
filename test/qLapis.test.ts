import { describe, expect, it } from 'vitest';
import { LAPIS_FACETS, LAPIS_FRAMES, WORK_STAGES, facetChipSvg, finaleNodeSvg, greatEggSvg, lapisGemSvg, lapisSealSvg } from '../src/art/qLapis';

const clean = (s: string) => expect(s).not.toMatch(/\bid=|Gradient|<text|<image|NaN|undefined/);
describe('Lapis Philosophorum', () => {
  it('the gem draws for every facet count and complete, deterministically', () => {
    const keys = LAPIS_FACETS.map((f) => f.key);
    for (let k = 0; k <= 5; k++) { const a = lapisGemSvg(keys.slice(0, k), 64); expect(a).toBe(lapisGemSvg(keys.slice(0, k), 64)); clean(a); }
    clean(lapisGemSvg(keys, 64, { complete: true, label: 'The Philosopher’s Stone' }));
    expect(lapisGemSvg([], 64)).not.toBe(lapisGemSvg(keys, 64));
  });
  it('five distinct facet colours; chips, eggs, seal and nodes draw', () => {
    expect(new Set(LAPIS_FACETS.map((f) => f.col)).size).toBe(5);
    for (const f of LAPIS_FACETS) clean(facetChipSvg(f.key));
    for (const st of WORK_STAGES) clean(greatEggSvg(st, 100));
    for (const s of [48, 30, 20]) clean(lapisSealSvg(s));
    for (const st of ['locked', 'open', 'done'] as const) clean(finaleNodeSvg(st));
    expect(LAPIS_FRAMES.length).toBe(9);
  });
});
