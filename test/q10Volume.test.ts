import { describe, expect, it } from 'vitest';
import { LAW10_TITLE_OPTIONS, lawVolume10CoverSvg, lawVolume10SpineSvg, sharedLidDevice } from '../src/art/q10Volume';
import { BOOKS, coverSvg, spineSvg } from '../src/art/libShelf';
import { headpieceSvg, initialSvg, tailpieceSvg } from '../src/art/libOrnaments';

const clean = (s: string) => expect(s).not.toMatch(/\bid=|Gradient|<text|<image|NaN|undefined/);
describe('the Opus 10 law volume', () => {
  it('draws spine, cover and device deterministically at every shelf height', () => {
    for (const h of [192, 178, 150, 120, 104]) { const a = spineSvg('v10', h); expect(a).toBe(spineSvg('v10', h)); clean(a); }
    for (const s of [lawVolume10SpineSvg(196), lawVolume10CoverSvg(120), coverSvg('v10', 120), sharedLidDevice(50, 50, 20)]) clean(s);
    expect(coverSvg('v10')).not.toBe(coverSvg('v9'));
    expect(spineSvg('v10')).not.toBe(spineSvg('v9'));
  });
  it('has its own face, ornaments and three title options', () => {
    expect(BOOKS.v10.face).toBe('concord');
    for (const s of [headpieceSvg('v10', 300), tailpieceSvg('v10'), initialSvg('v10', 46)]) clean(s);
    expect(LAW10_TITLE_OPTIONS.length).toBe(3);
  });
});
