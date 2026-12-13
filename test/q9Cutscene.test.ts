import { describe, expect, it } from 'vitest';
import { CUTSCENE_MS, cutsceneSvg } from '../src/art/q9Cutscene';
import * as proto from '../src/ui/opus9Cutscene';
import { masterStampSvg } from '../src/art/q9Opus';

describe('Opus 9 cut scene (production) and the Master’s stamp', () => {
  it('is a drop-in for the prototype: same exports, same length, labelled, deterministic', () => {
    expect(CUTSCENE_MS).toBe(proto.CUTSCENE_MS);
    const s = cutsceneSvg();
    expect(s).toBe(cutsceneSvg());
    expect(s).toMatch(/^<svg class="cs cs2"/);
    expect(s).toContain('role="img"');
    expect(s).not.toMatch(/\bid=|Gradient|<text|<image|NaN|undefined/);
  });
  it('has the knot as its own group, staggered melts and phone rules', () => {
    const s = cutsceneSvg();
    expect(s).toContain('class="cs2-knot"');
    const ds = [...s.matchAll(/class="cs2-stone" style="--d:([\d.]+)s"/g)].map((m) => +m[1]!);
    expect(new Set(ds).size).toBe(ds.length);
    expect(s).toContain('@media (max-width: 640px)');
    expect(s).toContain('.cutscene.reduced .cs2');
  });
  it('the Master’s stamp draws at every size, labelled when asked', () => {
    for (const z of [96, 40, 26, 20]) expect(masterStampSvg(z)).not.toMatch(/NaN|undefined|\bid=|Gradient|<text/);
    expect(masterStampSvg(26, { label: 'Master’s stamp' })).toContain('aria-label');
    expect(masterStampSvg(26)).not.toBe(masterStampSvg(40));
  });
});
