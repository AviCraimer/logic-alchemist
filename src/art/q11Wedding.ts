/**
 * OPUS 11's closing reward, after 11.11's first win: "The Chymical Wedding". The picture is the statement just proved, drawn
 * by the game itself (pass it in: weddingSvg(svgFor(nodeOf(goal, orderFree), SHEET))). The view starts on the red jar's
 * side, crosses to the white jar's, and draws back until both sides and their bond are seen whole; then a red bottle and a
 * white one touch under the bond. No stone but the statement's own Sapphire: the red stone is the finale's.
 * As in q11Letter.ts, the plain style is the last frame. CSS in opus11story.css.
 */
import { bottleMarkup } from './qTincture';
import { f1, sparkle } from './svg';

export const WEDDING_MS = 6200;
/** when each of the three lines under the picture appears */
export const WEDDING_LINES_AT = [200, 2050, 4200] as const;

export function weddingSvg(pic: { markup: string; w: number; h: number }): string {
  const inner = pic.markup
    .replace(/^<svg[^>]*>/, '')
    .replace(/<\/svg>$/, '')
    .replace(/<g class="qhalo"[\s\S]*?<\/g>/g, '');
  const cx = pic.w / 2;
  // each bottle stands in its own box, tilted so that the two shoulders meet at cx
  const B = 104;
  const y = 176;
  const bottle = (k: 'ex' | 'all') => bottleMarkup('diamond', k, 0, 0, B, B).markup;
  const sp = [[0, -8, 15], [-26, -34, 8], [27, -30, 9], [-12, -56, 7], [14, -58, 6]].map(([x, dy, r]) => sparkle(cx + x!, y + 58 + dy!, r!, '#FFE9A8')).join('');
  return (
    `<svg class="w11" viewBox="-12 -8 ${f1(pic.w + 24)} ${f1(pic.h + 16)}" role="img" aria-label="The red jar’s recipe and the white jar’s recipe, joined by one bond. Under the bond a red bottle and a white bottle touch.">` +
    `<rect x="-12" y="-8" width="${f1(pic.w + 24)}" height="${f1(pic.h + 16)}" fill="#15121C"/>` +
    `<g class="w11-cam">${inner}` +
    `<circle class="w11-ring" cx="${f1(cx)}" cy="72" r="44" fill="none" stroke="#F2C46D" stroke-width="3"/>` +
    `<g transform="translate(${f1(cx - B + 13)} ${y}) rotate(12 ${B / 2} ${B})"><g class="w11-red">${bottle('ex')}</g></g>` +
    `<g transform="translate(${f1(cx - 13)} ${y}) rotate(-12 ${B / 2} ${B})"><g class="w11-white">${bottle('all')}</g></g>` +
    `<g class="w11-spark">${sp}</g>` +
    `<g class="w11-rings" fill="none" stroke-width="5"><circle cx="${f1(cx - 11)}" cy="318" r="17" stroke="#F2C46D"/><circle cx="${f1(cx + 11)}" cy="318" r="17" stroke="#C9922E"/><path d="M${f1(cx - 1)} 304.5A17 17 0 0 1 ${f1(cx + 6)} 318" stroke="#F2C46D"/></g>` +
    `</g></svg>`
  );
}
