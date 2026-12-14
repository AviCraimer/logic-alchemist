/**
 * The old books: one VOLUME per Opus (3–8), read whole from the Opus's first level. A level's premises come
 * from its Opus's volume (any page), and the book hint marks the pages a level needs.
 *
 * ONE SWAP POINT: `RAW` below: the curriculum designer's volumes.json (copied from
 * /home/claude/outputs/claude/curriculum/library/volumes.json; checked by the curriculum's checker, whose
 * exporter also writes each level's `volume` and `hintPages` into curriculum.json). The old placeholder
 * (today's per-level pages grouped by Opus) is kept as placeholderVolumes() for tests.
 */
import { type Formula, equals, key } from '../core/formula';
import { PLAYABLE_WORLDS, RAW_LEVELS, parseC } from './index';
import volumesJson from './volumes.json';
import { type BookId, BOOKS } from '../art/libShelf';
import { MUTUS_PLATE_OF } from '../art/w8Stone';
import { PLATES } from '../art/w7Plates';

// ---------------------------------------------------------------- raw shape (curriculum syntax)
export interface RawPage {
  /** stable id (saves keep the ids of pages read): e.g. "3-1" */
  id: string;
  /** the page as a formula, in the curriculum's syntax (`cit.fire > cit.fine`) */
  formula: string;
  /** the page's prose (the curriculum's words); empty: the reading view reads the formula aloud */
  text?: string;
  /** placeholder only: the level the page came from */
  level?: string;
  /** the curriculum's: the page as the checker reads it, 'level' (a model proof uses it) or 'thematic', and those levels */
  reading?: string;
  role?: 'level' | 'thematic';
  usedBy?: string[];
  /** a page of a later work bound into this volume (lead, 14 Dec: Opus 10's laws are a torn-out chapter of Leges Lapidum, restored after 9.10) */
  fromOpus?: number;
}
/** a leaf of the book (LIBRARY-DESIGN §4.2 "Content"): its number, an optional chapter and prose, its statements */
export interface RawLeaf {
  n: number;
  chap?: string;
  prose?: string;
  /** statement (page) ids, in order */
  items: string[];
  /** Opus 7: a copperplate key (art/w7Plates); Opus 8: a Liber Mutus plate key (art/w8Stone) */
  plate?: string;
  /** a chapter's title leaf from a later work (no statements of its own) */
  fromOpus?: number;
}
/** a chapter of a volume (Leges Lapidum's restored leaves: "Folia Restituta"): its heading and prose open its first page */
export interface RawChapter {
  id: string;
  title: string;
  prose: string;
  fromOpus?: number;
  pages: string[];
}
export interface RawVolume {
  opus: number;
  title: string;
  /** the curriculum's voice note for the writer and the artist */
  voice?: string;
  /** statements (the curriculum calls them pages: each can be added to the sheet as one premise) */
  pages: RawPage[];
  /** the leaves the reader turns (placeholder: one per level that brought statements) */
  leaves?: RawLeaf[];
  /** chapters (Opus 10: the restored chapter of Leges Lapidum) */
  chapters?: RawChapter[];
}
export interface RawVolumes {
  volumes: RawVolume[];
  /** level id → the ids of the pages its book hint marks (empty: no page is needed) */
  hints: Record<string, string[]>;
}

// ---------------------------------------------------------------- loaded shape
export interface VolumePage {
  id: string;
  formula: Formula;
  /** words under the statement in place of the game's own reading (placeholder pages: none) */
  text: string;
  level?: string;
  role?: 'level' | 'thematic';
  usedBy?: string[];
  /** a page of a later work (the restored chapter of Leges Lapidum: 10): never a premise before that Opus */
  fromOpus?: number;
}
export interface Leaf {
  n: number;
  chap?: string;
  prose?: string;
  items: VolumePage[];
  plate?: string;
  /** the leaf belongs to a later work (its pages' fromOpus): torn out until restored */
  fromOpus?: number;
}
export interface Volume {
  opus: number;
  /** the library's book id: 'v<opus>' (the designer's ids, art/libShelf) */
  id: BookId;
  title: string;
  pages: VolumePage[];
  leaves: Leaf[];
}

/** provisional titles (Opus 3's and 8's are the game's own; the curriculum names the others) */
const PLACEHOLDER_TITLE = (opus: number): string => BOOKS[`v${opus}` as BookId]?.title ?? `Old book · Opus ${opus}`;

