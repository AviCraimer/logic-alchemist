/**
 * The Courier scroll (COURIER-DESIGN.md; art and copy: src/art/libCourier.ts; logic: src/state/courier.ts):
 * carry progress to another device by link.
 * - CourierButton: the level list's button (between Library and How to play), glowing until the first copy;
 *   CourierShelf: the scroll in its brass rack on the Library's "Your books" shelf, beside the trophy stone.
 * - CourierDialog: the panel (tap the scroll or the button to copy; the link itself is the fallback), the reveal
 *   after Opus 1, a scroll arriving (an empty device takes it in at once: the welcome pop-up; a device with progress
 *   is asked first: the overwrite prompt), a damaged scroll.
 * - CourierToastView: copied / taken in / kept.
 * - useScrollArrival: on load, a scroll in the URL fragment is read, and the fragment stripped at once.
 * - useCourierReveal: the reveal on the level list for a player past Opus 1 who has not seen it (the win card's
 *   Next opens it after 1.7 itself).
 */
import { type KeyboardEvent as ReactKeyboardEvent, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { COURIER_COPY, compareSaves, courierIconSvg, courierShelfSvg, scrollSvg } from '../art/libCourier';
import { SIGNS } from '../core/world';
import { COURIER_COPIED, COURIER_REVEAL_SEEN, type ScrollResult, type ScrollSummary, courierRevealDue, courierShown, decodeScroll, encodeScroll, hasProgress, scrollInHash, scrollLink, stripScrollFromUrl, summarize } from '../state/courier';
import { type Progress, useStore } from '../state/store';

export { COURIER_COPY };
const SIGN_COUNT = Object.keys(SIGNS).length;
const ICON = '#AAB6FF';
/** how long the copied state and the toast stay */
export const COPIED_MS = 2000;
export const TOAST_MS = 4000;

function Art({ html, cls = 'art' }: { html: string; cls?: string }) {
  return <span className={cls} aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />;
}

// ---------------------------------------------------------------- arrival
/**
 * What a scroll's arrival does. A device with no progress takes it in at once (lead, Dec 11: nothing to lose, so no
 * question) and says so with the welcome pop-up; a device with progress asks first (the overwrite prompt). The view
 * is set in the same store update as the progress, so the pop-up cannot be lost between the two.
 */
export function receiveScroll(r: ScrollResult): void {
  const st = useStore.getState();
  if (!r.ok) return st.setCourier({ mode: 'damaged', why: r.why });
  // whoever carried their work over knows the scroll: its reveal is not shown on this device
  const progress: Progress = { ...r.progress, seen: { ...(r.progress.seen ?? {}), [COURIER_REVEAL_SEEN]: true } };
  if (hasProgress(st.progress)) st.setCourier({ mode: 'overwrite', progress });
  else st.adoptProgress(progress, { mode: 'welcome' });
}
/** read a scroll in the URL fragment; the fragment is stripped first (a reload does not read it again) */
export async function arriveFromUrl(): Promise<void> {
  const code = scrollInHash(location.hash);
  if (code === null) return;
  stripScrollFromUrl();
  receiveScroll(await decodeScroll(code));
}
/**
 * On load, and whenever the fragment changes: a scroll link pasted into a tab where the game is already open is a
 * same-document navigation (no reload), so only `hashchange` sees it.
 */
export function useScrollArrival(): void {
  useEffect(() => {
    void arriveFromUrl();
    const onHash = () => void arriveFromUrl();
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
}

/** the reveal, on the level list, for a player past Opus 1 who has not seen it */
export function useCourierReveal(): void {
  const due = useStore((s) => courierRevealDue(s.progress) && !s.courier && !s.libraryView);
  useEffect(() => {
    if (due) useStore.getState().setCourier({ mode: 'reveal' });
  }, [due]);
}

// ---------------------------------------------------------------- entry points
export function CourierButton() {
  const shown = useStore((s) => courierShown(s.progress));
  const fresh = useStore((s) => !s.progress.seen?.[COURIER_COPIED]);
  const set = useStore((s) => s.setCourier);
  if (!shown) return null;
  return (
    <button type="button" className={`btn courbtn${fresh ? ' courfresh' : ''}`} aria-label={COURIER_COPY.buttonAria} onClick={() => set({ mode: 'make' })}>
      <Art html={courierIconSvg(24, ICON)} />
      <span>{COURIER_COPY.button}</span>
    </button>
  );
}

/** the scroll in its rack on the Library shelf (rolled until the first copy, sealed after) */
export function CourierShelf({ height = 70, onOpen }: { height?: number; onOpen?: () => void }) {
  const shown = useStore((s) => courierShown(s.progress));
  const sealed = useStore((s) => !!s.progress.seen?.[COURIER_COPIED]);
  const set = useStore((s) => s.setCourier);
  if (!shown) return null;
  return (
    <button
      type="button"
      className="courshelf"
      aria-label={COURIER_COPY.shelfLabel}
      onClick={() => {
        onOpen?.();
        set({ mode: 'make' });
      }}
    >
      <Art html={courierShelfSvg(height, { sealed })} />
      <span>the Courier Scroll</span>
    </button>
  );
}

// ---------------------------------------------------------------- copying
/** the link of the progress as it is now, and copying it (clipboard; else the link is selected for the player) */
function useScrollCopy(linkRef: React.RefObject<HTMLElement | null>) {
  const progress = useStore((s) => s.progress);
  const markSeen = useStore((s) => s.markSeenKey);
  const toast = useStore((s) => s.setCourierToast);
  const [link, setLink] = useState<string | null>(null);
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  // encode once per opening: copying marks the scroll as copied (a seen flag), which must not rewrite the link
  const levels = progress.levels;
  useEffect(() => {
    let live = true;
    void encodeScroll(useStore.getState().progress).then((code) => live && setLink(scrollLink(code)));
    return () => {
      live = false;
    };
  }, [levels]);
  useEffect(() => {
    if (state !== 'copied') return;
    const t = setTimeout(() => setState('idle'), COPIED_MS);
    return () => clearTimeout(t);
  }, [state]);
  const selectLink = () => {
    const el = linkRef.current;
    if (!el) return;
    const r = document.createRange();
    r.selectNodeContents(el);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(r);
  };
  const copy = async () => {
    if (!link) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('no clipboard');
      await navigator.clipboard.writeText(link);
      markSeen(COURIER_COPIED);
      setState('copied');
      toast({ text: COURIER_COPY.copied, note: COURIER_COPY.copiedNote });
      return true;
    } catch {
      setState('failed');
      return false;
    }
  };
  // copying failed: the link is selected for the player (once it is on screen)
  useEffect(() => {
    if (state === 'failed') selectLink();
  }, [state]);
  return { link, state, copy };
}

const canShare = () => typeof navigator !== 'undefined' && typeof navigator.share === 'function';

function LinkBlock({ link, state, linkRef }: { link: string | null; state: 'idle' | 'copied' | 'failed'; linkRef: React.RefObject<HTMLDivElement | null> }) {
  return (
    <>
      <div className="courlink" ref={linkRef} tabIndex={0} aria-label="The scroll’s link" data-length={link?.length ?? 0}>
        {link ?? '…'}
      </div>
      {state === 'failed' && (
        <p className="cournote courfailed" role="status">
          {COURIER_COPY.copyFailed}
        </p>
      )}
    </>
  );
}
function ShareButton({ link, state }: { link: string | null; state: string }) {
  // offered where the browser can share: on phones always, elsewhere when copying failed
  const phone = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;
  if (!link || !canShare() || (!phone && state !== 'failed')) return null;
  return (
    <button type="button" className="btn courshare" onClick={() => void navigator.share({ title: COURIER_COPY.name, url: link }).catch(() => undefined)}>
      Share…
    </button>
  );
}

// ---------------------------------------------------------------- the card
function CourierCard({ labelledBy, alert, onEscape, children }: { labelledBy: string; alert?: boolean; onEscape: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const esc = useRef(onEscape);
  esc.current = onEscape;
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    // the default button (the side further along, or the safe one) has autofocus-like `data-default`
    (ref.current?.querySelector<HTMLElement>('[data-default]') ?? ref.current?.querySelector<HTMLElement>('button'))?.focus();
    return () => prev?.focus?.();
  }, []);
  const onKey = (e: ReactKeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      esc.current();
      return;
    }
    if (e.key !== 'Tab') return;
    // focus stays in the card
    const f = [...(ref.current?.querySelectorAll<HTMLElement>('button:not([disabled]), [tabindex="0"]') ?? [])];
    if (f.length === 0) return;
    const i = f.indexOf(document.activeElement as HTMLElement);
    if (e.shiftKey && i <= 0) {
      e.preventDefault();
      f[f.length - 1]!.focus();
    } else if (!e.shiftKey && i === f.length - 1) {
      e.preventDefault();
      f[0]!.focus();
    }
  };
  return createPortal(
    <div className="scrim courscrim" onClick={() => esc.current()}>
      <div className="courcard" role={alert ? 'alertdialog' : 'dialog'} aria-modal="true" aria-labelledby={labelledBy} ref={ref} onKeyDown={onKey} onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>,
    document.body,
  );
}

