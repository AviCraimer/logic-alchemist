/**
 * The Opus 9 cut scene, production pass (WAYS-DESIGN §7 + "What a production pass needs"). A drop-in replacement for
 * src/ui/opus9Cutscene.ts: the same interface (cutsceneSvg(): string, CUTSCENE_MS), and it carries its own CSS (an
 * embedded <style>, every class `cs2-…`), so nothing in styles.css has to change. The svg keeps the class `cs`, so the
 * existing `.cutscene .cs` sizing and `.cutscene.ended/.reduced .cs * { animation: none }` still apply.
 *
 * What changed from the prototype:
 *  - a closer PHONE CROP: preserveAspectRatio="xMidYMid slice" with a 4:5 frame below 640 px, which crops to the heap;
 *    the vial, the pour and the bench tile have phone positions inside that crop (CSS media query);
 *  - the egg's KNOT LIFTS OFF before the pour (it rises, turns and fades; it is back on the egg in the bench tile);
 *  - STAGGERED MELTS: the pour lands on the top of the heap and the stones give way from the top down, 110 ms apart,
 *    each with a drip of its own colour into the pool;
 *  - RICHER STONES: twelve stones, overlapping, with contact shadows and glints; a slow camera push-in.
 * Timeline (captions every 1.3 s from 0.2 s): heap 0–1.3 · vial in 0.9 · knot off 1.45–1.9 · tilt 1.9–2.4 ·
 * pour 2.3–2.7 · melts 2.6–4.0 · pool 2.8 · pearl 3.9 · white stone 4.4 · sparks 5.0 · bench 5.6 · end 6.2 s.
 * Deterministic markup; no ids, gradients, <text> or images.
 */
import { f1, sparkle } from './svg';
import { species } from './materials';
import { alkahestTileSvg, ALKAHEST } from './w8Alkahest';
import { pearlStoneMarkup } from './qTincture';

/** the heap: [stone, x, y, size] (drawn back to front; they melt top first) */
const HEAP: [string, number, number, number][] = [
  ['lod', 214, 262, 62], ['gol', 270, 272, 58], ['sel', 326, 266, 62], ['sil', 384, 270, 54],
  ['pyr', 238, 226, 58], ['rub', 294, 230, 56], ['eme', 350, 226, 56], ['roc', 404, 236, 46],
  ['sap', 266, 190, 54], ['ame', 322, 192, 52], ['sal', 374, 200, 44],
  ['cit', 296, 150, 54],
];
const COL: Record<string, string> = { lod: '#3A3A44', gol: '#F2C46D', sel: '#ECE8DA', sil: '#C9D2DC', pyr: '#C9A640', rub: '#C21E56', eme: '#22B573', roc: '#DCEBF5', sap: '#2E78E0', ame: '#A866E0', sal: '#E0603A', cit: '#F4C542' };

export const CUTSCENE_MS = 6200;

/** the sealed vial in local coordinates (egg centre at 0,0); the knot is its own group so it can lift off */
function vial(): { egg: string; knot: string } {
  const rx = 28;
  const ry = 35;
  const egg =
    `<ellipse cx="0" cy="0" rx="${rx}" ry="${ry}" fill="${ALKAHEST.body}" fill-opacity=".14"/>` +
    `<path d="M${-rx + 2} 6Q0 14 ${rx - 2} 6A${rx} ${ry} 0 0 1 ${-rx + 2} 6Z" fill="${ALKAHEST.body}" opacity=".85"/>` +
    `<ellipse cx="0" cy="8" rx="${rx - 4}" ry="4" fill="${ALKAHEST.core}" opacity=".7"/>` +
    `<circle cx="-4" cy="18" r="5" fill="#FFFFFF" opacity=".75"/>` +
    `<path d="M${-rx * 0.8} -14Q0 -18 ${rx * 0.8} -14" fill="none" stroke="${ALKAHEST.glass}" stroke-width="1" opacity=".45"/>` +
    `<ellipse cx="0" cy="0" rx="${rx}" ry="${ry}" fill="none" stroke="${ALKAHEST.glass}" stroke-width="2.4"/>` +
    `<path d="M${-rx + 7} -16C${-rx + 3} -6 ${-rx + 4} 8 ${-rx + 9} 18" fill="none" stroke="#FFFFFF" stroke-width="2.6" opacity=".55" stroke-linecap="round"/>` +
    `<path d="M14 22L18 16" stroke="${ALKAHEST.prism[0]}" stroke-width="2" opacity=".7"/><path d="M17 24L21 18" stroke="${ALKAHEST.prism[3]}" stroke-width="2" opacity=".7"/>`;
  const knot = `<path d="M-4 ${-ry + 1}C-12 ${-ry - 10} 2 ${-ry - 16} 1 ${-ry - 7}C0 ${-ry - 1} 11 ${-ry - 4} 8 ${-ry - 11}C5 ${-ry - 17} -5 ${-ry - 12} 2 ${-ry + 1}" fill="none" stroke="${ALKAHEST.glass}" stroke-width="2.6" stroke-linecap="round"/>`;
  return { egg, knot };
}

