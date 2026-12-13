import { describe, expect, it } from 'vitest';
import { EXCHANGE_FRAMES, LID_MAX, MERGE_REFUSE_FRAMES, lidSeats } from '../src/art/qLids';

describe('Opus 10 lids', () => {
  it('seats are centred, spaced 0.9 bottle widths, capped at three', () => {
    expect(lidSeats(1, 30)).toEqual({ xs: [0], span: 0 });
    const two = lidSeats(2, 30);
    expect(two.span).toBeCloseTo(27);
    expect(two.xs[0]! + two.xs[1]!).toBeCloseTo(0);
    expect(lidSeats(5, 30).xs.length).toBe(LID_MAX);
  });
  it('frame timings increase', () => {
    for (const F of [EXCHANGE_FRAMES, MERGE_REFUSE_FRAMES]) for (let i = 1; i < F.length; i++) expect(F[i]!.t).toBeGreaterThan(F[i - 1]!.t);
  });
});
