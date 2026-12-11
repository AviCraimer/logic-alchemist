// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { COURIER_COPY, COURIER_ICON_PATH, COURIER_WAX, SCROLL_STATES, compareSaves, courierIconSvg, courierShelfSvg, scrollSvg } from '../src/art/libCourier';
import { THEME } from '../src/art/svg';

function wellFormed(s: string, hidden = true) {
  expect(s.startsWith('<svg ')).toBe(true);
  expect(s).not.toMatch(/NaN|undefined|Infinity|\sid="|url\(#|<text|<image/);
  const doc = new DOMParser().parseFromString(s.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '), 'image/svg+xml');
  expect(doc.getElementsByTagName('parsererror').length).toBe(0);
  if (hidden) expect(doc.documentElement.getAttribute('aria-hidden')).toBe('true');
}

describe('libCourier', () => {
  it('icon', () => {
    expect(COURIER_ICON_PATH).toMatch(/^M[MLHVAZ0-9.\s-]+$/);
    wellFormed(courierIconSvg(22));
    wellFormed(courierIconSvg(22, '#fff', 'Courier scroll'), false);
  });
  it('every scroll state, deterministic, with its aspect', () => {
    for (const st of SCROLL_STATES) {
      const s = scrollSvg(160, st);
      wellFormed(s);
      expect(s).toBe(scrollSvg(160, st));
      expect(s).toContain(st === 'open' || st === 'damaged' ? 'height="140"' : 'height="100"');
    }
    expect(scrollSvg(160, 'rolled')).not.toContain('courseal');
    expect(scrollSvg(160, 'sealed')).toContain('courseal');
    expect(scrollSvg(160, 'open')).toContain('courunroll');
    expect(scrollSvg(160, 'damaged')).toContain('#F3EEF8'); // the crack
    wellFormed(courierShelfSvg(80));
  });
  it('the wax is indigo, never assumption red or conclusion gold', () => {
    expect(COURIER_WAX.toUpperCase()).not.toBe(THEME.WAX.toUpperCase());
    for (const st of SCROLL_STATES) expect(scrollSvg(160, st).toUpperCase()).not.toContain(THEME.WAX.toUpperCase());
  });
  it('compareSaves', () => {
    const a = { levels: 30, stars: 80, signs: 6, furthest: '4.3' };
    const b = { levels: 12, stars: 33, signs: 2, furthest: '2.4' };
    expect(compareSaves(a, b).ahead).toBe('here');
    expect(compareSaves(b, a).ahead).toBe('scroll');
    expect(compareSaves(a, { ...a, signs: 7, levels: 29 }).ahead).toBe('mixed');
    expect(compareSaves(a, a).ahead).toBe('same');
    expect(compareSaves(a, b).rows.map((r) => r.label)).toEqual(['Levels won', 'Stars', 'Signs read']);
  });
  it('copy: three steps, both choices, Canadian spelling, no colons-as-jargon', () => {
    expect(COURIER_COPY.steps.length).toBe(3);
    expect(COURIER_COPY.keepHere).toMatch(/Keep this device/);
    expect(COURIER_COPY.replace).toMatch(/Replace with the scroll/);
    expect(JSON.stringify(COURIER_COPY)).not.toMatch(/\bcolor|center|favorite|URL|JSON|localStorage/i);
  });
});
