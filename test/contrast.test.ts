import { describe, expect, it } from 'vitest';
import { species } from '../src/art/materials';
import { pearlStoneMarkup } from '../src/art/qTincture';

const lum = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
};
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };

describe('pale art on light grounds (contrast fix)', () => {
  it('stones and White Stones are marked for the keyline', () => {
    for (const k of ['sel', 'roc', 'sil', 'mer', 'bol']) expect(species(k, 0, 0, 34, 34)).toContain('data-leaf="stone"');
    for (const s of ['diamond', 'round', 'tall'] as const) expect(pearlStoneMarkup(s, 0, 0, 34)).toMatch(/^<g data-leaf="pearl">/);
    expect(pearlStoneMarkup('diamond', 0, 0, 34, 'engraved')).toMatch(/^<g data-leaf="pearl">[^]*<\/g>$/);
  });
  it('the stylesheet gives them an ink keyline of at least 3:1 on every light ground', async () => {
    // read the stylesheet as text (vitest's CSS pipeline empties ?raw imports of .css)
    const fs: { readFileSync: (p: string, e: string) => string } = await import('node:' + 'fs');
    const css = fs.readFileSync('src/styles.css', 'utf8');
    const rule = /\[data-leaf="stone"\], \[data-leaf="pearl"\] \{ filter: drop-shadow\(0 0 [\d.]+px rgba\([^)]*\)\) drop-shadow\(0 0 [\d.]+px (#[0-9A-F]{6})\); \}/.exec(css);
    expect(rule).not.toBeNull();
    for (const ground of ['#EBE1C8', '#F2F0EA', '#FBF7EE', '#EFE3C6', '#F4ECDA']) expect(ratio(rule![1]!, ground)).toBeGreaterThanOrEqual(3);
  });
});
