import { describe, expect, it } from 'vitest';

/**
 * The Workbench dock shows under 1100 px, and it sits above the win bar's layer. So the win bar must be lifted by the
 * dock's height at every width that has the dock, not only on phones: between 641 and 1099 px it used to hide behind
 * the dock, and a win on a narrow desktop window showed no "Next" (lead, 22 Dec).
 */
describe('the win bar stands above the Workbench dock', () => {
  // read the stylesheets as text (as test/contrast.test.ts does)
  const read = async (p: string) => {
    const fs: { readFileSync: (p: string, e: string) => string } = await import('node:' + 'fs');
    return fs.readFileSync(p, 'utf8');
  };
  it('the dock shows under 1100 px', async () => {
    const dock = await read('src/ui/workbench2.css');
    expect(dock).toMatch(/@media \(min-width: 1100px\) \{ \.wb-dock \{ display: none; \} \}/);
  });
  it('and under 1100 px the win dock is lifted by the dock’s height', async () => {
    const css = await read('src/styles.css');
    expect(css).toMatch(/@media \(max-width: 1099px\) \{ \.w4dock \{ bottom: calc\(var\(--bar-h, 0px\) \+ 8px\); \} \}/);
  });
});
