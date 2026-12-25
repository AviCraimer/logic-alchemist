// @vitest-environment jsdom
/**
 * Settings (ui/Settings.tsx): the gear on the level list and its one switch, recipe animations. On unless the player
 * turns them off; off, and not to be turned on, while the device asks for reduced motion. The setting is kept with the
 * save (no migration: absent means on), and Reset progress leaves it alone.
 */
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { SAVE_VERSION, migrateProgress, recipeAnimOn, useStore } from '../src/state/store';
import { decodeScroll, encodeScroll } from '../src/state/courier';
import { LevelSelect } from '../src/ui/Play';
import { SETTINGS_COPY } from '../src/ui/Settings';

const S = () => useStore.getState();
let reduced = false;
beforeAll(() => {
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
    observe() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView = function () {};
  window.matchMedia = ((q: string) => ({ matches: q.includes('reduce') ? reduced : false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
});
beforeEach(() => {
  S().resetProgress();
  S().setRecipeAnim(true);
  reduced = false;
});
afterEach(cleanup);

describe('the setting', () => {
  it('is on by default, and only “off” is ever stored', () => {
    expect(recipeAnimOn(S().progress)).toBe(true);
    expect(S().progress.settings).toBeUndefined();
    S().setRecipeAnim(false);
    expect(recipeAnimOn(S().progress)).toBe(false);
    expect(S().progress.settings).toEqual({ recipeAnim: false });
    S().setRecipeAnim(true);
    expect(recipeAnimOn(S().progress)).toBe(true);
    expect('settings' in S().progress).toBe(false);
  });
  it('is kept by Reset progress, which forgets everything else', () => {
    S().setRecipeAnim(false);
    S().markSeenKey('x');
    S().resetProgress();
    expect(S().progress.settings).toEqual({ recipeAnim: false });
    expect(S().progress.seen).toEqual({});
  });
  it('needs no migration: a save from before it is on, and a save that has it keeps it', () => {
    const old = migrateProgress({ progress: { v: 1, levels: {}, codex: [], deciphered: [], cardsUsed: [] } }, 13).progress;
    expect(recipeAnimOn(old)).toBe(true);
    const kept = migrateProgress({ progress: { v: 1, levels: {}, codex: [], deciphered: [], cardsUsed: [], settings: { recipeAnim: false } } }, SAVE_VERSION).progress;
    expect(recipeAnimOn(kept)).toBe(false);
  });
  it('travels with a Courier scroll', async () => {
    S().setRecipeAnim(false);
    const r = await decodeScroll(await encodeScroll(S().progress));
    if (!r.ok) throw new Error('scroll not read');
    expect(r.progress.settings).toEqual({ recipeAnim: false });
  });
});

describe('the gear on the level list', () => {
  const open = (c: HTMLElement) => fireEvent.click(c.querySelector('.libselectnav .setgear')!);
  it('opens a small sheet with one switch, and closes on Done, Escape or a tap outside', () => {
    const { container } = render(<LevelSelect />);
    const gear = container.querySelector<HTMLElement>('.libselectnav .setgear')!;
    expect(gear.getAttribute('aria-label')).toBe(SETTINGS_COPY.button);
    expect(container.querySelector('.setsheet')).toBeNull();
    open(container);
    const sheet = container.querySelector('.setsheet')!;
    expect(sheet.getAttribute('role')).toBe('dialog');
    expect(sheet.querySelectorAll('[role="switch"]')).toHaveLength(1);
    expect(sheet.textContent).toContain(SETTINGS_COPY.anim);
    fireEvent.click(sheet.querySelector('.setfoot .btn')!);
    expect(container.querySelector('.setsheet')).toBeNull();
    open(container);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(container.querySelector('.setsheet')).toBeNull();
    open(container);
    fireEvent.click(container.querySelector('.setscrim')!);
    expect(container.querySelector('.setsheet')).toBeNull();
  });
  it('the switch turns the recipe animations off and on, and says what off means', () => {
    const { container } = render(<LevelSelect />);
    open(container);
    const sw = container.querySelector<HTMLElement>('.setsheet [role="switch"]')!;
    expect(sw.getAttribute('aria-checked')).toBe('true');
    expect(sw.textContent).toContain(SETTINGS_COPY.animOn);
    act(() => void fireEvent.click(sw));
    expect(sw.getAttribute('aria-checked')).toBe('false');
    expect(sw.textContent).toContain(SETTINGS_COPY.animOff);
    expect(recipeAnimOn(S().progress)).toBe(false);
    act(() => void fireEvent.click(sw));
    expect(sw.getAttribute('aria-checked')).toBe('true');
    expect(recipeAnimOn(S().progress)).toBe(true);
  });
  it('while the device asks for reduced motion the switch shows off, cannot be turned, and says why', () => {
    reduced = true;
    const { container } = render(<LevelSelect />);
    open(container);
    const sw = container.querySelector<HTMLButtonElement>('.setsheet [role="switch"]')!;
    expect(sw.getAttribute('aria-checked')).toBe('false');
    expect(sw.disabled).toBe(true);
    expect(sw.textContent).toContain(SETTINGS_COPY.animReduced);
    // the player’s own choice is untouched
    expect(recipeAnimOn(S().progress)).toBe(true);
  });
  it('is a labelled modal dialog: focus goes in, Tab stays in both ways round, and closing gives focus back to the gear', () => {
    const { container } = render(<LevelSelect />);
    const gear = container.querySelector<HTMLElement>('.libselectnav .setgear')!;
    for (const how of ['done', 'escape', 'outside'] as const) {
      open(container);
      const sheet = container.querySelector<HTMLElement>('.setsheet')!;
      expect(sheet.getAttribute('aria-modal')).toBe('true');
      expect(sheet.getAttribute('aria-label')).toBe(SETTINGS_COPY.title);
      expect(gear.getAttribute('aria-expanded')).toBe('true');
      const sw = sheet.querySelector<HTMLElement>('[role="switch"]')!;
      const done = sheet.querySelector<HTMLElement>('.setfoot .btn')!;
      expect(document.activeElement).toBe(sw);
      // (between the two the browser moves the focus itself: only the ends are turned round)
      expect(fireEvent.keyDown(sw, { key: 'Tab' })).toBe(true);
      expect(fireEvent.keyDown(sw, { key: 'Tab', shiftKey: true })).toBe(false);
      expect(document.activeElement).toBe(done);
      expect(fireEvent.keyDown(done, { key: 'Tab' })).toBe(false);
      expect(document.activeElement).toBe(sw);
      // a click on the sheet's own text takes the focus off the buttons: Tab brings it back in
      sw.blur();
      expect(fireEvent.keyDown(document.body, { key: 'Tab' })).toBe(false);
      expect(document.activeElement).toBe(sw);
      if (how === 'done') fireEvent.click(done);
      else if (how === 'escape') fireEvent.keyDown(sw, { key: 'Escape' });
      else fireEvent.click(container.querySelector('.setscrim')!);
      expect(container.querySelector('.setsheet')).toBeNull();
      expect(document.activeElement).toBe(gear);
      expect(gear.getAttribute('aria-expanded')).toBe('false');
    }
  });
  it('under reduced motion Done is the only stop', () => {
    reduced = true;
    const { container } = render(<LevelSelect />);
    open(container);
    const done = container.querySelector<HTMLElement>('.setfoot .btn')!;
    expect(document.activeElement).toBe(done);
    expect(fireEvent.keyDown(done, { key: 'Tab' })).toBe(false);
    expect(document.activeElement).toBe(done);
  });
});
