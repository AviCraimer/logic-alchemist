import { CourierButton, useCourierReveal } from './Courier';
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { RULE_LABEL } from '../core/proof';
import { RECIPES, type RecipeId, closesSeal, shownCard } from '../core/recipes';
import { MATERIAL_NAME, type MaterialKey } from '../core/world';
import { LEVELS, WORLD_TITLE, levelById, worldHeading } from '../levels';
import { INTROS } from '../levels/intros';
import { current, foundVolumes, sessionCards, useStore, workbookNew } from '../state/store';
import { WORKBOOK_TILE_LABEL } from '../levels/opus10';
import { DOORS, SPEECH } from '../levels/opus5';
import { AfterWinScreen, SpeechCard, ThreeDoors, UnderParStamp, grimoireVisible, owedScreen } from './Opus5Screens';
import { BossEmblem, LevelIntro } from './Opus6Screens';
import { BOSS_LEVEL, LEVEL_INTRO } from '../levels/opus6';
import { Intro7, ReuseRetort, TurbaCards } from './Opus7Screens';
import { crumbTitle, hasIntro7 } from '../levels/opus7';
import { Intro8, MutusToggle, SecretShelf, SecretTile, secretShown } from './Opus8Screens';
import { MUTUS_COPY, SECRET_LEVEL, WET_WAY_CHALLENGE, dryWayMarks, hasIntro8, isMutus, plateNumeral } from '../levels/opus8';
import { WAYS_COPY, doorBadge, dryWayMarkSvg, mutusIcon, secretDoor, wetWayIcon, wetWayMarkSvg } from './opus8Art';
import { assemblyEmblemSvg } from '../art/w7Turba';
import { lineCount, wetCount, whitesOn } from '../core/game';
import { WHITE_CAP, WHITE_CAP_TEXT } from '../core/formula';
import { grimoireEmblemSvg } from '../art/w5Grimoire';
import { forgerMaskIconSvg } from '../art/w5Forger';
import { valueTestIconSvg } from '../art/w5Value';
import { FormulaArt, InstrIcon, Species, Star, ToolIcon } from './Art';
import { ForgeryScreen, HintPanel, PropositionPicker, RecallDialog, TestDialog, Toast, WinOverlay } from './Panels';
import { OrderFreeTutorial, UnlockBanner, newInstruments, unlockCopy } from './World4Screens';
import { nextModelLine } from '../core/game';
import type { LevelDef } from '../levels';
import { ProofSheet, LineAnnouncer } from './ProofSheet';
import { fullyVisible, prefersReducedMotion, useFireSequence } from './fireSequence';
import { type Spot, type SpotId, activeSpots, recallShown } from '../levels/whatsNew';
import { type CoachAnchor, coachFor } from '../levels/tutorial';
import { CoachLayer, inCard } from './Coach';
import { BookTile, BookToastView, Discovery, LibraryButton, LibraryScreen, LibrarySelectButton } from './Library';
import { volumeBook } from '../levels/library';
import { railTabIconSvg } from '../art/libOrnaments';

/**
 * The recipe box's Recipe box / Grimoire toggle (lead, Dec 11; LIBRARY-DESIGN §7): two tabs, the Grimoire tab only
 * once a shortcut is earned. Phones: at the bottom, above the card row. Wide: at the top of the rail (the designer:
 * stacked, the Grimoire would sit below the fold). One flag per layout, so either can change without touching the rail.
 */
export const RAIL_GRIMOIRE_TABS = { narrow: true, wide: true };
/** the tab last chosen in each level (LIBRARY-DESIGN §7: remembered per level, for this visit) */
const RAIL_TAB_MEMORY = new Map<string, 'box' | 'grimoire'>();

/** the discovery moment owed (a book just joined the shelf), when nothing else is on screen */
function useAnnounce(blocked: boolean): ReactNode {
  const book = useStore((s) => s.progress.library?.announce?.[0] ?? null);
  const open = useStore((s) => s.libraryView !== null);
  return book && !blocked && !open ? <Discovery book={book} /> : null;
}

/** the rail's order: the recipe box's cards newest first, then the Grimoire's shortcuts newest first */
export function railOrder(ids: readonly RecipeId[]): RecipeId[] {
  const box = ids.filter((id) => !RECIPES[id].grimoire);
  const grim = ids.filter((id) => RECIPES[id].grimoire);
  return [...box.reverse(), ...grim.reverse()];
}

