import { describe, expect, it } from 'vitest';
import { VOLATILISE_FRAMES, placePickMarkup, volatiliseFrameSvg } from '../src/art/qVolatilise';

describe('Volatilisation (∃I)', () => {
  it('draws every frame for several stones and shapes deterministically, without ids, gradients or text', () => {
    expect(VOLATILISE_FRAMES.length).toBe(7);
    for (const st of ['cit', 'sap', 'rub'])
      for (const sh of ['diamond', 'round', 'tall'] as const)
        for (let k = 0; k < VOLATILISE_FRAMES.length; k++) {
          const a = volatiliseFrameSvg(k, st, 100, sh);
          expect(a).toBe(volatiliseFrameSvg(k, st, 100, sh));
          expect(a).not.toMatch(/\bid=|Gradient|<text|<image|NaN|undefined/);
        }
  });
  it('the place picker differs when chosen', () => {
    expect(placePickMarkup(0, 0, 40, true)).not.toBe(placePickMarkup(0, 0, 40, false));
  });
});
