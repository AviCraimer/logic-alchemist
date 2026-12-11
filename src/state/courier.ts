/**
 * The Courier scroll: a player's progress carried to another device in a link.
 *
 * A scroll is `v<save version>.<kind>.<checksum>.<data>`: the persisted progress as JSON, compressed with raw
 * DEFLATE (kind `d`; CompressionStream) or left plain (kind `j`, where the browser cannot compress), then base64url;
 * the checksum is the CRC-32 of the JSON (8 hex digits), so a link cut short or changed reads as damaged. The link
 * puts it in the URL fragment (`#scroll=…`), which browsers never send to the server.
 *
 * Reading one: the version prefix, the data, the checksum, JSON, a shape check, then the store's own migrations (a
 * scroll made by an older game loads as an older save would), and a last clean-up of anything this game does not know.
 */
import { LEVELS, levelById } from '../levels/index';
import { RECIPES } from '../core/recipes';
import { inflateRaw } from './inflate';
import { type Progress, SAVE_VERSION, migrateProgress } from './store';

export const SCROLL_PARAM = 'scroll';

// ---------------------------------------------------------------- bytes
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
/** CRC-32 (IEEE), as 8 hex digits */
export function crc32(bytes: Uint8Array): string {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]!) & 0xff]! ^ (c >>> 8);
  return ((c ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0');
}

export function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function fromBase64Url(s: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]*$/.test(s) || s.length % 4 === 1) throw new Error('not base64url');
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function pipe(bytes: Uint8Array, stream: GenericTransformStream): Promise<Uint8Array> {
  const out = new Response(new Response(bytes as BodyInit).body!.pipeThrough(stream as unknown as TransformStream<Uint8Array, Uint8Array>));
  return new Uint8Array(await out.arrayBuffer());
}
/** raw DEFLATE, or null where the browser has no CompressionStream for it */
export async function deflate(bytes: Uint8Array): Promise<Uint8Array | null> {
  try {
    if (typeof CompressionStream === 'undefined') return null;
    return await pipe(bytes, new CompressionStream('deflate-raw' as CompressionFormat));
  } catch {
    return null;
  }
}
/** raw INFLATE: the browser's DecompressionStream, else the bundled decoder */
export async function inflate(bytes: Uint8Array, native = true): Promise<Uint8Array> {
  if (native && typeof DecompressionStream !== 'undefined') {
    try {
      return await pipe(bytes, new DecompressionStream('deflate-raw' as CompressionFormat));
    } catch {
      /* not supported here, or damaged: the bundled decoder decides */
    }
  }
  return inflateRaw(bytes);
}

// ---------------------------------------------------------------- what travels
/**
 * The progress a scroll carries: everything but what only this device needs.
 * - Win records (progress.wins) stay: they are a log of recent routes, and no feat reads past ones (a feat is judged
 *   at the win from that win's own record, and what spans several wins is kept in featMarks, which travels). They
 *   were 40–75 % of a compressed full save; the log starts afresh on the new device.
 * - The Library's passing state (the page each book last stood open at, discovery moments still queued) stays.
 * Stars, bests, codex, signs, cards, feats and their marks, the aura's proofs, the Roll, tutorial and one-offs travel.
 * (Sizes: docs/courier.md.)
 */
export function slimForScroll(p: Progress): Progress {
  const out: Progress = { ...p };
  if (p.library) {
    const { last: _last, announce: _announce, ...rest } = p.library;
    out.library = rest;
  }
  out.wins = {};
  return out;
}

export async function encodeScroll(p: Progress, opts: { compress?: boolean } = {}): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(slimForScroll(p)));
  const packed = opts.compress === false ? null : await deflate(json);
  const sum = crc32(json);
  return packed ? `v${SAVE_VERSION}.d.${sum}.${toBase64Url(packed)}` : `v${SAVE_VERSION}.j.${sum}.${toBase64Url(json)}`;
}

export type ScrollResult =
  | { ok: true; progress: Progress; version: number }
  | { ok: false; why: 'damaged' | 'newer' };

const isList = (x: unknown): x is unknown[] => Array.isArray(x);
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !isList(x);