function Panel({ onClose }: { onClose: () => void }) {
  const linkRef = useRef<HTMLDivElement>(null);
  const { link, state, copy } = useScrollCopy(linkRef);
  const sum = summarize(useStore((s) => s.progress));
  return (
    <CourierCard labelledBy="courpanel-t" onEscape={onClose}>
      <header className="courhead">
        <Art html={courierIconSvg(28, ICON)} />
        <h2 id="courpanel-t">{COURIER_COPY.panelTitle}</h2>
        <button type="button" className="btn small" aria-label="Close" onClick={onClose}>
          ✕
        </button>
      </header>
      <p className="courlead courplain">{COURIER_COPY.panelLead}</p>
      <div className="courstage">
        <button type="button" className="courscrollbtn" aria-label="Copy the scroll" disabled={!link} onClick={() => void copy()}>
          <Art html={scrollSvg(200, 'sealed')} />
        </button>
      </div>
      <p className="cournote courcenter">{COURIER_COPY.panelSummary(sum.levels, sum.stars, sum.signs)}</p>
      <LinkBlock link={link} state={state} linkRef={linkRef} />
      <div className="courrow">
        <ShareButton link={link} state={state} />
        <button type="button" className="btn courprimary courcopy" disabled={!link} data-default onClick={() => void copy()}>
          {state === 'copied' ? `✓ ${COURIER_COPY.copiedShort}` : COURIER_COPY.revealCopy}
        </button>
      </div>
    </CourierCard>
  );
}

