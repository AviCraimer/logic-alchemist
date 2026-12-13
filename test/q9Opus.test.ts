// @vitest-environment jsdom
// PROTOTYPE art for Opus 9 (not wired)
import { describe, expect, it } from 'vitest';
import { STAR_IRON_RECORD, TOME_PAGES, canonStampSvg, elixirWashSvg, lawVolumeCoverSvg, lawVolumeSpineSvg, starIronFact, starIronSvg, tomeCoverSvg, tomeSpineSvg, tomeTileSvg } from '../src/art/q9Opus';
import { THEME } from '../src/art/svg';

const ok = (s: string) => {
  expect(s).not.toMatch(/NaN|undefined|Infinity|\sid="|url\(#|<text|<image/);
  const doc = new DOMParser().parseFromString(s.startsWith('<svg') ? s.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ') : `<svg xmlns="http://www.w3.org/2000/svg">${s}</svg>`, 'image/svg+xml');
  expect(doc.getElementsByTagName('parsererror').length).toBe(0);
};
describe('q9Opus', () => {
  it('everything draws, deterministically', () => {
    for (const f of [() => starIronSvg(56), () => starIronFact('element', 'air', 0, 0, 41, 34), () => tomeTileSvg(52), () => tomeSpineSvg(196, { pages: 3 }), () => tomeCoverSvg(120), () => lawVolumeSpineSvg(196), () => lawVolumeCoverSvg(120), () => canonStampSvg(64), () => canonStampSvg(32), () => elixirWashSvg()]) {
      ok(f());
      expect(f()).toBe(f());
    }
  });
  it('Star-iron is the air-aligned black stone; the tome has twelve pages', () => {
    expect(STAR_IRON_RECORD.element).toBe('air');
    expect(STAR_IRON_RECORD.colour).toBe('black');
    expect(TOME_PAGES).toBe(12);
    expect((tomeSpineSvg(196, { pages: 5 }).match(/fill="#C9A04A" stroke="#8A6A2A" stroke-width=".6"/g) ?? []).length).toBe(5);
  });
  it('no assumption wax in the tome or the canon stamp', () => {
    for (const s of [tomeTileSvg(52), tomeCoverSvg(120), canonStampSvg(64)]) expect(s.toUpperCase()).not.toContain(THEME.WAX.toUpperCase());
  });
});
