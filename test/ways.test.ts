/**
 * The two Ways (Dec 12): Purification → Rectification, the Stone mark → the dry way's, Pure → the wet way's, Two Schools
 * → Two Ways, Opus 8 → Via Sicca with the Alkahest as its finale. The save migration (v8) and the player text.
 */
import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS } from '../src/levels/achievements';
import { RECIPES } from '../src/core/recipes';
import { ALL_LEVELS, WORLD_TITLE, levelById } from '../src/levels';
import { INTROS } from '../src/levels/intros';
import { DISCUSSION_8, WET_WAY_CHALLENGE, WIN_LINES_8 } from '../src/levels/opus8';
import { HOWTO, TUTORIAL } from '../src/levels/tutorial';
import { DRY_WAY_SEEN, type Progress, SAVE_VERSION, migrateProgress } from '../src/state/store';
import { DOOR_OPEN_COPY, FINALE_COPY } from '../src/ui/opus8Art';
import { WAYS_COPY } from '../src/levels/waysCopy';
import recipesJson from '../src/levels/recipes.json';
import achievementsJson from '../src/levels/achievements.json';

const STALE = /Purif|Stone mark|Stone’s mark|Stone's mark|touched by the Stone|red speck|\bPure\b|Constructors|Stone-Bearers|two schools|both schools|lily|\bReduc(tion|e)\b|\breductio\b(?! ad absurdum)/i;

describe('the save, v7 → v8', () => {
  function v7(): { progress: Partial<Progress> } {
    return {
      progress: {
        v: 1,
        levels: { '8.1': { stars: 3, bestLines: 2 }, '8.2': { stars: 3, bestLines: 7 }, '8.5': { stars: 3, bestLines: 7 } },
        codex: ['colour(cit, yellow)'],
        deciphered: ['salt1', 'sulphur1'],
        cardsUsed: ['conjunction', 'purification' as never, 'rebis'],
        spotsDone: ['card:purification', 'seal'],
        seen: { 'note:stone': true, 'dooropen:door1': true },
        tutorial: { acked: ['8.1/card:purification'], levels: ['8.1'], tipsSeen: ['card:purification'] } as never,
        library: { books: { notebook: ['@open', 'r:purification', 'a:two-schools'] } },
        achievements: { 'two-schools': '2026-12-11', 'one-drop': '2026-12-11' },
        featMarks: ['schools:dne', 'schools:rebis', 'grim:rebis'],
        wins: { '8.1': [{ n: 2, cards: ['purification' as never], rules: ['DNE'], tests: 0, recalls: 0, pages: 1, seals: 0, dne: 1, hint: 0, day: '2026-12-11' }] },
        ...({ pure: ['8.2'] } as object),
      },
    };
  }
  it('every renamed id is renamed wherever the save keeps it; stars, facts and earned feats are kept', () => {
    const { progress } = migrateProgress(v7(), 7);
    expect(SAVE_VERSION).toBe(14);
    // (v14: Opus 8 renumbered around 8.2 Three Jars: the old 8.2 and 8.5 are 8.3 and 8.6)
    expect(progress.levels).toEqual({ '8.1': { stars: 3, bestLines: 2 }, '8.3': { stars: 3, bestLines: 7 }, '8.6': { stars: 3, bestLines: 7 } });
    expect(progress.codex).toEqual(['colour(cit, yellow)']);
    expect(progress.cardsUsed).toEqual(['conjunction', 'rectification', 'rebis']);
    expect(progress.spotsDone).toEqual(['card:rectification', 'seal']);
    // (v12: 8.3 won before Workbench v2: Revivification's first glint is not played again)
    expect(progress.seen).toEqual({ [DRY_WAY_SEEN]: true, 'dooropen:door1': true, 'closer:philosophersStone': true });
    expect(progress.tutorial!.tipsSeen).toEqual(['card:rectification']);
    expect(progress.tutorial!.acked).toEqual(['8.1/card:rectification']);
    expect(progress.library!.books.notebook).toEqual(['@open', 'r:rectification', 'a:two-ways']);
    expect(progress.achievements).toEqual({ 'two-ways': '2026-12-11', 'one-drop': '2026-12-11' });
    expect(progress.featMarks).toEqual(['ways:dne', 'ways:rebis', 'grim:rebis']);
    expect(progress.wins!['8.1']![0]!.cards).toEqual(['rectification']);
    expect(progress.wetWay).toEqual(['8.3']);
    expect((progress as { pure?: unknown }).pure).toBeUndefined();
  });
  it('v8 → v9: Reduction is Rectification wherever the save keeps its id', () => {
    const v8 = {
      progress: {
        v: 1,
        levels: { '8.1': { stars: 3, bestLines: 2 } },
        codex: [],
        deciphered: ['salt1'],
        cardsUsed: ['conjunction', 'reduction'],
        spotsDone: ['card:reduction'],
        tutorial: { acked: [], levels: ['8.1'], tipsSeen: ['card:reduction'] },
        library: { books: { notebook: ['@open', 'r:reduction', 'a:one-drop'] } },
        achievements: { 'one-drop': '2026-12-12' },
        wins: { '8.1': [{ n: 2, cards: ['reduction'], rules: ['DNE'], tests: 0, recalls: 0, pages: 1, seals: 0, dne: 1, hint: 0, day: '2026-12-12' }] },
        wetWay: ['8.2'],
      } as never,
    };
    const { progress } = migrateProgress(v8, 8);
    expect(progress.cardsUsed).toEqual(['conjunction', 'rectification']);
    expect(progress.spotsDone).toEqual(['card:rectification']);
    expect(progress.tutorial!.tipsSeen).toEqual(['card:rectification']);
    expect(progress.library!.books.notebook).toEqual(['@open', 'r:rectification', 'a:one-drop']);
    expect(progress.wins!['8.1']![0]!.cards).toEqual(['rectification']);
    expect(progress.achievements).toEqual({ 'one-drop': '2026-12-12' });
    expect(progress.wetWay).toEqual(['8.3']);
    expect(progress.levels).toEqual({ '8.1': { stars: 3, bestLines: 2 } });
  });
  it('a v9 save is left alone', () => {
    const p = { progress: { v: 1, levels: {}, codex: [], deciphered: [], cardsUsed: ['rectification'], wetWay: ['8.3'] } as never };
    expect(migrateProgress(p, 9).progress.cardsUsed).toEqual(['rectification']);
  });
});

