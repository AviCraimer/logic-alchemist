// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { CAPUT_DESCRIPTIONS, CAPUT_SMOKE, CAPUT_VARIANTS, caputMortuumMarkup, caputMortuumSvg } from '../src/art/caputMortuum';

/** parses as SVG (no parsererror), one root <svg>, sane numbers */
function wellFormed(s: string): Element {
  expect(s.startsWith('<svg ')).toBe(true);
  expect(s.endsWith('</svg>')).toBe(true);
  expect(s).not.toMatch(/NaN|undefined|Infinity/);
  const doc = new DOMParser().parseFromString(s.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '), 'image/svg+xml');
  expect(doc.getElementsByTagName('parsererror').length).toBe(0);
  const root = doc.documentElement;
  expect(root.tagName).toBe('svg');
  expect(root.getElementsByTagName('svg').length).toBe(0);
  return root;
}

const SIZES = [16, 20, 34, 52, 104, 160];

describe('caputMortuumSvg', () => {
  it.each(CAPUT_VARIANTS)('variant %s: well-formed square svg at every size', (variant) => {
    for (const size of SIZES) {
      const s = caputMortuumSvg(size, { variant });
      const root = wellFormed(s);
      expect(root.getAttribute('width')).toBe(String(size));
      expect(root.getAttribute('height')).toBe(String(size));
      expect(root.getAttribute('viewBox')).toBe('0 0 100 100');
      expect(root.getAttribute('aria-hidden')).toBe('true');
      // no fonts, images, or ids (ids would clash when several skulls share a page)
      expect(s).not.toMatch(/<text|<image|font-family|\sid="/);
    }
  });

  it.each(CAPUT_VARIANTS)('variant %s is deterministic', (variant) => {
    for (const size of SIZES) expect(caputMortuumSvg(size, { variant })).toBe(caputMortuumSvg(size, { variant }));
  });

  it('variants differ from each other; the default is variant e', () => {
    const all = new Set(CAPUT_VARIANTS.map((variant) => caputMortuumSvg(52, { variant })));
    expect(all.size).toBe(CAPUT_VARIANTS.length);
    expect(caputMortuumSvg(52)).toBe(caputMortuumSvg(52, { variant: 'e' }));
    expect(Object.keys(CAPUT_DESCRIPTIONS).sort()).toEqual([...CAPUT_VARIANTS]);
  });

  it('drops fine detail at small sizes (level of detail)', () => {
    for (const variant of CAPUT_VARIANTS) {
      const big = caputMortuumSvg(160, { variant });
      const tiny = caputMortuumSvg(20, { variant });
      expect(tiny.length).toBeLessThanOrEqual(big.length);
    }
    expect(caputMortuumSvg(20, { variant: 'c' }).length).toBeLessThan(caputMortuumSvg(160, { variant: 'c' }).length);
  });
});

describe('variant e (v2): open neck with smoke', () => {
  const CORK = '#8A6A3A';
  it('has no cork, an open mouth and smoke; e0 keeps the old cork and has no smoke', () => {
    for (const size of SIZES) {
      const e = caputMortuumSvg(size, { variant: 'e' });
      expect(e).not.toContain(CORK);
      expect(e).toContain('<ellipse');
      expect(e).toContain(CAPUT_SMOKE);
      const e0 = caputMortuumSvg(size, { variant: 'e0' });
      expect(e0).toContain(CORK);
      expect(e0).not.toContain(CAPUT_SMOKE);
    }
  });
  it('smoke collapses with size: full curl + puff at 160, one curl at 52, one short wisp at 20', () => {
    const smokes = (s: string) => (s.match(new RegExp(`fill="${CAPUT_SMOKE}"`, 'g')) ?? []).length;
    expect(smokes(caputMortuumSvg(160))).toBe(3); // haze, wisp, puff
    expect(smokes(caputMortuumSvg(52))).toBe(1);
    expect(smokes(caputMortuumSvg(20))).toBe(1);
    expect(caputMortuumSvg(20).length).toBeLessThan(caputMortuumSvg(52).length);
    expect(caputMortuumSvg(52).length).toBeLessThan(caputMortuumSvg(160).length);
  });
  it('keeps everything inside the 100 grid (smoke included)', () => {
    for (const size of [20, 52, 160]) {
      const nums = [...caputMortuumSvg(size).matchAll(/d="([^"]+)"/g)].flatMap((m) => m[1]!.match(/-?\d+(\.\d+)?/g)!.map(Number));
      expect(Math.min(...nums)).toBeGreaterThanOrEqual(-1);
      expect(Math.max(...nums)).toBeLessThanOrEqual(101);
    }
  });
});

describe('caputMortuumMarkup', () => {
  it.each(CAPUT_VARIANTS)('variant %s: a group fitted and centred in the box', (variant) => {
    const m = caputMortuumMarkup(10, 20, 60, 40, variant);
    expect(m.startsWith('<g ')).toBe(true);
    expect(m.endsWith('</g>')).toBe(true);
    // square of side min(w, h) = 40, centred horizontally: x 10 + (60 - 40) / 2 = 20
    expect(m).toContain('transform="translate(20 20) scale(0.4000)"');
    wellFormed(`<svg width="100" height="100" viewBox="0 0 100 100">${m}</svg>`);
    expect(caputMortuumMarkup(10, 20, 60, 40, variant)).toBe(m);
  });
});
