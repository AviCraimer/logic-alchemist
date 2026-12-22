/**
 * The curriculum's 21 feats (achievements.json; routes machine-checked in its feats.py): each judge earns its
 * feat on the curriculum's route and not on the level's model proof (a feat never happens by playing through).
 */
import { describe, expect, it } from 'vitest';
import { type Line, checkProof } from '../src/core/proof';
import { ALL_LEVELS, levelById, rowToLine } from '../src/levels';
import { ACHIEVEMENTS, type AchievementContext, ECONOMY_LEVELS, GLASS_COLOURS, UNJUDGED, judgeRetro, marksOfWin, pagesOf } from '../src/levels/achievements';
import { winRecord } from '../src/levels/library';
import { VOLUMES } from '../src/levels/volumes';
import type { RecipeId } from '../src/core/recipes';

function listing(src: string): Line[] {
  return src
    .trim()
    .split('\n')
    .map((row) => {
      const [f0, rule, cites] = row.split(' ; ');
      const d = f0!.match(/^\|*/)![0].length;
      const cs = (cites ?? '')
        .split(',')
        .filter(Boolean)
        .map((c) => (c.includes('-') ? (c.split('-').map(Number) as [number, number]) : Number(c)));
      return rowToLine({ d, f: f0!.slice(d).trim(), rule: rule!.trim(), cites: cs });
    });
}
const GRIM: RecipeId[] = ['descension', 'precipitation', 'philosophersStone', 'rebis', 'inversion'];
const feat = (id: string) => ACHIEVEMENTS.find((a) => a.id === id)!;
/** a win on `lid` with these lines: its context, with `marks` (plus this win's own) and `levels` */
function ctx(lid: string, lines: Line[], o: Partial<Omit<AchievementContext, 'marks'>> & { marks?: string[]; glasses?: string[] } = {}): AchievementContext {
  const L = levelById(lid)!;
  expect(checkProof(lines, { orderFree: L.orderFree }), lid).toEqual([]);
  const win = winRecord(lines, { onOffer: [...L.cards, ...GRIM], hint: 0, bookHint: false, day: '2026-12-11' });
  const marks = new Set([...(o.marks ?? []), ...marksOfWin(L, win, lines, { glasses: o.glasses ?? [] })]);
  const { marks: _m, glasses: _g, ...rest } = o;
  return { level: L, win, lines, wins: {}, levels: o.levels ?? {}, deciphered: [], books: [], brightest: 0, ...rest, marks };
}
const model = (lid: string) => levelById(lid)!.solution;