describe('the player text: no Purification, no Stone mark, no Pure, no schools', () => {
  it('cards, how-tos, tips, intros, win lines, cards, doors, finale, feats, recipes, the curriculum’s Opus 8', () => {
    const texts: string[] = [];
    for (const r of Object.values(RECIPES)) texts.push(r.name, r.explain, r.note ?? '');
    for (const h of Object.values(HOWTO)) texts.push(JSON.stringify(h));
    texts.push(JSON.stringify(TUTORIAL), JSON.stringify(INTROS), JSON.stringify(WIN_LINES_8), JSON.stringify(DISCUSSION_8), JSON.stringify(WET_WAY_CHALLENGE));
    texts.push(JSON.stringify(DOOR_OPEN_COPY), JSON.stringify({ ...FINALE_COPY, tally: FINALE_COPY.tally(16, 3, 2) }));
    texts.push(JSON.stringify(WAYS_COPY));
    for (const a of ACHIEVEMENTS) texts.push(a.title, a.text, a.group ?? '');
    texts.push(JSON.stringify(recipesJson), JSON.stringify(achievementsJson));
    for (const L of ALL_LEVELS.filter((l) => l.world === 8)) texts.push(L.title, L.hint ?? '', L.challenge ?? '', L.intro ?? '', L.newText ?? '');
    for (const t of texts) expect(t).not.toMatch(STALE);
  });
  it('8.1 is Rectificatio Rapida, and its win line no longer speaks of the Stone; the card is Rectification', () => {
    expect(levelById('8.1')!.title).toBe('Rectificatio Rapida');
    expect(WIN_LINES_8['8.1']).toBe('One rectification, quickly done: the jars are lifted.');
    expect(RECIPES.rectification.name).toBe('Rectification');
    expect(DOOR_OPEN_COPY[1].gift).toContain('Rectification');
  });
  it('Opus 8 is The Scorching Way; 8.10 is the Alkahest and still names Peirce’s law; the finale is the Alkahest, not the Stone', () => {
    expect(WORLD_TITLE[8]).toBe('The Scorching Way');
    expect(levelById('8.10')!.title).toBe('Alkahest the Universal Solvent');
    expect(INTROS['8.10']).toContain('Peirce’s law');
    expect(FINALE_COPY.title).toBe('The Alkahest');
    expect(JSON.stringify({ ...FINALE_COPY, tally: FINALE_COPY.tally(1, 1, 1) })).not.toMatch(/Philosopher/);
    expect(FINALE_COPY.tally(16, 3, 2)[2]).toBe('2 by the wet way');
  });
});

describe('the red Stone is gone outside 8.1 (lead, Dec 12)', () => {
  it('no Opus 8 picture the game shows carries the Stone’s red: B.1’s bookcase is tinted ochre; emblem, finale, plates, doors', async () => {
    const A = await import('../src/ui/opus8Art');
    const red = /#C0392B|#6E1410|#FF8A6B/i;
    const pics = [
      ...(['hidden', 'found', 'ajar', 'open'] as const).map((st) => A.secretDoor(100, st as never)),
      ...['8.1', '8.3', '8.4', '8.8', '8.9', '8.10', 'B.1'].map((id) => A.mutusPlate(id, 200)),
      A.opus8Emblem(40),
      A.finaleSvg(200),
      A.twoWaysEmblem(60),
      A.dryWayIcon(16),
    ];
    for (const p of pics) expect(p).not.toMatch(red);
    // the bookcase still has its odd book, now ochre
    expect(A.secretDoor(100, 'found' as never)).toContain('#B8833F');
  });
});
