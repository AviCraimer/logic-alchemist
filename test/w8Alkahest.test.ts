// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { ALKAHEST_COPY, alkahestEmblemSvg, alkahestSealMarkSvg, alkahestSvg, alkahestTileSvg, alkahestVialMarkup } from '../src/art/w8Alkahest';
import { STONE } from '../src/art/w8Tools';

function ok(s: string) {
  expect(s).not.toMatch(/NaN|undefined|Infinity|\sid="|url\(#|<text|<image/);
  const doc = new DOMParser().parseFromString(s.startsWith('<svg') ? s.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ') : `<svg xmlns="http://www.w3.org/2000/svg">${s}</svg>`, 'image/svg+xml');
  expect(doc.getElementsByTagName('parsererror').length).toBe(0);
}
describe('w8Alkahest', () => {
  it('finale, emblem and vial draw, deterministically, with the animated groups', () => {
    for (const s of [alkahestSvg(300), alkahestSvg(200, { label: 'The Alkahest' }), alkahestEmblemSvg(40), alkahestEmblemSvg(64, { dim: true }), alkahestVialMarkup(50, 90, 60), alkahestEmblemSvg(40, { ring: 'serpent' }), alkahestTileSvg(52), alkahestTileSvg(52, { disabled: true }), alkahestSealMarkSvg(40)]) ok(s);
    // the tile carries no wax (it must not read as the Hermetic Seal)
    expect(alkahestTileSvg(52)).not.toMatch(/#8E2B22/i);
    expect(ALKAHEST_COPY.opusTitle).toBe('The Scorching Way');
    expect(alkahestSvg(300)).toBe(alkahestSvg(300));
    expect(alkahestSvg(300)).toMatch(/w8akrays/);
    expect(alkahestSvg(300)).toMatch(/w8akglow/);
    expect(alkahestVialMarkup(50, 90, 60)).toContain('akvial');
  });
  it('the red Stone is not in the finale (it is saved for the end of the Great Work)', () => {
    // the only red is the serpent's eye (one small circle), never a gem
    expect((alkahestSvg(300).toUpperCase().match(new RegExp(STONE.toUpperCase(), 'g')) ?? []).length).toBeLessThanOrEqual(1);
    expect(alkahestSvg(300)).not.toMatch(/#FFD2C4/); // the Stone gem's table colour
  });
  it('copy', () => {
    expect(ALKAHEST_COPY.scene.captions.length).toBeGreaterThanOrEqual(4);
    expect(ALKAHEST_COPY.tally(16, 5, 3)).toEqual(['16/16 signs', '5 under par', '3 by the wet way']);
    expect(JSON.stringify(ALKAHEST_COPY)).not.toMatch(/\bcolor|center|Philosopher/);
  });
});