describe('the curriculum’s feats', () => {
  it('24 feats (three of Opus 11), 9 hidden, every one with a judge; and the tome’s ten (Opus 9 and the Opus 10 ladder, three hidden)', () => {
    expect(ACHIEVEMENTS).toHaveLength(34);
    expect(ACHIEVEMENTS.filter((a) => a.hidden)).toHaveLength(12);
    expect(ACHIEVEMENTS.filter((a) => a.group === 'The Tome').map((a) => a.id)).toEqual(['liber-magistri', 'master-old-work', 'full-tome', 'one-lemma-many-doors', 'first-leaves', 'a-folio', 'liber-proprius', 'empty-vessel', 'quod-erat-demonstrandum', 'palimpsest']);
    expect(UNJUDGED).toEqual([]);
    for (const a of ACHIEVEMENTS) expect(a.hidden ? a.kind : 'x', a.id).toBe(a.hidden ? 'hidden' : 'x');
  });

  it('Two Roads to One Inn: 1.4 at par once with a test, once without', () => {
    const noTest = listing(`eme.green & eme.lustrous ; GIVEN
eme.lustrous ; &E ; 1
eme.green ; &E ; 1
eme.lustrous & eme.green ; &I ; 2,3`);
    const c1 = ctx('1.4', model('1.4'));
    expect(feat('two-roads').judge(c1)).toBe(false);
    const c2 = ctx('1.4', noTest, { marks: [...c1.marks] });
    expect(feat('two-roads').judge(c2)).toBe(true);
  });

  it('The Long Way Round: 1.6 through the nested flask on line 1 (the model proof does not)', () => {
    const route = listing(`(rub.red & rub.lustrous) & rub.fire ; GIVEN
rub.fire & rub.lustrous ; GIVEN
rub.red & rub.lustrous ; &E ; 1
rub.lustrous ; &E ; 3
rub.fire ; &E ; 1
rub.lustrous & rub.fire ; &I ; 4,5`);
    expect(feat('long-way-round').judge(ctx('1.6', route))).toBe(true);
    expect(feat('long-way-round').judge(ctx('1.6', model('1.6')))).toBe(false);
  });

  it('Fool’s Gold: 2.4 at par after the Archivist’s note on affirming the consequent', () => {
    expect(feat('fools-gold').judge(ctx('2.4', model('2.4'), { affirmNote: true }))).toBe(true);
    expect(feat('fools-gold').judge(ctx('2.4', model('2.4')))).toBe(false);
  });

  it('Tabula Rasa: 2.5, 3.1 and 6.2 each won without Recall', () => {
    const r25 = listing(`sap.water > (sap.blue > sap.fine) ; GIVEN
sap.water ; TEST
sap.blue > sap.fine ; >E ; 1,2
sap.blue ; TEST
sap.fine ; >E ; 3,4`);
    const r31 = listing(`rub.fire > rub.fine ; BOOK
rub.fire ; TEST
rub.fine ; >E ; 1,2`);
    const r62 = listing(`@moon1 <> sel.white ; BOOK
sel.white ; TEST
@moon1 ; <>E ; 1,2`);
    const a = ctx('2.5', r25);
    const b = ctx('3.1', r31, { marks: [...a.marks] });
    expect(feat('tabula-rasa').judge(b)).toBe(false);
    expect(feat('tabula-rasa').progress!(b)).toEqual([2, 3]);
    expect(feat('tabula-rasa').judge(ctx('6.2', r62, { marks: [...b.marks] }))).toBe(true);
  });

  it('Reading Ahead: ☽Ⅰ first read in 3.4 (its level is 3.8); the marks remember where each sign was read', () => {
    const route = listing(`ame.fire > eme.fine ; GIVEN
eme.green ; RECALL
ame.fire ; RECALL
eme.fine ; >E ; 1,3
ame.lustrous > @moon0 ; BOOK
ame.lustrous ; TEST
@moon0 ; >E ; 5,6
eme.green & eme.fine ; &I ; 2,4`);
    const L = levelById('3.4')!;
    const win = winRecord(route, { onOffer: L.cards, hint: 0, bookHint: false });
    const marks = new Set(marksOfWin(L, win, route, { newlyRead: ['moon0'] }));
    expect(marks.has('read:moon0:3.4')).toBe(true);
    expect(feat('reading-ahead').judge({ ...ctx('3.4', route), marks })).toBe(true);
    // read in its own level: no feat
    expect(feat('reading-ahead').judge({ ...ctx('3.8', model('3.8')), marks: new Set(['read:moon0:3.8']) })).toBe(false);
  });

  it('By Hand: 4.7 with three Recalls and two Conjunctions, not the recall-several model', () => {
    const route = listing(`(cit.yellow & cit.sun & cit.fire) > @mercury0 ; BOOK
cit.yellow ; RECALL
cit.sun ; RECALL
cit.fire ; RECALL
cit.yellow & cit.sun ; &I ; 2,3
cit.yellow & cit.sun & cit.fire ; &I ; 5,4
@mercury0 ; >E ; 1,6`);
    expect(feat('by-hand').judge(ctx('4.7', route))).toBe(true);
    expect(feat('by-hand').judge(ctx('4.7', model('4.7')))).toBe(false);
  });

  it('Every Door: both wrong doors of 5.7 opened (in any attempts), then a win', () => {
    expect(feat('every-door').judge(ctx('5.7', model('5.7'), { marks: ['door:5.7:0'] }))).toBe(false);
    expect(feat('every-door').judge(ctx('5.7', model('5.7'), { marks: ['door:5.7:0', 'door:5.7:1'] }))).toBe(true);
  });

  it('Seven Glasses: all seven colours held up on winning attempts', () => {
    const six = GLASS_COLOURS.slice(0, 6);
    const c = ctx('5.1', model('5.1'), { glasses: six });
    expect(feat('seven-glasses').judge(c)).toBe(false);
    expect(feat('seven-glasses').progress!(c)).toEqual([6, 7]);
    expect(feat('seven-glasses').judge(ctx('5.1', model('5.1'), { marks: [...c.marks], glasses: ['black'] }))).toBe(true);
  });

  it('The Raven Revisited: 5.9 and 5.10 in two lines each with Inversion', () => {
    const a = ctx('5.9', listing(`~(sel.lustrous + sel.glows) ; GIVEN
~sel.lustrous & ~sel.glows ; DEM ; 1`));
    expect(feat('raven-revisited').judge(a)).toBe(false);
    const b = ctx('5.10', listing(`~sel.sun + ~sel.stars ; GIVEN
~(sel.sun & sel.stars) ; DEM ; 1`), { marks: [...a.marks] });
    expect(feat('raven-revisited').judge(b)).toBe(true);
  });

  it('Descent without Fire: 6.7 at par with no Calcination', () => {
    // Workbench v2: Sublimation takes two alembics (6.7's par is provisional, 14, until the curriculum's v2 export)
    const route = listing(`gol.water <> gol.cold ; BOOK
|~gol.water ; AS
||gol.cold ; AS
||gol.water ; <>E ; 1,3
|gol.cold > gol.water ; >I ; 3-4
|~gol.cold ; MT ; 5,2
~gol.water > ~gol.cold ; >I ; 2-6
|~gol.cold ; AS
||gol.water ; AS
||gol.cold ; <>E ; 1,9
|gol.water > gol.cold ; >I ; 9-10
|~gol.water ; MT ; 11,8
~gol.cold > ~gol.water ; >I ; 8-12
~gol.water <> ~gol.cold ; <>I ; 7,13`);
    expect(route).toHaveLength(levelById('6.7')!.par);
    expect(feat('descent-without-fire').judge(ctx('6.7', route))).toBe(true);
    expect(feat('descent-without-fire').judge(ctx('6.7', model('6.7')))).toBe(false);
  });

  it('The Blotted Page: 7.3 at par with a second wet line', () => {
    const route = listing(`gol.nail ; CLAIM
hon.s3.lion <> gol.nail ; GIVEN
hon.s3.stag <> gol.yellow ; GIVEN
hon.s3.stag > hon.s3.lion ; GIVEN
gol.yellow ; RECALL
hon.s3.stag ; <>E ; 3,5
hon.s3.lion ; >E ; 4,6
gol.nail & gol.yellow ; &I ; 1,5
gol.nail ; <>E ; 2,7`);
    const c = ctx('7.3', route);
    expect(c.win.dashed).toBe(2);
    expect(feat('blotted-page').judge(c)).toBe(true);
    expect(feat('blotted-page').judge(ctx('7.3', model('7.3')))).toBe(false);
  });

  it('The Full Roll: 7.12 with all four masks settled on top-level lines', () => {
    const route = listing(`hon.s9.unicorn + hon.s9.stag ; GIVEN
hon.s9.dragon <> eme.red ; OATH
hon.s9.unicorn <> hon.s9.dragon ; OATH
hon.s9.stag <> gol.sun ; OATH
hon.s9.lion <> ~hon.s9.unicorn ; OATH
~eme.red ; VTEST
|hon.s9.dragon ; AS
|eme.red ; <>E ; 2,7
|# ; ~E ; 8,6
~hon.s9.dragon ; ~I ; 7-9
|hon.s9.unicorn ; AS
|hon.s9.dragon ; <>E ; 3,11
|# ; ~E ; 12,10
~hon.s9.unicorn ; ~I ; 11-13
hon.s9.lion ; <>E ; 5,14
|hon.s9.unicorn ; AS
|# ; ~E ; 16,14
|hon.s9.stag ; X ; 17
|hon.s9.stag ; AS
|hon.s9.stag ; R ; 19
hon.s9.stag ; +E ; 1,16-18,19-20
gol.sun ; <>E ; 4,21
gol.sun & ~hon.s9.dragon ; &I ; 22,10`);
    expect(feat('full-roll').judge(ctx('7.12', route))).toBe(true);
    expect(feat('full-roll').judge(ctx('7.12', model('7.12')))).toBe(false);
  });

  it('One Drop: 8.9 with one Rectification, on the last line (Glivenko); the model proof goes further on the dry way', () => {
    const route = listing(`~(lod.black > lod.moon) ; GIVEN
|~(lod.black & ~lod.moon) ; AS
||lod.moon ; AS
|||lod.black ; AS
|||lod.moon ; R ; 3
||lod.black > lod.moon ; >I ; 4-5
||# ; ~E ; 6,1
|~lod.moon ; ~I ; 3-7
||lod.black ; AS
||lod.black & ~lod.moon ; &I ; 9,8
||# ; ~E ; 10,2
|~lod.black ; ~I ; 9-11
||lod.black ; AS
||# ; ~E ; 13,12
||lod.moon ; X ; 14
|lod.black > lod.moon ; >I ; 13-15
|# ; ~E ; 16,1
~~(lod.black & ~lod.moon) ; ~I ; 2-17
lod.black & ~lod.moon ; DNE ; 18`);
    expect(feat('one-drop').judge(ctx('8.9', route))).toBe(true);
    expect(feat('one-drop').judge(ctx('8.9', model('8.9')))).toBe(false);
  });

  it('Two Ways: 8.6 once with Rectification and no Grimoire (its model), once with Rebis', () => {
    const a = ctx('8.6', model('8.6'));
    expect(a.marks.has('ways:dne')).toBe(true);
    expect(feat('two-ways').judge(a)).toBe(false);
    expect(feat('two-ways').judge({ ...a, marks: new Set([...a.marks, 'ways:rebis']) })).toBe(true);
  });

  it('The Whole Grimoire, Economy of the Stone, Ex Libris, The Untitled Book, Dummett’s Choice, Magnum Opus', () => {
    const c = ctx('1.1', model('1.1'));
    expect(feat('whole-grimoire').judge({ ...c, marks: new Set(GRIM.map((g) => `grim:${g}`)) })).toBe(true);
    const under = Object.fromEntries(ECONOMY_LEVELS.map((id) => [id, { stars: 3, bestLines: levelById(id)!.par - 1 }]));
    expect(feat('economy-of-the-stone').judge({ ...c, levels: under })).toBe(true);
    expect(feat('economy-of-the-stone').judge({ ...c, levels: { ...under, '8.10': { stars: 3, bestLines: levelById('8.10')!.par } } })).toBe(false);
    const pages = VOLUMES.filter((v) => v.opus <= 8).flatMap((v) => v.pages.map((p) => `page:${p.id}`));
    expect(pages).toHaveLength(51);
    expect(feat('ex-libris').judge({ ...c, marks: new Set(pages) })).toBe(true);
    expect(feat('ex-libris').judge({ ...c, marks: new Set(pages.slice(1)) })).toBe(false);
    const atPar = Object.fromEntries(ALL_LEVELS.map((l) => [l.id, { stars: 3, bestLines: l.par }]));
    expect(feat('untitled-book').judge({ ...c, levels: atPar })).toBe(true);
    expect(feat('dummetts-choice').judge({ ...c, levels: atPar })).toBe(true);
    expect(feat('magnum-opus').judge({ ...c, levels: atPar })).toBe(true);
    const { 'B.1': _b, ...noSecret } = atPar;
    expect(feat('magnum-opus').judge({ ...c, levels: noSecret })).toBe(true); // B.1 is not one of the eight Opera
    expect(feat('magnum-opus').judge({ ...c, levels: { ...noSecret, '4.5': { stars: 2, bestLines: 11 } } })).toBe(false);
    // an old save: the feats the stars alone decide
    expect(Object.keys(judgeRetro({}, atPar, '2026-12-11')).sort()).toEqual(['dummetts-choice', 'magnum-opus', 'untitled-book']);
  });

  it('Another Page: 3.5 through a page its book hint does not show; every page a win copies is marked', () => {
    const route = listing(`(cit.fire & cit.yellow) > @sun1 ; BOOK
cit.fire ; RECALL
cit.yellow ; RECALL
cit.fire & cit.yellow ; &I ; 2,3
|cit.file ; AS
|@sun1 ; >E ; 1,4
cit.file > @sun1 ; >I ; 5-6`);
    const c = ctx('3.5', route);
    expect(pagesOf(levelById('3.5')!, route)).toEqual(['3.i']);
    expect(c.marks.has('page:3.i')).toBe(true);
    expect(feat('another-page').judge(c)).toBe(true);
    expect(feat('another-page').judge(ctx('3.5', model('3.5')))).toBe(false);
  });

  it('no feat happens on a plain run through every model proof (at par, three stars)', () => {
    for (const L of ALL_LEVELS) {
      const c = ctx(L.id, L.solution);
      for (const a of ACHIEVEMENTS.filter((x) => !['two-schools', 'untitled-book', 'dummetts-choice', 'magnum-opus', 'economy-of-the-stone', 'whole-grimoire'].includes(x.id)))
        expect(a.judge(c), `${a.id} on ${L.id}`).toBe(false);
    }
  });
});
