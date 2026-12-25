/**
 * Settings: the gear on the level list and its small sheet (a sheet from the bottom on a phone, a popover under the gear
 * on a wide screen). One switch today, recipe animations; another setting is another `.setrow`.
 *
 * Recipe animations (art/rAnim.ts) are on unless the player turns them off here, and they never play while the device
 * asks for reduced motion: then the switch shows off and cannot be turned, and says why.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gearSvg } from '../art/gear';
import { recipeAnimOn, useStore } from '../state/store';
import { prefersReducedMotion } from './fireSequence';

export const SETTINGS_COPY = {
  button: 'Settings',
  title: 'Settings',
  anim: 'Recipe animations',
  animOn: 'Each recipe shows how it makes its step.',
  animOff: 'Off: a new step simply appears.',
  animReduced: 'Off, because this device is set to reduce motion.',
  done: 'Done',
} as const;

export function SettingsButton() {
  const [open, setOpen] = useState(false);
  const on = useStore((s) => recipeAnimOn(s.progress));
  const set = useStore((s) => s.setRecipeAnim);
  const [reduced] = useState(prefersReducedMotion);
  const gear = useRef<HTMLButtonElement>(null);
  const first = useRef<HTMLButtonElement>(null);
  const done = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const close = () => {
    setOpen(false);
    gear.current?.focus();
  };
  useEffect(() => {
    if (!open) return;
    (reduced ? done : first).current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return close();
      if (e.key !== 'Tab') return;
      // Tab stays in the sheet, both ways round (and comes back to it if a click took the focus off its buttons)
      const f = [...(sheet.current?.querySelectorAll<HTMLElement>('button:not([disabled])') ?? [])];
      const i = f.indexOf(document.activeElement as HTMLElement);
      const to = i < 0 ? (e.shiftKey ? f.length - 1 : 0) : e.shiftKey && i === 0 ? f.length - 1 : !e.shiftKey && i === f.length - 1 ? 0 : -1;
      if (to < 0) return;
      e.preventDefault();
      f[to]?.focus();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [open, reduced]);
  // the popover hangs from the gear's left edge; where the screen ends too soon for that, it moves left until it fits
  // (on a phone it is a sheet across the whole width, and stays)
  useLayoutEffect(() => {
    const place = () => {
      const el = sheet.current;
      if (!el) return;
      el.style.left = '';
      if (getComputedStyle(el).position !== 'absolute') return;
      const over = el.getBoundingClientRect().right - (document.documentElement.clientWidth - 12);
      if (over > 0) el.style.left = `${-Math.ceil(over)}px`;
    };
    if (!open) return;
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [open]);
  const playing = on && !reduced;
  return (
    <span className="setwrap">
      <button ref={gear} type="button" className="btn setgear" aria-label={SETTINGS_COPY.button} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: gearSvg(22) }} />
      </button>
      {open && (
        <>
          <div className="setscrim" onClick={close} />
          <div ref={sheet} className="setsheet" role="dialog" aria-modal="true" aria-label={SETTINGS_COPY.title}>
            <h2>{SETTINGS_COPY.title}</h2>
            <button ref={first} type="button" className="setrow" role="switch" aria-checked={playing} disabled={reduced} onClick={() => set(!on)}>
              <span className="settext">
                <b>{SETTINGS_COPY.anim}</b>
                <span className="setnote">{reduced ? SETTINGS_COPY.animReduced : playing ? SETTINGS_COPY.animOn : SETTINGS_COPY.animOff}</span>
              </span>
              <span className={`sw${playing ? '' : ' off'}`} aria-hidden="true" />
            </button>
            <div className="setfoot">
              <button ref={done} type="button" className="btn small" onClick={close}>
                {SETTINGS_COPY.done}
              </button>
            </div>
          </div>
        </>
      )}
    </span>
  );
}
