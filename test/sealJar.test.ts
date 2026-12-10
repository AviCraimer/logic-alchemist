import { describe, expect, it } from 'vitest';
import { sealJarSvg } from '../src/art/sealJar';

const wellFormed = (s: string) => {
  expect(s.startsWith('<svg ')).toBe(true);
  expect(s.endsWith('</svg>')).toBe(true);
  expect((s.match(/<svg\b/g) ?? []).length).toBe(1);
  // every element is self-closed or the root
  const open = (s.match(/<[a-z]+\b[^>]*[^/]>/g) ?? []).length;
  expect(open).toBe(1);
  expect(s).not.toMatch(/NaN|undefined/);
};

describe('sealJarSvg', () => {
  it.each([false, true])('returns well-formed square svg (disabled=%s)', (disabled) => {
    for (const size of [52, 104, 156]) {
      const s = sealJarSvg(size, { disabled });
      wellFormed(s);
      expect(s).toContain(`width="${size}" height="${size}"`);
      expect(s).toContain('viewBox="0 0 100 100"');
      expect(s).toContain('aria-hidden="true"');
    }
  });

  it('enabled uses the red wax; disabled is desaturated', () => {
    expect(sealJarSvg(52)).toContain('#8E2B22');
    const off = sealJarSvg(52, { disabled: true });
    expect(off).not.toContain('#8E2B22');
    for (const [, hex] of off.matchAll(/(?:fill|stroke)="#([0-9A-F]{6})"/g)) {
      const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex!.slice(i, i + 2), 16));
      expect(Math.max(r!, g!, b!) - Math.min(r!, g!, b!)).toBeLessThan(24);
    }
  });

  it('is deterministic', () => {
    expect(sealJarSvg(52)).toBe(sealJarSvg(52));
  });
});
