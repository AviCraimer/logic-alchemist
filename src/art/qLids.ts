/**
 * DESIGN (not wired): Opus 10 multi-bottle lids and the exchange-law moment (design/lids/LIDS-DESIGN.md).
 *
 * Once the player has proved ∀x∀y φ ↔ ∀y∀x φ (and the ∃ twin), binding is order-free: one jar may carry two or
 * three binding bottles, all of the same tincture. The lid is one family for 1–3 bottles: the crown's flat top and
 * the bronze seat band both stretch by the bottle span, with a cup under each bottle (QUANTIFIERS-DESIGN §3j).
 *
 *  - lidSeats(k, bottle): the x offsets of k seats from the lid's centre (spacing 0.9 bottle widths), and the span.
 *  - EXCHANGE_FRAMES: the tutorial moment, nested jars merging into one (about 0.9 s).
 *  - MERGE_REFUSE_FRAMES: a mixed ∀∃ never merges (a small wobble).
 *  - LID_COPY: the player-facing words.
 */
export const LID_MAX = 3;
export const LID_SPACING = 0.9;

/** seat centres (relative to the lid centre) for k bottles of height `bottle`, and the span between the outer two */
export function lidSeats(k: number, bottle: number): { xs: number[]; span: number } {
  const n = Math.max(1, Math.min(LID_MAX, Math.floor(k)));
  const span = (n - 1) * bottle * LID_SPACING;
  return { xs: Array.from({ length: n }, (_, i) => -span / 2 + i * bottle * LID_SPACING), span };
}

export const EXCHANGE_FRAMES = [
  { t: 0, cap: 'the law is proved: the nested jars glow once' },
  { t: 0.2, cap: 'the inner bottle lifts from its lid' },
  { t: 0.45, cap: 'it glides up toward the outer lid' },
  { t: 0.7, cap: 'the crown stretches to seat it; the inner glass fades' },
  { t: 0.9, cap: 'one jar, two bottles: order-free' },
] as const;

export const MERGE_REFUSE_FRAMES = [
  { t: 0, cap: 'drag the inner bottle toward the outer lid' },
  { t: 0.15, cap: 'a different tincture: the seat does not open' },
  { t: 0.35, cap: 'the bottle settles back; the jars stay nested' },
] as const;

export const LID_COPY = {
  unlockKick: 'Opus 10 · a new freedom',
  unlockTitle: 'Order-free',
  unlockBody: 'You proved that “every x, every y” says the same as “every y, every x”. From now on, jars of the same tincture can share one lid.',
  unlockAct: 'Show me',
  mergeHint: 'Drag a bottle onto the outer lid to share it.',
  /** OPTION (not default; awaiting the lead): the reverse drag, un-merging a shared lid */
  splitHint: 'Drag a bottle off a shared lid to nest it again.',
  refuse: 'Only bottles of the same tincture can share a lid. “Every … some …” keeps its order.',
  full: 'A lid holds at most three bottles.',
  // (Opus 11's red twin of the unlock words: q11Copy.RED_LIDS)
} as const;
