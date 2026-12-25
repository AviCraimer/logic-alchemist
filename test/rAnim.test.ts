import { describe, expect, it } from 'vitest';
import { type Apart, type Dst, type Played, type Src, type Stage, PROJ, RA_BRING_MS, RA_CSS, RA_FALL_MS, RA_MS, RA_PUT_AWAY_MS, RA_TAIL_MS, boxIn, inView, settle, conjunctionOverlay, dissolutionOverlay, pelicanOverlay, plain, projectionOverlay, retortsOverlay, sepAt, separationOverlay, takeApart } from '../src/art/rAnim';
import { SHEET, nodeOf, svgFor } from '../src/art/vessels';
import { LEVELS, RAW_LEVELS, parseC } from '../src/levels';

/** every element of a drawing, in any order */
/** (the stones' and tags' own clip paths take a fresh id each time they are drawn) */
const same = (m: string) => m.replace(/(id="|url\(#|href="#)([A-Za-z_-]+)\d+/g, '$1$2');
const bits = (m: string) => (same(m).match(/<(?!\/)[^>]+>/g) ?? []).filter((x) => !x.startsWith('<g') && !x.startsWith('<svg')).sort();
const inner = (m: string) => m.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
const stage: Stage = { width: 400, height: 2000, band: [100, 800], row: { x: 8, y: 600, w: 380, h: 80 }, port: { x: 60, y: 606, w: 300, h: 70 } };
const at = (f: string, y: number, flat: boolean | 'bind' = false): Src & Dst => ({ apart: takeApart(nodeOf(parseC(f), flat), SHEET), frame: { x: 60, y, k: 1 } });

describe('takeApart', () => {
  it('puts every statement of the curriculum back together as the row draws it', () => {
    let n = 0;
    for (const L of LEVELS) {
      const raw = RAW_LEVELS.find((r) => r.id === L.id)!;
      for (const s of new Set([raw.goal, ...raw.given, ...raw.book, ...raw.proof.map((r) => r.f)])) {
        let f;
        try {
          f = parseC(s);
        } catch {
          continue; // (a workbook has no goal; the Alkahest row is not a statement)
        }
        const node = nodeOf(f, L.orderFree);
        const whole = svgFor(node, SHEET);
        const a = takeApart(node, SHEET);
        expect([a.w, a.h], `${L.id} ${s}`).toEqual([whole.w, whole.h]);
        expect(bits(a.shell + a.parts.map((p) => p.markup).join('') + (a.seal?.markup ?? '')), `${L.id} ${s}`).toEqual(bits(plain(inner(whole.markup))));
        if (a.parts.length) n++;
      }
    }
    expect(n).toBeGreaterThan(300);
  });
  it('names the working parts each animation needs', () => {
    expect(Object.keys(at('sap.blue & rub.red', 0).apart.at).sort()).toEqual(['bulb', 'neck', 'seal']);
    expect(Object.keys(at('cit.yellow & cit.sun & cit.fire', 0, true).apart.at).sort()).toEqual(['bulb', 'neck', 'seal']);
    expect(Object.keys(at('cit.fire > cit.fine', 0).apart.at).sort()).toEqual(['beak', 'flame', 'flask1', 'flask2', 'head', 'seal']);
    expect(Object.keys(at('pyr.base + pyr.fine', 0).apart.at).sort()).toEqual(['bulbs', 'seal']);
    expect(at('sap.blue', 0).apart.parts).toHaveLength(0);
  });
  it('leaves nothing in a copy that the game could light or find', () => {
    const a: Apart = at('A x (x.fire > x.hot)', 0).apart;
    expect(a.whole).not.toMatch(/qhalo|qhit/);
  });
});

describe('the six overlays', () => {
  const made = at('sap.blue & rub.red', 620);
  const all: [string, Played][] = [
    ['conjunction', conjunctionOverlay({ stage, args: [at('sap.blue', 200), at('rub.red', 300)], made })],
    ['separation', separationOverlay({ stage, flask: at('sap.blue & rub.red', 200), pick: 1, made: at('rub.red', 620) })],
    ['projection', projectionOverlay({ stage, alembic: at('cit.fire > cit.fine', 200), fact: { x: 60, y: 400, w: 40, h: 34 }, made: at('cit.fine', 620) })],
    ['pelican', pelicanOverlay({ stage, from: at('cit.sun', 200), made: at('cit.sun', 620) })],
    ['dissolution', dissolutionOverlay({ stage, from: at('pyr.base', 300), made: at('pyr.base + pyr.fine', 620), side: 0 })],
    ['twinRetorts', retortsOverlay({ stage, seals: [{ x: 80, y: 500, w: 90, h: 44 }, { x: 230, y: 500, w: 90, h: 44 }], chain: { x: 180, y: 512, w: 40, h: 20 }, stacked: false, grow: 0.8, made: at('cit.sun', 620) })],
    ['twinRetorts, stacked', retortsOverlay({ stage, seals: [{ x: 250, y: 400, w: 90, h: 44 }, { x: 250, y: 480, w: 90, h: 44 }], chain: { x: 285, y: 446, w: 20, h: 34 }, stacked: true, grow: 0.8, made: at('cit.sun', 620) })],
  ];
  it.each(all)('%s: plain markup, in budget, every class has its keyframes', (name, p) => {
    // (nothing of the overlay's own has an id: only the game's property tags, which take a fresh one per drawing)
    expect(same(p.markup).replace(/\sid="[A-Za-z_-]+"|url\(#[A-Za-z_-]+\)/g, '')).not.toMatch(/\sid=|<text|<image|url\(/);
    expect(p.markup).not.toMatch(/NaN|undefined|Infinity/);
    expect(p.ms).toBeGreaterThanOrEqual(800);
    expect(p.ms).toBeLessThanOrEqual(1800);
    const key = name.split(',')[0] as keyof typeof RA_MS;
    expect(Math.abs(p.ms - RA_MS[key])).toBeLessThanOrEqual(150);
    for (const c of new Set(p.markup.match(/class="ra-[a-z]+/g)?.map((x) => x.slice(7)))) if (c !== 'ra-ov') expect(RA_CSS, c).toContain(`.${c}`);
  });
  it('is deterministic', () => {
    expect(same(conjunctionOverlay({ stage, args: [at('sap.blue', 200), at('rub.red', 300)], made }).markup)).toBe(same(all[0]![1].markup));
  });
  it('an argument out of view comes down on a plate, and the animation takes a little longer', () => {
    const far = projectionOverlay({ stage, alembic: at('cit.fire > cit.fine', -400), made: at('cit.fine', 620) });
    expect(far.markup).toContain('ra-bring');
    expect(far.plate).toBeDefined();
    expect(far.ms).toBe(all[2]![1].ms + RA_BRING_MS);
    expect(far.ms).toBeLessThanOrEqual(2000);
    expect(all[2]![1].plate).toBeUndefined();
  });
  it('a flask argument on an order-free level gives up its facts one by one', () => {
    const p = conjunctionOverlay({ stage, args: [at('cit.yellow & cit.sun', 200, true), at('cit.fire', 300, true)], made: at('cit.yellow & cit.sun & cit.fire', 620, true) });
    expect(p.markup.match(/class="ra-fx"/g)).toHaveLength(3);
  });
  it('on the goal box nothing is drawn over the goal but what falls in and the seal', () => {
    const p = conjunctionOverlay({ stage: { ...stage, goal: true }, args: [at('sap.blue', 200), at('rub.red', 300)], made });
    expect(p.markup).not.toMatch(/ra-shell|ra-ring"/);
    expect(p.markup).toContain('ra-stamp');
  });
  it('styles.css holds the same keyframes, line for line', async () => {
    const fs: { readFileSync: (p: string, e: string) => string } = await import('node:' + 'fs');
    const css = fs.readFileSync('src/styles.css', 'utf8');
    for (const rule of RA_CSS.trim().split('\n')) expect(css).toContain(rule);
  });
});

describe('Separation: the part comes out of the neck and falls past the outside of the glass', () => {
  /** does the copy (w × h, top left at p) touch the bulb of the flask? */
  const touches = (p: readonly [number, number], w: number, h: number, bulb: number[]) => {
    const [cx, cy, rx, ry] = bulb as [number, number, number, number];
    const px = Math.min(Math.max(cx, p[0]), p[0] + w);
    const py = Math.min(Math.max(cy, p[1]), p[1] + h);
    return ((px - cx) / rx) ** 2 + ((py - cy) / ry) ** 2 < 1;
  };
  const cases: [string, string, number, string, boolean | 'bind'][] = [
    ['a flask of two, the first fact', 'sap.blue & rub.red', 0, 'sap.blue', false],
    ['a flask of two, the second fact', 'sap.blue & rub.red', 1, 'rub.red', false],
    ['a flask of three, the middle fact', 'cit.yellow & cit.sun & cit.fire', 1, 'cit.sun', true],
    ['a flask of three, the last fact', 'cit.yellow & cit.sun & cit.fire', 2, 'cit.fire', true],
  ];
  // the new step right under the flask (rows are never closer than this: 121 px from picture to picture; 141 on a phone
  // with its line of words), and a few steps further down
  for (const below of [321, 341, 620]) {
    it.each(cases)(`%s (new step at ${below}): never over the body of the flask on its way down`, (_n, flask, pick, part, flat) => {
      const src = at(flask, 200, flat);
      const made = at(part, below, flat);
      const p = separationOverlay({ stage: { ...stage, row: { x: 8, y: below - 8, w: 380, h: 60 }, port: { x: 50, y: below, w: 340, h: 50 } }, flask: { ...src, port: { x: 50, y: 200, w: 340, h: 90 } }, pick, made });
      const path = p.path!;
      expect(path.side).toBe(-1); // the new step's picture stands under the left of the flask: over the left shoulder
      const b = boxIn(src.frame, { x: 0, y: 0, w: 1, h: 1 });
      const bulb = src.apart.at.bulb!.map((v, i) => (i === 0 ? b.x + v : i === 1 ? b.y + v : v));
      const [w, h] = [made.apart.w, made.apart.h - made.apart.top];
      for (let ms = path.at; ms <= path.at + path.t; ms += 2) {
        const at2 = sepAt(path, ms);
        expect(touches(at2, w, h, bulb), `${ms} ms: ${at2}`).toBe(false);
        expect(at2[0]).toBeGreaterThanOrEqual(2);
        expect(at2[0] + w).toBeLessThanOrEqual(stage.width);
      }
      // it starts over the neck and ends in the new step
      expect(sepAt(path, path.at)).toEqual([path.up[0], path.up[1]]);
      const end = sepAt(path, path.at + path.t);
      expect(end[0]).toBeCloseTo(path.dest[0], 3);
      expect(end[1]).toBeCloseTo(path.dest[1], 3);
      expect(path.up[1] + h).toBeLessThanOrEqual(b.y + src.apart.at.neck![1]! + 0.01); // clear of the neck's lip before it goes sideways
    });
  }
  const sep = (x: number, portW = 340, flask = 'sap.blue & rub.red', pick = 1, part = 'rub.red') => {
    const src = { ...at(flask, 200), frame: { x, y: 200, k: 1 } };
    return separationOverlay({ stage: { ...stage, port: { x: x - 10, y: 606, w: portW, h: 70 } }, flask: { ...src, port: { x: x - 10, y: 200, w: portW, h: 90 } }, pick, made: { ...at(part, 620), frame: { x, y: 620, k: 1 } } });
  };
  it('draws the flask open while it plays: the seal lifts and settles, the chosen fact glows, and the row’s own picture waits', () => {
    const p = sep(60);
    expect(p.apart).toBe(true);
    expect(p.markup.match(/class="ra-lift"/g)).toHaveLength(1);
    expect(p.markup.match(/class="ra-pick"/g)).toHaveLength(1);
    expect(p.markup).toContain('ra-over');
    expect(p.markup).not.toContain('ra-gone');
    expect(p.ms).toBe(RA_MS.separation);
  });
  it('goes over the other shoulder when the copy has no room on the new step’s side', () => {
    expect(sep(60).path!.side).toBe(-1);
    expect(sep(22).path!.side).toBe(1);
  });
  it('with no room on either side (a flask wider than its row) it drops behind the flask and is seen again under it', () => {
    const p = sep(22, 90);
    expect(p.path!.side).toBe(0);
    expect(p.markup).toContain('ra-gone');
    expect(p.markup).not.toContain('ra-over');
    expect(p.ms).toBe(RA_MS.separation);
  });
  it('a flask out of view comes down on a plate, open, and the row’s own picture is left alone', () => {
    const p = separationOverlay({ stage, flask: at('sap.blue & rub.red', -400), pick: 0, made: at('sap.blue', 620) });
    expect(p.plate).toBeDefined();
    expect(p.apart).toBe(false);
    expect(p.markup.indexOf('ra-lift')).toBeGreaterThan(p.markup.indexOf('ra-bring'));
    expect(p.ms).toBe(RA_MS.separation + RA_BRING_MS);
    // (its plate leaves as it always did: only Projection's is put away gently)
    expect(p.markup).not.toContain('ra-put');
    expect(p.plate!.gentle).toBe(false);
  });
});

describe('Projection: the steam has a run of its own, and the contents wait for it', () => {
  const made = at('cit.fine', 620);
  /** when a thing starts (its --d, ms): the first element of that class */
  const starts = (m: string, cls: string) => Number(new RegExp(`class="${cls}" style="[^"]*--d:(\\d+)ms`).exec(m)?.[1] ?? NaN);
  const near = projectionOverlay({ stage, alembic: at('cit.fire > cit.fine', 200), made });
  it('reads in order: flame, steam gathers in the head, runs the beak, bursts in the receiver, the contents move', () => {
    const m = near.markup;
    const [flame, gather, run, cloud, push] = ['ra-flare', 'ra-gather', 'ra-run', 'ra-cloud', 'ra-push'].map((c) => starts(m, c));
    expect(flame).toBe(0);
    expect(gather).toBeGreaterThan(flame!);
    expect(run).toBe(PROJ.steamAt);
    expect(run).toBeGreaterThan(gather!);
    expect(cloud).toBeGreaterThan(run!);
    // the contents do not move before the steam arrives
    expect(push).toBe(PROJ.steamAt + PROJ.run);
    expect(PROJ.run).toBeGreaterThanOrEqual(500);
    expect(near.ms).toBe(RA_MS.projection);
  });
  it('is steam, not dots: a lit tube from the head to the receiver’s mouth, a soft front on it, curls left behind, the seal over it', () => {
    const m = near.markup;
    expect(m.match(/class="ra-run"/g)).toHaveLength(1);
    expect(m.match(/class="ra-front"/g)).toHaveLength(1);
    expect(m.match(/class="ra-wisp"/g)).toHaveLength(4);
    expect(m.match(/class="ra-lid"/g)).toHaveLength(1);
    expect(m).not.toMatch(/ra-puff|ra-streak/);
    // the front and the lit tube run together
    expect(starts(m, 'ra-front')).toBe(starts(m, 'ra-run'));
    // the tube is lit over its whole length, wider than a hair on the smallest alembic
    const bar = /class="ra-run"[^>]* width="([\d.]+)" height="([\d.]+)"/.exec(m)!;
    const [x0, y0, x1, y1] = at('cit.fire > cit.fine', 200).apart.at.beak!;
    expect(Number(bar[1])).toBeCloseTo(Math.hypot(x1! - x0!, y1! - y0!), 0);
    expect(Number(bar[2])).toBeGreaterThanOrEqual(8);
  });
  it('an alembic out of view: its plate stays through the steam, the burst and the jump, and is put away gently once the contents are well on their way', () => {
    const far = projectionOverlay({ stage, alembic: at('cit.fire > cit.fine', -400), made });
    const t0 = RA_BRING_MS;
    expect(starts(far.markup, 'ra-flare')).toBe(t0);
    expect(starts(far.markup, 'ra-run')).toBe(t0 + PROJ.steamAt);
    const [burst, push] = [starts(far.markup, 'ra-cloud'), starts(far.markup, 'ra-push')];
    const leave = far.plate!.leave;
    // not while anything is still happening on the alembic: the cloud (380 ms), the ring (440 ms), the jump (160 ms)
    expect(leave).toBeGreaterThanOrEqual(burst! + 440);
    expect(leave).toBeGreaterThanOrEqual(push! + 160 + 100);
    // the contents have been falling for a good while by then
    expect(leave).toBeGreaterThanOrEqual(far.fallAt! + 280);
    // gently, and done before the overlay goes; the ring on the new step does not wait for it
    expect(far.markup).toContain('class="ra-bring ra-put"');
    expect(far.plate!.gentle).toBe(true);
    expect(RA_PUT_AWAY_MS).toBeGreaterThanOrEqual(400);
    expect(RA_CSS).toMatch(new RegExp(`\\.ra-bring\\.ra-put[^}]*ra-leave ${RA_PUT_AWAY_MS}ms `));
    expect(leave + RA_PUT_AWAY_MS).toBeLessThanOrEqual(far.ms);
    expect(far.ms).toBe(far.fallAt! + RA_FALL_MS + RA_TAIL_MS);
  });
  it('in view, nothing on the alembic is cut short when the contents start to fall', () => {
    const fall = near.fallAt!;
    // the flame (1150 ms), the cloud and the ring all play out inside the animation, after the fall has begun
    expect(RA_CSS).toMatch(/\.ra-flare \{ animation: ra-flare 1150ms /);
    expect(starts(near.markup, 'ra-flare') + 1150).toBeGreaterThan(fall);
    expect(starts(near.markup, 'ra-cloud') + 440).toBeLessThan(near.ms);
    expect(starts(near.markup, 'ra-flare') + 1150).toBeLessThan(near.ms);
  });
});

describe('in view: all of the vessel, where the proof settles (short screens)', () => {
  const alembic = at('cit.fire > cit.fine', 0).apart;
  const H = alembic.h;
  const band = (top: number, bottom: number): Stage => ({ ...stage, band: [top, bottom] });
  it('a vessel half under the top of the proof is NOT in view, nor one that reaches under the dock', () => {
    const st = band(100, 500);
    expect(inView(alembic, { x: 60, y: 100, k: 1 }, st)).toBe(true);
    expect(inView(alembic, { x: 60, y: 500 - H, k: 1 }, st)).toBe(true);
    // its head and beak are the part that is hidden: this is the lead’s screenshot (level 2.4 on a 393 × 690 screen)
    expect(inView(alembic, { x: 60, y: 100 - H / 2, k: 1 }, st)).toBe(false);
    expect(inView(alembic, { x: 60, y: 99, k: 1 }, st)).toBe(false);
    expect(inView(alembic, { x: 60, y: 500 - H + 1, k: 1 }, st)).toBe(false);
  });
  it('Projection on a half-hidden alembic plays on a plate, the proof dimmed behind it', () => {
    const p = projectionOverlay({ stage: band(100, 500), alembic: at('cit.fire > cit.fine', 100 - H / 2), made: { ...at('cit.fine', 440) } });
    expect(p.plate).toBeDefined();
    expect(p.markup).toContain('class="ra-dim ra-put"');
    expect(p.markup.indexOf('ra-dim')).toBeLessThan(p.markup.indexOf('ra-bring'));
    // in view: no plate, nothing dimmed
    const q = projectionOverlay({ stage: band(100, 500), alembic: at('cit.fire > cit.fine', 110), made: { ...at('cit.fine', 440) } });
    expect(q.plate).toBeUndefined();
    expect(q.markup).not.toContain('ra-dim');
  });
  it('Separation on a half-hidden flask plays on a plate; in view it is as it was', () => {
    const flask = at('sap.blue & rub.red', 0).apart;
    const far = separationOverlay({ stage: band(100, 500), flask: at('sap.blue & rub.red', 100 - flask.h / 2), pick: 0, made: at('sap.blue', 440) });
    expect(far.plate).toBeDefined();
    expect(far.apart).toBe(false);
    const near = separationOverlay({ stage: band(100, 500), flask: at('sap.blue & rub.red', 160), pick: 0, made: at('sap.blue', 440) });
    expect(near.plate).toBeUndefined();
    expect(near.ms).toBe(RA_MS.separation);
  });

  // screen heights as the game lays them out on a phone: a 50 px bar above the proof, a 194 px dock once the card is down
  const screen = (h: number): [number, number] => [50 + 6, h - 194 - 10];
  // level 2.4 as the lead had it: the alembic (121 px) half under the bar, two rows between, the new step 60 px tall
  const lead = { step: [349, 409] as const, wants: [[-6 - 4, 115 + 6]] as const, lim: [-223, 0] as const, plate: 161 };
  it('the lead’s case, 690 px tall: the proof comes down just far enough to show the whole alembic with the new step', () => {
    const s = settle({ band: screen(690), ...lead });
    expect(s.shown).toBe(0);
    expect(s.by).toBe(-10 - 56); // the alembic’s top to the top of the band, and no further
    expect(lead.step[1] - s.by).toBeLessThanOrEqual(screen(690)[1]);
  });
  it('the same proof at 640 px: the two do not fit, so the new step stays where it is and the alembic comes on a plate', () => {
    for (const h of [640, 600, 568]) {
      const s = settle({ band: screen(h), ...lead, step: h === 568 ? [300, 360] : lead.step });
      expect(s.shown, String(h)).toBe(-1);
      expect(s.by, String(h)).toBe(0);
    }
    expect(settle({ band: screen(844), ...lead }).shown).toBe(0);
  });
  it('moves the proof as little as it can: not at all when everything is in view', () => {
    expect(settle({ band: [56, 486], step: [300, 360], wants: [[80, 201]], lim: [-500, 500] })).toEqual({ by: 0, shown: 0 });
    // the new step under the dock: up just far enough, and the vessel is still in view
    expect(settle({ band: [56, 486], step: [470, 530], wants: [[120, 241]], lim: [-500, 500] })).toEqual({ by: 44, shown: 0 });
    // …unless that would push the vessel under the bar: then it cannot be shown
    expect(settle({ band: [56, 486], step: [520, 580], wants: [[60, 181]], lim: [-500, 500] })).toEqual({ by: 94, shown: -1 });
  });
  it('takes the most wanted region that fits: Separation’s flask with the room above its neck, else the flask alone', () => {
    const step = [400, 460] as const;
    expect(settle({ band: [56, 486], step, wants: [[100 - 42, 193], [98, 193]], lim: [-500, 500] }).shown).toBe(0);
    const tight = settle({ band: [56, 436], step: [380, 430], wants: [[60 - 42, 153], [58, 153]], lim: [-500, 500] });
    expect(tight.shown).toBe(1);
    expect(tight.by).toBe(0);
  });
  it('never asks for a scroll the proof cannot make', () => {
    // at the top of the proof already: the vessel under the bar cannot be brought down
    expect(settle({ band: [56, 486], step: [300, 360], wants: [[20, 141]], lim: [0, 400] })).toEqual({ by: 0, shown: -1 });
    // at the end of the proof: the new step comes as far up as it can
    expect(settle({ band: [56, 486], step: [520, 580], wants: [], lim: [-300, 40] }).by).toBe(40);
  });
  it('a plate stands under the top of the band: the new step keeps clear of it where the proof can move', () => {
    // the new step would be under the plate (161 px): the proof comes down until the step stands at the bottom of the band
    expect(settle({ band: [56, 436], step: [150, 210], wants: [[-300, -179]], lim: [-400, 300], plate: 161 })).toEqual({ by: 210 - 436, shown: -1 });
    // already clear of it: nothing moves
    expect(settle({ band: [56, 436], step: [300, 360], wants: [[-300, -179]], lim: [-400, 300], plate: 161 }).by).toBe(0);
  });
  it('a new step taller than the screen shows its top (the neck and the seal are there)', () => {
    expect(settle({ band: [56, 436], step: [300, 760], wants: [], lim: [-400, 900] }).by).toBe(300 - 56);
  });
  it('a wait for the proof to settle moves every beat by the same amount, and nothing else', () => {
    const st = band(100, 800);
    const sep = (hold?: number) => separationOverlay({ stage: st, flask: at('sap.blue & rub.red', 200), pick: 1, made: at('rub.red', 620), hold });
    expect(sep(240).ms).toBe(sep().ms + 240);
    expect(same(sep(0).markup)).toBe(same(sep().markup));
    const proj = (hold?: number) => projectionOverlay({ stage: st, alembic: at('cit.fire > cit.fine', 200), made: at('cit.fine', 620), hold });
    expect(proj(240).ms).toBe(proj().ms + 240);
    const ret = (hold?: number) => retortsOverlay({ stage: st, seals: [{ x: 250, y: 400, w: 90, h: 44 }, { x: 250, y: 480, w: 90, h: 44 }], chain: { x: 285, y: 446, w: 20, h: 34 }, stacked: true, grow: 0.8, made: at('cit.sun', 620), hold });
    expect(ret(240).ms).toBe(ret().ms + 240);
    expect(same(ret(0).markup)).toBe(same(ret().markup));
    expect(ret(240).markup).toContain('--h:240ms');
  });
});