/** the game's logo: a gold wedge (∧) in a ring, the same as the favicon */
function Logo({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="logo">
      <circle cx="20" cy="20" r="18" fill="#17131F" stroke="#F2C46D" strokeWidth="3" />
      <path d="M10 28L20 10L30 28" fill="none" stroke="#F2C46D" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
import { RecipeCard } from './RecipeCard';
import { SealTileArt } from './SealTileArt';
import { alkahestTileSvg } from '../art/w8Alkahest';
import { ALKAHEST_TILE, hasIntro9 } from '../levels/opus9';
import { Cutscene9, LeavesReveal, PourPicker } from './Opus9Screens';
import { LEAVES_LEVEL, leavesRestored } from '../levels/opus10';
import { LIDS_SEEN, LidUnlockCard, isBindUnlock } from './Opus10Screens';
import { CloseWorkbook, DraftTray, LeaveWorkbook, inscribedLabel } from './WorkbookScreens';
import { WORKBOOK_COPY, newToolsBadgeSvg, workbookTileSvg } from '../art/qTinker';
import { countedOf } from '../levels/tome';
import { MasterStamp, TomeDialog, TomeTile } from './TomeScreens';

function useWidth() {
  const [w, setW] = useState(() => window.innerWidth);
  useEffect(() => {
    const on = () => setW(window.innerWidth);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return w;
}

/**
 * Wide screens: when the card slot gets shorter (a card put down after it fires, or closed), its height eases
 * down instead of snapping, so the bench below glides up rather than jumping. Cancel-safe: a change during
 * the ease starts from the height reached; growing never animates. Reduced motion: no ease (it snaps).
 */
export const SLOT_EASE_MS = 300;
function useEasedShrink(ref: React.RefObject<HTMLElement | null>, key: string, enabled: boolean) {
  const last = useRef(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    const from = last.current;
    const clear = () => {
      el.style.transition = '';
      el.style.height = '';
      el.style.overflow = '';
      el.style.flexShrink = '';
    };
    clear();
    const to = el.getBoundingClientRect().height;
    last.current = to;
    if (prefersReducedMotion() || from - to < 2) return;
    el.style.height = `${from}px`;
    el.style.overflow = 'hidden';
    // the side column is a flex column: a slot with a set height must not be squeezed by it
    el.style.flexShrink = '0';
    void el.offsetHeight;
    el.style.transition = `height ${SLOT_EASE_MS}ms cubic-bezier(.2, .8, .2, 1)`;
    el.style.height = `${to}px`;
    const t = window.setTimeout(clear, SLOT_EASE_MS + 40);
    return () => {
      window.clearTimeout(t);
      // interrupted mid-ease: the next run eases on from the height reached
      if (el.style.height) last.current = el.getBoundingClientRect().height;
      clear();
    };
  }, [key, enabled]);
  // between changes, follow the slot's own size (a card growing as it is filled)
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      if (!el.style.height) last.current = el.getBoundingClientRect().height;
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [enabled]);
}

export function Play() {
  const session = useStore((s) => s.session)!;
  const s = useStore();
  const L = levelById(session.levelId)!;
  const st = current(session);
  const width = useWidth();
  const narrow = width < 1100;
  const [benchMat, setBenchMat] = useState<MaterialKey | undefined>(undefined);
  const [fromX, setFromX] = useState(0);
  const [sheetH, setSheetH] = useState(0);
  const [barH, setBarH] = useState(0);
  const sheetRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const sealTileRef = useRef<HTMLButtonElement>(null);
  const seqv = useFireSequence();
  const mismatches = session.card ? (session.mismatchesByCard[session.card] ?? 0) : 0;
  // the Hermetic Seal bench move is unlocked together with the first seal-closing card (Alembic, 3.2)
  const sealMove = L.cards.some(closesSeal);
  // Opus 9: the Alkahest (beside the Hermetic Seal) opens a seal around a White Stone, for Distillation (∀I)
  const alkahestMove = L.cards.includes('distillation');
  // five white stones at most on a sheet (one per bottle shape): then the tile greys out, and a tap says why
  const whitesCapped = whitesOn(st.lines) >= WHITE_CAP;
  const nm = session.hintTier >= 2 ? nextModelLine(st, L.solution) : null;
  const nextModel = nm?.kind === 'next' ? nm.line : undefined;
  // a model assumption that starts a Twin Retort is made by the Twin Retorts card, not the Hermetic Seal
  const twinStart =
    nm?.kind === 'next' && L.solution.some((l) => l.source.kind === 'rule' && l.source.rule === 'orE' && l.source.subproofs.some(([a]) => a === nm.index));
  // a model assumption that starts a mirror seal is made by the Sublimation card
  const mirrorStart =
    nm?.kind === 'next' && L.solution.some((l) => l.source.kind === 'rule' && l.source.rule === 'iffI' && l.source.subproofs.some(([a]) => a === nm.index));
  // tier-2 hint: an assumption points at the bench's Hermetic Seal tile, a rule at its card
  const pointerSeal = nextModel?.source.kind === 'assume' && !twinStart && !mirrorStart;
  const pointerCard: RecipeId | null =
    session.hintTier >= 2
      ? (() => {
          const next = nextModel;
          if (twinStart) return 'twinRetorts';
          if (mirrorStart) return 'bondForge';
          if (next?.source.kind === 'rule') {
            const rule = next.source.rule;
            return L.cards.find((c) => RECIPES[c].rule === rule) ?? null;
          }
          return null;
        })()
      : null;
  const [lawOpen, setLawOpen] = useState(false);
  // Opus 7: the masks' speech cards (Take the oath / Copy the words); the tier-2 hint points at an oath to take
  const turba = L.world === 7 && L.speech.length > 0;
  const pointOath = nextModel?.source.kind === 'oath' ? nextModel.source.mask : null;
  const dry = lineCount(st);
  const wet = wetCount(st);
  // the recipe box: the level's cards, then the Grimoire shortcuts earned before this attempt; each group shown
  // newest first (lead, 13 Dec: the most recently unlocked card on the left of the phone's rail, at the top of the wide one)
  const cards = railOrder(sessionCards(L, session));
  const speech = SPEECH[L.id];
  // phones: the speech card above the sheet can be hidden; the topbar chip brings it back
  const [speechHidden, setSpeechHidden] = useState(false);
  // the Recipe box / Grimoire tabs (RAIL_GRIMOIRE_TABS): a Grimoire card picked up shows its tab
  const tabbed = (narrow ? RAIL_GRIMOIRE_TABS.narrow : RAIL_GRIMOIRE_TABS.wide) && session.grimoire.length > 0;
  const [railTab, setRailTabRaw] = useState<'box' | 'grimoire'>(() => RAIL_TAB_MEMORY.get(L.id) ?? 'box');
  const setRailTab = (t: 'box' | 'grimoire') => {
    RAIL_TAB_MEMORY.set(L.id, t);
    setRailTabRaw(t);
  };
  useEffect(() => setRailTabRaw(RAIL_TAB_MEMORY.get(L.id) ?? 'box'), [L.id]);
  // a Grimoire card in hand, or one the hint points at, shows its tab
  const heldGrim = !!session.card && session.grimoire.includes(shownCard(session.card));
  const pointedGrim = !!pointerCard && session.grimoire.includes(pointerCard);
  const tabNow: 'box' | 'grimoire' = !tabbed ? 'box' : heldGrim || pointedGrim ? 'grimoire' : railTab;
  // the level's volume (9.1 has none: the Opus 9 volume first appears in 9.2)
  // Opus 10.1 (the workbook): every found volume; the Books tile opens the newest, with the book switcher
  const libraryProgress = useStore((st) => st.progress.library);
  const found = L.allVolumes ? foundVolumes({ library: libraryProgress }) : [];
  const vol = L.volume ?? (L.allVolumes ? (found[found.length - 1] ?? null) : null);
  const book = vol ? volumeBook(vol) : null;
  const library = useStore((st) => st.libraryView !== null);

  // spotlight: what this level newly introduces pulses gold until it is used or opened (src/levels/whatsNew.ts)
  const [still] = useState(prefersReducedMotion);
  const spots = activeSpots(L, s.progress, session.won);
  const spotOf = (...ids: SpotId[]): Spot | undefined => spots.find((x) => ids.includes(x.id));
  // the Archivist's note (src/levels/tutorial.ts): one voice at a time, so while it shows, every
  // spotlight but its anchor's goes still and loses its NEW pill (design §5.3)
  const announce = useAnnounce(session.won || session.panel !== null || session.introCard === 'pending' || session.doors === 'pending' || session.forgery === 'pending' || session.forgery === 'spotted');
  // a book's discovery card comes first: the coach waits until it is put away
  const coach = announce ? null : coachFor(L, session, s.progress, seqv.phase === 'idle');
  const coachAnchor: CoachAnchor | 'intro' | null = coach ? (coach.kind === 'intro' ? 'intro' : coach.anchor) : null;
  const quiet = (at: CoachAnchor) => coachAnchor !== null && coachAnchor !== at;
  const spotCls = (sp: Spot | undefined, at: CoachAnchor) =>
    sp ? ` spot${sp.primary && !quiet(at) ? ' spot-first' : ''}${still || quiet(at) ? ' still' : ''}` : '';
  const newTag = (sp: Spot | undefined, at: CoachAnchor) =>
    sp && !quiet(at) ? (
      <span className="spottag" aria-hidden="true">
        NEW
      </span>
    ) : null;
  const testSpot = spotOf('test', 'value');
  const recallSpot = spotOf('recall', 'multiRecall');
  const stoneSpot = testSpot ?? recallSpot;
  const bookSpot = spotOf('book');
  const sealSpot = spotOf('seal');
  const alkahestSpot = spotOf('alkahest');
  const lawSpot = spotOf('laws');
  const testNew = newInstruments(L, s.progress.instrumentsUsed).length > 0;
  // on opening the level, bring every spotlit element into view (the first thing to do last, so it wins);
  // no focus moves
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      const root = bodyRef.current?.closest('.play');
      if (!root) return;
      const els = [...root.querySelectorAll<HTMLElement>('.spot:not(.spot-first)'), ...root.querySelectorAll<HTMLElement>('.spot.spot-first')];
      for (const el of els) el.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [session.levelId, session.attempt]);

  // keyboard shortcuts: Ctrl/Cmd+Z undo, Shift+Ctrl/Cmd+Z redo, Escape cancels a picked ingredient
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) s.redo();
        else s.undo();
      } else if (e.key === 'Escape' && !session.panel) s.cancelPick();
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [s, session.panel]);

  // narrow screens: the open card is a bottom sheet; pad the proof by its height so it never hides a line
  useLayoutEffect(() => {
    const measure = () => {
      setSheetH(narrow && sheetRef.current ? sheetRef.current.getBoundingClientRect().height : 0);
      setBarH(narrow && barRef.current ? barRef.current.getBoundingClientRect().height : 0);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (sheetRef.current) ro.observe(sheetRef.current);
    if (barRef.current) ro.observe(barRef.current);
    return () => ro.disconnect();
  }, [narrow, session.card, !!seqv.closingCard]);
  const sequenceOn = seqv.phase !== 'idle';
  const prevLines = useRef(st.lines.length);
  useEffect(() => {
    // bring the newest line into view only when a line is added (Test, Recall, a book page…). Opening a
    // card, or an open card growing (e.g. Dissolution showing both arrangements after a line is tapped),
    // never scrolls: the player is looking at the sheet to choose a line. The proof is padded by the
    // card's height, so every line can still be scrolled clear of it. After a card fires, the put-down
    // sequence brings the new row into view instead.
    const added = st.lines.length !== prevLines.current;
    prevLines.current = st.lines.length;
    if (!added) return;
    if (sequenceOn) return;
    const at = st.lastAdded ?? st.lines.length - 1;
    const el = bodyRef.current?.querySelector(`.sheet .row[data-line="${at}"]:not(.goalrow)`) ?? bodyRef.current?.querySelector('.goalrow');
    el?.scrollIntoView({ block: 'nearest' });
  }, [sheetH, st.lines.length]);

  // phones: when the work moves to the other seal of a pair (an auto-switch, or a mirror seal reaching its mark),
  // bring the "next line goes here" marker into view, gently and only if it is out of view, once the move has
  // settled. Never on opening a card or tapping a line: a switch made by a tap waits until the card has fired.
  const followed = useRef<number | null>(null);
  const switchedAt = session.switched?.at ?? null;
  useEffect(() => {
    if (!narrow || switchedAt === null || followed.current === switchedAt || session.card || sequenceOn) return;
    const raf = requestAnimationFrame(() => {
      followed.current = switchedAt;
      const el = bodyRef.current?.querySelector('.w4insert');
      if (el && !fullyVisible(el)) el.scrollIntoView?.({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    });
    return () => cancelAnimationFrame(raf);
  }, [narrow, switchedAt, !!session.card, sequenceOn, st.lines.length]);

  // a seal-closing card used with no seal open: bring the shaking Hermetic Seal tile into view
  useEffect(() => {
    const el = sealTileRef.current;
    if (!session.sealNudge || !el) return;
    // restart the shake even if the tile is still marked from an earlier nudge
    el.classList.remove('nudged');
    void el.offsetWidth;
    el.classList.add('nudged');
    el.scrollIntoView?.({ block: 'nearest' });
  }, [session.sealNudge]);

  const sheetW = width >= 1100 ? width - 240 - 380 - 60 : width - 20;
  const left = L.supply - st.supplyUsed;
  // the open card, or the card that just fired while it is being put down
  const putDown = session.card ? null : seqv.closingCard;
  const cardId = session.card ?? putDown?.card ?? null;
  const slotRef = useRef<HTMLDivElement>(null);
  useEasedShrink(slotRef, `${cardId ?? ''}|${putDown ? 'down' : ''}`, !narrow);
  const card = cardId ? (
    <RecipeCard
      id={cardId}
      compact={narrow}
      coach={narrow && coach && coach.kind !== 'intro' && inCard(coach.anchor) && !putDown ? coach : null}
      onClose={putDown ? undefined : () => s.selectCard(null)}
      done={putDown ?? undefined}
      closing={!!putDown && seqv.phase === 'closing'}
    />
  ) : null;

  return (
    <div className={`play ${session.won ? 'won' : ''}`} style={{ ['--sheet-h' as string]: `${sheetH}px`, ['--bar-h' as string]: `${barH}px` }}>
      <header className="topbar">
        <button type="button" className="brand levelsback" onClick={L.workbook && current(session).lines.length > 0 ? () => s.setPanel('leave') : s.toLevelSelect} aria-label="Back to the level list">
          <span className="lvarrow" aria-hidden="true">
            ◀
          </span>
          <Logo size={30} />
          <span>Levels</span>
        </button>
        <Crumb L={L} />
        <span className="spacer" />
        <span className="linecount" title={wet ? 'Par counts dry steps only: wet ink is blotted at the end.' : undefined}>
          {dry} {dry === 1 ? 'step' : 'steps'}
          {wet > 0 && <span className="w7wetcount"> · +{wet} wet</span>}
          {L.workbook ? ' · no goal' : ` · par ${L.par}`}
        </span>
        {/* the top bar never changes the proof (lead, Dec 11): ◀ Levels · Undo, Redo, Restart | Hint, Library. Test, Recall, the book and the speakers are on the bench. */}
        <span className="libgroup">
        <button type="button" className="btn iconic moveicon" data-coach="top:undo" onClick={s.undo} disabled={session.index === 0} aria-keyshortcuts="Control+Z" aria-label="Undo" title="Undo (Ctrl+Z)">
          <span className="ico" aria-hidden="true">↶</span>
          <span className="lbl">Undo</span>
        </button>
        <button type="button" className="btn iconic redo moveicon" onClick={s.redo} disabled={session.index >= session.history.length - 1} aria-keyshortcuts="Control+Shift+Z" aria-label="Redo" title="Redo (Ctrl+Shift+Z)">
          <span className="ico" aria-hidden="true">↷</span>
          <span className="lbl">Redo</span>
        </button>
        <button type="button" className="btn iconic moveicon" onClick={s.restart} aria-label="Restart" title="Restart">
          <span className="ico" aria-hidden="true">⟲</span>
          <span className="lbl">Restart</span>
        </button>
        </span>
        <span className="libsep" aria-hidden="true" />
        <span className="libgroup">
          <button
            type="button"
            data-coach="top:hint"
            className={`btn iconic ${mismatches >= 3 && session.hintTier === 0 ? 'pulse' : ''}`}
            // the panel opens first, so its note on stars is read before a hint is taken
            onClick={() => s.setPanel('hint')}
            aria-label={`Hint${session.hintTier > 0 ? `, ${session.hintTier} of 3 used` : ''}`}
          >
            <span className="ico" aria-hidden="true">?</span>
            <span className="lbl">Hint{session.hintTier > 0 ? ` (${session.hintTier}/3)` : ''}</span>
          </button>
          {/* the Library always opens the shelf: the level's own book is on the bench (the top bar never changes the proof) */}
          <LibraryButton phone={width <= 640} onOpen={() => s.openLibrary({ book: null })} />
        </span>
      </header>

      <div className="body" ref={bodyRef}>
        <nav className={`rail recipes ${narrow ? 'recipebar' : ''}${tabbed && narrow ? ' libtabbed' : ''}`} aria-label="Recipe box" ref={barRef}>
          {tabbed ? (
            <div className="librailtabs" role="tablist" aria-label="Recipe cards">
              <button type="button" role="tab" aria-selected={tabNow === 'box'} className="librailtab" onClick={() => setRailTab('box')}>
                <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: railTabIconSvg('box', 16, tabNow === 'box' ? '#F3EEF8' : '#B3A9C4') }} />
                Recipe box <span className="libn">{L.cards.filter((c) => shownCard(c) === c).length}</span>
              </button>
              <button type="button" role="tab" aria-selected={tabNow === 'grimoire'} className="librailtab libgrimtab w5grimtab" onClick={() => setRailTab('grimoire')}>
                <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: railTabIconSvg('grimoire', 16, '#C9A04A') }} />
                Grimoire <span className="libn">{session.grimoire.length}</span>
              </button>
            </div>
          ) : (
            <span className="railhead">Recipe box</span>
          )}
          <div className={tabbed && narrow ? `librailcards${tabNow === 'grimoire' ? ' libgrimcards' : ''}` : 'librailplain'}>
          {L.cards.length === 0 && tabNow === 'box' && <span className="muted small pad">No recipe cards in this level yet.</span>}
          {cards.filter((id) => !tabbed || (tabNow === 'grimoire') === !!RECIPES[id].grimoire).map((id, k, shown) => {
            const r = RECIPES[id];
            const head =
              r.grimoire && !tabbed && !(k > 0 && RECIPES[shown[k - 1]!].grimoire) ? (
                <span className="railhead w5grimhead" key="grimhead">
                  <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: grimoireEmblemSvg(18) }} />
                  Grimoire
                </span>
              ) : null;
            const on = !!session.card && shownCard(session.card) === id;
            const sp = spotOf(`card:${id}`);
            const unused = !s.progress.cardsUsed.includes(id);
            return [
              head,
              <button
                key={id}
                type="button"
                data-coach={`rail:${id}`}
                className={`railbtn card-${id} ${r.grimoire ? 'w5grim grimoirecard' : ''} ${on ? 'on' : ''} ${pointerCard === id ? 'pointed' : ''}${spotCls(sp, `rail:${id}`)}`}
                aria-pressed={on}
                aria-label={`${r.name}, ${RULE_LABEL[r.rule]}${r.grimoire ? ', Grimoire shortcut' : ''}${unused ? ', new' : ''}`}
                onClick={(e) => {
                  const b = e.currentTarget.getBoundingClientRect();
                  setFromX(b.left + b.width / 2 - window.innerWidth / 2);
                  s.selectCard(on ? null : id);
                }}
                disabled={session.won}
              >
                <ToolIcon k={r.tool} size={26} color={on ? '#F2C46D' : '#F3EEF8'} />
                <span className="grow">{r.name}</span>
                <span className="mono">{RULE_LABEL[r.rule]}</span>
                {sp ? newTag(sp, `rail:${id}`) : unused && <span className="newdot" aria-hidden="true" />}
              </button>,
            ];
          })}
          {L.orderFree && tabNow === 'box' && (
            <button
              type="button"
              data-coach="rail:laws"
              className={`railbtn lawbtn${spotCls(lawSpot, 'rail:laws')}`}
              onClick={() => {
                s.markSpot('laws');
                setLawOpen(true);
              }}
              aria-label={`Laws of the glass: order-free conjunctions${lawSpot ? ', new' : ''}`}
            >
              <span className="grow small muted">Laws of the glass · order-free conjunctions</span>
              {newTag(lawSpot, 'rail:laws')}
            </button>
          )}
          {L.world === 7 && tabNow === 'box' && (
            <button type="button" className="railbtn lawbtn rolllink" onClick={() => s.openLibrary({ book: 'notebook', section: 'roll' })} aria-label="Open the Roll of the Assembly">
              <span className="grow small muted">Roll of the Assembly · who was unmasked</span>
            </button>
          )}
          {L.world >= 5 && grimoireVisible(s.progress) && (!tabbed || tabNow === 'grimoire') && (
            <button type="button" className="railbtn lawbtn grimoirelink" onClick={() => s.openLibrary({ book: 'grimoire' })} aria-label="Open the Grimoire">
              <span className="grow small muted">Grimoire · shortcuts and Sealed Doors</span>
            </button>
          )}
          </div>
        </nav>

        <main className="main">
          {INTROS[L.id] && st.lines.length <= st.locked && <p className="intro">{INTROS[L.id]}</p>}
          {isMutus(L) && L.book.length === 0 && L.givens.length === 0 && st.lines.length === 0 && (
            <p className="w8blankplate">
              <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: mutusIcon(18) }} />
              {MUTUS_COPY.blank(plateNumeral(L.id))}
            </p>
          )}
          {isMutus(L) && (st.lines.some((l) => l.source.kind === 'book') || dryWayMarks(st.lines).onWay.size > 0 || !!WET_WAY_CHALLENGE[L.id]) && (
            <div className="w8mutusbar">
              {dryWayMarks(st.lines).onWay.size > 0 && (
                <span className="w8stonelegend">
                  <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: dryWayMarkSvg(14, 'step') }} />
                  {WAYS_COPY.legendStep}
                  <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: dryWayMarkSvg(14, 'dust') }} />
                  {WAYS_COPY.legendDust}
                </span>
              )}
              {/* 8.2, 8.8: the wet-way challenge, in view while you work */}
              {WET_WAY_CHALLENGE[L.id] && (
                <span className="wywetchip w8chippure">
                  <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: wetWayIcon(13) }} />
                  {WET_WAY_CHALLENGE[L.id]!.text}
                </span>
              )}
              {st.lines.some((l) => l.source.kind === 'book') && <MutusToggle />}
            </div>
          )}
          {turba && narrow && <TurbaCards L={L} compact point={pointOath} />}
          {speech && narrow && !speechHidden && <SpeechCard speech={speech} compact onHide={() => setSpeechHidden(true)} onSeal={session.won ? undefined : () => s.setPanel('seal')} />}
          <ProofSheet coachOn={!!coach} rowMaxW={sheetW} arriving={seqv.arriving} still={seqv.reduced} goal={seqv.goalPending ? 'pending' : seqv.celebrating ? 'celebrate' : seqv.phase === 'distil' ? 'distil' : null} quant={seqv.quantRow} />
          <LineAnnouncer />
        </main>

        <aside className="side" aria-label="Bench and recipe card">
          {!narrow && <BookToastView phone={false} />}
          {speech && !narrow && <SpeechCard speech={speech} onSeal={session.won ? undefined : () => s.setPanel('seal')} />}
          {turba && !narrow && <TurbaCards L={L} point={pointOath} />}
          {!narrow && (
            <div className="cardslot" ref={slotRef}>
              {card ?? (speech || turba ? null : (
                <div className="cardplaceholder">
                  {L.cards.length === 0 ? (
                    <p>
                      <b>Recipe cards will appear here.</b> For now, test the stone on your bench.
                    </p>
                  ) : (
                    <p>
                      <b>Pick a recipe card</b> from the recipe box. Its first blank is picked for you: tap the step you think fits it. Nothing is highlighted in
                      advance: a wrong step just won’t seat.
                    </p>
                  )}
                </div>
              ))}
              {/* kept (hidden) while the fired card is put down, so the slot shrinks once, when the card has gone */}
              {(session.card || putDown) && (
                <p className="muted small pad" style={putDown ? { visibility: 'hidden' } : undefined} aria-hidden={putDown ? true : undefined}>
                  Press Escape to put down a picked ingredient. Ctrl+Z undoes the last step.
                </p>
              )}
            </div>
          )}
          <section className="bench" data-coach="bench">
            <div className="benchhead">
              <h2>On the bench</h2>
              {L.tests.length > 0 && (
                <span className={`benchtests${testSpot ? ' spotchip' : ''}`} aria-label={`${left} ${left === 1 ? 'test' : 'tests'} left`}>
                  {L.valueTests ? (
                    <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: valueTestIconSvg(16, '#F2C46D') }} />
                  ) : (
                    <InstrIcon k={L.tests[0]!} size={16} color="#F2C46D" />
                  )}
                  tests left: <b>{left}</b>
                </span>
              )}
            </div>
            {/* the bench, left to right, each only when present: Book · Tome · Hermetic Seal · Alkahest · Forger / the Assembly · the stones */}
            <div className="benchgrid">
              {book && (
                <BookTile
                  book={book}
                  spot={spotCls(bookSpot, 'bench:book')}
                  tag={newTag(bookSpot, 'bench:book')}
                  marked={session.bookHint}
                  label={L.allVolumes ? WORKBOOK_TILE_LABEL : undefined}
                  onOpen={() => s.setPanel('book')}
                />
              )}
              {session.tomeOpen && <TomeTile />}
              {sealMove && (
                <button
                  ref={sealTileRef}
                  type="button"
                  data-coach="bench:seal"
                  className={`benchcard sealtile ${session.sealNudge && !session.alkNudge ? 'nudged' : ''} ${pointerSeal ? 'pointed' : ''}${spotCls(sealSpot, 'bench:seal')}`}
                  onClick={() => s.setPanel('seal')}
                  disabled={session.won}
                  aria-label={`Hermetic Seal: create a new seal${sealSpot ? ', new' : ''}`}
                >
                  {newTag(sealSpot, 'bench:seal')}
                  <SealTileArt size={52} disabled={session.won} />
                  <span>Hermetic Seal</span>
                </button>
              )}
              {alkahestMove && (
                <button
                  type="button"
                  data-coach="bench:alkahest"
                  className={`benchcard wyaktile${whitesCapped ? ' capped' : ''}${session.sealNudge && session.alkNudge ? ' nudged' : ''}${spotCls(alkahestSpot, 'bench:alkahest')}`}
                  onClick={() => s.openAlkahestSeal()}
                  disabled={session.won}
                  aria-disabled={whitesCapped || undefined}
                  title={whitesCapped ? WHITE_CAP_TEXT : undefined}
                  aria-label={whitesCapped ? `${ALKAHEST_TILE.name}: ${WHITE_CAP_TEXT}` : `${ALKAHEST_TILE.name}: ${ALKAHEST_TILE.aria}${alkahestSpot ? ', new' : ''}`}
                >
                  {newTag(alkahestSpot, 'bench:alkahest')}
                  <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: alkahestTileSvg(52, { disabled: session.won }) }} />
                  <span>{ALKAHEST_TILE.name}</span>
                </button>
              )}
              {(speech || turba) && (
                <button
                  type="button"
                  data-coach="bench:speaker"
                  className="benchcard speakertile"
                  onClick={() => {
                    // the speech card is the entry's own (Seal his words; Take the oath; Copy the words): bring it into view
                    if (speech && speechHidden) setSpeechHidden(false);
                    window.requestAnimationFrame(() => {
                      const el = document.querySelector<HTMLElement>('[data-coach="speech"]');
                      el?.scrollIntoView?.({ block: 'nearest' });
                      el?.classList.remove('benchcalled');
                      void el?.offsetWidth;
                      el?.classList.add('benchcalled');
                    });
                  }}
                  aria-label={speech ? `${speech.speaker}: his words` : 'The Assembly: the masks’ words and testimonies'}
                >
                  <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: speech ? forgerMaskIconSvg(48, '#c9a04a') : assemblyEmblemSvg(48) }} />
                  <span>{speech ? speech.speaker : 'The Assembly'}</span>
                </button>
              )}
              {L.materials.map((m, i) => {
                // the first stone carries the spotlight of what a stone newly offers (an instrument, Recall, tinted glass)
                const sp = i === 0 ? stoneSpot : undefined;
                return (
                  <button
                    key={m}
                    type="button"
                    data-coach={`bench:${m}`}
                    className={`benchcard stonetile${spotCls(sp, 'bench:stone')}`}
                    onClick={() => {
                      setBenchMat(m as MaterialKey);
                      // one dialog: the stone's tests and its known facts (a result not yet written shows first)
                      s.setPanel('test');
                    }}
                    aria-label={`${MATERIAL_NAME[m as MaterialKey]}: test it${recallShown(L) ? ' or recall what you know' : ''}${sp ? ', new' : ''}`}
                  >
                    {i === 0 && <span className="coachbox" data-coach="bench:stone" aria-hidden="true" />}
                    {sp ? newTag(sp, 'bench:stone') : i === 0 && testNew && <span className="newdot benchdot" aria-hidden="true" />}
                    <Species k={m} size={52} />
                    <span>{MATERIAL_NAME[m as MaterialKey]}</span>
                  </button>
                );
              })}
            </div>
          </section>
          {L.workbook && <DraftTray />}
        </aside>
      </div>

      {narrow && card && (
        <div
          className={`cardsheet ${putDown ? 'done' : ''} ${putDown && seqv.phase === 'closing' ? 'closing' : ''}`}
          ref={sheetRef}
          // the put-down card keeps the sheet's height, so it does not jump when its hints go
          style={{ ['--from-x' as string]: `${fromX}px`, minHeight: putDown && sheetH ? sheetH : undefined }}
          key={cardId!}
        >
          {card}
        </div>
      )}
      {/* a winning card is put down first and the goal box celebrates, then the win bar rises */}
      {session.won && seqv.phase === 'idle' && <WinDock L={L} />}
      {lawOpen && <OrderFreeTutorial mode="review" onDone={() => setLawOpen(false)} />}
      {session.doors === 'pending' && DOORS[L.id] && <ThreeDoors L={L} />}
      {session.introCard === 'pending' && LEVEL_INTRO[L.id] && <LevelIntro L={L} />}
      {session.introCard === 'pending' && hasIntro7(L.id) && <Intro7 L={L} />}
      {session.introCard === 'pending' && hasIntro8(L.id) && <Intro8 L={L} />}
      {session.introCard === 'pending' && hasIntro9(L.id) && <Cutscene9 />}
      {session.reuseOffer && <ReuseRetort />}
      <Toast />
      <CoachLayer view={coach} narrow={narrow} />
      {session.forgery === 'pending' || session.forgery === 'spotted' ? <ForgeryScreen /> : null}
      {session.panel === 'test' && <TestDialog initial={benchMat} />}
      {session.panel === 'recall' && <RecallDialog initial={benchMat} />}
      {narrow && <BookToastView phone />}
      {library && <LibraryScreen />}
      {announce}
      {(session.panel === 'seal' || session.panel === 'choose') && session.picker && <PropositionPicker key={session.picker.anchor} />}
      {session.panel === 'hint' && <HintPanel />}
      {session.panel === 'pour' && <PourPicker />}
      {session.panel === 'workbook' && <CloseWorkbook />}
      {session.panel === 'leave' && <LeaveWorkbook />}
      {session.panel === 'tome' && <TomeDialog onClose={() => s.setPanel(null)} />}
    </div>
  );
}