/** the placeholder: today's per-level book pages, grouped by Opus (deduped by formula) */
export function placeholderVolumes(): RawVolumes {
  const byOpus = new Map<number, RawPage[]>();
  const hints: Record<string, string[]> = {};
  for (const L of RAW_LEVELS) {
    if (L.world < 3) continue;
    const pages = byOpus.get(L.world) ?? [];
    byOpus.set(L.world, pages);
    const used = new Set(L.proof.filter((r) => r.rule === 'BOOK').map((r) => key(parseC(r.f))));
    const mine: string[] = [];
    for (const src of L.book) {
      const k = key(parseC(src));
      let page = pages.find((p) => key(parseC(p.formula)) === k);
      if (!page) {
        page = { id: `${L.world}-${pages.length + 1}`, formula: src, text: '', level: L.id };
        pages.push(page);
      }
      if (used.has(k)) mine.push(page.id);
    }
    hints[L.id] = mine;
  }
  return {
    volumes: [...byOpus]
      .filter(([, p]) => p.length > 0)
      .map(([opus, pages]) => {
        // one leaf per level that brought statements, in play order, with that level's plate (Opus 7 and 8)
        const levels = [...new Set(pages.map((p) => p.level!))];
        const leaves: RawLeaf[] = levels.map((lv, i) => {
          const plate = opus === 7 ? PLATES.find((x) => x.id === lv)?.key : opus === 8 ? MUTUS_PLATE_OF[lv] ?? 'title' : undefined;
          return { n: i + 1, items: pages.filter((p) => p.level === lv).map((p) => p.id), ...(plate ? { plate } : {}) };
        });
        return { opus, title: PLACEHOLDER_TITLE(opus), pages, leaves };
      }),
    hints,
  };
}

// ---------------------------------------------------------------- THE SWAP POINT
const RAW: RawVolumes = fromCurriculum(foldLaterWorks(volumesJson as unknown as RawVolumes));
/** true while the volumes are the placeholder built from curriculum.json */
export const VOLUMES_PROVISIONAL = false;

/**
 * The lead's decision (14 Dec): there is no Opus 10 volume. Opus 10's laws are a chapter torn out of Leges Lapidum
 * (v9), restored when 9.10 is won. The curriculum marks such pages `fromOpus: 10` inside the Opus 9 volume; an export
 * that still lists them as a volume of their own (an Opus with no book on the shelf) is folded here into the last
 * volume before it, each page marked fromOpus, the chapter's leaves after that volume's last leaf.
 */
export function foldLaterWorks(raw: RawVolumes): RawVolumes {
  const out: RawVolume[] = [];
  for (const v of [...raw.volumes].sort((a, b) => a.opus - b.opus)) {
    const host = out[out.length - 1];
    if (BOOKS[`v${v.opus}` as BookId] || !host) {
      out.push(v);
      continue;
    }
    const pages = v.pages.map((p) => ({ ...p, fromOpus: p.fromOpus ?? v.opus }));
    const hostLeaves = host.leaves ?? host.pages.map((p, i) => ({ n: i + 1, ...(p.text ? { prose: p.text } : {}), items: [p.id] }));
    const n0 = hostLeaves.length;
    const leaves = v.leaves ? v.leaves.map((l, i) => ({ ...l, n: n0 + i + 1 })) : pages.map((p, i) => ({ n: n0 + i + 1, ...(p.text ? { prose: p.text } : {}), items: [p.id] }));
    out[out.length - 1] = { ...host, pages: [...host.pages, ...pages], leaves: [...hostLeaves, ...leaves] };
  }
  return { ...raw, volumes: out };
}

/**
 * The curriculum's volumes have pages but no leaves: each page is a leaf of its own (its text as the leaf's prose,
 * its statement below it), so the book hint marks exactly the pages a level needs. Opus 7 leaves carry the hall's
 * copperplate of the level that uses them; Opus 8 leaves their Liber Mutus plate (the title plate when thematic).
 */
export function fromCurriculum(raw: RawVolumes): RawVolumes {
  return {
    hints: raw.hints,
    volumes: raw.volumes.map((v) => ({
      ...v,
      leaves:
        v.leaves ??
        v.pages
          .flatMap((p) => {
            // a chapter opens with its own leaf: the heading and its prose (EXPORT-FORMAT §C, "Folia Restituta")
            const ch = v.chapters?.find((c) => c.pages[0] === p.id);
            const lv = p.usedBy?.[0];
            const plate = v.opus === 7 ? (lv ? PLATES.find((x) => x.id === lv)?.key : undefined) : v.opus === 8 ? ((lv && MUTUS_PLATE_OF[lv]) ?? 'title') : undefined;
            const leaf: RawLeaf = { n: 0, ...(p.text ? { prose: p.text } : {}), items: [p.id], ...(plate ? { plate } : {}) };
            return ch ? [{ n: 0, chap: ch.title, prose: ch.prose, items: [], ...(ch.fromOpus ? { fromOpus: ch.fromOpus } : {}) }, leaf] : [leaf];
          })
          .map((l, i) => ({ ...l, n: i + 1 })),
    })),
  };
}