export async function decodeScroll(code: string, opts: { native?: boolean } = {}): Promise<ScrollResult> {
  // a newer game may write its scroll differently: only the version prefix is read before saying so
  const ver = /^v(\d{1,3})\./.exec(code.trim());
  if (ver && Number(ver[1]) > SAVE_VERSION) return { ok: false, why: 'newer' };
  const m = /^v(\d{1,3})\.([dj])\.([0-9a-f]{8})\.([A-Za-z0-9_-]+)$/.exec(code.trim());
  if (!m) return { ok: false, why: 'damaged' };
  const version = Number(m[1]);
  if (version < 1) return { ok: false, why: 'damaged' };
  try {
    const bytes = fromBase64Url(m[4]!);
    const json = m[2] === 'd' ? await inflate(bytes, opts.native !== false) : bytes;
    if (crc32(json) !== m[3]) return { ok: false, why: 'damaged' };
    const data: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(json));
    if (!isObj(data) || !isObj(data.levels) || !isList(data.codex) || !isList(data.deciphered) || !isList(data.cardsUsed)) return { ok: false, why: 'damaged' };
    // cards this game does not know (a hand-edited scroll) would trip the migrations: v1's old names are kept for them
    if (version >= 2) data.cardsUsed = data.cardsUsed.filter((id) => typeof id === 'string' && id in RECIPES);
    const { progress } = migrateProgress({ progress: data }, version);
    return { ok: true, progress: clean(progress), version };
  } catch {
    return { ok: false, why: 'damaged' };
  }
}

/** keep only levels this game has, with sane records */
function clean(p: Progress): Progress {
  const levels: Progress['levels'] = {};
  for (const [id, lp] of Object.entries(p.levels)) {
    if (!levelById(id) || !isObj(lp)) continue;
    const stars = Number(lp.stars);
    const best = Number(lp.bestLines);
    if (!Number.isFinite(stars) || !Number.isFinite(best)) continue;
    levels[id] = { ...lp, stars: Math.max(0, Math.min(3, Math.round(stars))), bestLines: Math.max(1, Math.round(best)) };
  }
  return { ...p, levels, codex: p.codex.filter((x) => typeof x === 'string'), deciphered: p.deciphered.filter((x) => typeof x === 'string') };
}

// ---------------------------------------------------------------- comparing two saves
/** the numbers the import prompts show (the designer's SaveSummary, src/art/libCourier.ts), plus feats */
export interface ScrollSummary {
  levels: number;
  stars: number;
  signs: number;
  feats: number;
  /** the furthest level won, in campaign order: "4.5 Constructive Dilemma" (none: '') */
  furthest: string;
  furthestId: string;
}
export function summarize(p: Progress): ScrollSummary {
  const lv = Object.values(p.levels);
  const won = LEVELS.filter((l) => p.levels[l.id]);
  const far = won[won.length - 1];
  return {
    levels: lv.length,
    stars: lv.reduce((a, l) => a + (l.stars || 0), 0),
    signs: p.deciphered.length,
    feats: Object.keys(p.achievements ?? {}).length,
    furthest: far ? `${far.id} ${far.title}` : '',
    furthestId: far?.id ?? '',
  };
}
/** a device with progress worth asking about: any level won */
export const hasProgress = (p: Pick<Progress, 'levels'>): boolean => Object.keys(p.levels).length > 0;

// ---------------------------------------------------------------- the link
export function scrollLink(code: string, loc: Pick<Location, 'origin' | 'pathname' | 'search'> = location): string {
  return `${loc.origin}${loc.pathname}${loc.search}#${SCROLL_PARAM}=${code}`;
}
/** the scroll in a URL fragment, or null */
export function scrollInHash(hash: string): string | null {
  const m = new RegExp(`(?:^#|&)${SCROLL_PARAM}=([^&]*)`).exec(hash);
  return m ? decodeURIComponent(m[1]!) : null;
}
/** drop the fragment, so a reload does not read the scroll again (the history entry is replaced, not added) */
export function stripScrollFromUrl(): void {
  try {
    history.replaceState(history.state, '', `${location.pathname}${location.search}`);
  } catch {
    /* no history API: nothing to strip */
  }
}

// ---------------------------------------------------------------- when it appears
/** the Courier scroll appears once Opus 1 is finished (every Opus 1 level won) */
export function courierShown(p: Pick<Progress, 'levels'>): boolean {
  return LEVELS.filter((l) => l.world === 1).every((l) => !!p.levels[l.id]);
}
/** one-off keys (progress.seen): the reveal after Opus 1 was shown; a scroll was first copied (the glow stops) */
export const COURIER_REVEAL_SEEN = 'courier:reveal';
export const COURIER_COPIED = 'courier:copied';
/** the reveal is due: Opus 1 finished and the reveal not yet shown */
export const courierRevealDue = (p: Pick<Progress, 'levels' | 'seen'>): boolean => courierShown(p) && !p.seen?.[COURIER_REVEAL_SEEN];