/**
 * The win dock: the win bar, with the "New test unlocked" banner above it after a level that unlocks one.
 * After the first win of 4.6, the order-free tutorial comes first (in place of the dock).
 */
function WinDock({ L }: { L: LevelDef }) {
  const seen = useStore((s) => s.progress.seen?.orderFree ?? false);
  const lidsSeen = useStore((s) => !!s.progress.seen?.[LIDS_SEEN]);
  const markSeen = useStore((s) => s.markSeen);
  const markSeenKey = useStore((s) => s.markSeenKey);
  // Opus 5's one-off screens after a first win: the discussion card, a Grimoire shortcut earned, a Sealed Door
  const owed = useStore((s) => owedScreen(L, s.progress));
  const [bannerDone, setBannerDone] = useState(false);
  if (L.unlockAfter.includes('orderfree') && !seen) return <OrderFreeTutorial mode="reward" onDone={() => markSeen('orderFree')} />;
  // Opus 10: after 10.2's exchange law, jars of one tincture share a lid (LIDS-DESIGN)
  if (L.unlockAfter.some(isBindUnlock) && !lidsSeen) return <LidUnlockCard onDone={() => markSeenKey(LIDS_SEEN)} />;
  if (owed) return <AfterWinScreen key={owed} k={owed} onDone={() => markSeenKey(owed)} />;
  const copy = bannerDone ? null : unlockCopy(L);
  return (
    <div className="w4dock">
      {copy && <UnlockBanner copy={copy} onDone={() => setBannerDone(true)} />}
      <WinOverlay />
    </div>
  );
}

