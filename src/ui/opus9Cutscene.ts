/**
 * The Opus 9 cut scene (WAYS-DESIGN §7): the Alkahest poured over the stones, one white stone crystallises, and the
 * sealed egg settles on its tripod as the bench tile. Presentational, about 6.6 s, skippable. Prototype art promoted
 * by the developer from design/ways/scripts/cutscene.mts (unchanged picture; its CSS lives in styles.css, `.cs-*`).
 */
import { species } from '../art/materials';
import { alkahestTileSvg, alkahestVialMarkup } from '../art/w8Alkahest';
import { pearlStoneMarkup } from '../art/qTincture';

/** the heap: [stone, x, y, size, delay of its dissolve] */
const HEAP: [string, number, number, number, number][] = [
  ['lod', 236, 262, 64, 0.0],
  ['gol', 300, 270, 60, 0.18],
  ['sel', 362, 262, 62, 0.08],
  ['pyr', 258, 222, 58, 0.28],
  ['rub', 322, 226, 58, 0.12],
  ['eme', 378, 224, 54, 0.34],
  ['sap', 286, 186, 54, 0.22],
  ['ame', 344, 190, 52, 0.4],
  ['cit', 314, 150, 50, 0.3],
];
const COL: Record<string, string> = { lod: '#3A3A44', gol: '#F2C46D', sel: '#ECE8DA', pyr: '#C9A640', rub: '#C21E56', eme: '#22B573', sap: '#2E78E0', ame: '#A866E0', cit: '#F4C542' };

/** the scene's SVG (640 × 400 grid) */
export function cutsceneSvg(): string {
  let stones = '';
  for (const [k, x, y, s, d] of HEAP) stones += `<g class="cs-stone" style="--d:${d}s;transform-origin:${x + s / 2}px ${y + s}px">${species(k, x, y, s, s)}</g>`;
  let swirl = '';
  HEAP.forEach(([k], i) => {
    const a = (i / HEAP.length) * Math.PI * 2;
    swirl += `<ellipse class="cs-swirl" style="--d:${(i * 0.07).toFixed(2)}s" cx="${(320 + Math.cos(a) * 70).toFixed(1)}" cy="${(318 + Math.sin(a) * 12).toFixed(1)}" rx="40" ry="9" fill="${COL[k]}"/>`;
  });
  const vial = `<g class="cs-vial">${alkahestVialMarkup(0, 0, 120).replace('<g class="akvial">', '<g>')}</g>`;
  const sparks = [
    [250, 220, 9],
    [392, 236, 7],
    [330, 196, 8],
    [286, 290, 6],
    [366, 300, 6],
  ]
    .map(([x, y, r]) => `<path d="M${x} ${y! - r!}Q${x} ${y} ${x! + r!} ${y}Q${x} ${y} ${x} ${y! + r!}Q${x} ${y} ${x! - r!} ${y}Q${x} ${y} ${x} ${y! - r!}Z" fill="#FFFFFF"/>`)
    .join('');
  return (
    `<svg class="cs" viewBox="0 0 640 400" role="img" aria-label="The Alkahest is poured over a heap of stones; they dissolve into one pool, and a single white stone forms from it">` +
    `<rect width="640" height="400" fill="#100E16"/><ellipse cx="320" cy="330" rx="230" ry="40" fill="#1E1A27"/>` +
    `<path d="M110 330Q320 380 530 330" fill="none" stroke="#352E44" stroke-width="3"/>` +
    `<g class="cs-pool"><ellipse cx="320" cy="318" rx="150" ry="22" fill="#CFEFF7" opacity=".55"/>${swirl}<ellipse class="cs-pearl" cx="320" cy="318" rx="150" ry="22" fill="#F1F4FA"/><ellipse cx="290" cy="312" rx="60" ry="5" fill="#FFFFFF" opacity=".7"/></g>` +
    stones +
    `<g class="cs-vialpos">${vial}</g>` +
    `<path class="cs-pour" d="M407 176C398 190 350 178 330 196" pathLength="1" fill="none" stroke="#DDF4FA" stroke-width="7" stroke-linecap="round"/>` +
    `<path class="cs-pour" d="M407 176C398 190 350 178 330 196" pathLength="1" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" transform="translate(-1.5 0)"/>` +
    `<g class="cs-bench" transform="translate(470 236) scale(.9)">${alkahestTileSvg(100).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</g>` +
    `<g class="cs-white">${pearlStoneMarkup('diamond', 270, 210, 100)}</g>` +
    `<g class="cs-spark">${sparks}</g></svg>`
  );
}

/** how long the scene runs before its button appears (ms) */
export const CUTSCENE_MS = 6200;
