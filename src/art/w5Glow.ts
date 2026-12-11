/**
 * "Shines in the dark" (the light family tag), redrawn so it no longer looks like "ruled by the Sun"
 * (a gold disc with 12 rays). The lead's choice, option (a): a soft, bioluminescent pale-green orb with
 * halo rings and two tiny sparkles, NO rays, still inside the dark arched niche.
 *
 * glowTag(cx, cy, s) is a drop-in for the `family === 'light'` branch of tag() in src/art/materials.ts:
 * same niche geometry (w = 0.7 s, h = s, centred on cx, cy), same ink outline, and the same tie-on eye
 * point [cx, y + 0.1 h]. It returns [markup, eye] exactly as tag() does.
 * Level of detail: below s = 26 (a 20 px chip has s ≈ 17) the outer ring and one sparkle are dropped and
 * the inner ring thickens, so the tag still reads as "a green glow in the dark" at 20 px.
 * Deterministic, no ids, no gradients.
 */
import { f1, sparkle, type Pt } from './svg';

const INK = '#2A2333'; // as materials.ts
const NICHE = '#3A2F1C'; // as materials.ts (kept: the dark niche is the family's shape)
export const GLOW_CORE = '#E6FFDC';
export const GLOW = '#A8F0A0';
const GLOW_RING = '#7FE08A';

export function glowTag(cx: number, cy: number, s: number): [string, Pt] {
  const sw = Math.max(0.8, s * 0.05);
  const w = s * 0.7;
  const h = s;
  const x = cx - w / 2;
  const y = cy - h / 2;
  const small = s < 26;
  let out = `<path d="M${f1(x)} ${f1(y + h * 0.4)}A${f1(w / 2)} ${f1(w / 2)} 0 0 1 ${f1(x + w)} ${f1(y + h * 0.4)}V${f1(y + h)}H${f1(x)}Z" fill="${NICHE}" stroke="${INK}" stroke-width="${f1(sw)}"/>`;
  const oy = y + h * 0.58;
  const r = w * 0.17;
  // the glow: a wide faint halo, then a brighter one (stacked discs, no gradient)
  out += `<circle cx="${f1(cx)}" cy="${f1(oy)}" r="${f1(w * 0.42)}" fill="${GLOW_RING}" opacity="${small ? 0.22 : 0.16}"/>`;
  out += `<circle cx="${f1(cx)}" cy="${f1(oy)}" r="${f1(w * 0.28)}" fill="${GLOW_RING}" opacity=".28"/>`;
  // halo rings
  if (!small) out += `<circle cx="${f1(cx)}" cy="${f1(oy)}" r="${f1(w * 0.4)}" fill="none" stroke="${GLOW_RING}" stroke-width="${f1(Math.max(0.6, s * 0.022))}" opacity=".45"/>`;
  out += `<circle cx="${f1(cx)}" cy="${f1(oy)}" r="${f1(w * 0.29)}" fill="none" stroke="${GLOW}" stroke-width="${f1(Math.max(small ? 0.9 : 0.6, s * 0.024))}" opacity="${small ? 0.7 : 0.5}"/>`;
  // the orb, with a pale core and a tiny catch-light
  out += `<circle cx="${f1(cx)}" cy="${f1(oy)}" r="${f1(r)}" fill="${GLOW}"/>`;
  out += `<circle cx="${f1(cx - r * 0.18)}" cy="${f1(oy - r * 0.18)}" r="${f1(r * 0.62)}" fill="${GLOW_CORE}"/>`;
  // sparkles (four-point twinkles, not rays)
  out += sparkle(cx + w * 0.3, y + h * 0.36, Math.max(1.1, s * 0.075), GLOW_CORE, 0.95);
  if (!small) out += sparkle(cx - w * 0.3, y + h * 0.84, s * 0.05, GLOW_CORE, 0.8);
  return [out, [cx, y + h * 0.1]];
}

/** a standalone square <svg> of the tag (as tagSvg in materials.ts) */
export function glowTagSvg(size: number, label = ''): string {
  const [t] = glowTag(size / 2, size / 2, size * 0.86);
  const a = label ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"';
  return `<svg width="${f1(size)}" height="${f1(size)}" viewBox="0 0 ${f1(size)} ${f1(size)}" ${a} style="display:block;overflow:visible">${t}</svg>`;
}