/** Recall: a quill over an open ledger (period style, 48 grid) */
export function RecallIcon({ size = 26, color = '#F3EEF8' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" style={{ display: 'block', flex: 'none' }}>
      <path d="M5 31Q14 27 24 31Q34 27 43 31V43Q34 39 24 43Q14 39 5 43Z M24 31V43" fill="none" stroke={color} strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M9 35.5Q14 33.5 19 35.5M29 35.5Q34 33.5 39 35.5M29 39Q34 37 39 39" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" opacity=".7" />
      <path d="M17 28C21 18 30 9 42 4C38 14 29 23 19 27Z" fill="#F2C46D" fillOpacity=".25" stroke="#F2C46D" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M17 28L42 4M14 33L17 28" fill="none" stroke="#F2C46D" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/**
 * The breadcrumb takes the room the top bar leaves. It shows "Opus 4 · Of Sulphur, Salt or Mercury / 4.3 Twin
 * Retorts" when it fits (the Opus title cut with an ellipsis, but never shorter than CRUMB_WORLD_MIN em), then
 * "Opus 4 / 4.3 Twin Retorts", then the level alone, cut with an ellipsis only when even that does not fit.
 */
const CRUMB_WORLD_MIN = 7;
export function crumbMode(avail: number, w: { n: number; world: number; sep: number; level: number; em: number }): 'full' | 'short' | 'level' {
  const core = w.n + w.sep + w.level;
  if (core + Math.min(w.world, CRUMB_WORLD_MIN * w.em) <= avail) return 'full';
  if (core <= avail) return 'short';
  return 'level';
}

function Crumb({ L }: { L: LevelDef }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [mode, setMode] = useState<'full' | 'short' | 'level'>('full');
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      // the parts keep their content width as scrollWidth even when folded to max-width 0
      const q = (sel: string) => el.querySelector<HTMLElement>(sel)?.scrollWidth ?? 0;
      const em = parseFloat(getComputedStyle(el).fontSize) || 14.5;
      if (!el.clientWidth) return;
      setMode(crumbMode(el.clientWidth, { n: q('.crumbn'), world: q('.crumbworld'), sep: q('.sep'), level: q('b'), em }));
    };
    measure();
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    void document.fonts?.ready.then(measure);
    return () => ro?.disconnect();
  }, [L.id]);
  return (
    <span className={`crumb ${mode}`} ref={ref} title={`${worldHeading(L.world)} / ${L.id} ${L.title}`} aria-label={`${worldHeading(L.world)} / ${L.id} ${L.title}`}>
      <span className="crumbn">Opus {L.world}</span>
      {WORLD_TITLE[L.world] ? <span className="crumbworld">{`\u00a0· ${WORLD_TITLE[L.world]}`}</span> : null}
      <span className="sep">{'\u00a0/\u00a0'}</span>
      <b>
        {L.id} {crumbTitle(L)}
      </b>
    </span>
  );
}

