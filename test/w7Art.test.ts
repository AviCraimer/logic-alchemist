// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { SHEET, nodeOf, svgFor } from '../src/art/vessels';
import { parseC } from '../src/levels/index';
import { HONESTY_STATES, MASKS, MASK_FIELD, MASK_NAME, isMask, maskTitle, maskTokenSvg, maskedSpeakerLabel, maskedSpeakerSvg, turbaMedallionSvg } from '../src/art/w7Masks';
import { honestyFactMarkup, honestyFactSvg, honestyLeaf, honestyParts, honestyReading, parseHonKey } from '../src/art/w7Honesty';
import { WET_COPY, blotStainSvg, blotterSvg, blottedNumbering, taintedLines, wetBlotSvg, wetInkIconSvg, wetJustification } from '../src/art/w7Ink';
import { ROMAN, SESSIONS, assemblyEmblemSvg, assemblySealSvg, oathIconSvg, rollSlotSvg, rulingIconSvg, sessionHeading, sessionOf } from '../src/art/w7Turba';
import { PLATES, PLATE_KEYS, plateOf, platePictureSvg } from '../src/art/w7Plates';

/** parses as SVG, one root <svg>, no nested <svg>, sane numbers, no ids, no text, no images */
function wellFormed(s: string, o: { hidden?: boolean } = { hidden: true }): Element {
  expect(s.startsWith('<svg ')).toBe(true);
  expect(s.endsWith('</svg>')).toBe(true);
  expect(s).not.toMatch(/NaN|undefined|Infinity|null/);
  expect(s).not.toMatch(/\sid="|<image|url\(#|<text|clip-path/);
  const doc = new DOMParser().parseFromString(s.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '), 'image/svg+xml');
  expect(doc.getElementsByTagName('parsererror').length).toBe(0);
  const root = doc.documentElement;
  expect(root.tagName).toBe('svg');
  expect(root.getElementsByTagName('svg').length).toBe(0);
  if (o.hidden) expect(root.getAttribute('aria-hidden')).toBe('true');
  return root;
}
const det = (f: () => string) => expect(f()).toBe(f());

describe('w7Masks', () => {
  it('eight masks, each with a name, a distinct field, and Canadian-neutral titles', () => {
    expect(MASKS).toHaveLength(8);
    expect(new Set(MASKS.map((m) => MASK_FIELD[m])).size).toBe(8);
    for (const m of MASKS) {
      expect(MASK_NAME[m]).toMatch(/^the [A-Z][a-z]+$/);
      expect(maskTitle(m)).toMatch(/^The /);
      expect(isMask(m)).toBe(true);
    }
    expect(isMask('forger')).toBe(false);
  });
  it('portraits: every mask × state × size is well formed and deterministic', () => {
    for (const m of MASKS)
      for (const st of HONESTY_STATES)
        for (const size of [160, 72, 40, 28]) {
          const s = maskedSpeakerSvg(m, size, { state: st });
          const root = wellFormed(s);
          expect(root.getAttribute('data-state')).toBe(st);
          expect(root.getAttribute('width')).toBe(String(size));
          det(() => maskedSpeakerSvg(m, size, { state: st }));
        }
  });
  it('the same hooded figure under every mask: only the mask layer differs', () => {
    const strip = (s: string) => s.replace(/<g transform="translate\(50\.5 47\)[\s\S]*<\/g><circle cx="50" cy="50" r="46" fill="none"/, '#MASK#').replace(/data-mask="\w+"/, '').replace(/fill="#[0-9A-F]{6}"/, '');
    const a = strip(maskedSpeakerSvg('lion', 96));
    for (const m of MASKS) expect(strip(maskedSpeakerSvg(m, 96)).replace(/<circle cx="50" cy="50" r="46" fill="#[0-9A-F]{6}"\/>/, '')).toBe(a.replace(/<circle cx="50" cy="50" r="46" fill="#[0-9A-F]{6}"\/>/, ''));
  });
  it('falsely shows the Forger beneath (his colombina); truly shows a beard; small sizes drop detail', () => {
    expect(maskedSpeakerSvg('swan', 96, { state: 'falsely' })).toContain('#EFE6D6');
    expect(maskedSpeakerSvg('swan', 96, { state: 'unknown' })).not.toContain('#EFE6D6');
    expect(maskedSpeakerSvg('swan', 96, { state: 'truly' })).toContain('#E9E4EE');
    expect(maskedSpeakerSvg('lion', 28).length).toBeLessThan(maskedSpeakerSvg('lion', 96).length);
  });
  it('labels and fallbacks', () => {
    expect(maskedSpeakerSvg('eagle', 60, { label: 'The Eagle "says"' })).toContain('role="img"');
    wellFormed(maskedSpeakerSvg('eagle', 60, { label: 'x' }), { hidden: false });
    expect(maskedSpeakerLabel('lion', 'falsely')).toMatch(/Forger/);
    wellFormed(maskedSpeakerSvg('nope' as never, 50));
    wellFormed(turbaMedallionSvg('forger', 60));
    wellFormed(turbaMedallionSvg('dragon', 60, { state: 'truly' }));
  });
  it('roundels at all sizes', () => {
    for (const m of MASKS) for (const s of [96, 34, 22]) wellFormed(maskTokenSvg(m, s));
    expect(maskTokenSvg('lion', 22).length).toBeLessThan(maskTokenSvg('lion', 96).length);
  });
});

describe('w7Honesty', () => {
  it('parses keys and atoms; reads plainly', () => {
    expect(parseHonKey('hon.s4.lion')).toEqual({ session: 's4', mask: 'lion' });
    expect(parseHonKey('hon.s4.griffin')).toBeNull();
    expect(parseHonKey('rub.red')).toBeNull();
    expect(honestyParts({ kind: 'atom', pred: 'hon', args: ['s9', 'dragon'] })).toEqual({ session: 's9', mask: 'dragon' });
    expect(honestyParts(parseC('rub.red'))).toBeNull();
    expect(honestyReading('lion')).toBe('the Lion speaks truly');
    expect(honestyReading('lion', true, true)).toBe('The Lion speaks falsely');
  });
  it('the leaf keeps the stone facts box (1.2u × u) and draws inside it', () => {
    for (const u of [34, 30, 20]) {
      const b = honestyLeaf('stag', u);
      const ref = svgFor(nodeOf(parseC('rub.red')), { ...SHEET, unit: u });
      expect(b.w).toBeCloseTo(u * 1.2);
      expect(Math.ceil(b.h)).toBe(ref.h);
      expect(b.draw(0, 0)).toContain('data-leaf="honesty"');
    }
    expect(honestyFactMarkup('toad', 10, 10, 48, 40)).toContain('data-mask="toad"');
  });
  it('standalone fact and its bell jar', () => {
    for (const m of MASKS) {
      wellFormed(honestyFactSvg(m, 34));
      const j = honestyFactSvg(m, 34, { negated: true });
      wellFormed(j);
      expect(Number(/height="(\d+)"/.exec(j)![1])).toBeGreaterThan(34);
      det(() => honestyFactSvg(m, 22, { negated: true, card: true }));
    }
  });
});

describe('w7Ink', () => {
  // 7.3 with the trap: line 6 is the Lion's honesty by Cibation from the wet line 1
  it('taint spreads through direct cites only', () => {
    const wet = taintedLines([{ n: 1, claim: true }, { n: 2 }, { n: 3 }, { n: 4 }, { n: 5 }, { n: 6, cites: [2, 1] }, { n: 7, cites: [6, 4] }, { n: 8, cites: [3, 5] }]);
    expect([...wet].sort()).toEqual([1, 6, 7]);
  });
  it('a seal counts only through its last line', () => {
    // seal 4–7 with a wet scratch line 5 inside; closes with line 8 citing the seal
    const dry = taintedLines([{ n: 3, claim: false }, { n: 4 }, { n: 5, claim: true }, { n: 6, cites: [4] }, { n: 7, cites: [6, 3] }, { n: 8, seals: [[4, 7]] }]);
    expect(dry.has(8)).toBe(false);
    const wetEnd = taintedLines([{ n: 4 }, { n: 5, claim: true }, { n: 6, cites: [5] }, { n: 7, seals: [[4, 6]] }]);
    expect(wetEnd.has(7)).toBe(true);
  });
  it('blotting renumbers the dry lines', () => {
    expect(blottedNumbering(8, new Set([1, 6]))).toEqual([null, null, 1, 2, 3, 4, null, 5, 6]);
  });
  it('copy and art', () => {
    expect(wetJustification('the Lion')).toEqual({ rule: 'wet ink', name: 'the Lion' });
    expect(wetJustification('the Lion', [1]).name).toBe('cites 1');
    expect(WET_COPY.goalWet).toMatch(/dry ink/);
    expect(WET_COPY.blotted(2)).toMatch(/2 wet lines/);
    for (const s of [wetBlotSvg('source'), wetBlotSvg('smear', 30), wetInkIconSvg(), blotterSvg(), blotStainSvg()]) wellFormed(s);
  });
});

describe('w7Turba and w7Plates', () => {
  it('icons, seal, emblem, roll slots', () => {
    for (const s of [oathIconSvg(), rulingIconSvg(), assemblySealSvg(), assemblyEmblemSvg(), assemblyEmblemSvg(40, ['lion', 'peacock'])]) wellFormed(s);
    for (const m of MASKS) for (const st of HONESTY_STATES) wellFormed(rollSlotSvg(m, st, 34));
    wellFormed(assemblyEmblemSvg(100, MASKS, { label: 'The Turba' }), { hidden: false });
  });
  it('nine sessions in order, every speaker a mask, rulings where the curriculum has them', () => {
    expect(SESSIONS.map((s) => s.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    for (const s of SESSIONS) {
      expect(s.speech.length).toBeGreaterThan(0);
      for (const [m, w] of s.speech) {
        expect(isMask(m)).toBe(true);
        expect(w.length).toBeGreaterThan(1);
      }
      expect(sessionHeading(s)).toBe(`Session ${ROMAN[s.n]} · ${s.title}`);
    }
    expect(SESSIONS.filter((s) => s.ruling).map((s) => s.id)).toEqual(['7.3', '7.4', '7.7', '7.12']);
    expect(sessionOf('7.12')!.speech).toHaveLength(4);
    expect(sessionOf('7.5')).toBeNull();
  });
  it('three plates with motto, English and verse; pictures well formed', () => {
    expect(PLATES.map((p) => p.id)).toEqual(['7.5', '7.8', '7.10']);
    for (const p of PLATES) {
      expect(p.motto).toMatch(/^[A-Z ]+$/);
      expect(p.verse.length).toBeGreaterThanOrEqual(2);
      expect(plateOf(p.id)).toBe(p);
    }
    for (const k of PLATE_KEYS) {
      wellFormed(platePictureSvg(k, 240));
      det(() => platePictureSvg(k, 120));
    }
  });
});
