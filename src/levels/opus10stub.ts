/**
 * STUBS for Opus 10 (developer, 14 Dec), used ONLY while curriculum.json has no Opus 10 levels: 10.1 Tome Tinkering
 * (no goal, every found volume, PREDICATE-PROPOSAL §9.10) and 10.2 The Two Bottles (the exchange law, par 11, model
 * proof from §11.1; its win unlocks orderless binding). They are replaced as soon as the curriculum export lands
 * (src/levels/index.ts drops them when the export has any world-10 level). Opus 10 is not in PLAYABLE_WORLDS until
 * M3, so the stubs are reachable only by id (tests, Playwright), never from the level list.
 */
import type { RawLevel } from './index';
import type { RawVolume } from './volumes';

/**
 * STUB: Opus 10's laws (the curriculum's draft pages 10.a–10.i, OPUS10-BUILD.md), as a raw volume of Opus 10. The
 * loader folds it into Leges Lapidum as the restored chapter (volumes.foldLaterWorks), as it will the real export.
 * Pages whose statement Leges Lapidum already has (10.b = 9.a, 10.e = 9.e) are left out.
 */
export function opus10LeafStubs(): RawVolume {
  const P = (id: string, formula: string, text: string, role: 'level' | 'thematic' = 'thematic') => ({ id, formula, text, role, usedBy: [] as string[] });
  return {
    opus: 10,
    title: 'Leges Lapidum (restored leaves)',
    pages: [
      P('10.a', 'A x A y (y.hard > ~rel.x.scr.y)', 'No stone scratches a stone that resists the file.', 'level'),
      P('10.c', 'A x ~(x.hot & x.cold)', 'No stone is both hot and cold.', 'level'),
      P('10.d', 'A x (x.sun + x.moon + x.stars)', 'Every stone is ruled by the Sun, the Moon or the fixed stars.', 'level'),
      P('10.f', 'A x A y (rel.x.scr.y > ~rel.y.scr.x)', 'If one stone scratches another, the other does not scratch it.', 'level'),
      P('10.g', 'A x (x.earth <> (x.cold & x.dry))', 'A stone is of the earth exactly when it is cold and dry.'),
      P('10.h', 'A x ~(x.wet & x.dry)', 'No stone is both wet and dry.'),
    ],
  };
}

const phi = 'A x A y (x.fire & y.hot)';
const psi = 'A y A x (x.fire & y.hot)';
const base = { tests: [], supply: 0, keep: [], book: [], claims: [], unlockBefore: [], deciphers: [], given: [] };

export function opus10Stubs(before: readonly RawLevel[]): RawLevel[] {
  const cabinet = [...new Set(before.flatMap((l) => l.materials).filter((m) => m !== 'turba'))];
  return [
    {
      ...base,
      id: '10.1',
      world: 10,
      title: 'Tome Tinkering',
      role: 'workbook',
      goal: '',
      par: 0,
      new: 'The workbook: no goal; every volume you have found, the codex and your tome; inscribe what you like',
      novelty: 'No goal and no par: prove whatever you like from your books, your codex and your tome, and keep what you want in your Tome.',
      star: '—',
      hint: 'Open the Books on your bench: every volume you have found is there. Prove a law, tap its quill, and close the workbook to inscribe it.',
      unlockAfter: [],
      materials: cabinet,
      proof: [],
      volumes: 'allFound',
      workbook: true,
      tomeOpen: true,
    },
    {
      ...base,
      id: '10.2',
      world: 10,
      title: 'The Two Bottles',
      role: 'lesson',
      goal: `${phi} <> ${psi}`,
      par: 11,
      new: 'The exchange law: every x every y is every y every x. Its win lets jars of one tincture share a lid',
      novelty: 'Two bottles, two jars: prove that their order does not matter.',
      star: '—',
      hint: 'Create a seal on each side. Inside, create the white stone for y outside the white stone for x, so the inner Distillation binds x first.',
      unlockAfter: ['orderlessBind'],
      materials: [],
      tomeOpen: false,
      proof: [
        { d: 1, f: phi, rule: 'AS', cites: [] },
        { d: 2, f: '[ws1]', rule: 'WS', cites: [] },
        { d: 3, f: '[ws2]', rule: 'WS', cites: [] },
        { d: 3, f: 'A y (ws2.fire & y.hot)', rule: 'AE', cites: [1] },
        { d: 3, f: 'ws2.fire & ws1.hot', rule: 'AE', cites: [4] },
        { d: 2, f: 'A x (x.fire & ws1.hot)', rule: 'AI', cites: [[3, 5]] },
        { d: 1, f: psi, rule: 'AI', cites: [[2, 6]] },
        { d: 1, f: psi, rule: 'AS', cites: [] },
        { d: 2, f: '[ws3]', rule: 'WS', cites: [] },
        { d: 3, f: '[ws4]', rule: 'WS', cites: [] },
        { d: 3, f: 'A x (x.fire & ws4.hot)', rule: 'AE', cites: [8] },
        { d: 3, f: 'ws3.fire & ws4.hot', rule: 'AE', cites: [11] },
        { d: 2, f: 'A y (ws3.fire & y.hot)', rule: 'AI', cites: [[10, 12]] },
        { d: 1, f: phi, rule: 'AI', cites: [[9, 13]] },
        { d: 0, f: `${phi} <> ${psi}`, rule: '<>I', cites: [[1, 7], [8, 14]] },
      ],
    },
    {
      ...base,
      id: '10.3',
      world: 10,
      title: 'One Lid, Two Bottles',
      role: 'P',
      goal: 'A x ~rel.x.scr.sap',
      par: 6,
      new: 'A lid with two bottles: pour one bottle per step, in any order',
      novelty: 'No stone scratches Sapphire. The restored leaf has two bottles on one lid: Sapphire can go into the second bottle first, and the first bottle waits for a white stone',
      star: 'Use no hints',
      hint: 'Pour Sapphire into the second bottle first. Then create an Alkahest seal and pour its White Stone into the first bottle.',
      book: ['A x A y (y.hard > ~rel.x.scr.y)'],
      unlockAfter: [],
      materials: ['sap'],
      volume: 10,
      proof: [
        { d: 0, f: 'A x A y (y.hard > ~rel.x.scr.y)', rule: 'BOOK', cites: [] },
        { d: 0, f: 'A x (sap.hard > ~rel.x.scr.sap)', rule: 'AE', cites: [1] },
        { d: 0, f: 'sap.hard', rule: 'RECALL', cites: [] },
        { d: 1, f: '[ws1]', rule: 'WS', cites: [] },
        { d: 1, f: 'sap.hard > ~rel.ws1.scr.sap', rule: 'AE', cites: [2] },
        { d: 1, f: '~rel.ws1.scr.sap', rule: '>E', cites: [5, 3] },
        { d: 0, f: 'A x ~rel.x.scr.sap', rule: 'AI', cites: [[4, 6]] },
      ],
    },
  ] as unknown as RawLevel[];
}
