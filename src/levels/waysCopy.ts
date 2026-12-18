/**
 * The two Ways' copy as the game uses it: the designer's WAYS_COPY (src/art/w8Ways.ts) with the double-negation card
 * renamed Rectification (lead, Dec 12: "reductio" in logic means reductio ad absurdum, which is Calcination and
 * Revivification). The designer's file still says "Reduction" in `legendStep`, `markLabel.step`, `firstTime`,
 * `ruleName`, `ruleCard` and `card84.paras[1]` (and its doc comments); once those change this becomes a plain re-export.
 */
import { WAYS_COPY as DESIGNER_WAYS_COPY } from '../art/w8Ways';

const rectify = <T,>(v: T): T =>
  (typeof v === 'string'
    ? v
        .replace(/\bReduction\b/g, 'Rectification')
        .replace(/\breduction\b/g, 'rectification')
        // Workbench v2: the dry shortcuts are secret recipes (on the backs of cards) and Revivification
        .replace(/\ba dry shortcut\b/g, 'a dry secret recipe')
        .replace(/\bdry shortcut\b/g, 'dry secret recipe')
    : typeof v === 'function'
      ? v
      : Array.isArray(v)
        ? v.map(rectify)
        : v && typeof v === 'object'
          ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, rectify(x)]))
          : v) as T;

export const WAYS_COPY: typeof DESIGNER_WAYS_COPY = rectify(DESIGNER_WAYS_COPY);
