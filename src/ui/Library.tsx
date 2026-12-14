/**
 * The Library (LIBRARY-DESIGN.md, the designer's art in src/art/lib*.ts and lib.css):
 *  - the top bar's Library button (desk ribbon in the level's book colour, new-page count) and the level list's;
 *  - the shelf: a bookcase (your books, the old books, dust outlines for books not yet found, the trophy stone),
 *    the desk card and the "New pages" slips;
 *  - the discovery moment when a book joins the shelf (Later / Open it);
 *  - an old book open: bindings per volume, leaves with statements ("+ Add as a premise" in a level that uses the
 *    book; "On your sheet · line N"), the pager with the page-edge scrubber, the book hint (confirm, teal ribbons);
 *  - the Alchemist's Notebook: Codex (the aura, AURA_NAME), Signs, Recipes, Feats, and the Roll from 7.1;
 *  - the Grimoire as the record and challenge book ("Where it beats par" tiles, the Sealed Doors page);
 *  - the toast after closing the level's book, and the line justification "Tria Prima · p. 7" that reopens a page.
 * Every book view is the store's libraryView (src/state/store.ts); the level's book panel opens it too.
 */
import { CourierShelf } from './Courier';
import { courierShown } from '../state/courier';
import { type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { type Formula, atomsOf, equals } from '../core/formula';
import { RULE_LABEL } from '../core/proof';
import { useStepNo } from './sheetView';
import { GRIMOIRE, RECIPES, type RecipeId } from '../core/recipes';
import { FAMILY_NAME, FAMILY_VALUES, type Family, MATERIAL_NAME, type MaterialKey, SIGNS, atomFromKey, factParts, readFormula } from '../core/world';
import { ALL_LEVELS, PLAYABLE_WORLDS, levelById } from '../levels';
import { ACHIEVEMENTS, ACHIEVEMENTS_PROVISIONAL, type AchievementDef, featShown } from '../levels/achievements';
import { type BookId, type LibItem, type NotebookTabId, brightestStone, codexByMaterial, isFound, shelfVolumes, newCount, newIn, newItems, provedWith, shelf, auraProofCount, volumeBook } from '../levels/library';
import { type ExtraKey, NOTEBOOK_EXTRAS, RECIPE_BOOK_PROVISIONAL, BASIC_CARDS, GRIMOIRE_CARDS, discoveredExtras, discoveredRecipes, recipeEntry } from '../levels/recipeBook';
import { SealTileArt } from './SealTileArt';
import { caputMortuumSvg } from '../art/caputMortuum';
import { type Leaf, type Volume, VOLUMES_PROVISIONAL, hintLeaves, hintPages, leafIndexOf, volumeOfBook } from '../levels/volumes';
import { SEALED_DOORS } from '../levels/opus5';
import { SECRET_LEVEL } from '../levels/opus8';
import { BOOKS, LIB_COPY, coverSvg, libraryIconSvg, slipSvg, spineLabelBox, spineSvg } from '../art/libShelf';
import { FEAT_KINDS, FEAT_KIND_NAME, NOTEBOOK_COPY, NOTEBOOK_TABS, SIGN_ART, SIGN_ORDER, featMedalSvg, signRoundelSvg, tapeSvg, tincturePipsSvg, tinctureSvg } from '../art/libNotebook';
import { AURA_COPY, AURA_LEVELS, auraLabel, auraLevel, auraNext } from '../levels/aura';
import { deskRibbonSvg, headpieceSvg, hintRibbonSvg, initialSvg, maniculeSvg, tailpieceSvg } from '../art/libOrnaments';
import { platePictureSvg, PLATES } from '../art/w7Plates';
import { mutusPlateSvg, type MutusPlate } from '../art/w8Stone';
import { tagSvg } from '../art/materials';
import { grimoireEmblemSvg, underParStampSvg } from '../art/w5Grimoire';
import { shortcutEmblemSvg, shortcutOf } from '../art/w8Grimoire';
import { DOOR_OPEN_COPY, doorBadge } from './opus8Art';
import { current, foundVolumes, hintUsed, sessionCards, underParVia, useStore, workbookNew } from '../state/store';
import { VOLUME_CHIP, WORKBOOK_COPY, newToolsBadgeSvg } from '../art/qTinker';
import { LEAVES_COPY, tornStubsSvg } from '../art/q9Leaves';
import { leavesLive, leavesRestored } from '../levels/opus10';
import { FormulaArt, Star, ToolIcon, useDeciphered } from './Art';
import { CanonContent } from './Opus9Screens';
import { TomeDialog } from './TomeScreens';
import { tomeSpineSvg } from '../art/q9Opus';
import { TOME_CAP, activePages, roman } from '../levels/tome';
import { CANON_COPY, TOME_NAME } from '../levels/opus9';
import { RUNS, SealedDoorArt, freshKey, listedRuns, reached, RULE_NAME } from './Opus5Screens';
import { secretShown } from './Opus8Screens';
import { RollContent } from './Opus7Screens';
import { Modal } from './Panels';
import { HowToSide } from './RecipeCard';
import { HOWTO } from '../levels/tutorial';

/** our own SVG strings (never user input) */
function Html({ html, cls = 'art' }: { html: string; cls?: string }) {
  return <span className={cls} aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />;
}
function useWidth() {
  const [w, setW] = useState(() => window.innerWidth);
  useEffect(() => {
    const on = () => setW(window.innerWidth);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return w;
}
const usePhone = () => useWidth() <= 640;
/** focus the dialog's default control on open, give focus back on close; Escape runs onEscape */
function useDialog(onEscape: () => void, deps: unknown[] = []) {
  const ref = useRef<HTMLDivElement>(null);
  const esc = useRef(onEscape);
  esc.current = onEscape;
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    (ref.current?.querySelector<HTMLElement>('.autofocus') ?? ref.current?.querySelector<HTMLElement>('button:not([disabled])'))?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        esc.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}
const bookVars = (id: BookId) => {
  const b = BOOKS[id];
  return { '--paper': b.paper, '--ink': b.ink, '--inks': b.inkSoft, '--acc': b.accent, '--cover': b.cover, '--coverd': b.coverD } as CSSProperties;
};
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI'];
/** the short name a volume goes by (its spine: "Tria Prima"); the Liber Mutus has none on its spine */
export const spineName = (id: BookId) => (BOOKS[id].spine.length ? BOOKS[id].spine.join(' ') : BOOKS[id].title);

// ---------------------------------------------------------------- the Library button (top bar) and the level list's
/** the level's book on the desk (a level of Opus 3–8 whose volume is found), or null */
function useDeskBook(): BookId | null {
  return useStore((s) => {
    if (!s.session || s.screen !== 'play') return null;
    const v = levelById(s.session.levelId)!.volume;
    const b = v ? volumeBook(v) : null;
    return b && isFound(s.progress, b) ? b : null;
  });
}

/** the count bumps once (libfresh) when it goes up */
function useFresh(n: number): boolean {
  const prev = useRef(n);
  const [fresh, setFresh] = useState(false);
  useEffect(() => {
    if (n > prev.current) {
      setFresh(true);
      const t = window.setTimeout(() => setFresh(false), 650);
      prev.current = n;
      return () => window.clearTimeout(t);
    }
    prev.current = n;
  }, [n]);
  return fresh;
}

/**
 * In an open book: back to the shelf is the top bar's own Library button (lead, 14 Dec), on the RIGHT next to the
 * book's × (or "Back to the proof"), 12 px or more apart so the two are not mis-tapped; tab order: Library, then ×.
 */
function ToShelf({ phone }: { phone: boolean }) {
  const open = useStore((s) => s.openLibrary);
  return <LibraryButton phone={phone} onOpen={() => open({ book: null })} cls="libtoshelf" coach={false} />;
}

export function LibraryButton({ phone, spot, onOpen, children, cls, coach = true }: { phone: boolean; spot?: string; onOpen: () => void; children?: ReactNode; cls?: string; coach?: boolean }) {
  const progress = useStore((s) => s.progress);
  const desk = useDeskBook();
  const n = newCount(progress);
  const fresh = useFresh(n);
  return (
    <button type="button" data-coach={coach ? 'top:book' : undefined} className={`btn move libbtn${fresh ? ' libfresh' : ''}${spot ?? ''}${cls ? ` ${cls}` : ''}`} onClick={onOpen} aria-label={LIB_COPY.buttonAria(n, desk ? BOOKS[desk].title : null)}>
      {desk && <Html cls="libdesk" html={deskRibbonSvg(phone ? 13 : 16, BOOKS[desk].accent)} />}
      <Html html={libraryIconSvg(22)} />
      {!phone && <span>{LIB_COPY.button}</span>}
      {n > 0 && (
        <span className="libcount" aria-hidden="true">
          {n}
        </span>
      )}
      {children}
    </button>
  );
}

export function LibrarySelectButton() {
  const progress = useStore((s) => s.progress);
  const open = useStore((s) => s.openLibrary);
  const n = newCount(progress);
  // Opus 10.1: a later card or volume reached the workbook (TINKER-DESIGN: the badge also flags the Library)
  const wb = ALL_LEVELS.find((l) => l.workbook && PLAYABLE_WORLDS.has(l.world));
  const tools = !!wb && workbookNew(wb, progress);
  return (
    <button type="button" className="btn libbig libbtn librarylink" onClick={() => open({ book: null })} aria-label={`${LIB_COPY.buttonAria(n, null)}${tools ? `; ${WORKBOOK_COPY.newTools}` : ''}`}>
      <Html html={libraryIconSvg(24)} />
      <span>{LIB_COPY.button}</span>
      {n > 0 && (
        <span className="libcount" aria-hidden="true">
          {n}
        </span>
      )}
      {tools && <Html cls="art q10libtools" html={newToolsBadgeSvg(18)} />}
    </button>
  );
}

// ---------------------------------------------------------------- spines
function Spine({ id, h, state = 'shelf', slips = 0, badge = 0, pulled, desk, onOpen }: { id: BookId; h: number; state?: 'shelf' | 'ghost' | 'new'; slips?: number; badge?: number; pulled?: boolean; desk?: boolean; onOpen?: () => void }) {
  const b = BOOKS[id];
  const box = spineLabelBox(id);
  const ghost = state === 'ghost';
  const top = !ghost && slips > 0 ? 16 : 0;
  const label = ghost ? LIB_COPY.ghostAria : `${b.title}${badge ? `, ${LIB_COPY.newPages(badge)}` : ''}`;
  return (
    <button
      type="button"
      className={`libspine lib-${id}${ghost ? ' libghost' : ''}${pulled ? ' libpulled' : ''}`}
      aria-label={label}
      {...(ghost ? { 'aria-disabled': true, tabIndex: -1 } : {})}
      onClick={ghost ? undefined : onOpen}
    >
      <Html html={spineSvg(id, h, { state, slips: ghost ? 0 : slips })} />
      {!ghost && box && b.spine.length > 0 && (
        <span className="libtitle" style={{ top: top + box.top * h, bottom: box.bottom * h }} aria-hidden="true">
          {b.spine.map((l) => (
            <span key={l}>{l}</span>
          ))}
        </span>
      )}
      {badge > 0 && (
        <span className="libbadge" aria-hidden="true">
          {badge}
        </span>
      )}
      {state === 'new' && !badge && (
        <span className="libnewword" aria-hidden="true">
          NEW
        </span>
      )}
      {desk && <Html cls="libdeskmark" html={deskRibbonSvg(26, b.accent)} />}
    </button>
  );
}

// ---------------------------------------------------------------- the Library (shelf, or a book)
export function LibraryScreen() {
  const view = useStore((s) => s.libraryView)!;
  if (view.book === 'notebook') return <NotebookBook section={view.section} />;
  if (view.book === 'grimoire') return <GrimoireBook section={view.section} page={view.page} />;
  const vol = view.book ? volumeOfBook(view.book) : null;
  if (vol) return <VolumeBook volume={vol} page={view.page} />;
  return <Shelf />;
}

function Shelf() {
  const progress = useStore((s) => s.progress);
  const open = useStore((s) => s.openLibrary);
  const close = useStore((s) => s.closeLibrary);
  const seeItem = useStore((s) => s.seeItem);
  const desk = useDeskBook();
  const session = useStore((s) => s.session);
  const phone = usePhone();
  const ref = useDialog(() => close());
  const h = phone ? 178 : 192;
  const found = shelf(progress);
  const [tomeOpen, setTomeOpen] = useState(false);
  const items = newItems(progress);
  const per = (b: BookId) => items.filter((i) => i.book === b).length;
  const best = brightestStone(progress.auraProofs);
  const spine = (b: BookId) =>
    isFound(progress, b) ? (
      <Spine
        key={b}
        id={b}
        h={h}
        slips={Math.min(3, per(b))}
        badge={per(b)}
        desk={desk === b}
        pulled={desk === b}
        state={b === 'notebook' || (progress.library?.books[b] ?? []).includes('@open') ? 'shelf' : 'new'}
        onOpen={() => open({ book: b })}
      />
    ) : (
      <Spine key={b} id={b} h={h} state="ghost" />
    );
  const L = session ? levelById(session.levelId) : undefined;
  const deskPage = desk ? (progress.library?.last?.[desk] ?? 0) : 0;
  const unreadDesk = desk && !(progress.library?.books[desk] ?? []).includes('@open');
  const slipFor = (it: LibItem) => {
    if (it.book === 'notebook') open({ book: 'notebook', section: it.tab });
    else open({ book: it.book });
    seeItem(it.book, it.id);
  };
  const bestLv = best ? auraLevel(best.n) : 0;
  const courierHere = courierShown(progress);
  return (
    <div className="libscrim" onClick={() => close()}>
      <div className="liblib" role="dialog" aria-modal="true" aria-labelledby="libt" ref={ref} onClick={(e) => e.stopPropagation()}>
        {tomeOpen && <TomeDialog manage onClose={() => setTomeOpen(false)} />}
        <header className="libhead">
          <Html html={libraryIconSvg(phone ? 26 : 30)} />
          <h2 id="libt">{LIB_COPY.title}</h2>
          <span className="libsub">{LIB_COPY.count(found.length, 2 + shelfVolumes(progress).length)}</span>
          <button type="button" className="btn small" aria-label="Close the Library" onClick={() => close()}>
            ✕
          </button>
        </header>
        <div className="libroom">
          <div className="libcase">
            <div className="libshelf">
              <div className="libshelflabel">
                {LIB_COPY.shelfMine}
                <span className="libn">{found.filter((b) => b === 'notebook' || b === 'grimoire').length + (progress.tome ? 1 : 0)}</span>
              </div>
              <div className="librow">
                {spine('notebook')}
                {spine('grimoire')}
                {/* Opus 9: the player's own tome, once handed over (9.6) */}
                {progress.tome && (
                  <button type="button" className="libspine lib-tome" aria-label={`${TOME_NAME}, your tome: ${activePages(progress.tome).length} of ${TOME_CAP} pages`} onClick={() => setTomeOpen(true)}>
                    <Html html={tomeSpineSvg(h, { pages: activePages(progress.tome).length })} />
                  </button>
                )}
                {(courierHere || (best && bestLv > 0)) && (
                  <span className="libdecor">
                    {/* the Courier scroll's rack stands beside the trophy stone (the trophy to its right) */}
                    <CourierShelf height={phone ? 52 : 70} onOpen={() => close()} />
                    {best && bestLv > 0 && (
                    <span className="libtrophy" title="Your brightest stone">
                      <Html html={tinctureSvg(best.m, phone ? 64 : 84, bestLv, { label: `${MATERIAL_NAME[best.m]}, ${auraLabel(bestLv)}` })} />
                      <span>
                        {AURA_COPY.trophy}:
                        <br />
                        {MATERIAL_NAME[best.m]}, {AURA_LEVELS[bestLv - 1]!.word}
                      </span>
                    </span>
                    )}
                  </span>
                )}
              </div>
              <div className="libplank" />
            </div>
            <div className="libshelf">
              <div className="libshelflabel">
                {LIB_COPY.shelfOld}
                <span className="libn">
                  {shelfVolumes(progress).filter((b) => isFound(progress, b)).length} of {shelfVolumes(progress).length}
                </span>
              </div>
              <div className="librow">
                {shelfVolumes(progress).map(spine)}
                <span className="libbookend" aria-hidden="true" />
              </div>
              <div className="libplank" />
            </div>
          </div>
        </div>
        <aside className="libside">
          {desk && L && (
            <>
              <h3>On the desk</h3>
              <div className="libdeskcard">
                <Html html={coverSvg(desk, 74)} />
                <div>
                  <h4>{BOOKS[desk].title}</h4>
                  <p>
                    The book for <b>{L.id} {L.title}</b>.{unreadDesk ? ' You have not opened it yet.' : ''}
                  </p>
                  <button type="button" className="btn primary" onClick={() => open({ book: desk, page: deskPage })}>
                    Open at page {deskPage + 1}
                  </button>
                </div>
              </div>
            </>
          )}
          <h3>New pages</h3>
          {items.length === 0 ? (
            <p className="muted small">Nothing new. Win levels, read signs, earn feats: new pages arrive here.</p>
          ) : (
            <div className="libslips">
              {items.map((it) => (
                <button type="button" key={`${it.book}/${it.id}`} className="libslip" onClick={() => slipFor(it)}>
                  <Html html={slipSvg(22)} />
                  <span>
                    <b>{it.text}</b>
                    <span className="muted">{it.where}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- the discovery moment
/** the lead for the discovery card: 3.1's full copy, a shorter one for later volumes, the Grimoire's blurb */
function discoverLead(book: BookId, levelId: string | null): ReactNode {
  if (book === 'grimoire') return 'Every shortcut you earn is written in it, with the levels where it beats par, and the Sealed Doors.';
  if (book === 'v3')
    return (
      <>
        Old books are read, not skimmed. Somewhere in this one is what <b style={{ color: '#f3e9d4' }}>{levelId ?? '3.1'}</b> needs: tap a statement to add it to your proof as a premise.
        Your Library keeps it from now on.
      </>
    );
  return (
    <>
      Somewhere in it is what {levelId ? <b style={{ color: '#f3e9d4' }}>{levelId}</b> : 'this Opus'} needs. Read it: the Library keeps it from now on.
    </>
  );
}

/** "Liber de Igne Secreto joins your shelf" (Later / Open it) */
export function Discovery({ book }: { book: BookId }) {
  const progress = useStore((s) => s.progress);
  const session = useStore((s) => s.session);
  const screen = useStore((s) => s.screen);
  const dismiss = useStore((s) => s.dismissAnnounce);
  const open = useStore((s) => s.openLibrary);
  const phone = usePhone();
  const ref = useDialog(() => dismiss(book));
  const b = BOOKS[book];
  const h = phone ? 104 : 120;
  const levelId = session && screen === 'play' ? session.levelId : null;
  const before = book === 'grimoire' ? (['notebook'] as BookId[]) : (['notebook', ...shelfVolumes(progress).filter((v) => v !== book && isFound(progress, v))] as BookId[]);
  const ghosts = book === 'grimoire' ? [] : shelfVolumes(progress).filter((v) => v !== book && !isFound(progress, v));
  return (
    <div className="libscrim">
      <div className="libdiscover" role="dialog" aria-modal="true" aria-labelledby="libdt" ref={ref}>
        <span className="w4kick">{LIB_COPY.discoverKick}</span>
        <h2 id="libdt">{LIB_COPY.discoverTitle(b.title)}</h2>
        <p className="libgloss">{b.gloss}</p>
        <div className="libstage">
          <div>
            <div className="libminishelf">
              {before.map((o) => (
                <Spine key={o} id={o} h={h} />
              ))}
              <span className="libarrive" style={{ display: 'block' }}>
                <Spine id={book} h={h} state="new" />
              </span>
              {ghosts.map((g) => (
                <Spine key={g} id={g} h={h} state="ghost" />
              ))}
            </div>
            <div className="libminiplank" />
          </div>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
            <Html html={coverSvg(book, phone ? 84 : 104)} />
            <p style={{ margin: 0, color: '#e9dcc0', fontSize: 14 }}>{b.blurb}</p>
          </div>
        </div>
        <p style={{ margin: 0, fontSize: 14, color: '#c9b9a0' }}>{discoverLead(book, levelId)}</p>
        <div className="btnrow" style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button type="button" className="btn" onClick={() => dismiss(book)}>
            {LIB_COPY.discoverLater}
          </button>
          <button
            type="button"
            className="btn primary autofocus"
            onClick={() => {
              dismiss(book);
              open({ book, page: 0 });
            }}
          >
            {LIB_COPY.discoverOpen}
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- the book frame (bar, binding, pager)
function BookFrame({
  id,
  bar,
  leaves,
  at,
  setAt,
  phone,
  marked = [],
  pager,
  tabs,
  label,
  leafCls,
}: {
  id: BookId;
  bar: ReactNode;
  leaves: ReactNode[];
  /** an extra class per leaf's page (Leges Lapidum: 'lvrestored', the torn stubs 'lvstubs') */
  leafCls?: readonly (string | undefined)[];
  at: number;
  setAt: (n: number) => void;
  phone: boolean;
  marked?: number[];
  pager?: ReactNode;
  tabs?: ReactNode;
  label: string;
}) {
  const step = phone ? 1 : 2;
  const first = phone ? at : at - (at % 2);
  const shown = leaves.slice(first, first + step);
  const total = leaves.length;
  const go = (n: number) => setAt(Math.max(0, Math.min(total - 1, n)));
  const touch = useRef<number | null>(null);
  const onKey = (e: ReactKeyboardEvent) => {
    if ((e.target as HTMLElement).closest?.('[role="slider"], input')) return;
    if (e.key === 'ArrowRight') go(first + step);
    else if (e.key === 'ArrowLeft') go(first - step);
  };
  const nums = shown.length === 1 ? `p. ${first + 1} of ${total}` : `pp. ${first + 1}–${first + 2} of ${total}`;
  // the Notebook on wide screens: its one leaf is a whole spread (Spread draws its own verso and recto)
  const spread = tabs !== undefined && !phone && leaves.length === 1;
  return (
    <div className={`libbook lib-${id}`} style={bookVars(id)} role="dialog" aria-modal="true" aria-label={label} onKeyDown={onKey}>
      {bar}
      <div
        className="libstage2"
        style={phone && tabs ? { flexDirection: 'column', alignItems: 'stretch' } : undefined}
        onTouchStart={(e) => (touch.current = e.touches[0]?.clientX ?? null)}
        onTouchEnd={(e) => {
          const x0 = touch.current;
          const x1 = e.changedTouches[0]?.clientX;
          touch.current = null;
          if (x0 === null || x1 === undefined || Math.abs(x1 - x0) < 50) return;
          go(x1 < x0 ? first + step : first - step);
        }}
      >
        {phone && tabs}
        <div className={`libbinding${phone ? ' single' : ''}`}>
          {!phone && tabs}
          {spread && shown}
          {!spread && shown.map((leaf, i) => (
            <section key={first + i} className={`libpage ${phone ? 'single' : i === 0 ? 'verso' : 'recto'}${leafCls?.[first + i] ? ` ${leafCls[first + i]}` : ''}`} aria-label={`page ${first + i + 1}`}>
              {leaf}
            </section>
          ))}
          {!phone && !spread && shown.length === 1 && <section className="libpage recto" aria-hidden="true" />}
        </div>
      </div>
      {pager ??
        (total > step && (
          <div className="libpager">
            <button type="button" className="btn" aria-label="Previous page" onClick={() => go(first - step)} disabled={first === 0}>
              ‹
            </button>
            <PageEdge total={total} at={first} marked={marked} go={go} step={step} />
            <span>{nums}</span>
            <button type="button" className="btn" aria-label="Next page" onClick={() => go(first + step)} disabled={first + step >= total}>
              ›
            </button>
          </div>
        ))}
    </div>
  );
}

/** the fore-edge of the book: a slider, with teal ticks for the pages the book hint marked */
function PageEdge({ total, at, marked, go, step }: { total: number; at: number; marked: number[]; go: (n: number) => void; step: number }) {
  const pos = (n: number) => `${(n / Math.max(1, total - 1)) * 100}%`;
  const onKey = (e: ReactKeyboardEvent) => {
    const k = e.key;
    const to = k === 'Home' ? 0 : k === 'End' ? total - 1 : k === 'PageUp' || k === 'ArrowLeft' ? at - step : k === 'PageDown' || k === 'ArrowRight' ? at + step : null;
    if (to === null) return;
    e.preventDefault();
    go(to);
  };
  return (
    <span
      className="libedge"
      role="slider"
      tabIndex={0}
      aria-label="Page"
      aria-valuenow={at + 1}
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuetext={`page ${at + 1} of ${total}${marked.length ? `; marked pages: ${marked.map((m) => m + 1).join(', ')}` : ''}`}
      onKeyDown={onKey}
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        if (r.width > 0) go(Math.round(((e.clientX - r.left) / r.width) * (total - 1)));
      }}
    >
      <span className="libat" style={{ left: pos(at) }} />
      {marked.map((m) => (
        <span key={m} className="libtick" style={{ left: pos(m) }} title={`page ${m + 1}, marked`} />
      ))}
    </span>
  );
}

// ---------------------------------------------------------------- Opus 10.1: the book switcher
/**
 * The workbook's shelf strip (TINKER-DESIGN): one spine per found volume (Opus 3 on), a gap, then the Tome last. The
 * open volume lifts with a gold glow; tapping another spine switches the book ("Add the page" works as usual); the
 * Tome's spine opens the tome's pages.
 */
function ShelfStrip({ open: openId }: { open: BookId }) {
  const progress = useStore((s) => s.progress);
  const openLibrary = useStore((s) => s.openLibrary);
  const closeLibrary = useStore((s) => s.closeLibrary);
  const setPanel = useStore((s) => s.setPanel);
  const vols = foundVolumes(progress).map((n) => volumeBook(n)).filter((b): b is BookId => !!b && !!BOOKS[b]);
  return (
    <nav className="q10strip" aria-label={WORKBOOK_COPY.shelfStrip}>
      {vols.map((b) => (
        <button key={b} type="button" className={`q10spine lib-${b}${b === openId ? ' on' : ''}`} aria-current={b === openId ? 'true' : undefined} aria-label={BOOKS[b].title} title={BOOKS[b].title} onClick={() => openLibrary({ book: b })}>
          <Html html={spineSvg(b, 46)} />
        </button>
      ))}
      {progress.tome && (
        <>
          <span className="q10stripgap" aria-hidden="true" />
          <button type="button" className="q10spine q10tome" aria-label={`${TOME_NAME}: your pages`} title={TOME_NAME} onClick={() => (closeLibrary(), setPanel('tome'))}>
            <Html html={tomeSpineSvg(46)} />
          </button>
        </>
      )}
    </nav>
  );
}

// ---------------------------------------------------------------- an old book open
function VolumeBook({ volume, page }: { volume: Volume; page?: number }) {
  const id = volume.id;
  const b = BOOKS[id];
  const progress = useStore((s) => s.progress);
  const session = useStore((s) => s.session);
  const screen = useStore((s) => s.screen);
  const close = useStore((s) => s.closeLibrary);
  const markRead = useStore((s) => s.markBookRead);
  const setLast = useStore((s) => s.setLastPage);
  const addPage = useStore((s) => s.addBookPage);
  const takeBookHint = useStore((s) => s.takeBookHint);
  const plain = useStore((s) => !!s.progress.mutusPlain);
  const setPlain = useStore((s) => s.setMutusPlain);
  const phone = usePhone();
  const L = session && screen === 'play' ? levelById(session.levelId) : undefined;
  // a level that uses this book: pages can be added, and the book hint is offered. Opus 10.1 (the workbook): every
  // found volume is in play, and there is no book hint (no goal)
  const workbook = !!(L?.allVolumes && session && foundVolumes(progress).includes(volume.opus));
  const levelBook = L?.volume ? volumeBook(L.volume) : null;
  const inLevel = !!(L && session && (levelBook === id || workbook));
  const canAdd = inLevel && !session!.won;
  // Leges Lapidum's torn chapter (Opus 10's laws): hidden, with stubs after the last leaf, until 9.10 is won
  const restored = leavesRestored(progress.levels);
  const shownLeaves = restored ? volume.leaves : volume.leaves.filter((l) => !l.fromOpus);
  const stubs = leavesLive() && !restored && shownLeaves.length < volume.leaves.length;
  const clamp = (n: number) => Math.max(0, Math.min(shownLeaves.length + (stubs ? 1 : 0) - 1, n));
  const [at, setAtRaw] = useState(() => clamp(page ?? progress.library?.last?.[id] ?? 0));
  const setAt = (n: number) => {
    setAtRaw(n);
    setLast(id, n);
  };
  useEffect(() => {
    if (page !== undefined) setAtRaw(clamp(page));
  }, [page]);
  useEffect(() => {
    markRead(id);
  }, [id]);
  const [asking, setAsking] = useState(false);
  // a level that needs no page: the book hint says so, at no cost (lead, Dec 11)
  const [noPage, setNoPage] = useState(false);
  const needsNone = inLevel && !workbook && hintPages(session!.levelId).length === 0;
  const [flash, setFlash] = useState<number | null>(null);
  // pages added in this visit (for "Back to the sheet · N added" and the toast)
  const startLines = useRef(session ? current(session).lines.filter((l) => l.source.kind === 'book').length : 0);
  const firstAdded = useRef<number | null>(null);
  const lines = session ? current(session).lines : [];
  const nAdded = inLevel ? Math.max(0, lines.filter((l) => l.source.kind === 'book').length - startLines.current) : 0;
  const lineOf = (f: Formula) => lines.findIndex((l) => l.source.kind === 'book' && equals(l.formula, f));
  const marked = inLevel && session!.bookHint ? hintLeaves(session!.levelId, volume) : [];
  const leave = () => close(inLevel ? { book: id, n: nAdded, page: firstAdded.current ?? at } : undefined);
  const ref = useDialog(() => (asking ? setAsking(false) : leave()), [asking]);
  const add = (f: Formula, leaf: number) => {
    addPage(f, id);
    if (firstAdded.current === null) firstAdded.current = leaf;
    setFlash(leaf);
  };
  const mutus = id === 'v8';
  const bar = (
    <div className="libbar">
      <span className="libbooktitle">
        <b>{b.title}</b>
        <span>{b.gloss}</span>
      </span>
      {inLevel && <span className="libforlevel">for {L!.id}</span>}
      {mutus && (
        <button type="button" className="w5toggle w8mutustoggle" role="switch" aria-checked={plain} onClick={() => setPlain(!plain)} title="The Liber Mutus has no words: show them anyway">
          <span className={`sw ${plain ? 'on' : 'off'}`} aria-hidden="true" />
          {phone ? 'Words' : 'Words under the plates'}
        </button>
      )}
      {inLevel && !workbook && !session!.won && (
        <button
          type="button"
          className={`btn libhintbtn${session!.bookHint ? ' taken' : ''}`}
          aria-label={`${LIB_COPY.hintButton}${session!.bookHint ? ', pages marked' : ''}`}
          onClick={() => {
            if (needsNone) {
              setNoPage(true);
              return;
            }
            if (session!.bookHint) {
              // jump from ribbon to ribbon
              const next = marked.find((m) => m > at) ?? marked[0];
              if (next !== undefined) setAt(next);
            } else setAsking(true);
          }}
        >
          <Html html={hintRibbonSvg(18)} />
          {!phone && <span>{session!.bookHint ? 'Pages marked' : LIB_COPY.hintButton}</span>}
        </button>
      )}
      {noPage && (
        <span className="libnopage" role="status">
          {LIB_NO_PAGE}
        </span>
      )}
      <ToShelf phone={phone} />
      {inLevel ? (
        <button type="button" className="btn primary" onClick={leave}>
          {phone ? `Proof${nAdded ? ` · ${nAdded}` : ''}` : LIB_COPY.backToSheet(nAdded)}
        </button>
      ) : (
        <button type="button" className="btn small" aria-label="Close the book" onClick={() => close()}>
          ✕
        </button>
      )}
    </div>
  );
  const leaves = shownLeaves.map((leaf, i) => (
    <LeafView
      key={i}
      book={id}
      leaf={leaf}
      side={phone ? 'single' : i % 2 === 0 ? 'verso' : 'recto'}
      phone={phone}
      markedFor={marked.includes(i) ? L!.id : null}
      inLevel={inLevel}
      canAdd={canAdd}
      lineOf={lineOf}
      onAdd={(f) => add(f, i)}
      flash={flash === i}
      firstInLevel={inLevel && i === 0}
      laterWork={inLevel && !!leaf.fromOpus && !!L && L.world < leaf.fromOpus}
    />
  ));
  if (stubs) leaves.push(<TornStubs key="stubs" />);
  const leafCls = [...shownLeaves.map((l) => (l.fromOpus ? 'lvrestored' : undefined)), ...(stubs ? ['lvstubs'] : [])];
  return (
    <div ref={ref}>
      <BookFrame id={id} bar={workbook ? <>{bar}<ShelfStrip open={id} /></> : bar} leaves={leaves} leafCls={leafCls} at={at} setAt={setAt} phone={phone} marked={marked} label={`${b.title}${VOLUMES_PROVISIONAL ? ' (provisional contents)' : ''}`} />
      {asking && (
        <HintConfirm
          onNo={() => setAsking(false)}
          onYes={() => {
            takeBookHint();
            setAsking(false);
            const m = hintLeaves(session!.levelId, volume);
            if (m.length) setAt(m[0]!);
          }}
        />
      )}
    </div>
  );
}

/** Leges Lapidum before 9.10's win: the stubs of the torn-out chapter, after the last leaf (q9Leaves) */
function TornStubs() {
  return (
    <>
      <Html cls="lvstubart" html={tornStubsSvg(480)} />
      <p className="lvstubnote">{LEAVES_COPY.stubsNote}</p>
      <span className="lvstubfoot">{LEAVES_COPY.stubsFoot}</span>
    </>
  );
}

/** one leaf of an old book */
function LeafView({
  book,
  leaf,
  side,
  phone,
  markedFor,
  inLevel,
  canAdd,
  lineOf,
  onAdd,
  flash,
  firstInLevel,
  laterWork = false,
}: {
  book: BookId;
  leaf: Leaf;
  side: 'verso' | 'recto' | 'single';
  phone: boolean;
  markedFor: string | null;
  inLevel: boolean;
  canAdd: boolean;
  lineOf: (f: Formula) => number;
  onAdd: (f: Formula) => void;
  flash: boolean;
  firstInLevel: boolean;
  /** a restored leaf read in a level of an earlier Opus (an Opus 9 replay): it can be read, never added */
  laterWork?: boolean;
}) {
  const sn = useStepNo();
  const b = BOOKS[book];
  const deciphered = useDeciphered();
  const plain = useStore((s) => !!s.progress.mutusPlain);
  const mutus = book === 'v8';
  const n = leaf.n;
  const run = mutus ? [ROMAN[n] ?? String(n), ''] : side === 'recto' ? [leaf.chap ?? b.gloss, String(n)] : [String(n), b.title];
  const plate = leaf.plate && book === 'v7' ? PLATES.find((p) => p.key === leaf.plate) : null;
  const unread = [...new Set(leaf.items.flatMap((p) => atomsOf(p.formula)).flatMap((a) => (a.kind === 'sign' && !deciphered.has(a.key) ? [SIGNS[a.key]!.glyph] : [])))];
  const passages = leaf.items.map((pg) => {
    const reading = pg.text || readFormula(pg.formula, deciphered);
    const line = lineOf(pg.formula);
    const words = mutus && !plain ? <span className="libsay sr-only">{reading}</span> : <span className="libsay">{reading}</span>;
    return (
      <div key={pg.id} className={`libpassage${inLevel ? '' : ' libreadonly'}${line >= 0 ? ' libadded' : ''}${flash && line >= 0 ? ' libflash' : ''}`} role="group" aria-label={reading} data-page={pg.id}>
        <span className="libart">
          <FormulaArt f={pg.formula} card={book !== 'v5'} maxW={phone ? 230 : book === 'v4' ? 180 : 300} maxH={phone ? 120 : book === 'v4' ? 92 : 130} labelled={false} />
        </span>
        {words}
        {book === 'v6' && (
          <span className="libmirror" aria-hidden="true">
            {reading}
          </span>
        )}
        {inLevel && (
          <span className="libact">
            {line >= 0 ? (
              <span className="libonsheet">
                <Html html={maniculeSvg(26, b.inkSoft)} />
                {LIB_COPY.added(sn(line))}
              </span>
            ) : laterWork ? (
              <>
                <button type="button" className="libaddbtn" aria-disabled="true" aria-describedby={`lvlater-${pg.id}`} onClick={(e) => e.preventDefault()}>
                  {LIB_COPY.add}
                </button>
                <span className="lvlater" id={`lvlater-${pg.id}`}>
                  {LEAVES_COPY.laterWork}
                </span>
              </>
            ) : canAdd ? (
              <button type="button" className="libaddbtn" onClick={() => onAdd(pg.formula)}>
                {LIB_COPY.add}
              </button>
            ) : null}
          </span>
        )}
      </div>
    );
  });
  return (
    <>
      {markedFor && <Html cls="libribbon" html={hintRibbonSvg(phone ? 46 : 58, { label: 'marked by the book hint' })} />}
      <div className="librun">
        <span>{run[0]}</span>
        <span>{run[1]}</span>
      </div>
      {markedFor && (
        <span className="libmarknote">
          {LIB_COPY.forThisLevel}: {markedFor}
        </span>
      )}
      {leaf.chap && !mutus && (
        <>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <Html html={headpieceSvg(book, phone ? 300 : 360)} />
          </div>
          <h3 className="libchap">{leaf.chap}</h3>
        </>
      )}
      {leaf.prose && (
        <p className="libprose">
          {leaf.chap ? (
            <>
              <span className="libinitial">
                <Html html={initialSvg(book, 46)} />
                <span style={book === 'v4' ? { color: 'var(--paper)' } : undefined}>{leaf.prose[0]}</span>
              </span>
              {leaf.prose.slice(1)}
            </>
          ) : (
            leaf.prose
          )}
        </p>
      )}
      {plate && (
        <>
          <div className="libplate">
            <Html html={platePictureSvg(plate.key, phone ? 200 : 210)} />
          </div>
          <span className="libcaption">
            {plate.motto} · {plate.english}
          </span>
        </>
      )}
      {leaf.plate && mutus && (
        <div className="libplate">
          <Html html={mutusPlateSvg(leaf.plate as MutusPlate, phone ? 220 : 230)} />
        </div>
      )}
      {book === 'v4' && !phone ? <div className="libcols">{passages}</div> : passages}
      {firstInLevel && <p className="small" style={{ margin: 0, color: 'var(--inks)' }}>Each statement you add becomes a step in your proof, outside every seal.</p>}
      {unread.length > 0 && (
        <p className="small" style={{ margin: 0, color: 'var(--inks)' }}>
          {unread.join(' ')}: undeciphered. Get one alone in a step, outside every seal, to read it.
        </p>
      )}
      <div className="libtail">
        <Html html={tailpieceSvg(book)} />
      </div>
      <span className="libfolio">{mutus ? ROMAN[n] : n}</span>
    </>
  );
}

/** the book hint on a level that needs no page: no ribbon, no star (lead, Dec 11) */
export const LIB_NO_PAGE = 'No page is needed here.';

/** the confirm before a book hint (an alertdialog; Keep reading has the focus) */
function HintConfirm({ onYes, onNo }: { onYes: () => void; onNo: () => void }) {
  const session = useStore((s) => s.session)!;
  const free = hintUsed(session);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('.autofocus')?.focus();
  }, []);
  return (
    <div className="libscrim" style={{ zIndex: 50 }}>
      <div className="libconfirm" role="alertdialog" aria-modal="true" aria-labelledby="libhq" aria-describedby="libhd" ref={ref}>
        <h2 id="libhq">
          <Html html={hintRibbonSvg(26)} />
          {LIB_COPY.hintAsk}
        </h2>
        <p id="libhd" style={{ margin: 0 }}>
          {free ? LIB_COPY.hintFree : LIB_COPY.hintCost}
        </p>
        {!free && (
          <div className="libstars" role="img" aria-label="after this hint: at most two stars">
            <Star on size={22} />
            <Star on size={22} />
            <span className="lost">
              <Star on={false} size={22} />
            </span>
            <span style={{ marginLeft: 6 }}>at most ★★ on this try</span>
          </div>
        )}
        <p className="muted small" style={{ margin: 0 }}>
          A ribbon goes on every page you need. Finding the statements on those pages is still up to you.
        </p>
        <div className="btnrow">
          <button type="button" className="btn autofocus" onClick={onNo}>
            {LIB_COPY.hintNo}
          </button>
          <button type="button" className="btn libteal" onClick={onYes}>
            {LIB_COPY.hintYes}
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- book lines on the sheet, and the toast
/** a book line's page reference ("Tria Prima · p. 7"): reopens the book at that page */
export function BookJust({ levelId, f, book }: { levelId: string; f: Formula; book?: string }) {
  const open = useStore((s) => s.openLibrary);
  const L = levelById(levelId);
  // Opus 10.1 (the workbook): the row keeps the volume it came from, and carries that volume's page-id chip (III·k)
  const fromBook = L?.allVolumes && book && /^v\d+$/.test(book) ? (book as BookId) : null;
  const b = fromBook ?? (L?.volume ? volumeBook(L.volume) : null);
  const v = b ? volumeOfBook(b) : null;
  if (!b || !v) return null;
  const i = leafIndexOf(v, f);
  const n = v.leaves[i]?.n ?? i + 1;
  const chip = fromBook ? VOLUME_CHIP[fromBook] : null;
  const pid = v.pages.find((p) => equals(p.formula, f))?.id;
  return (
    <button type="button" className="libjust" aria-label={`${BOOKS[b].title}, page ${n}${pid ? ` (${pid})` : ''}: open the book at this page`} onClick={() => open({ book: b, page: i })}>
      {chip && pid ? (
        <span className="q10chip" style={{ background: chip.cover, color: chip.tool }} aria-hidden="true">
          {/* the page id's own Opus (Leges Lapidum's restored chapter: X·c, not IX·c) */}
          {Number(pid.split('.')[0]) ? roman(Number(pid.split('.')[0])) : chip.label}·{pid.split('.').pop()}
        </span>
      ) : (
        <Html html={coverSvg(b, 11)} />
      )}
      {LIB_COPY.just(spineName(b), n)}
    </button>
  );
}

/** "3 pages from Tria Prima are on your sheet…" */
export function BookToastView({ phone }: { phone: boolean }) {
  const toast = useStore((s) => s.session?.bookToast ?? null);
  const dismiss = useStore((s) => s.dismissBookToast);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(dismiss, 9000);
    return () => window.clearTimeout(t);
  }, [toast?.at]);
  if (!toast) return null;
  const v = volumeOfBook(toast.book);
  const n = v?.leaves[toast.page]?.n ?? toast.page + 1;
  const name = spineName(toast.book);
  return (
    <div className="libtoast" role="status" style={phone ? { position: 'fixed', left: 10, right: 10, bottom: 'calc(var(--bar-h, 58px) + 12px)', zIndex: 30 } : undefined} onClick={dismiss}>
      <Html html={coverSvg(toast.book, 22)} />
      <span>
        <b>
          {toast.n} {toast.n === 1 ? 'page' : 'pages'} from {name}
        </b>{' '}
        {toast.n === 1 ? 'is' : 'are'} in your proof. Tap “{LIB_COPY.just(name, n)}” on a step to read that page again.
      </span>
    </div>
  );
}

// ---------------------------------------------------------------- the Alchemist's Notebook
function NotebookBook({ section }: { section?: string }) {
  const progress = useStore((s) => s.progress);
  const close = useStore((s) => s.closeLibrary);
  const seeTab = useStore((s) => s.seeTab);
  const phone = usePhone();
  const ref = useDialog(() => close());
  // Opus 9: the Canon (laws proved for every stone) joins as a tab once a law is in it
  const tabs = [...NOTEBOOK_TABS, { id: 'canon', name: CANON_COPY.tab }].filter((t) => (t.id === 'canon' ? (progress.canon ?? []).length > 0 : !('from' in t) || !t.from || progress.levels[t.from as string]));
  const [tab, setTab] = useState<NotebookTabId>(() => (tabs.find((t) => t.id === section)?.id ?? 'codex') as NotebookTabId);
  useEffect(() => {
    if (section && tabs.some((t) => t.id === section)) setTab(section as NotebookTabId);
  }, [section]);
  // dots are worked out before the tab marks its items seen
  const [dots] = useState(() => new Set(tabs.filter((t) => newIn(progress, 'notebook', t.id as NotebookTabId) > 0).map((t) => t.id)));
  const [visited, setVisited] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    seeTab(tab);
    setVisited((v) => new Set([...v, tab]));
  }, [tab]);
  const tabBar = (
    <div className="libtabs" role="tablist" aria-label="Notebook sections">
      {tabs.map((t) => {
        const dot = dots.has(t.id) && !visited.has(t.id) && t.id !== tab;
        return (
          <button key={t.id} type="button" role="tab" className="libtab" aria-selected={t.id === tab} onClick={() => setTab(t.id as NotebookTabId)} aria-label={`${t.name}${dot ? ', new' : ''}`}>
            {t.name}
            {dot && <span className="libdot" aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
  const bar = (
    <div className="libbar">
      <span className="libbooktitle">
        <b>{phone ? 'Notebook' : BOOKS.notebook.title}</b>
        <span>{BOOKS.notebook.gloss}</span>
      </span>
      <ToShelf phone={phone} />
      <button type="button" className="btn small" aria-label="Close the book" onClick={() => close()}>
        ✕
      </button>
    </div>
  );
  const body =
    tab === 'codex' ? <CodexPages phone={phone} /> : tab === 'signs' ? <SignsPages phone={phone} /> : tab === 'recipes' ? <RecipesPages phone={phone} /> : tab === 'feats' ? <FeatsPages phone={phone} /> : tab === 'canon' ? <CanonLeaf /> : <RollLeaf />;
  return (
    <div ref={ref}>
      <BookFrame id="notebook" bar={bar} leaves={[phone ? <div key={tab}>{body}</div> : <NbSpread key={tab}>{body}</NbSpread>]} at={0} setAt={() => {}} phone={phone} tabs={tabBar} label={BOOKS.notebook.title} pager={<span />} />
    </div>
  );
}
/** wide: the tab's body draws the verso and recto itself (Spread), or fills the verso with a blank recto */
function NbSpread({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
const run = (l: string, r: string) => (
  <div className="librun">
    <span>{l}</span>
    <span>{r}</span>
  </div>
);
/** a Notebook spread inside one page slot on wide screens (verso | recto) */
function Spread({ verso, recto }: { verso: ReactNode; recto: ReactNode }) {
  return (
    <>
      <section className="libpage verso">{verso}</section>
      <section className="libpage recto">{recto}</section>
    </>
  );
}

const MATS = Object.keys(MATERIAL_NAME) as MaterialKey[];
const TILTS = [-1.4, 0.8, -0.4, 1.2, -0.8, 0.5, -1.1, 0.9, -0.3, 1.3, -0.9, 0.4, -0.6, 1];
const FAMILIES = Object.keys(FAMILY_VALUES) as Family[];

/** the Codex: the taped specimens (verso), the chosen stone in detail (recto; on phones, a tap through) */
function CodexPages({ phone }: { phone: boolean }) {
  const progress = useStore((s) => s.progress);
  const deciphered = useDeciphered();
  const by = codexByMaterial(progress.codex);
  const known = (m: MaterialKey) => !!by[m]?.length || auraProofCount(progress.auraProofs, m) > 0;
  const [sel, setSel] = useState<MaterialKey | null>(() => (phone ? null : (MATS.find(known) ?? null)));
  const spec = (m: MaterialKey, i: number) => {
    const n = auraProofCount(progress.auraProofs, m);
    const l = auraLevel(n);
    const word = l ? AURA_LEVELS[l - 1]!.word : AURA_COPY.noneShort;
    if (!known(m))
      return (
        <div key={m} className="libspec libunknown" style={{ ['--tilt' as string]: `${TILTS[i]}deg` }}>
          <span className="libthumb" />
          <b>?</b>
          <span className="libtword">{NOTEBOOK_COPY.unknownStone}</span>
        </div>
      );
    return (
      <button
        key={m}
        type="button"
        className={`libspec${sel === m ? ' libsel' : ''}`}
        style={{ ['--tilt' as string]: `${TILTS[i]}deg` }}
        aria-label={`${MATERIAL_NAME[m]}, ${auraLabel(l)}`}
        aria-pressed={sel === m}
        data-aura={l}
        onClick={() => setSel(m)}
      >
        <Html cls="libtape" html={tapeSvg(phone ? 40 : 48, TILTS[i]! * 2)} />
        <Html cls="libthumb" html={tinctureSvg(m, phone ? 56 : 60, l)} />
        <b>{MATERIAL_NAME[m]}</b>
        <span className="libtword">
          <Html html={tincturePipsSvg(l, 9)} />
          {word}
        </span>
      </button>
    );
  };
  const detail = (m: MaterialKey) => {
    const n = auraProofCount(progress.auraProofs, m);
    const l = auraLevel(n);
    const facts = by[m] ?? [];
    const fams = new Set(facts.map((f) => factParts(f.kind === 'not' ? f.arg : f)!.family));
    const levels = provedWith(progress.auraProofs, m);
    return (
      <>
        {phone && (
          <button type="button" className="btn small libnbback" onClick={() => setSel(null)} style={{ alignSelf: "flex-start" }}>
            ‹ Codex
          </button>
        )}
        <h3 className="libchap">{MATERIAL_NAME[m]}</h3>
        <div className="libspecdetail">
          <span className="libthumb" dangerouslySetInnerHTML={{ __html: tinctureSvg(m, 116, l, { label: `${MATERIAL_NAME[m]}, ${auraLabel(l)}` }) }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <p className="libnote" style={{ margin: 0 }}>
              {l ? auraLabel(l) : AURA_COPY.none}
            </p>
            {n > 0 && <span style={{ fontSize: 13, color: '#6e6680' }}>{AURA_COPY.line(n, auraNext(n))}</span>}
            <Html html={tincturePipsSvg(l, 12)} />
          </div>
        </div>
        <ul className="libfacts">
          {facts.map((f) => {
            const p = factParts(f.kind === 'not' ? f.arg : f)!;
            return (
              <li key={readFormula(f)}>
                <span style={{ width: 30, display: 'flex', justifyContent: 'center' }}>{f.kind === 'not' ? <b style={{ font: '700 16px var(--hand)' }}>¬</b> : <Html html={tagSvg(p.family, p.value, 28)} />}</span>
                {readFormula(f, deciphered)}
              </li>
            );
          })}
          {FAMILIES.filter((fam) => !fams.has(fam)).map((fam) => (
            <li key={fam} className="libno">
              <span style={{ width: 30, display: 'flex', justifyContent: 'center', font: '700 18px var(--hand)' }}>?</span>
              {FAMILY_NAME[fam]}: not yet known
            </li>
          ))}
        </ul>
        {levels.length > 0 && (
          <p className="libnote">
            Proved with it: {levels.join(', ')}. {AURA_COPY.deepen}
          </p>
        )}
      </>
    );
  };
  const head = (
    <>
      {run('Codex', '')}
      <h3 className="libchap">Codex</h3>
      <p className="libnote">{AURA_COPY.codexLead}</p>
    </>
  );
  const grid = (
    <div className="libspecs" style={phone ? undefined : { gridTemplateColumns: 'repeat(5,1fr)', gap: '14px 8px' }}>
      {MATS.map(spec)}
    </div>
  );
  if (phone)
    return sel ? (
      detail(sel)
    ) : (
      <>
        {head}
        {grid}
      </>
    );
  return (
    <Spread
      verso={
        <>
          {head}
          {grid}
        </>
      }
      recto={sel ? detail(sel) : <p className="libnote">Test a stone and win a level: what you find is written here.</p>}
    />
  );
}

const SIGN_FAMILIES: [string, string[]][] = [
  ['The Sun', ['sun1', 'sun3', 'sun4']],
  ['The Moon', ['moon0', 'moon1', 'moon2', 'moon3']],
  ['The fixed stars', ['star2', 'star3', 'star1', 'star4']],
  ['Sulphur, Mercury, Salt', ['sulphur0', 'sulphur1', 'mercury0', 'mercury1', 'salt1']],
];
const READ_IN: Record<string, string> = Object.fromEntries(ALL_LEVELS.flatMap((L) => L.deciphers.map((d) => [d, L.id] as const)));

function SignsPages({ phone }: { phone: boolean }) {
  const deciphered = useStore((s) => s.progress.deciphered);
  const read = SIGN_ORDER.filter((k) => deciphered.includes(k));
  const sign = (k: string) => {
    const r = deciphered.includes(k);
    const a = SIGN_ART[k]!;
    const means = readFormula(atomFromKey(SIGNS[k]!.means));
    return (
      <div key={k} className={`libsign${r ? '' : ' libunread'}`} role="img" aria-label={`${SIGNS[k]!.glyph}: ${r ? means : NOTEBOOK_COPY.signUnread}`}>
        <span className="libroundel">
          <Html html={signRoundelSvg(k, phone ? 50 : 56, { read: r })} />
          {a.numeral && <span className="libnum">{a.numeral}</span>}
        </span>
        <b>{r ? means : SIGNS[k]!.glyph}</b>
        <span className="muted">{r ? (READ_IN[k] ? NOTEBOOK_COPY.signRead(READ_IN[k]!) : 'Read') : NOTEBOOK_COPY.signUnread}</span>
      </div>
    );
  };
  const fam = (f: [string, string[]]) => [
    <span key={f[0]} className="libsignfam">
      {f[0]}
    </span>,
    ...f[1].map(sign),
  ];
  const head = (
    <>
      {run('Signs', '')}
      <h3 className="libchap">Signs</h3>
      <p className="libnote">{NOTEBOOK_COPY.signsLead(read.length)}</p>
    </>
  );
  if (phone)
    return (
      <>
        {head}
        <div className="libsigns">{SIGN_FAMILIES.flatMap(fam)}</div>
      </>
    );
  return (
    <Spread
      verso={
        <>
          {head}
          <div className="libsigns">{[...fam(SIGN_FAMILIES[0]!), ...fam(SIGN_FAMILIES[1]!)]}</div>
        </>
      }
      recto={<div className="libsigns" style={{ marginTop: 8 }}>{[...fam(SIGN_FAMILIES[2]!), ...fam(SIGN_FAMILIES[3]!)]}</div>}
    />
  );
}

function RecipesPages({ phone }: { phone: boolean }) {
  const progress = useStore((s) => s.progress);
  const session = useStore((s) => s.session);
  const screen = useStore((s) => s.screen);
  const close = useStore((s) => s.closeLibrary);
  const open = useStore((s) => s.openLibrary);
  const selectCard = useStore((s) => s.selectCard);
  const L = session && screen === 'play' ? levelById(session.levelId) : undefined;
  const { basic, grimoire } = discoveredRecipes(progress, L?.id);
  const extras = discoveredExtras(progress, L?.id);
  const [cur, setCur] = useState<RecipeId | ExtraKey | null>(() => basic[0] ?? null);
  const [reading, setReading] = useState<RecipeId | null>(null);
  const inBox = (id: RecipeId) => !!(L && session && !session.won && sessionCards(L, session).includes(id));
  const item = (id: RecipeId, grim: boolean) => {
    const knownIt = grim ? grimoire.includes(id) : basic.includes(id);
    if (!knownIt)
      return (
        <button key={id} type="button" className="libunk" aria-disabled="true" tabIndex={-1}>
          <span style={{ width: 22, height: 22, border: '1.5px dashed #b9ad98', borderRadius: 4 }} />
          <span>{NOTEBOOK_COPY.recipeUnknown}</span>
          <span className="mono" />
        </button>
      );
    return (
      <button key={id} type="button" className={grim ? 'libgrim' : ''} aria-current={cur === id ? 'true' : undefined} onClick={() => setCur(id)}>
        <ToolIcon k={RECIPES[id].tool} size={22} color={grim ? '#6B4A8A' : '#2E2A3A'} />
        <span>{RECIPES[id].name}</span>
        <span className="mono">{RULE_NAME[id] ?? RULE_LABEL[RECIPES[id].rule]}</span>
      </button>
    );
  };
  const index = (
    <div className="librecindex">
      <h4>
        {NOTEBOOK_COPY.recipesBasic} · {basic.length} of {BASIC_CARDS.length}
      </h4>
      {BASIC_CARDS.map((id) => item(id, false))}
      {NOTEBOOK_EXTRAS.map((x) =>
        extras.includes(x.key) ? (
          <button key={x.key} type="button" className="libextra" aria-current={cur === x.key ? 'true' : undefined} onClick={() => setCur(x.key)}>
            <span className="libextraabbr" aria-hidden="true">
              {x.abbr}
            </span>
            <span>{x.alchemical}</span>
            <span className="mono">{x.key === 'hermeticSeal' ? 'move' : 'symbol'}</span>
          </button>
        ) : null,
      )}
      <h4>
        {NOTEBOOK_COPY.recipesGrimoire} · {grimoire.length} of {GRIMOIRE_CARDS.length}
      </h4>
      {GRIMOIRE_CARDS.map((id) => item(id, true))}
    </div>
  );
  const chips = (
    <div className="librecchips" role="list" aria-label="Recipes found">
      {NOTEBOOK_EXTRAS.filter((x) => extras.includes(x.key)).map((x) => (
        <button key={x.key} type="button" role="listitem" className="librecchip" aria-current={cur === x.key ? 'true' : undefined} onClick={() => setCur(x.key)}>
          <span aria-hidden="true">{x.abbr}</span>
          {x.alchemical}
        </button>
      ))}
      {[...basic, ...grimoire].map((id) => {
        const g = !!RECIPES[id].grimoire;
        return (
          <button key={id} type="button" role="listitem" className={`librecchip${g ? ' libgrim' : ''}`} aria-current={cur === id ? 'true' : undefined} onClick={() => setCur(id)}>
            <ToolIcon k={RECIPES[id].tool} size={16} color={g ? '#6B4A8A' : '#2E2A3A'} />
            {RECIPES[id].name}
          </button>
        );
      })}
    </div>
  );
  const extraEntry = (k: ExtraKey) => {
    const x = NOTEBOOK_EXTRAS.find((e) => e.key === k)!;
    return (
      <div className="librec" data-recipe={k}>
        <div className="librechead">
          <span className="libminicard">
            {k === 'hermeticSeal' ? <SealTileArt size={40} /> : <Html html={caputMortuumSvg(40)} />}
            <span className="mono">{x.abbr}</span>
          </span>
          <div>
            <h3>{x.alchemical}</h3>
            <span className="libreal">
              {NOTEBOOK_COPY.realName}: {x.standard}
              {x.aka.length ? ` · ${x.aka.join(' · ')}` : ''}
            </span>
          </div>
        </div>
        <div className="libschema" aria-label={`${NOTEBOOK_COPY.schema}: ${x.schema.join('; ')}`}>
          <div className="libschemarows">
            {x.schema.map((r, i) => (
              <span key={i}>{r}</span>
            ))}
          </div>
        </div>
        <p className="libexplain">{x.explanation}</p>
        {(x.mapping || x.example) && (
          <dl className="libmap">
            <dt>{NOTEBOOK_COPY.mapping}</dt>
            <dd>{x.mapping}</dd>
            {x.example && (
              <>
                <dt>Example</dt>
                <dd>{x.example}</dd>
              </>
            )}
          </dl>
        )}
      </div>
    );
  };
  const show = (c: RecipeId | ExtraKey) => (NOTEBOOK_EXTRAS.some((x) => x.key === c) ? extraEntry(c as ExtraKey) : entry(c as RecipeId));
  const entry = (id: RecipeId) => {
    const e = recipeEntry(id);
    const g = e.grimoire;
    return (
      <div className="librec" data-recipe={id}>
        <div className="librechead">
          <span className={`libminicard${g ? ' libgrim' : ''}`}>
            <ToolIcon k={RECIPES[id].tool} size={34} color={g ? '#C9A04A' : '#2A1F17'} />
            <span className="mono">{RULE_NAME[id] ?? RULE_LABEL[RECIPES[id].rule]}</span>
          </span>
          <div>
            <h3>{e.alchemical}</h3>
            <span className="libreal">
              {NOTEBOOK_COPY.realName}: {e.standard}
              {e.aka.length ? ` · ${e.aka.join(' · ')}` : ''}
            </span>
          </div>
        </div>
        <div className="libschema" aria-label={`${NOTEBOOK_COPY.schema}: ${e.schema.join('; ')}`}>
          <div className="libschemarows">
            {e.schema.map((r, i) => (
              <span key={i} className={i === e.schema.length - 1 ? 'libconcl' : undefined}>
                {r}
              </span>
            ))}
          </div>
        </div>
        <p className={`libexplain${RECIPE_BOOK_PROVISIONAL ? ' libtbd' : ''}`}>
          {e.explanation}
          {RECIPE_BOOK_PROVISIONAL ? ' (Provisional: the full note is being written.)' : ''}
        </p>
        {(e.mapping || e.example) && (
          <dl className="libmap">
            <dt>{NOTEBOOK_COPY.mapping}</dt>
            <dd>{e.mapping}</dd>
            {e.example && (
              <>
                <dt>Example</dt>
                <dd>{e.example}</dd>
              </>
            )}
          </dl>
        )}
        {e.derivation && e.derivation.length > 0 && (
          <div className="libschema" aria-label="The long way">
            <div className="libschemarows">
              {e.derivation.map((r, i) => (
                <span key={i}>{r}</span>
              ))}
            </div>
          </div>
        )}
        <div className="librecfoot">
          {g ? (
            <button type="button" className="btn libgrimlink" onClick={() => open({ book: 'grimoire', section: id })}>
              <Html html={grimoireEmblemSvg(18)} />
              {NOTEBOOK_COPY.openGrimoire}
            </button>
          ) : (
            <button
              type="button"
              className="btn"
              onClick={() => {
                if (inBox(id)) {
                  close();
                  selectCard(id);
                } else setReading(id);
              }}
            >
              <ToolIcon k={RECIPES[id].tool} size={18} color="#F4ECDA" />
              {inBox(id) ? 'Pick up the card' : NOTEBOOK_COPY.openCard}
            </button>
          )}
        </div>
        {reading && <RecipeReader id={reading} onClose={() => setReading(null)} />}
      </div>
    );
  };
  if (phone)
    return (
      <>
        {run('Recipes', '')}
        <p className="libnote">{NOTEBOOK_COPY.recipesLead}</p>
        {chips}
        {cur ? show(cur) : <p className="libnote">No recipe cards yet.</p>}
      </>
    );
  return (
    <Spread
      verso={
        <>
          {run('Recipes', '')}
          <h3 className="libchap">Recipes</h3>
          <p className="libnote">{NOTEBOOK_COPY.recipesLead}</p>
          {index}
        </>
      }
      recto={cur ? show(cur) : <p className="libnote">No recipe cards yet.</p>}
    />
  );
}

/** a recipe card outside a level: read-only, its How it works side when it has one */
export function RecipeReader({ id, onClose }: { id: RecipeId; onClose: () => void }) {
  const r = RECIPES[id];
  const howto = HOWTO[id];
  return (
    <Modal title={`${r.name} · ${RULE_LABEL[r.rule]}`} onClose={onClose}>
      <article className="card libcardread" aria-label={`Recipe card: ${r.name}, ${RULE_LABEL[r.rule]} (read only)`}>
        <header>
          <ToolIcon k={r.tool} size={24} />
          <span className="name">{r.name}</span>
          <span className="tag">{RULE_LABEL[r.rule]}</span>
        </header>
        <p>{r.explain}</p>
        {howto ? <HowToSide id={id} onBack={onClose} /> : <p className="muted small">Pick it up from the recipe box in a level to use it.</p>}
      </article>
    </Modal>
  );
}

function FeatsPages({ phone }: { phone: boolean }) {
  const progress = useStore((s) => s.progress);
  const earned = progress.achievements ?? {};
  const [seen] = useState(() => progress.library?.books.notebook ?? []);
  const ctx = { wins: progress.wins ?? {}, levels: progress.levels, deciphered: progress.deciphered, books: shelf(progress), brightest: brightestStone(progress.auraProofs)?.n ?? 0, marks: new Set(progress.featMarks ?? []) };
  const size = phone ? 52 : 46;
  const feat = (a: AchievementDef) => {
    const on = earned[a.id];
    const secret = a.hidden && !on;
    const prog = !on && a.progress ? a.progress(ctx) : null;
    const state = secret ? 'secret' : on ? (seen.includes(`a:${a.id}`) ? 'earned' : 'new') : 'locked';
    return (
      <div key={a.id} className={`libfeat${!on ? ' liblocked' : ' libearned'}`} data-feat={a.id}>
        <span
          className="art"
          role="img"
          aria-label={`${secret ? NOTEBOOK_COPY.featSecret : a.title}, ${on ? 'earned' : secret ? 'hidden' : 'locked'}${prog ? `, ${prog[0]} of ${prog[1]}` : ''}`}
          dangerouslySetInnerHTML={{ __html: featMedalSvg(a.kind, a.icon, size, { state, ...(prog ? { progress: prog[0] / prog[1] } : {}) }) }}
        />
        <div>
          <b>
            {secret ? NOTEBOOK_COPY.featSecret : a.title}
            {state === 'new' && (
              <span className="spottag" style={{ position: 'static', display: 'inline-block', verticalAlign: 2, marginLeft: 6 }}>
                NEW
              </span>
            )}
          </b>
          <span className="muted">{secret ? 'It shows itself once it is done.' : a.text}</span>
          {on ? (
            <>
              <br />
              <span className="muted">Earned {on}</span>
            </>
          ) : prog ? (
            <>
              <br />
              <span className="libprog">
                {prog[0]} of {prog[1]}
              </span>
            </>
          ) : null}
        </div>
      </div>
    );
  };
  // Opus 9: a feat resting on a scrapped tome page is off view until the page is recovered (no ghost, no dimmed medal)
  const onView = ACHIEVEMENTS.filter((a) => !earned[a.id] || featShown(a, earned, progress.tome));
  const n = onView.filter((a) => earned[a.id]).length;
  const sect = (k: (typeof FEAT_KINDS)[number]) => {
    const list = onView.filter((a) => a.kind === k);
    if (!list.length) return null;
    return (
      <div key={k}>
        <span className="libsignfam" style={{ display: 'block' }}>
          {FEAT_KIND_NAME[k]}
        </span>
        <div className="libfeats">{list.map(feat)}</div>
      </div>
    );
  };
  const head = (
    <>
      {run('Feats', '')}
      <h3 className="libchap">Feats</h3>
      <p className="libnote">
        {NOTEBOOK_COPY.featsLead(n, onView.length)}
        {ACHIEVEMENTS_PROVISIONAL ? ' (A provisional list.)' : ''}
      </p>
      <div className="libfeatkinds">
        {FEAT_KINDS.map((k) => (
          <span key={k}>
            <Html html={featMedalSvg(k, 'codex', 20)} />
            {FEAT_KIND_NAME[k].split(':')[0]}
          </span>
        ))}
      </div>
    </>
  );
  if (phone)
    return (
      <>
        {head}
        {FEAT_KINDS.map(sect)}
      </>
    );
  return (
    <Spread
      verso={
        <>
          {head}
          {sect('craft')}
          {sect('variation')}
        </>
      }
      recto={
        <>
          {sect('discovery')}
          {sect('mastery')}
          {sect('hidden')}
        </>
      }
    />
  );
}

function CanonLeaf() {
  const phone = usePhone();
  const body = (
    <div className="libroll">
      {run(CANON_COPY.tab, '')}
      <h3 className="libchap">{CANON_COPY.title}</h3>
      <CanonContent />
    </div>
  );
  return phone ? body : <section className="libpage single" style={{ gridColumn: '1 / -1' }}>{body}</section>;
}

function RollLeaf() {
  const phone = usePhone();
  const body = (
    <div className="libroll">
      {run('Roll', '')}
      <h3 className="libchap">The Roll of the Assembly</h3>
      <RollContent />
    </div>
  );
  return phone ? body : <section className="libpage single" style={{ gridColumn: '1 / -1' }}>{body}</section>;
}

// ---------------------------------------------------------------- the Grimoire: the record and challenge book
const G_EMBLEM: Partial<Record<RecipeId, 'revive' | 'rebis' | 'invert'>> = { philosophersStone: 'revive', rebis: 'rebis', inversion: 'invert' };
const GRIMOIRE_PAGES: (RecipeId | 'doors')[] = [...GRIMOIRE.map((g) => g.id), 'doors'];

function GrimoireBook({ section, page }: { section?: string; page?: number }) {
  const progress = useStore((s) => s.progress);
  const close = useStore((s) => s.closeLibrary);
  const markRead = useStore((s) => s.markBookRead);
  const setOff = useStore((s) => s.setGrimoireOff);
  const goToLevel = useStore((s) => s.goToLevel);
  const phone = usePhone();
  const ref = useDialog(() => close());
  const on = !progress.grimoireOff;
  const indexOf = (sec?: string) => Math.max(0, GRIMOIRE_PAGES.indexOf(sec as RecipeId));
  const [at, setAt] = useState(() => (section ? indexOf(section) : (page ?? 0)));
  useEffect(() => {
    if (section) setAt(indexOf(section));
  }, [section]);
  // Opus 8: an opened door's entry flashes gold once (w8fresh), the first time the book is opened after it opened
  const markSeenKey = useStore((s) => s.markSeenKey);
  const [fresh] = useState(() => new Set(SEALED_DOORS.filter((d) => progress.levels[d.opensIn] && !progress.seen?.[freshKey(d.id)]).map((d) => d.id)));
  useEffect(() => {
    markRead('grimoire');
    for (const id of fresh) markSeenKey(freshKey(id));
  }, []);
  const bar = (
    <div className="libbar">
      <span className="libbooktitle">
        <b>The Grimoire</b>
        <span>shortcuts, doors and challenges</span>
      </span>
      <button type="button" className="w5toggle" role="switch" aria-checked={on} onClick={() => setOff(on)} title="Grimoire cards in your recipe box (turn off to play without shortcuts)">
        <span className={`sw ${on ? 'on' : 'off'}`} aria-hidden="true" />
        {phone ? 'In play' : 'Shortcuts in play'}
      </button>
      <ToShelf phone={phone} />
      <button type="button" className="btn small" aria-label="Close the book" onClick={() => close()}>
        ✕
      </button>
    </div>
  );
  const step = phone ? 1 : 2;
  const first = phone ? at : at - (at % 2);
  const leaves = GRIMOIRE_PAGES.map((p, i) => (p === 'doors' ? <DoorsLeaf key="doors" n={i + 1} fresh={fresh} /> : <ShortcutLeaf key={p} id={p} n={i + 1} focused={section === p} onPlay={(lv) => goToLevel(lv)} />));
  const pager = (
    <div className="libpager">
      <button type="button" className="btn" aria-label="Previous page" onClick={() => setAt(Math.max(0, first - step))} disabled={first === 0}>
        ‹
      </button>
      <span className="libgrimidx" role="group" aria-label="Grimoire pages">
        {GRIMOIRE_PAGES.map((p, i) => {
          const sel = i >= first && i < first + step;
          const earned = p === 'doors' || !!progress.levels[GRIMOIRE.find((g) => g.id === p)!.earnedIn];
          return (
            <button key={p} type="button" className={sel ? 'on' : ''} aria-label={p === 'doors' ? 'The Sealed Doors' : earned ? RECIPES[p].name : 'A page not yet written'} aria-current={sel ? 'page' : undefined} onClick={() => setAt(i)}>
              {p === 'doors' ? <SealedDoorArt size={20} /> : !earned ? <span aria-hidden="true">?</span> : G_EMBLEM[p] ? <Html html={shortcutEmblemSvg(G_EMBLEM[p]!, 26)} /> : <ToolIcon k={RECIPES[p].tool} size={20} color="#C9A04A" />}
            </button>
          );
        })}
      </span>
      <button type="button" className="btn" aria-label="Next page" onClick={() => setAt(Math.min(GRIMOIRE_PAGES.length - 1, first + step))} disabled={first + step >= GRIMOIRE_PAGES.length}>
        ›
      </button>
    </div>
  );
  return (
    <div ref={ref} className="libgrimoirebook">
      <BookFrame id="grimoire" bar={bar} leaves={leaves} at={at} setAt={setAt} phone={phone} pager={pager} label="The Grimoire" />
    </div>
  );
}

function ShortcutLeaf({ id, n, focused, onPlay }: { id: RecipeId; n: number; focused: boolean; onPlay: (level: string) => void }) {
  const progress = useStore((s) => s.progress);
  const g = GRIMOIRE.find((x) => x.id === id)!;
  const r = RECIPES[id];
  const earned = !!progress.levels[g.earnedIn];
  const w8 = shortcutOf(id);
  const runHead = (
    <div className="librun">
      <span>{n}</span>
      <span>The Grimoire</span>
    </div>
  );
  if (!earned)
    return (
      <div className="grimoireentry locked" id={`grimoire-${id}`}>
        {runHead}
        <h3 className="libchap">
          <ToolIcon k={r.tool} size={40} color="#6e5640" /> ? ? ?
        </h3>
        <p className="liblore">A page not yet written. Earned in {g.earnedIn}.</p>
        <span className="libfolio">{n}</span>
      </div>
    );
  const tiles = (RUNS[id] ?? []).map((rn) => {
    const L = levelById(rn.level)!;
    const hiddenSecret = rn.level === SECRET_LEVEL && !secretShown(progress);
    const open = reached(rn.level, progress) && !hiddenSecret;
    const via = underParVia(progress, id, rn.level, L.par, listedRuns(rn.level));
    const done = via !== null;
    if (!open)
      return (
        <button key={rn.level} type="button" className="liblevel liblocked" aria-disabled="true" tabIndex={-1} aria-label={`${hiddenSecret ? '???' : `${L.id} ${L.title}`}, not yet reached`}>
          <b>{hiddenSecret ? '???' : `${L.id} ${L.title}`}</b>
          <span className="libpar">par {L.par}</span>
          <span className="libgo">Not yet reached</span>
        </button>
      );
    return (
      <button key={rn.level} type="button" className={`liblevel${done ? ' libdone' : ''}`} aria-label={`${L.id} ${L.title}, ${done ? `beaten: ${via} steps, par ${L.par}` : `par ${L.par}, play it`}`} onClick={() => onPlay(rn.level)}>
        <b>
          {L.id} {L.title}
          {rn.replay ? ' (replay)' : ''}
        </b>
        <span className="libpar">{done ? `${via} steps · par ${L.par}` : `${rn.lines} steps with it · par ${L.par}`}</span>
        <span className="libgo">{done ? 'Beaten' : 'Play it'}</span>
        {done && <Html cls="libstamp" html={underParStampSvg(46, { lines: via!, par: L.par })} />}
      </button>
    );
  });
  return (
    <div className={`grimoireentry earned${focused ? ' focused' : ''}`} id={`grimoire-${id}`}>
      {runHead}
      <h3 className="libchap">
        {G_EMBLEM[id] ? <Html html={shortcutEmblemSvg(G_EMBLEM[id]!, 56)} /> : <ToolIcon k={r.tool} size={44} color="#2a1f17" />}
        {r.name} <span className="libgtag">{RULE_NAME[id]}</span>
      </h3>
      {w8 && (
        <span className="libmotto">
          {w8.motto[0]} · <i style={{ letterSpacing: 0 }}>{w8.motto[1]}</i>
        </span>
      )}
      <p className="librule">{g.rule}</p>
      <p className="liblore">
        {w8 ? `${w8.earned} ` : `${g.law}. `}Earned in {g.earnedIn} {levelById(g.earnedIn)?.title}.
      </p>
      <h4 className="libbeats">Where it beats par</h4>
      <div className="liblevels">{tiles}</div>
      <div className="libtail">
        <Html html={tailpieceSvg('grimoire')} />
      </div>
      <span className="libfolio">{n}</span>
    </div>
  );
}

function DoorsLeaf({ n, fresh }: { n: number; fresh: ReadonlySet<string> }) {
  const progress = useStore((s) => s.progress);
  const doors = SEALED_DOORS.filter((d) => progress.levels[d.after] || progress.seen?.[`door:${d.id}`]);
  return (
    <div className="libdoors">
      <div className="librun">
        <span>The Sealed Doors</span>
        <span>{n}</span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <Html html={headpieceSvg('grimoire', 320)} />
      </div>
      <h3 className="libchap" style={{ justifyContent: 'center' }}>
        The Sealed Doors
      </h3>
      {doors.length === 0 && (
        <p className="liblore" style={{ textAlign: 'center' }}>
          None found yet.
        </p>
      )}
      {doors.map((d) => {
        const k = (SEALED_DOORS.indexOf(d) + 1) as 1 | 2;
        const opened = !!progress.levels[d.opensIn];
        const c = DOOR_OPEN_COPY[k];
        return (
          <div key={d.id} className={`grimoireentry door libdoor${opened ? ' w8open' : ''}${opened && fresh.has(d.id) ? ' w8fresh' : ''}`}>
            {opened ? <Html html={doorBadge(k, true, 40)} /> : <SealedDoorArt size={40} />}
            <div>
              <b style={{ font: '400 20px var(--fell)' }}>The Sealed Door {k === 1 ? 'I' : 'II'}</b> {opened && <span className="w8openchip">open</span>}
              <div className="librule" style={{ margin: '6px 0' }}>
                {d.law}
              </div>
              <span style={{ fontSize: 13 }}>
                {opened ? (
                  <>
                    <s style={{ opacity: 0.6 }}>{c.entrySealed}</s>
                    <br />
                    {c.entryOpen}
                  </>
                ) : (
                  <>
                    {d.says} Beyond your art for now: it opens in Opus {d.opensIn.split('.')[0]}.
                  </>
                )}
              </span>
            </div>
          </div>
        );
      })}
      <span className="libfolio">{n}</span>
    </div>
  );
}

// ---------------------------------------------------------------- the level's book on the bench
/**
 * The bench's Book tile (lead, Dec 11: what puts a line on the sheet lives on the bench): this Opus's volume, open
 * on the bench. Tapping it opens the reading view with "+ Add as a premise". A teal ribbon once the book hint is
 * taken; a gold dot while the book has never been opened.
 */
export function BookTile({ book, spot = '', tag, marked, onOpen, label }: { book: BookId; spot?: string; tag?: ReactNode; marked: boolean; onOpen: () => void; label?: string }) {
  const unopened = useStore((s) => !(s.progress.library?.books[book] ?? []).includes('@open'));
  const b = BOOKS[book];
  return (
    <button
      type="button"
      data-coach="bench:book"
      className={`benchcard booktile lib-${book}${spot}`}
      onClick={onOpen}
      aria-label={`${label ? `${label}: every book you have found, ${b.title} first` : b.title}: read it and add its statements${marked ? ', pages marked by the book hint' : ''}${unopened || tag ? ', new' : ''}`}
    >
      {tag}
      {!tag && unopened && <span className="newdot benchdot" aria-hidden="true" />}
      {marked && <Html cls="booktileribbon" html={hintRibbonSvg(22)} />}
      <Html html={coverSvg(book, 38)} />
      <span>{label ?? spineName(book)}</span>
    </button>
  );
}
