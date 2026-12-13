import { describe, expect, it } from 'vitest';
import { FIXATION_FRAMES, POUCH_STATES, boldNumeral, fixationFrameSvg, hiddenPouchSvg, hiddenStoneName } from '../src/art/qHidden';
import { HIDDEN_CAP } from '../src/art/qTincture';

describe('production Hidden Stone', () => {
  it('draws every numeral, size, state and ground deterministically, without ids, gradients or text', () => {
    for (let n = 1; n <= HIDDEN_CAP; n++)
      for (const size of [96, 56, 40, 28, 20])
        for (const state of POUCH_STATES)
          for (const ground of ['dark', 'card'] as const) {
            const a = hiddenPouchSvg(n, size, { state, ground });
            expect(a).toBe(hiddenPouchSvg(n, size, { state, ground }));
            expect(a).not.toMatch(/\bid=|Gradient|<text|<image|NaN|undefined/);
          }
  });
  it('condensed numerals grow with the numeral and stay narrower than the face allows', () => {
    expect(boldNumeral(8).w).toBeGreaterThan(boldNumeral(1).w);
    expect(boldNumeral(8).w).toBeLessThan(26);
    expect(hiddenStoneName(7)).toBe('Hidden Stone Ⅶ');
  });
  it('the empty ghost has no numeral; the Fixation frames all draw', () => {
    expect(hiddenPouchSvg(3, 28, { state: 'ghost', numeral: false }).match(/<path/g)!.length).toBe(1);
    expect(FIXATION_FRAMES.length).toBe(7);
    for (let k = 0; k < FIXATION_FRAMES.length; k++) expect(fixationFrameSvg(k, 2)).not.toMatch(/NaN|undefined/);
  });
});
