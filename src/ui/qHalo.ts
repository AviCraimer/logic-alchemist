/**
 * Opus 9: hovering, focusing or tapping a bottle (or a White Stone) lights its binder's bottle on the jar lid and every
 * place that binder binds, and nothing else (QUANTIFIERS-DESIGN §3b). Presentational only.
 *
 *  - Instant on and off (no fade, so nothing to reduce under reduced motion).
 *  - Bottles light within their own drawing (binder ids are per formula); a White Stone lights every place it stands on
 *    the sheet (its id is the stone's: `ws:ws1`), and so does a pouch (`hs:hs1`), which also rings its ∃ step (Opus 11).
 *  - Only on the proof (HALO_ZONE): never in recipe cards, pickers or dialogs, whose taps belong to their buttons.
 *  - Touch: a tap on a bottle holds the light until a tap anywhere else, and that tap is used up by the light (it does
 *    not also pick the row for a card). A tap elsewhere on the row still picks the row.
 *
 * The art marks targets with `.qhit[data-bind]` and halos with `.qhalo[data-bind]` (src/art/qJar.ts).
 */
let installed = false;
let pinned: string | null = null;
let pinnedScope: ParentNode | null = null;

// (a .qbind button sits beside its row's drawing: its scope is that drawing)
const scopeOf = (el: Element, bind: string): ParentNode =>
  bind.startsWith('ws:') || bind.startsWith('hs:') ? (el.closest('.sheet, .play, .card') ?? document) : (el.closest('svg') ?? el.closest('.row')?.querySelector('.formula svg') ?? document);

/** Opus 11: a lit pouch also rings the ∃ step it came from (that row names its pouches in data-gives) */
function setSource(bind: string, on: boolean): void {
  if (!bind.startsWith('hs:')) return;
  document.querySelectorAll(`.row[data-gives~="${CSS.escape(bind.slice(3))}"]`).forEach((r) => r.classList.toggle('q11src', on));
}
/** lights what `bind` binds, from an element of its row (the keyboard's targets, ProofSheet's QBinds) */
export const lightFrom = (el: Element, bind: string, on: boolean): void => setLit(scopeOf(el, bind), bind, on);

function setLit(scope: ParentNode, bind: string, on: boolean): void {
  setSource(bind, on);
  scope.querySelectorAll(`.qhalo[data-bind="${CSS.escape(bind)}"]`).forEach((h) => h.classList.toggle('on', on));
}
function clearAll(): void {
  document.querySelectorAll('.q11src').forEach((r) => r.classList.remove('q11src'));
  document.querySelectorAll('.qhalo.on').forEach((h) => h.classList.remove('on'));
}

/** the halo works on the proof only (its rows and the goal box): never inside a recipe card, picker or dialog (lead, 14 Dec) */
export const HALO_ZONE = '.sheet';
const targetOf = (e: Event): Element | null => {
  const t = e.target instanceof Element ? e.target.closest('.qhit[data-bind], .qhitpad[data-bind], .qbind[data-bind], .q11tag[data-bind]') : null;
  return t && t.closest(HALO_ZONE) && !t.closest('.card, .modal, [role="dialog"]') ? t : null;
};

/** installs the document-level listeners once (idempotent) */
export function installHalo(): void {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  document.addEventListener('pointerover', (e) => {
    if ((e as PointerEvent).pointerType === 'touch') return;
    const t = targetOf(e);
    if (!t) return;
    const bind = t.getAttribute('data-bind')!;
    setLit(scopeOf(t, bind), bind, true);
  });
  document.addEventListener('pointerout', (e) => {
    if ((e as PointerEvent).pointerType === 'touch') return;
    const t = targetOf(e);
    if (!t) return;
    const bind = t.getAttribute('data-bind')!;
    if (pinned === bind) return;
    setLit(scopeOf(t, bind), bind, false);
  });
  // touch: the tap on a bottle holds the light and is used up (its click is swallowed); any other tap clears it and
  // goes on as usual. Pointer events reach a disabled row button's art; its click may not, so the pin is on pointerup.
  // the click that the tap itself makes (same target, at once) is used up; any other click goes through
  let swallow: EventTarget | null = null;
  document.addEventListener(
    'pointerup',
    (e) => {
      if ((e as PointerEvent).pointerType !== 'touch') return;
      // picking a line for a card (the row button is live): the tap picks the row, as anywhere else on it
      if (e.target instanceof Element && e.target.closest('.rowbtn:not(:disabled)')) return;
      const t = targetOf(e);
      if (pinned && pinnedScope) setLit(pinnedScope, pinned, false);
      pinned = null;
      pinnedScope = null;
      if (!t) return;
      const bind = t.getAttribute('data-bind')!;
      clearAll();
      pinned = bind;
      pinnedScope = scopeOf(t, bind);
      setLit(pinnedScope, bind, true);
      swallow = e.target;
      window.setTimeout(() => (swallow = null), 600);
    },
    true,
  );
  document.addEventListener(
    'click',
    (e) => {
      if (!swallow || e.target !== swallow) return;
      swallow = null;
      e.preventDefault();
      e.stopPropagation();
    },
    true,
  );
}


/** for tests: the binders lit now */
export const litBinds = (): string[] => [...new Set([...document.querySelectorAll('.qhalo.on')].map((h) => h.getAttribute('data-bind') ?? ''))];