const CSS = `
.cutscene .cs.cs2 { aspect-ratio: 16 / 10; }
.cs2 .cs2-cam { transform-box: view-box; transform-origin: 320px 250px; animation: cs2cam 6.2s ease-in-out both; }
@keyframes cs2cam { from { transform: scale(1); } to { transform: scale(1.06); } }
.cs2 .cs2-vialpos { transform: translate(478px, 140px); }
.cs2 .cs2-vial { transform-box: view-box; transform-origin: 0 0; opacity: 0; animation: cs2vialin .5s ease-out .9s forwards, cs2tilt .5s cubic-bezier(.4,0,.2,1) 1.9s forwards, cs2away .5s ease-in 3.1s forwards; }
@keyframes cs2vialin { from { opacity: 0; transform: translate(24px, -30px); } to { opacity: 1; transform: none; } }
@keyframes cs2tilt { from { opacity: 1; transform: none; } to { opacity: 1; transform: rotate(-110deg); } }
@keyframes cs2away { from { opacity: 1; transform: rotate(-110deg); } to { opacity: 0; transform: translate(30px, -40px) rotate(-40deg); } }
.cs2 .cs2-knot { transform-box: fill-box; transform-origin: 50% 100%; animation: cs2knot .45s ease-out 1.45s forwards; }
@keyframes cs2knot { 0% { transform: none; opacity: 1; } 60% { opacity: 1; } 100% { transform: translate(10px, -26px) rotate(28deg); opacity: 0; } }
.cs2 .cs2-pour { stroke-dasharray: 1 1; stroke-dashoffset: 1; animation: cs2pour .4s cubic-bezier(.5,0,.9,.6) 2.3s forwards, cs2fade .4s ease 3.0s forwards; }
.cs2 .cs2-pour.p { display: none; }
@keyframes cs2pour { to { stroke-dashoffset: 0; } }
@keyframes cs2fade { to { opacity: 0; } }
.cs2 .cs2-stone { transform-box: fill-box; transform-origin: 50% 100%; animation: cs2melt .6s ease-in calc(2.6s + var(--d)) forwards; }
@keyframes cs2melt { 0% { transform: none; filter: none; } 30% { transform: scale(1.04, .96); filter: brightness(1.6) saturate(.7); } 100% { transform: scale(1.25, .04); opacity: 0; filter: brightness(2.2) saturate(.2); } }
.cs2 .cs2-drip { stroke-dasharray: 1 1; stroke-dashoffset: 1; opacity: 0; animation: cs2drip .5s ease-in calc(2.75s + var(--d)) forwards; }
@keyframes cs2drip { 0% { opacity: .9; stroke-dashoffset: 1; } 70% { opacity: .9; stroke-dashoffset: 0; } 100% { opacity: 0; stroke-dashoffset: -1; } }
.cs2 .cs2-glint { transform-box: fill-box; transform-origin: 50% 50%; animation: cs2tw 1.6s ease-in-out infinite; animation-delay: var(--d); }
@keyframes cs2tw { 0%, 100% { opacity: .2; transform: scale(.6); } 50% { opacity: 1; transform: scale(1); } }
.cs2 .cs2-pool { transform-box: fill-box; transform-origin: 50% 50%; opacity: 0; animation: cs2poolin .9s ease-out 2.8s forwards; }
@keyframes cs2poolin { from { opacity: 0; transform: scaleX(.3); } to { opacity: 1; transform: none; } }
.cs2 .cs2-swirl { opacity: 0; animation: cs2swirl 1.5s ease calc(3.0s + var(--d)) forwards; }
@keyframes cs2swirl { 0% { opacity: 0; } 25% { opacity: .75; } 100% { opacity: 0; transform: translateX(14px); } }
.cs2 .cs2-pearl { opacity: 0; animation: cs2in .6s ease 3.9s forwards; }
.cs2 .cs2-white { transform-box: fill-box; transform-origin: 50% 100%; opacity: 0; animation: cs2bloom 1s cubic-bezier(.2,.9,.3,1.2) 4.4s forwards; }
@keyframes cs2bloom { 0% { opacity: 0; transform: scale(.1, .05); filter: brightness(3); } 40% { opacity: 1; filter: brightness(1.6); } 100% { opacity: 1; transform: none; filter: none; } }
.cs2 .cs2-spark path { transform-box: fill-box; transform-origin: 50% 50%; opacity: 0; animation: cs2spk .9s ease-out 5.0s forwards; }
@keyframes cs2spk { 0% { opacity: 0; transform: scale(0); } 40% { opacity: 1; transform: scale(1); } 100% { opacity: 0; transform: scale(.3) rotate(45deg); } }
.cs2 .cs2-benchpos { transform: translate(478px, 238px) scale(.92); }
.cs2 .cs2-bench { opacity: 0; animation: cs2in .6s ease 5.6s forwards; }
@keyframes cs2in { from { opacity: 0; } to { opacity: 1; } }
@media (max-width: 640px) {
  .cutscene .cs.cs2 { aspect-ratio: 4 / 5; width: 100%; max-height: 62vh; }
  .cs2 .cs2-vialpos { transform: translate(418px, 96px); }
  .cs2 .cs2-pour.w { display: none; }
  .cs2 .cs2-pour.p { display: inline; }
  .cs2 .cs2-benchpos { transform: translate(392px, 26px) scale(.72); }
}
.cutscene.ended .cs2 .cs2-stone, .cutscene.ended .cs2 .cs2-vialpos, .cutscene.ended .cs2 .cs2-pour, .cutscene.ended .cs2 .cs2-swirl, .cutscene.ended .cs2 .cs2-spark, .cutscene.ended .cs2 .cs2-drip, .cutscene.ended .cs2 .cs2-glint,
.cutscene.reduced .cs2 .cs2-stone, .cutscene.reduced .cs2 .cs2-vialpos, .cutscene.reduced .cs2 .cs2-pour, .cutscene.reduced .cs2 .cs2-swirl, .cutscene.reduced .cs2 .cs2-spark, .cutscene.reduced .cs2 .cs2-drip, .cutscene.reduced .cs2 .cs2-glint { display: none; }
.cutscene.ended .cs2 .cs2-bench, .cutscene.ended .cs2 .cs2-pool, .cutscene.ended .cs2 .cs2-pearl, .cutscene.ended .cs2 .cs2-white,
.cutscene.reduced .cs2 .cs2-bench, .cutscene.reduced .cs2 .cs2-pool, .cutscene.reduced .cs2 .cs2-pearl, .cutscene.reduced .cs2 .cs2-white { opacity: 1; }
.cutscene.ended .cs2 .cs2-cam, .cutscene.reduced .cs2 .cs2-cam { transform: scale(1.06); }
`;