function Reveal({ onDone }: { onDone: () => void }) {
  const linkRef = useRef<HTMLDivElement>(null);
  const { link, state, copy } = useScrollCopy(linkRef);
  return (
    <CourierCard labelledBy="courreveal-t" onEscape={onDone}>
      <span className="w4kick">{COURIER_COPY.revealKick}</span>
      <h2 id="courreveal-t">{COURIER_COPY.revealTitle}</h2>
      <p className="courlead">{COURIER_COPY.revealLead}</p>
      <div className="courstage">
        <button type="button" className="courscrollbtn" aria-label="Copy the scroll" disabled={!link} onClick={() => void copy()}>
          <Art html={scrollSvg(180, 'sealed')} />
        </button>
      </div>
      <ol className="coursteps">
        {COURIER_COPY.steps.map((st, i) => (
          <li key={st.title} className={i === 1 && state !== 'copied' ? 'on' : undefined}>
            <div>
              <b>{st.title}</b>
              <span>{st.text}</span>
            </div>
          </li>
        ))}
      </ol>
      <p className="cournote">
        {COURIER_COPY.revealNote} {COURIER_COPY.revealWhere}
      </p>
      {state === 'failed' && <LinkBlock link={link} state={state} linkRef={linkRef} />}
      <div className="courrow">
        <ShareButton link={link} state={state} />
        <button type="button" className="btn courlater" onClick={onDone}>
          {state === 'copied' ? 'Continue' : COURIER_COPY.revealLater}
        </button>
        <button type="button" className="btn courprimary courcopy" disabled={!link} data-default onClick={() => void copy()}>
          <Art html={courierIconSvg(20, '#121833')} />
          {state === 'copied' ? `✓ ${COURIER_COPY.copiedShort}` : COURIER_COPY.revealCopy}
        </button>
      </div>
    </CourierCard>
  );
}

