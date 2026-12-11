// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { tag } from '../src/art/materials';
import { DOOR_STATES, discussIconSvg, imaginedStoneSvg, threeDoorSvg, verdictMarkSvg } from '../src/art/w5Doors';
import { FORGER_LINE, SPEAKER_KINDS, forgerMaskIconSvg, forgerPortraitSvg, speakerMedallionSvg } from '../src/art/w5Forger';
import { GLOW, glowTag, glowTagSvg } from '../src/art/w5Glow';
import {
  W5_TOOLS,
  W5_TOOL_PATHS,
  grimoireClaspSvg,
  grimoireEmblemSvg,
  grimoireFrameSvg,
  grimoireTabSvg,
  sealedDoorSvg,
  underParStampSvg,
  w5ToolIconSvg,
} from '../src/art/w5Grimoire';
import { TINTS, discoveryRosetteSvg, fanfareSvg, tintedGlassSvg, valueSceneSvg, valueTestIconSvg } from '../src/art/w5Value';

/** parses as SVG, one root <svg>, no nested <svg>, sane numbers, no ids, aria-hidden */
function wellFormed(s: string, opts: { text?: boolean } = {}): Element {
  expect(s.startsWith('<svg ')).toBe(true);
  expect(s.endsWith('</svg>')).toBe(true);
  expect(s).not.toMatch(/NaN|undefined|Infinity|null/);
  expect(s).not.toMatch(/\sid="|<image|url\(#/);
  if (!opts.text) expect(s).not.toMatch(/<text/);
  const doc = new DOMParser().parseFromString(s.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '), 'image/svg+xml');
  expect(doc.getElementsByTagName('parsererror').length).toBe(0);
  const root = doc.documentElement;
  expect(root.tagName).toBe('svg');
  expect(root.getElementsByTagName('svg').length).toBe(0);
  expect(root.getAttribute('aria-hidden')).toBe('true');
  return root;
}
const det = (f: () => string) => expect(f()).toBe(f());

describe('w5Forger', () => {
  it.each(SPEAKER_KINDS)('medallion %s: well-formed and deterministic at every size', (k) => {
    for (const size of [20, 28, 40, 64, 96, 220]) {
      const root = wellFormed(speakerMedallionSvg(k, size));
      expect(root.getAttribute('width')).toBe(String(size));
      expect(root.getAttribute('viewBox')).toBe('0 0 100 100');
      det(() => speakerMedallionSvg(k, size));
    }
  });
  it('kinds differ; small sizes drop detail; forgerPortraitSvg is the forger medallion', () => {
    expect(new Set(SPEAKER_KINDS.map((k) => speakerMedallionSvg(k, 96))).size).toBe(SPEAKER_KINDS.length);
    for (const k of SPEAKER_KINDS) expect(speakerMedallionSvg(k, 28).length).toBeLessThan(speakerMedallionSvg(k, 96).length);
    expect(forgerPortraitSvg(80)).toBe(speakerMedallionSvg('forger', 80));
    expect(speakerMedallionSvg('nobody' as never, 40)).toBe(speakerMedallionSvg('hooded', 40));
  });
  it('a label makes it an image', () => {
    const s = speakerMedallionSvg('forger', 64, { label: 'The "masked" Forger' });
    expect(s).toContain('role="img"');
    expect(s).toContain('&quot;masked&quot;');
  });
  it('mask icon and speech line', () => {
    wellFormed(forgerMaskIconSvg(26));
    expect(forgerMaskIconSvg(20, '#F2C46D')).toContain('stroke="#F2C46D"');
    expect(FORGER_LINE).toMatch(/Amethyst is ruled by the Sun/);
  });
});

describe('w5Grimoire', () => {
  it.each(W5_TOOLS)('rail icon %s: ToolIcon style (48 grid, stroke 2.8, no fill)', (k) => {
    const s = w5ToolIconSvg(k, 26);
    const root = wellFormed(s);
    expect(root.getAttribute('viewBox')).toBe('0 0 48 48');
    expect(s).toContain('stroke-width="2.8"');
    expect(s).toContain('fill="none"');
    // every coordinate inside the 48 grid
    const nums = W5_TOOL_PATHS[k].match(/-?\d+(\.\d+)?/g)!.map(Number);
    expect(Math.min(...nums)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...nums)).toBeLessThanOrEqual(48);
  });
  it('icons differ from each other', () => {
    expect(new Set(Object.values(W5_TOOL_PATHS)).size).toBe(W5_TOOLS.length);
  });
  it('frame fits the card box', () => {
    for (const [w, h] of [[300, 150], [240, 320], [358, 180]] as const) {
      const root = wellFormed(grimoireFrameSvg(w, h));
      expect(root.getAttribute('viewBox')).toBe(`0 0 ${w} ${h}`);
      det(() => grimoireFrameSvg(w, h));
    }
  });
  it('fluid frame pieces: clasp and tab', () => {
    expect(wellFormed(grimoireClaspSvg(22)).getAttribute('viewBox')).toBe('0 0 22 22');
    expect(wellFormed(grimoireTabSvg(36)).getAttribute('height')).toBe('13.5');
  });
  it('emblem, stamp, sealed door', () => {
    for (const size of [24, 40, 96]) wellFormed(grimoireEmblemSvg(size));
    const st = underParStampSvg(90, { lines: 4, par: 7 });
    wellFormed(st, { text: true });
    expect(st).toContain('UNDER PAR');
    expect(st).toContain('4 / 7');
    expect(underParStampSvg(40)).not.toContain(' / ');
    for (const w of [60, 180]) {
      const root = wellFormed(sealedDoorSvg(w));
      expect(root.getAttribute('viewBox')).toBe('0 0 100 130');
      expect(Number(root.getAttribute('height'))).toBeCloseTo((w * 130) / 100, 0);
    }
    expect(sealedDoorSvg(60).length).toBeLessThan(sealedDoorSvg(180).length);
  });
});

describe('w5Value', () => {
  it.each(TINTS)('tinted glass %s', (c) => {
    for (const size of [32, 52, 96]) wellFormed(tintedGlassSvg(c, size));
    det(() => tintedGlassSvg(c, 52));
  });
  it('glasses differ; scene states differ; icon in InstrIcon style', () => {
    expect(new Set(TINTS.map((c) => tintedGlassSvg(c, 96))).size).toBe(TINTS.length);
    const sc = [null, 'yes', 'no'].map((r) => valueSceneSvg('blue', r as never, 240));
    sc.forEach((s) => wellFormed(s));
    expect(new Set(sc).size).toBe(3);
    expect(valueTestIconSvg(26)).toContain('stroke-width="2.6"');
    wellFormed(valueTestIconSvg(26));
  });
  it('a "no" gets the same fanfare as a "yes": same geometry, different palette', () => {
    const y = fanfareSvg('yes', 200);
    const n = fanfareSvg('no', 200);
    wellFormed(y);
    wellFormed(n);
    const rays = (s: string) => s.match(/<path d="([^"]+)"/)![1];
    expect(rays(y)).toBe(rays(n));
    const sparkles = (s: string) => (s.match(/Q/g) ?? []).length;
    expect(sparkles(n)).toBeGreaterThanOrEqual(sparkles(y));
    wellFormed(discoveryRosetteSvg('yes', 64));
    wellFormed(discoveryRosetteSvg('no', 64));
  });
});

