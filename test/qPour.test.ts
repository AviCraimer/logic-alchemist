import { describe, expect, it } from 'vitest';
import { parse } from '../src/core/parse';
import { nodeOf, svgFor, SHEET } from '../src/art/vessels';
import { ALKAHEST_SEAL_CSS, DISTIL_CSS, POUR_CSS, alkahestStopperSvg, distilOverlaySvg, pourBoxesFromMarkup, pourOverlaySvg } from '../src/art/qPour';

const clean = (s: string) => expect(s).not.toMatch(/\bid=|Gradient|<text|<image|NaN|undefined/);
describe('Opus 9 production motion', () => {
  const law = parse('∀x (element(x, fire) -> quality(x, hot))') as Extract<ReturnType<typeof parse>, { kind: 'all' }>;
  const L = svgFor(nodeOf(law), SHEET).markup;
  const B = svgFor(nodeOf(law.body, false, { x: 'q' }), SHEET).markup;
  it('reads the lid, the bound places and the targets from the game markup', () => {
    const b = pourBoxesFromMarkup(L, B, 'q');
    expect(b.lid).not.toBeNull();
    expect(b.places.length).toBe(2);
    expect(b.targets.length).toBe(2);
    expect(b.targets[0]!.s).toBeCloseTo(b.places[0]!.s, 1);
  });
  it('the overlays draw deterministically, with one ribbon pair, melt and bloom per target', () => {
    const b = pourBoxesFromMarkup(L, B, 'q');
    const sp = { width: 600, height: 400, lid: b.lid!, places: b.places, targets: b.targets.map((t) => ({ ...t, y: t.y + 260 })), instance: { x: 0, y: 260, w: 198, h: 114 }, law: { x: 0, y: 0, w: 244, h: 246 }, stone: 'cit', shape: 'diamond' as const };
    const a = pourOverlaySvg(sp);
    expect(a).toBe(pourOverlaySvg(sp));
    clean(a);
    expect(a.match(/class="qp-bloom"/g)!.length).toBe(2);
    expect(a.match(/class="qp-ribbon"/g)!.length).toBe(2);
    const d = distilOverlaySvg({ width: 300, height: 300, places: b.places, shape: 'diamond' });
    clean(d);
    expect(d.match(/qd-stone/g)!.length).toBe(2);
    clean(alkahestStopperSvg(46));
  });
  it('the CSS covers every animated class and keeps transform-box off inner art', () => {
    for (const c of ['qp-lid', 'qp-tip', 'qp-ribbon', 'qp-melt', 'qp-bloom', 'qp-ghost', 'qp-ring']) expect(POUR_CSS).toContain(`.${c}`);
    for (const c of ['qd-stone', 'qd-pool', 'qd-rise', 'qd-glass', '.row.qdistil .qjar']) expect(DISTIL_CSS).toContain(c);
    expect(POUR_CSS).not.toContain('.qpour-ov * ');
    expect(ALKAHEST_SEAL_CSS).toContain('.seal.wyakseal');
  });
});
