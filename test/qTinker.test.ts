import { describe, expect, it } from 'vitest';
import { INSCRIBE_REASONS, QUILL_STATES, VOLUME_CHIP, WORKBOOK_COPY, lawVolume10Recolour, leafSvg, newToolsBadgeSvg, quillSvg, workbookTileSvg } from '../src/art/qTinker';

const clean = (s: string) => expect(s).not.toMatch(/\bid=|Gradient|<text|<image|NaN|undefined/);
describe('Tome Tinkering art', () => {
  it('quills in every state and ground draw deterministically', () => {
    for (const st of QUILL_STATES) for (const g of ['dark', 'card'] as const) { const a = quillSvg(st, 24, { ground: g }); expect(a).toBe(quillSvg(st, 24, { ground: g })); clean(a); }
    expect(quillSvg('ready')).not.toBe(quillSvg('struck'));
  });
  it('leaf, badge and workbook mark draw', () => {
    for (const s of [leafSvg(24), leafSvg(24, { count: 2 }), newToolsBadgeSvg(20), workbookTileSvg(48)]) clean(s);
  });
  it('copy and chips are complete', () => {
    expect(Object.keys(INSCRIBE_REASONS)).toContain('alreadyPage');
    expect(WORKBOOK_COPY.close).toBe('Close the workbook');
    expect(Object.keys(VOLUME_CHIP)).toEqual(['v3', 'v4', 'v5', 'v6', 'v7', 'v8', 'v9', 'v10', 'tome']);
    expect(lawVolume10Recolour('#34445E')).toBe('#2F4F45');
  });
});
