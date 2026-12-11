// @vitest-environment jsdom
/**
 * The level list: coming back from a level centres that level, so the levels just before and after it show.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { useStore } from '../src/state/store';
import { LevelSelect } from '../src/ui/Play';

const S = () => useStore.getState();
let div: HTMLDivElement;
let root: Root;
beforeAll(() => {
  (globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  Element.prototype.scrollIntoView = () => {}; // jsdom has none
});
beforeEach(() => S().resetProgress());
afterEach(() => {
  act(() => root?.unmount());
  div?.remove();
  vi.restoreAllMocks();
});
function mount() {
  div = document.createElement('div');
  document.body.appendChild(div);
  root = createRoot(div);
  act(() => root.render(<LevelSelect />));
}

describe('level list scroll position', () => {
  it('centres the level you came back from', () => {
    const calls: { id: string | undefined; opts: unknown }[] = [];
    vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (this: Element, opts?: unknown) {
      calls.push({ id: (this as HTMLElement).dataset.level, opts });
    });
    S().openLevel('3.4');
    S().toLevelSelect();
    mount();
    expect(calls).toEqual([{ id: '3.4', opts: { block: 'center', inline: 'nearest' } }]);
    const cur = div.querySelector('.levelbtn[aria-current="true"]') as HTMLElement;
    expect(cur.dataset.level).toBe('3.4');
  });
  it('does not scroll on a fresh visit with no level open', () => {
    const spy = vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(() => {});
    mount();
    expect(spy).not.toHaveBeenCalled();
    expect(div.querySelector('.levelbtn[aria-current]')).toBeNull();
  });
});

describe('reload resumes the open level (e.g. after an accidental pull-to-refresh)', () => {
  it('remembers the level open in this tab and forgets it on the way back to the list', async () => {
    const { openLevelToResume } = await import('../src/state/store');
    S().openLevel('2.3');
    expect(openLevelToResume()).toBe('2.3');
    S().toLevelSelect();
    expect(openLevelToResume()).toBeNull();
  });
  it('the app reopens the remembered level on start', async () => {
    (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
      observe() {}
      disconnect() {}
    };
    const { App } = await import('../src/ui/App');
    sessionStorage.setItem('logic-alchemist.open-level', '1.4');
    useStore.setState({ session: null, screen: 'select' });
    div = document.createElement('div');
    document.body.appendChild(div);
    root = createRoot(div);
    act(() => root.render(<App />));
    expect(S().screen).toBe('play');
    expect(S().session?.levelId).toBe('1.4');
  });
  it('ignores an unknown remembered level', async () => {
    const { openLevelToResume } = await import('../src/state/store');
    sessionStorage.setItem('logic-alchemist.open-level', '99.9');
    expect(openLevelToResume()).toBeNull();
  });
});