describe('w5Doors', () => {
  it.each(DOOR_STATES)('door %s', (st) => {
    for (const w of [60, 140]) {
      const root = wellFormed(threeDoorSvg(st, w));
      expect(root.getAttribute('viewBox')).toBe('0 0 100 140');
    }
  });
  it('states differ; imagined stone; verdicts; discussion icon', () => {
    expect(new Set(DOOR_STATES.map((s) => threeDoorSvg(s, 140))).size).toBe(DOOR_STATES.length);
    const im = imaginedStoneSvg('<circle cx="50" cy="50" r="30" fill="#888"/>', 120);
    wellFormed(im);
    expect(im).toContain('stroke-dasharray');
    wellFormed(verdictMarkSvg('holds', 22));
    expect(verdictMarkSvg('holds', 22)).not.toBe(verdictMarkSvg('fails', 22));
    wellFormed(discussIconSvg(26));
  });
});

describe('w5Glow (shines in the dark, option a)', () => {
  it('is a drop-in for the light branch of tag(): same eye point, same niche', () => {
    for (const s of [17, 30, 44.7, 100]) {
      const [oldM, oldEye] = tag('light', 'glows', 50, 60, s);
      const [newM, newEye] = glowTag(50, 60, s);
      expect(newEye).toEqual(oldEye);
      const niche = (m: string) => m.match(/<path d="([^"]+)"/)![1];
      expect(niche(newM)).toBe(niche(oldM));
      expect(newM).toContain(GLOW);
      expect(newM).not.toContain('#FFE27A'); // no sun-yellow, no rays
    }
  });
  it('drops detail at small sizes; standalone svg is well-formed', () => {
    expect(glowTag(10, 10, 17)[0].length).toBeLessThan(glowTag(10, 10, 44)[0].length);
    for (const size of [20, 52, 120]) wellFormed(glowTagSvg(size));
    det(() => glowTagSvg(52));
  });
});
