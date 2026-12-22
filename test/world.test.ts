/** The TS world model must match the curriculum's (exported to src/levels/world.json). */
import { describe, expect, it } from 'vitest';
import world from '../src/levels/world.json';
import { FAMILY_VALUES, SIGNS, WORLD } from '../src/core/world';

describe('world table matches the curriculum export', () => {
  it('materials', () => {
    const m = world.materials as unknown as Record<string, [string | null, number, string, string, string, number, string, string]>;
    // (Star-iron is a stone like the others since Opus 11's engine; test/opus11hidden.test.tsx checks that no player sees it yet)
    const all = WORLD as Record<string, unknown>;
    expect(Object.keys(all).sort()).toEqual(Object.keys(m).sort());
    expect(Object.keys(all)).toContain('sti');
    for (const [k, [colour, lustre, element, fineness, hardness, light, ruling, principle]] of Object.entries(m))
      expect(all[k], k).toEqual({ colour, lustre: !!lustre, element, fineness, hardness, light: !!light, ruling, principle });
  });
  it('signs', () => {
    const sg = world.signs as unknown as Record<string, [string, string]>;
    expect(Object.keys(SIGNS).sort()).toEqual(Object.keys(sg).sort());
    for (const [k, [glyph, means]] of Object.entries(sg)) expect({ glyph: SIGNS[k]!.glyph, means: SIGNS[k]!.means }, k).toEqual({ glyph, means });
  });
  it('families', () => {
    for (const [f, vs] of Object.entries(world.families)) expect(FAMILY_VALUES[f as keyof typeof FAMILY_VALUES], f).toEqual(vs);
  });
});
