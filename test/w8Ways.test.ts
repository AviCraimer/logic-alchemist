// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { DRY_KINDS, REDUCTION_ICON_PATH, WAYS_COPY, dryIconSvg, dryLines, dryMarkSvg, isWet, reductionIconSvg, twoWaysEmblemSvg, wetIconSvg, wetMarkSvg } from '../src/art/w8Ways';
import { STONE } from '../src/art/w8Tools';
import { THEME } from '../src/art/svg';
import type { StoneLine } from '../src/art/w8Stone';

function ok(s: string, hidden = true) {
  expect(s.startsWith('<svg ')).toBe(true);
  expect(s).not.toMatch(/NaN|undefined|Infinity|\sid="|url\(#|<text|<image/);
  const doc = new DOMParser().parseFromString(s.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '), 'image/svg+xml');
  expect(doc.getElementsByTagName('parsererror').length).toBe(0);
  if (hidden) expect(doc.documentElement.getAttribute('aria-hidden')).toBe('true');
}
describe('w8Ways', () => {
  it('dry marks: both kinds, bare and tile, at gutter and legend sizes; never the Stone red', () => {
    for (const kind of DRY_KINDS) for (const field of ['bare', 'tile'] as const) for (const size of [12, 15, 24]) {
      const s = dryMarkSvg(size, { kind, field });
      ok(s);
      expect(s).toBe(dryMarkSvg(size, { kind, field }));
      expect(s.toUpperCase()).not.toContain(STONE.toUpperCase());
    }
    // the recommended bare mark has no diamond field (it must not read as a quality tag)
    expect(dryMarkSvg(14, { kind: 'step' })).not.toContain('#E6D8BC');
    expect(dryMarkSvg(14, { kind: 'step', field: 'tile' })).toContain('#E6D8BC');
    expect(dryMarkSvg(14, { kind: 'step' })).not.toBe(dryMarkSvg(14, { kind: 'dust' }));
    ok(dryMarkSvg(14, { label: 'dry step' }), false);
  });
  it('wet mark and icons; no gold, no wax', () => {
    for (const size of [26, 48]) ok(wetMarkSvg(size));
    ok(wetIconSvg(14));
    ok(dryIconSvg(14));
    for (const s of [wetMarkSvg(48), wetIconSvg(14)]) expect(s.toUpperCase()).not.toMatch(new RegExp(`${THEME.GOLD}|${THEME.WAX}`.toUpperCase()));
  });
  it('emblem and Reduction icon', () => {
    ok(twoWaysEmblemSvg(96));
    // no red Stone at the meeting point any more
    expect(twoWaysEmblemSvg(96).toUpperCase()).not.toContain(STONE.toUpperCase());
    expect(REDUCTION_ICON_PATH).toMatch(/^M[MLHVQZ0-9.\s-]+$/);
    ok(reductionIconSvg(26));
  });
  it('dryLines / isWet keep the stone propagation', () => {
    const lines: StoneLine[] = [{ n: 1 }, { n: 2, rule: 'DNE', cites: [1] }, { n: 3, rule: 'andI', cites: [2, 1] }, { n: 4, rule: 'andI', cites: [1, 1] }];
    const r = dryLines(lines);
    expect([...r.steps]).toEqual([2]);
    expect([...r.dust].sort()).toEqual([2, 3]);
    expect(isWet(lines)).toBe(false);
    expect(isWet(lines, 4)).toBe(true);
  });
  it('copy: the Ways, Reduction, no Stone-as-mark, no Constructors', () => {
    const all = JSON.stringify(WAYS_COPY);
    expect(all).toMatch(/Reduction/);
    expect(all).not.toMatch(/Purification|Constructors|Stone-Bearers|touched by the Stone|red speck/);
    expect(all).not.toMatch(/\bcolor|center/);
  });
});