export function load(raw: RawVolumes): { volumes: Volume[]; hints: Record<string, string[]> } {
  const volumes: Volume[] = raw.volumes.map((v) => {
    // the page's prose is the leaf's (fromCurriculum); its statement is read by the game, as the sheet reads it
    const pages: VolumePage[] = v.pages.map((p) => ({ id: p.id, formula: parseC(p.formula), text: v.leaves ? '' : (p.text ?? ''), ...(p.level ? { level: p.level } : {}), ...(p.role ? { role: p.role } : {}), ...(p.usedBy ? { usedBy: p.usedBy } : {}), ...(p.fromOpus ? { fromOpus: p.fromOpus } : {}) }));
    const byId = (id: string) => {
      const pg = pages.find((p) => p.id === id);
      if (!pg) throw new Error(`volumes: leaf item ${id} is not a page of Opus ${v.opus}`);
      return pg;
    };
    const leaves: Leaf[] = (v.leaves ?? [{ n: 1, items: v.pages.map((p) => p.id) }]).map((l) => ({
      n: l.n,
      ...(l.chap ? { chap: l.chap } : {}),
      ...(l.prose ? { prose: l.prose } : {}),
      ...(l.plate ? { plate: l.plate } : {}),
      items: l.items.map(byId),
    })).map((l, k) => {
      const later = [...l.items.map((p) => p.fromOpus ?? 0), v.leaves?.[k]?.fromOpus ?? 0];
      return Math.max(0, ...later) > 0 ? { ...l, fromOpus: Math.max(...later) } : l;
    });
    // a later work's chapter is bound after the volume's own last leaf (its torn stubs show there until it is restored)
    leaves.sort((a, b) => (a.fromOpus ?? 0) - (b.fromOpus ?? 0));
    return { opus: v.opus, id: `v${v.opus}` as BookId, title: v.title, pages, leaves };
  });
  const ids = new Set(volumes.flatMap((v) => v.pages.map((p) => p.id)));
  if (ids.size !== volumes.reduce((n, v) => n + v.pages.length, 0)) throw new Error('volumes: duplicate page id');
  for (const [lvl, hs] of Object.entries(raw.hints)) for (const h of hs) if (!ids.has(h)) throw new Error(`volumes: hint page ${h} of ${lvl} is not in any volume`);
  return { volumes: volumes.sort((a, b) => a.opus - b.opus), hints: raw.hints };
}

const LOADED = load(RAW);
/** every volume the curriculum exports (Opus 9's included, before Opus 9 is playable) */
export const ALL_VOLUMES: readonly Volume[] = LOADED.volumes;
/** the volumes of the playable Opera: the Library's shelf, its page counts and the feats about pages */
export const VOLUMES: readonly Volume[] = ALL_VOLUMES.filter((v) => PLAYABLE_WORLDS.has(v.opus));

/** the volume of an Opus, or null (Opus 1–2 have none) */
export const volumeOf = (opus: number): Volume | null =>
  ALL_VOLUMES.find((v) => v.opus === opus) ??
  // an Opus with no volume of its own whose laws are a chapter bound into an older one (Opus 10 → Leges Lapidum)
  ALL_VOLUMES.find((v) => v.pages.some((p) => p.fromOpus === opus)) ??
  null;
/** may a level of Opus `world` add this page? (a page of a later work never is a premise before that work) */
export const pageOpenIn = (p: Pick<VolumePage, 'fromOpus'>, world: number): boolean => !p.fromOpus || p.fromOpus <= world;
/** the volume a level reads from: its Opus's */
export const volumeFor = (L: { world: number; volume?: number | null }): Volume | null => ('volume' in L ? (L.volume ? volumeOf(L.volume) : null) : volumeOf(L.world));
/** the pages a level may add as premises: its whole volume (provisional: only its Opus's volume) */
export const premisePages = (L: { world: number; volume?: number | null; book: readonly Formula[]; allVolumes?: boolean }, found?: readonly number[]): Formula[] => {
  // Opus 10.1 (the workbook): every volume found so far (the model campaign: every volume up to this Opus)
  const vs = L.allVolumes ? ALL_VOLUMES.filter((x) => (found ? found.includes(x.opus) : x.opus <= L.world)) : [volumeFor(L)].filter((x): x is Volume => !!x);
  const out = vs.flatMap((v) => v.pages.filter((p) => pageOpenIn(p, L.world)).map((p) => p.formula));
  // a level's own pages are always offered (a volume that left one out would otherwise strand the model proof)
  for (const b of L.book) if (!out.some((f) => equals(f, b))) out.push(b);
  return out;
};
/** the page ids the book hint marks for a level */
export const hintPages = (levelId: string): string[] => LOADED.hints[levelId] ?? [];
export const pageById = (id: string): VolumePage | undefined => ALL_VOLUMES.flatMap((v) => v.pages).find((p) => p.id === id);
/** the volume of a book id ('v4'), or null */
export const volumeOfBook = (b: string): Volume | null => ALL_VOLUMES.find((v) => v.id === b) ?? null;
/** the leaf (1-based index into volume.leaves) a statement is on */
export function leafIndexOf(v: Volume, f: Formula): number {
  const i = v.leaves.findIndex((l) => l.items.some((p) => equals(p.formula, f)));
  return i < 0 ? 0 : i;
}
/** the leaves (indexes) the book hint marks for a level: every leaf holding one of its hint pages */
export function hintLeaves(levelId: string, v: Volume): number[] {
  const ids = new Set(hintPages(levelId));
  return v.leaves.flatMap((l, i) => (l.items.some((p) => ids.has(p.id)) ? [i] : []));
}
