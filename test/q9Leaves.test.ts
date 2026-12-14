import { describe, expect, it } from 'vitest';
import { LEAVES_COPY, REVEAL_MS, mendedGutterSvg, revealSvg, tornStubsSvg } from '../src/art/q9Leaves';

const clean = (s: string) => expect(s).not.toMatch(/\bid=|Gradient|<text|<image|NaN|undefined/);
describe('the missing leaves of Leges Lapidum', () => {
  it('stubs and the mended gutter draw deterministically at any height', () => {
    for (const h of [120, 240, 520]) { const a = tornStubsSvg(h); expect(a).toBe(tornStubsSvg(h)); clean(a); clean(mendedGutterSvg(h)); }
    expect(tornStubsSvg(240, { thread: false })).not.toBe(tornStubsSvg(240));
  });
  it('the reveal is labelled, short, and has a reduced-motion end frame', () => {
    const s = revealSvg();
    clean(s);
    expect(s).toBe(revealSvg());
    expect(s).toContain(`aria-label="${LEAVES_COPY.restored}"`);
    expect(s).toContain('prefers-reduced-motion: reduce');
    expect(REVEAL_MS).toBeLessThanOrEqual(4000);
    expect(LEAVES_COPY.laterWork).toBe('These laws belong to a later work.');
  });
});
