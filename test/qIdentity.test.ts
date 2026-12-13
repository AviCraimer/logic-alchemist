import { describe, expect, it } from 'vitest';
import { ALIASES, SPECULUM_FRAMES, TRANSMUTE_FRAMES, frameSvg, identitySvg, medallionMarkup, mirrorMarkup, speculumFrameMarkup, transmuteFrameMarkup } from '../src/art/qIdentity';

const clean = (s: string) => expect(s).not.toMatch(/\bid=|Gradient|<text|<image|NaN|undefined/);
describe('identity art', () => {
  it('mirror, medallions and atoms draw deterministically', () => {
    for (const st of ['rest', 'lit', 'cracked'] as const) clean(mirrorMarkup(0, 0, 40, st));
    for (const k of Object.keys(ALIASES) as (keyof typeof ALIASES)[]) for (const s of [96, 40, 28]) { clean(medallionMarkup(k, 0, 0, s)); expect(medallionMarkup(k, 0, 0, s)).toBe(medallionMarkup(k, 0, 0, s)); }
    clean(identitySvg({ alias: 'fool' }, { stone: 'pyr' }, 34, { label: 'Fool’s gold is the same stone as Pyrite' }));
    clean(identitySvg({ bottle: 'diamond', kind: 'all' }, { hidden: 2 }, 34, { lit: true }));
    clean(identitySvg({ pearl: 'round' }, { stone: 'cit' }, 34, { cracked: true }));
  });
  it('every alias names a different real stone', () => {
    const of = Object.values(ALIASES).map((a) => a.of);
    expect(new Set(of).size).toBe(of.length);
  });
  it('storyboard frames all draw', () => {
    for (let k = 0; k < SPECULUM_FRAMES.length; k++) clean(frameSvg(speculumFrameMarkup(k, { stone: 'cit' }, 0, 0, 100)));
    for (let k = 0; k < TRANSMUTE_FRAMES.length; k++) clean(frameSvg(transmuteFrameMarkup(k, { alias: 'fool' }, { stone: 'pyr' }, 0, 0, 100)));
  });
});
