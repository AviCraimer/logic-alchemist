/**
 * Workbench v2, M3 (text and polish): no Grimoire wording in player-facing copy, Sublimation and Rebis described by
 * their new rules, and a reduced-motion path for every new animation.
 */
import { describe, expect, it } from 'vitest';
import ach from '../src/levels/achievements.json';
import { RECIPES } from '../src/core/recipes';
import { ALL_LEVELS } from '../src/levels';
import { HOWTO, TUTORIAL, tipsFor } from '../src/levels/tutorial';
import { BOOKS } from '../src/art/libShelf';
import { NOTEBOOK_COPY } from '../src/art/libNotebook';
import { WAYS_COPY } from '../src/levels/waysCopy';
import { W8_GRIMOIRE } from '../src/art/w8Grimoire';

const flat = (v: unknown): string => (typeof v === 'string' ? v : Array.isArray(v) ? v.map(flat).join(' ') : v && typeof v === 'object' ? Object.values(v).map(flat).join(' ') : '');

describe('no Grimoire wording', () => {
  it('cards, achievements, tutorials, coach tips, the shelf, the Notebook and the level texts', () => {
    const copy = [
      flat(Object.values(RECIPES).map((r) => [r.name, r.explain, r.note])),
      flat(ach),
      flat(HOWTO),
      flat(TUTORIAL),
      flat(ALL_LEVELS.map((L) => tipsFor(L))),
      flat(Object.values(BOOKS).filter((b) => b.id !== 'grimoire')),
      flat(NOTEBOOK_COPY),
      flat(WAYS_COPY),
      flat(W8_GRIMOIRE.map((g) => [g.earned, g.rule, g.name])),
      flat(ALL_LEVELS.map((L) => [L.hint, L.challenge, L.newText])),
    ].join('\n');
    expect(copy).not.toMatch(/Grimoire|Book of Secrets/);
    expect(copy).not.toMatch(/dry shortcut/);
  });
});

describe('the new rules, in words', () => {
  it('Sublimation: two alembics, no mirror pair; Rebis: one step, no split', () => {
    const t = flat([HOWTO.bondForge, HOWTO.rebis, TUTORIAL, ALL_LEVELS.map((L) => tipsFor(L)), RECIPES.bondForge, RECIPES.rebis]);
    expect(t).not.toMatch(/mirror|seal forth|seal back|both seals are created|split on/i);
    expect(RECIPES.bondForge.explain).toMatch(/alembics/);
    expect(HOWTO.rebis!.seal).toBeUndefined();
    expect(HOWTO.bondForge!.seal).toBeUndefined();
  });
});

describe('reduced motion', () => {
  it('every Workbench v2 animation has a reduced-motion path', async () => {
    const fsName = 'node:fs';
    const fs = (await import(/* @vite-ignore */ fsName)) as { readFileSync: (p: string, e: string) => string };
    const css = fs.readFileSync('src/ui/workbench2.css', 'utf8');
    const rm = [...css.matchAll(/@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/g)].map((m) => m[1]).join('\n') + css.split('\n').filter((l: string) => l.includes('prefers-reduced-motion')).join('\n');
    for (const sel of ['.rc-in', '.wy-c', '.wy.tossing .wy-b', '.wy.refuse .wy-b', '.cl.isnew.glint', '.mc.flipping', '.wy-ring.pulse', '.tsw .tsw-sign', '.card.rcturning', '.wb-disc-card']) expect(rm, sel).toContain(sel);
  });
});