function Side({ title, sum, other, scroll, compare = !!other }: { title: string; sum: ScrollSummary; other?: ScrollSummary; scroll?: boolean; compare?: boolean }) {
  const more = (k: 'levels' | 'stars' | 'signs') => (other && sum[k] > other[k] ? 'courmore' : undefined);
  return (
    <div className={`courside${scroll ? ' courscroll' : ''}`}>
      <h3>
        {scroll ? <Art html={courierIconSvg(16, ICON)} /> : <span aria-hidden="true">▭</span>}
        {title}
      </h3>
      <dl>
        <dt>Levels won</dt>
        <dd className={more('levels')}>{sum.levels}</dd>
        <dt>Stars</dt>
        <dd className={more('stars')}>{sum.stars}</dd>
        <dt>Signs read</dt>
        <dd className={more('signs')}>{compare ? `${sum.signs}/${SIGN_COUNT}` : `${sum.signs} of ${SIGN_COUNT}`}</dd>
      </dl>
      {sum.furthest && <span className="courfar">Furthest: {compare ? sum.furthestId : sum.furthest}</span>}
    </div>
  );
}

/** the welcome pop-up: the scroll has been taken in (an empty device); what it brought, the same numbers as the overwrite prompt */
export const WELCOME_BEGIN = 'Begin';
function Welcome({ onClose }: { onClose: () => void }) {
  const sum = summarize(useStore((s) => s.progress));
  return (
    <CourierCard labelledBy="courwelcome-t" onEscape={onClose}>
      <span className="w4kick">{COURIER_COPY.welcomeKick}</span>
      <h2 id="courwelcome-t">{COURIER_COPY.welcomeTitle}</h2>
      <p className="courlead">{COURIER_COPY.welcomeLead}</p>
      <div className="courwelcome">
        <Art html={scrollSvg(150, 'open')} />
        <Side title={COURIER_COPY.colScroll} sum={sum} compare scroll />
      </div>
      <div className="courrow">
        <button type="button" className="btn courprimary courbegin" data-default onClick={onClose}>
          {WELCOME_BEGIN}
        </button>
      </div>
    </CourierCard>
  );
}

