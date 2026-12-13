/**
 * The two Ways (Dec 12): Purification → Reduction, the Stone mark → the dry way's, Pure → the wet way's, Two Schools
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
import recipesJson from '../src/levels/recipes.json';
import achievementsJson from '../src/levels/achievements.json';

const STALE = /Purif|Stone mark|Stone’s mark|Stone's mark|touched by the Stone|red speck|\bPure\b|Constructors|Stone-Bearers|two schools|both schools|lily/i;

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
    expect(SAVE_VERSION).toBe(8);
    expect(progress.levels).toEqual(v7().progress.levels);
    expect(progress.codex).toEqual(['colour(cit, yellow)']);
    expect(progress.cardsUsed).toEqual(['conjunction', 'reduction', 'rebis']);
    expect(progress.spotsDone).toEqual(['card:reduction', 'seal']);
    expect(progress.seen).toEqual({ [DRY_WAY_SEEN]: true, 'dooropen:door1': true });
    expect(progress.tutorial!.tipsSeen).toEqual(['card:reduction']);
    expect(progress.tutorial!.acked).toEqual(['8.1/card:reduction']);
    expect(progress.library!.books.notebook).toEqual(['@open', 'r:reduction', 'a:two-ways']);
    expect(progress.achievements).toEqual({ 'two-ways': '2026-12-11', 'one-drop': '2026-12-11' });
    expect(progress.featMarks).toEqual(['ways:dne', 'ways:rebis', 'grim:rebis']);
    expect(progress.wins!['8.1']![0]!.cards).toEqual(['reduction']);
    expect(progress.wetWay).toEqual(['8.2']);
    expect((progress as { pure?: unknown }).pure).toBeUndefined();
  });
  it('a v8 save is left alone', () => {
    const p = { progress: { v: 1, levels: {}, codex: [], deciphered: [], cardsUsed: ['reduction'], wetWay: ['8.2'] } as never };
    expect(migrateProgress(p, 8).progress.wetWay).toEqual(['8.2']);
  });
});

describe('the player text: no Purification, no Stone mark, no Pure, no schools', () => {
  it('cards, how-tos, tips, intros, win lines, cards, doors, finale, feats, recipes, the curriculum’s Opus 8', () => {
    const texts: string[] = [];
    for (const r of Object.values(RECIPES)) texts.push(r.name, r.explain, r.note ?? '');
    for (const h of Object.values(HOWTO)) texts.push(JSON.stringify(h));
    texts.push(JSON.stringify(TUTORIAL), JSON.stringify(INTROS), JSON.stringify(WIN_LINES_8), JSON.stringify(DISCUSSION_8), JSON.stringify(WET_WAY_CHALLENGE));
    texts.push(JSON.stringify(DOOR_OPEN_COPY), JSON.stringify({ ...FINALE_COPY, tally: FINALE_COPY.tally(16, 3, 2) }));
    for (const a of ACHIEVEMENTS) texts.push(a.title, a.text, a.group ?? '');
    texts.push(JSON.stringify(recipesJson), JSON.stringify(achievementsJson));
    for (const L of ALL_LEVELS.filter((l) => l.world === 8)) texts.push(L.title, L.hint ?? '', L.challenge ?? '', L.intro ?? '', L.newText ?? '');
    for (const t of texts) expect(t).not.toMatch(STALE);
  });
  it('Opus 8 is Via Sicca; 8.9 is the Alkahest and still names Peirce’s law; the finale is the Alkahest, not the Stone', () => {
    expect(WORLD_TITLE[8]).toBe('Via Sicca');
    expect(levelById('8.9')!.title).toBe('Alkahest the Universal Solvent');
    expect(INTROS['8.9']).toContain('Peirce’s law');
    expect(FINALE_COPY.title).toBe('The Alkahest');
    expect(JSON.stringify({ ...FINALE_COPY, tally: FINALE_COPY.tally(1, 1, 1) })).not.toMatch(/Philosopher/);
    expect(FINALE_COPY.tally(16, 3, 2)[2]).toBe('2 by the wet way');
  });
});