/** the scene's SVG (640 × 400 grid); the same interface as the prototype's cutsceneSvg() */
export function cutsceneSvg(): string {
  // melt order: top of the heap first
  const order = [...HEAP].sort((a, b) => a[2] - b[2]).map((h) => h[0]);
  const delay = (k: string) => order.indexOf(k) * 0.11;
  let stones = '';
  let drips = '';
  let glints = '';
  HEAP.forEach(([k, x, y, s], i) => {
    const shadow = `<ellipse cx="${f1(x + s / 2)}" cy="${f1(y + s * 0.96)}" rx="${f1(s * 0.42)}" ry="${f1(s * 0.09)}" fill="#000000" opacity=".4"/>`;
    stones += `<g class="cs2-stone" style="--d:${delay(k).toFixed(2)}s">${shadow}${species(k, x, y, s, s)}</g>`;
    drips += `<path class="cs2-drip" style="--d:${delay(k).toFixed(2)}s" pathLength="1" d="M${f1(x + s / 2)} ${f1(y + s * 0.9)}Q${f1(x + s / 2 + (i % 2 ? 6 : -6))} ${f1((y + s + 316) / 2)} ${f1(x + s / 2)} 316" fill="none" stroke="${COL[k]}" stroke-width="4" stroke-linecap="round"/>`;
    if (i % 3 === 1) glints += `<g class="cs2-glint" style="--d:${(i * 0.13).toFixed(2)}s">${sparkle(x + s * 0.72, y + s * 0.22, 4.5, '#FFFFFF')}</g>`;
  });
  let swirl = '';
  HEAP.forEach(([k], i) => {
    const a = (i / HEAP.length) * Math.PI * 2;
    swirl += `<ellipse class="cs2-swirl" style="--d:${(i * 0.06).toFixed(2)}s" cx="${f1(320 + Math.cos(a) * 74)}" cy="${f1(318 + Math.sin(a) * 12)}" rx="38" ry="8" fill="${COL[k]}"/>`;
  });
  const v = vial();
  const sparks = [[250, 222, 9], [394, 238, 7], [332, 196, 8], [286, 292, 6], [368, 302, 6]]
    .map(([x, y, r]) => `<path d="M${x} ${y! - r!}Q${x} ${y} ${x! + r!} ${y}Q${x} ${y} ${x} ${y! + r!}Q${x} ${y} ${x! - r!} ${y}Q${x} ${y} ${x} ${y! - r!}Z" fill="#FFFFFF"/>`)
    .join('');
  // the pour from the tipped vial's mouth to the top of the heap (wide and phone positions)
  const pour = (cls: string, d: string) =>
    `<path class="cs2-pour ${cls}" d="${d}" pathLength="1" fill="none" stroke="#DDF4FA" stroke-width="7" stroke-linecap="round"/><path class="cs2-pour ${cls}" d="${d}" pathLength="1" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>`;
  return (
    `<svg class="cs cs2" viewBox="0 0 640 400" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A drop of the Alkahest is poured over a heap of stones; they give way one by one into one pool, and a single white stone forms from it">` +
    `<style>${CSS}</style>` +
    `<rect width="640" height="400" fill="#100E16"/>` +
    `<g class="cs2-cam">` +
    `<ellipse cx="320" cy="332" rx="250" ry="44" fill="#1E1A27"/><path d="M96 332Q320 384 544 332" fill="none" stroke="#352E44" stroke-width="3"/>` +
    `<ellipse cx="320" cy="250" rx="210" ry="130" fill="#2A2238" opacity=".35"/>` +
    `<g class="cs2-pool"><ellipse cx="320" cy="318" rx="156" ry="23" fill="#CFEFF7" opacity=".55"/>${swirl}<ellipse class="cs2-pearl" cx="320" cy="318" rx="156" ry="23" fill="#F1F4FA"/><ellipse cx="288" cy="312" rx="62" ry="5" fill="#FFFFFF" opacity=".7"/></g>` +
    drips + stones + glints +
    pour('w', 'M445 152C430 176 368 150 336 168') + pour('p', 'M385 108C372 132 350 138 330 166') +
    `<g class="cs2-white">${pearlStoneMarkup('diamond', 270, 210, 100)}</g>` +
    `<g class="cs2-spark">${sparks}</g>` +
    `</g>` +
    `<g class="cs2-vialpos"><g class="cs2-vial">${v.egg}<g class="cs2-knot">${v.knot}</g></g></g>` +
    `<g class="cs2-benchpos"><g class="cs2-bench">${alkahestTileSvg(100).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</g></g>` +
    `</svg>`
  );
}