function Overwrite({ incoming, confirm, onClose }: { incoming: Progress; confirm?: boolean; onClose: () => void }) {
  const progress = useStore((s) => s.progress);
  const adopt = useStore((s) => s.adoptProgress);
  const set = useStore((s) => s.setCourier);
  const toast = useStore((s) => s.setCourierToast);
  const here = summarize(progress);
  const scroll = summarize(incoming);
  const { ahead } = compareSaves(here, scroll);
  const keep = () => {
    onClose();
    toast({ text: COURIER_COPY.kept });
  };
  const replace = () => {
    adopt(incoming);
    onClose();
    toast({ text: COURIER_COPY.done });
  };
  if (confirm)
    return (
      <CourierCard labelledBy="courconfirm-t" alert onEscape={keep}>
        <span className="w4kick">{COURIER_COPY.overwriteKick}</span>
        <h2 id="courconfirm-t">{COURIER_COPY.overwriteTitle}</h2>
        <p className="courverdict warn">{COURIER_COPY.confirmReplace}</p>
        <div className="courrow">
          <button type="button" className="btn courdanger courreplace" onClick={replace}>
            {COURIER_COPY.confirmReplaceYes}
          </button>
          <button type="button" className="btn courprimary courkeep" data-default onClick={keep}>
            {COURIER_COPY.keepHere}
          </button>
        </div>
      </CourierCard>
    );
  // the default (primary, focused) button is the side further along; Keep when mixed or the same
  const replaceFirst = ahead === 'scroll';
  return (
    <CourierCard labelledBy="couroverwrite-t" alert onEscape={keep}>
      <span className="w4kick">{COURIER_COPY.overwriteKick}</span>
      <h2 id="couroverwrite-t">{COURIER_COPY.overwriteTitle}</h2>
      <p className="courplain">{COURIER_COPY.overwriteLead}</p>
      <div className="courcompare">
        <Side title={COURIER_COPY.colHere} sum={here} other={scroll} />
        <Side title={COURIER_COPY.colScroll} sum={scroll} other={here} scroll />
      </div>
      <p className={`courverdict${ahead === 'here' ? ' warn' : ''}`}>{COURIER_COPY.ahead(ahead)}</p>
      <div className="courrow">
        <button type="button" className={`btn courkeep${replaceFirst ? '' : ' courprimary'}`} data-default={replaceFirst ? undefined : true} onClick={keep}>
          {COURIER_COPY.keepHere}
        </button>
        <button
          type="button"
          className={`btn courreplace${replaceFirst ? ' courprimary' : ''}`}
          data-default={replaceFirst ? true : undefined}
          // replacing a device that is further along asks once more
          onClick={() => (ahead === 'here' ? set({ mode: 'overwrite', progress: incoming, confirm: true }) : replace())}
        >
          {COURIER_COPY.replace}
        </button>
      </div>
    </CourierCard>
  );
}

function Damaged({ why, onClose }: { why: 'damaged' | 'newer'; onClose: () => void }) {
  return (
    <CourierCard labelledBy="courdamaged-t" alert onEscape={onClose}>
      <span className="w4kick">{COURIER_COPY.damagedKick}</span>
      <h2 id="courdamaged-t">{COURIER_COPY.damagedTitle}</h2>
      <div className="courwelcome">
        <Art html={scrollSvg(120, 'damaged')} />
        <div>
          {why === 'newer' ? (
            <p className="courplain">{COURIER_COPY.damagedNewer}</p>
          ) : (
            <>
              <p className="courplain">{COURIER_COPY.damagedLead}</p>
              <p className="cournote">{COURIER_COPY.damagedHelp}</p>
            </>
          )}
        </div>
      </div>
      <div className="courrow">
        <button type="button" className="btn courprimary" data-default onClick={onClose}>
          {COURIER_COPY.damagedOk}
        </button>
      </div>
    </CourierCard>
  );
}

export function CourierDialog() {
  const view = useStore((s) => s.courier);
  const set = useStore((s) => s.setCourier);
  const markSeen = useStore((s) => s.markSeenKey);
  const open = useStore((s) => s.openLevel);
  const close = useCallback(() => set(null), [set]);
  if (!view) return null;
  switch (view.mode) {
    case 'make':
      return <Panel onClose={close} />;
    case 'reveal':
      return (
        <Reveal
          onDone={() => {
            markSeen(COURIER_REVEAL_SEEN);
            set(null);
            // the win card's Next was on its way to this level
            if (view.then) open(view.then);
          }}
        />
      );
    case 'welcome':
      return <Welcome onClose={close} />;
    case 'overwrite':
      return <Overwrite key={view.confirm ? 'confirm' : 'choose'} incoming={view.progress} confirm={view.confirm} onClose={close} />;
    case 'damaged':
      return <Damaged why={view.why} onClose={close} />;
  }
}

export function CourierToastView() {
  const t = useStore((s) => s.courierToast);
  const set = useStore((s) => s.setCourierToast);
  useEffect(() => {
    if (!t) return;
    const id = setTimeout(() => set(null), TOAST_MS);
    return () => clearTimeout(id);
  }, [t?.at]);
  if (!t) return null;
  return createPortal(
    <div className="courtoast" role="status">
      <Art html={courierIconSvg(22, ICON)} />
      <span>
        <b>{t.text}</b>
        {t.note && <span className="muted">{t.note}</span>}
      </span>
    </div>,
    document.body,
  );
}