export function LevelSelect() {
  const progress = useStore((s) => s.progress);
  const open = useStore((s) => s.openLevel);
  const reset = useStore((s) => s.resetProgress);
  const markSeen = useStore((s) => s.markSeen);
  const markSeenKey = useStore((s) => s.markSeenKey);
  const replay = useStore((s) => s.replayTutorial);
  const library = useStore((s) => s.libraryView !== null);
  const announce = progress.library?.announce?.[0] ?? null;
  const worlds = [...new Set(LEVELS.map((l) => l.world))];
  // B.1 (Opus 8's secret level) is hidden until every Opus 8 level is at par or under (or it was won already)
  const secret = secretShown(progress);
  const listed = (L: LevelDef) => L.id !== SECRET_LEVEL || secret;
  // where to go next: "Start here" on a fresh profile, then "Continue" on the first level without stars
  const fresh = Object.keys(progress.levels).length === 0;
  const nextId = LEVELS.find((l) => !progress.levels[l.id] && (l.id !== SECRET_LEVEL || secretShown(progress)))?.id;
  // the order-free tutorial was interrupted (the app closed while it was open): show it now
  const owed = !!progress.levels['4.6'] && !progress.seen?.orderFree;
  // Opus 10: the lids card, if the app closed while it was up after 10.2's win
  const owedLids = !owed && LEVELS.some((l) => l.unlockAfter.some(isBindUnlock) && !!progress.levels[l.id]) && !progress.seen?.[LIDS_SEEN];
  // Opus 9's closing reward, if the app closed before it played (or 9.10 was won before the leaves were restored)
  const owedLeaves = !owed && !owedLids && leavesRestored(progress.levels) && !progress.seen?.[`leaves:${LEAVES_LEVEL}`];
  // coming back from a level: centre that level in the list, so the ones just before and after it are in view
  const fromLevel = useStore((s) => s.session?.levelId ?? null);
  // past Opus 1 and the Courier scroll's reveal not yet seen (e.g. back to the list from 1.7's win): show it here
  useCourierReveal();
  useLayoutEffect(() => {
    if (!fromLevel) return;
    document.querySelector<HTMLElement>(`.levelbtn[data-level="${fromLevel}"]`)?.scrollIntoView({ block: 'center', inline: 'nearest' });
    // only on arriving at the list
  }, []);
  return (
    <div className="select">
      <header className="selecthead">
        <Logo size={64} />
        <div>
          <h1>Logic Alchemist</h1>
          <p className="muted">Test and prove to discover the truth of the stones</p>
          {/* LIBRARY-DESIGN §1: the Library (the Grimoire and the Roll are in it now) and How to play */}
          <nav className="libselectnav" aria-label="Your books and help">
            <LibrarySelectButton />
            <CourierButton />
            <button type="button" className="btn howtoplay" onClick={() => replay('opus1')} aria-label="How to play (replay the tutorial)">
              How to play
            </button>
          </nav>
        </div>
      </header>
      {worlds.map((w) => (
        <section key={w} className="world">
          <h2>
            {worldHeading(w)}
          </h2>
          <div className="levelgrid">
            {LEVELS_BY_WORLD(w).filter(listed).map((L) => {
              const p = progress.levels[L.id];
              const isNext = L.id === nextId;
              // Opus 8: the level that opens a Sealed Door glows until it is won (once the door has been found)
              const door = L.id === '8.1' ? 1 : L.id === '8.4' ? 2 : 0;
              const doorFound = door === 1 ? !!progress.levels['5.6'] : door === 2 ? !!progress.levels['7.8'] : false;
              // B.1 found (every Opus 8 level at par) but not yet won: the bookcase with a seam of light, not a level tile
              if (L.id === SECRET_LEVEL && !p) return <SecretTile key={L.id} isNext={isNext} current={L.id === fromLevel} onOpen={() => open(L.id)} />;
              return (
                <button
                  key={L.id}
                  type="button"
                  className={`levelbtn ${p ? 'done' : ''} ${isNext ? 'next' : ''} ${L.id === fromLevel ? 'current' : ''} ${door && doorFound && !p ? 'w8doornode' : ''} ${L.id === SECRET_LEVEL ? 'w8secretnode' : ''}`}
                  data-level={L.id}
                  aria-current={L.id === fromLevel ? 'true' : undefined}
                  onClick={() => open(L.id)}
                >
                  {isNext && (
                    <span className="nexttag">
                      {fresh ? 'Start here' : 'Continue'}
                    </span>
                  )}
                  <span className="lid">{L.id}</span>
                  {L.id === BOSS_LEVEL && <BossEmblem size={40} />}
                  {L.id === SECRET_LEVEL && <span className="art w8doorbadge" role="img" aria-label="the door behind the books, open" dangerouslySetInnerHTML={{ __html: secretDoor(24, 'ajar') }} />}
                  {door > 0 && doorFound && (
                    <span className="art w8doorbadge" role="img" aria-label={p ? 'a Sealed Door, open' : 'a Sealed Door opens here'} dangerouslySetInnerHTML={{ __html: doorBadge(door as 1 | 2, !!p, 30) }} />
                  )}
                  <span className="ltitle">{L.title}</span>
                  <span className="lgoal">
                    {L.workbook ? (
                      // Opus 10.1: no goal: the workbook mark
                      <span className="q10listmark" aria-hidden="true" dangerouslySetInnerHTML={{ __html: workbookTileSvg(48) }} />
                    ) : DOORS[L.id] && !p ? (
                      // the goal is chosen behind one of three doors: not shown before the first win
                      <span className="doorsglyph" aria-label="Choose your goal: three doors">
                        <span aria-hidden="true">▯▯▯</span>
                        <span className="muted small">three doors</span>
                      </span>
                    ) : (
                      <FormulaArt f={L.goal} unit={22} maxW={200} maxH={80} labelled={false} />
                    )}
                  </span>
                  {L.workbook ? (
                    <span className="lstars q10liststat">
                      <span className="small">{inscribedLabel(countedOf(progress.tome).length)}</span>
                      {workbookNew(L, progress) && (
                        <span className="q10newtools" role="img" aria-label={WORKBOOK_COPY.newTools}>
                          <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: newToolsBadgeSvg(18) }} />
                          <span className="small">{WORKBOOK_COPY.newTools}</span>
                        </span>
                      )}
                    </span>
                  ) : (
                  <span className="lstars" aria-label={`${p?.stars ?? 0} of 3 stars`}>
                    {[1, 2, 3].map((i) => (
                      <Star key={i} on={(p?.stars ?? 0) >= i} size={16} />
                    ))}
                    <span className="muted small"> par {L.par}</span>
                    {p && p.bestLines < L.par && <UnderParStamp size={34} />}
                    {(progress.masterStamp ?? []).includes(L.id) && <MasterStamp size={26} />}
                    {(progress.wetWay ?? []).includes(L.id) && <span className="art w8wetlist" role="img" aria-label={WAYS_COPY.wetChip} dangerouslySetInnerHTML={{ __html: wetWayMarkSvg(26) }} />}
                  </span>
                  )}
                </button>
              );
            })}
          </div>
          {w === 8 && !secret && progress.levels['8.1'] && <SecretShelf />}
        </section>
      ))}
      {owed && <OrderFreeTutorial mode="reward" onDone={() => markSeen('orderFree')} />}
      {owedLids && <LidUnlockCard onDone={() => markSeenKey(LIDS_SEEN)} />}
      {owedLeaves && <LeavesReveal onDone={() => markSeenKey(`leaves:${LEAVES_LEVEL}`)} />}
      {library && <LibraryScreen />}
      {announce && !library && !owed && !owedLeaves && <Discovery book={announce} />}
      <footer className="selectfoot">
        <span className="muted small">All levels are open for play-testing. Progress is saved in this browser.</span>
        <button
          type="button"
          className="btn small"
          onClick={() => {
            if (window.confirm('Forget all stars, codex facts and deciphered signs?')) reset();
          }}
        >
          Reset progress
        </button>
      </footer>
    </div>
  );
}

const LEVELS_BY_WORLD = (w: number) => LEVELS.filter((l) => l.world === w);
