/**
 * The Archivist's notes: the first-run tutorial (Opus 1, levels 1.1–1.3), the one-slip tips for
 * later new moves, and the "How it works" worked examples on the recipe cards.
 * Design: TUTORIAL-DESIGN.md (§4 steps and copy, §5 engine, §7 later moves, §8 memory, §11 data).
 *
 * Everything here is state-driven: a step is done when the game state says so, never because an
 * event fired, so Undo brings earlier steps back and going ahead of the tutorial skips them.
 * The copy uses a tiny markup: **bold**, *italic*, [tri] / [sq] for the card shapes (read
 * "triangle" and "square"), {row} for the line bound to △.
 *
 * House rule: a coach mark never points at a proof row before it is tapped. The anchor type has
 * no row option, so pointing at a row is a type error (and the data is tested as well).
 */
import { FIX_CARD, VOL_CARD } from '../art/q11Copy';
import { type Formula, eqFor, equals } from '../core/formula';
import type { GameState } from '../core/game';
import { hiddensOf } from '../core/pouches';
import type { Line } from '../core/proof';
import { type RecipeId, shownCard } from '../core/recipes';
import { FAMILY_NAME, INSTRUMENT } from '../core/world';
import type { Progress, Session } from '../state/store';
import { ALL_LEVELS, type LevelDef, parseC } from './index';
import { type Spot, type SpotId, activeSpots, introducedInstruments } from './whatsNew';

// ---------------------------------------------------------------- anchors
/**
 * Where a coach mark points: `[data-coach="…"]` on a real element.
 * Deliberately no `row:*` option (house rule: rows are never pointed at before they are tapped).
 */
export type CoachAnchor =
    | 'goal'
    | 'sheet'
    | 'bench'
    | `bench:${string}`
    | 'top:undo'
    | 'top:hint'
    | `rail:${RecipeId}`
    | 'rail:laws'
    | 'card'
    | `card:slot:${number}`
    | 'card:make'
    | 'card:close'
    | 'card:howto'
    | 'test:material'
    | 'test:instrument'
    | 'test:value'
    | 'test:add'
    | 'test:close'
    | 'win:stars'
    | 'seal:wax'
    | 'twin:head'
    | 'mirror:head'
    | 'card:switch'
    | 'picker'
    /** docked in the open dialog, under its title (Opus 11's pickers): it takes its own room and covers nothing */
    | 'dialog'
    | 'speech'
    | 'oath'
    | 'copy'
    /** Workbench v2: the dry/wet coin on the proof's "still to prove" line */
    | 'coin'
    /** a line on the sheet (by its index): the swapped-flask tip points at the line just made */
    | `line:${number}`;

/** what a step's predicates can see */
export interface CoachCtx {
    L: LevelDef;
    st: GameState;
    s: Session;
    p: Progress;
    /** a top-level line equals this fact (curriculum notation, e.g. 'sap.blue') */
    has: (f: string) => boolean;
    /** the line written last */
    last: () => Line | undefined;
    /** the last line is the goal's flask with its two sides swapped */
    lastIsSwappedGoal: () => boolean;
    /** the Test dialog is open and showing a result */
    testResultShowing: boolean;
    /** the Test dialog is open with a material chosen */
    materialChosen: boolean;
    acked: (id: string) => boolean;
    /** the fire sequence is over (the win slip waits for the goal's celebration) */
    idle: boolean;
}

export interface CoachStep {
    /** '1.2/bind-left' */
    id: string;
    anchor: CoachAnchor;
    text: string | ((c: CoachCtx) => string);
    /** phones: a written pointer in place of the arrow, when the action is on the sheet ('↑ your proof') */
    pointer?: string;
    /** "Got it": explain-only steps (at most one per level, plus the finale) */
    ack?: string;
    /** pre-empts the main steps while `show` holds; no step count */
    rescue?: boolean;
    /** the step number shown as "n / N" (main steps only) */
    n?: number;
    show?: (c: CoachCtx) => boolean;
    done: (c: CoachCtx) => boolean;
}

export interface IntroCard {
    kicker: string;
    title: string;
    text: string;
}

export interface LevelTutorial {
    intro?: IntroCard;
    /** the number of main steps (for "n / N") */
    total: number;
    steps: CoachStep[];
    /** once the steps are done, the level's move tips take over (9.1: Distillation's tip when the inner seal closes) */
    thenTips?: boolean;
}

// ---------------------------------------------------------------- helpers for the predicates
const lines = (c: CoachCtx) => c.st.lines.length;
/** the card has fired: the level is won, or the last line was written by this rule */
const fired = (c: CoachCtx, rule: string) => {
    const l = c.last();
    return c.s.won || (!!l && l.source.kind === 'rule' && l.source.rule === rule);
};
const bound = (c: CoachCtx, i: number) => !!c.s.binding?.bound[i];
const cardOpen = (c: CoachCtx, id: RecipeId) => c.s.card === id;
const boundRow = (c: CoachCtx, i: number) => {
    const t = c.s.binding?.bound[i];
    return t && t.kind === 'line' ? t.index + 1 : 0;
};

/** 9.1: a Hermetic seal stands inside an Alkahest seal */
const hermeticInAlkahest = (c: CoachCtx) => c.st.lines.some((l) => l.source.kind === 'assume' && !l.source.white && l.depth >= 2);

// ---------------------------------------------------------------- Opus 1: levels 1.1 to 1.3 (exact copy, design §4)
export const TUTORIAL: Record<string, LevelTutorial> = {
    '1.1': {
        intro: {
            kicker: 'The Archivist',
            title: 'Welcome to the workshop',
            text: 'Every page has one **goal**. The goal is a statement you are trying to prove through a series of alchemical **steps**. Each step is written down on the page above the goal in your **proof**. There are different ways to add steps to the proof to achieve your goal. I’ll show you the first one now.',
        },
        total: 5,
        steps: [
            {
                id: '1.1/goal',
                n: 1,
                anchor: 'goal',
                ack: 'Got it',
                text: 'In this level your **goal** is a basic fact about a stone on your workbench: *citrine is yellow*.',
                // going ahead (opening Test) counts as having read it
                done: (c) => c.acked('1.1/goal') || lines(c) > 0 || c.s.panel === 'test',
            },
            {
                id: '1.1/citrine',
                n: 2,
                anchor: 'bench:cit',
                text: 'Click the citrine in your workbench to see your options.',
                show: (c) => c.s.panel === null,
                done: (c) => c.s.panel === 'test' || lines(c) > 0,
            },
            {
                id: '1.1/material', // This might not be needed since we got rid of test as a separate button.
                n: 2,
                anchor: 'test:material',
                text: 'First choose the stone: the **citrine**.',
                show: (c) => c.s.panel === 'test',
                done: (c) => c.materialChosen || c.testResultShowing || lines(c) > 0,
            },
            {
                id: '1.1/prism',
                n: 3,
                anchor: 'test:instrument',
                text: 'You don\'t know anything about it yet, but you have a test you can perform. Using the **prism and candle** reveals a stone’s true colour. Tap the button to run the test.',
                show: (c) => c.s.panel === 'test',
                done: (c) => c.testResultShowing || lines(c) > 0,
            },
            {
                id: '1.1/add',
                n: 4,
                anchor: 'test:add',
                text: 'You discovered your first fact: citrine is yellow! Take a look at the picture above the words. This shows the fact in pictographic form. Click the "Add as Step 1" button to put the fact in your series.',
                show: (c) => c.s.panel === 'test' && c.testResultShowing,
                done: (c) => lines(c) > 0,
            },
            {
                id: '1.1/proved',
                n: 5,
                anchor: 'win:stars',
                ack: 'Got it',
                text: 'Step 1 matches the goal: **proved**. You don’t see any steps above the "∴ proved" line because your first step was also the goal. Now let’s go on to a proof with more steps.',
                show: (c) => c.s.won && c.idle,
                done: (c) => c.acked('1.1/proved'),
            },
            // rescue: the test was spent but its result not written down (the dialog was closed on the result).
            // A level's discoveries join the codex only when it is won, so the result is not a Recall fact yet:
            // tapping the citrine reopens the Test dialog on the unwritten result.
            {
                id: '1.1/recall',
                rescue: true,
                anchor: 'bench:cit',
                text: 'Your test found the fact you need, but it isn’t in your proof yet. Tap the **citrine** to see the known fact again. Once you know a fact about a stone it is not lost.',
                show: (c) => lines(c) === 0 && c.st.supplyUsed >= c.L.supply && c.s.panel === null,
                done: (c) => lines(c) > 0,
            },
        ],
    },
    '1.2': {
        total: 5,
        steps: [
            {
                id: '1.2/goal',
                n: 1,
                anchor: 'goal',
                ack: 'Got it',
                text: 'This goal is an alchemical **flask** holding two facts. Alchemical glassware is used in the game to stand for logical operations that make new statements from existing ones. The symbol for the logical operation always appears inside a red wax seal on the glass. Here the symbol is ∧ which stands for **and**.',
                done: (c) => c.acked('1.2/goal') || lines(c) > 0 || c.s.panel === 'test',
            },
            {
                id: '1.2/test-both',
                n: 2,
                anchor: 'bench',
                text: (c) =>
                    c.has('sap.blue') || c.has('rub.red')
                        ? 'One stone tested. Now the other.'
                        : 'You will need to discover the facts first. In the upper-right of the workbench you can see how many tests you have left for this level. You have **two** tests, so open each stone, test it, then add the result to the proof.',
                show: (c) => c.s.panel === null && c.s.card === null,
                done: (c) => (c.has('sap.blue') && c.has('rub.red')) || c.s.won,
            },
            {
                id: '1.2/open-card',
                n: 3,
                anchor: 'rail:conjunction',
                text: 'Now put them together. You have a new **recipe** called *Conjunction*. A recipe lets you use steps that are already in your proof to add new statements. Open **Conjunction** now.',
                show: (c) => c.s.card === null && c.s.panel === null,
                done: (c) => cardOpen(c, 'conjunction') || c.s.won,
            },
            {
                id: '1.2/bind-left',
                n: 4,
                anchor: 'card:slot:0',
                pointer: '↑ your proof',
                text: '[tri] and [sq] are blanks in this recipe. You can fill them with any step in your proof. Tap "Sapphire is blue" now to use it in the recipe to fill in for [tri]. Then tap the other fact in your proof to fill in for [sq].',
                show: (c) => cardOpen(c, 'conjunction') && !bound(c, 0),
                done: (c) => bound(c, 0) || fired(c, 'andI'),
            },
            {
                id: '1.2/bind-right',
                n: 5,
                anchor: 'card:slot:1',
                pointer: '↑ your proof',
                text: (c) => `[tri] now holds step ${boundRow(c, 0) || '1'}. Tap the step for [sq], the right side.`,
                show: (c) => cardOpen(c, 'conjunction') && bound(c, 0),
                done: (c) => fired(c, 'andI'),
            },
            {
                id: '1.2/empty-card',
                rescue: true,
                anchor: 'card:close',
                text: 'Your proof has no steps yet, so there’s nothing to put in the card. Close it and test the stones first.',
                show: (c) => c.s.card !== null && lines(c) === 0,
                done: (c) => c.s.card === null || lines(c) > 0,
            },
            {
                id: '1.2/same-twice',
                rescue: true,
                anchor: 'top:undo',
                text: 'Both blanks took the same step. Undo, then give [sq] the other one.',
                show: (c) => {
                    const l = c.last();
                    return !!l && l.source.kind === 'rule' && l.formula.kind === 'and' && equals(l.formula.left, l.formula.right);
                },
                done: (c) => {
                    const l = c.last();
                    return !(l && l.source.kind === 'rule' && l.formula.kind === 'and' && equals(l.formula.left, l.formula.right));
                },
            },
        ],
    },
    '1.3': {
        total: 4,
        steps: [
            {
                id: '1.3/premise',
                n: 1,
                anchor: 'sheet',
                pointer: '↑ your proof',
                ack: 'Got it',
                text: 'This level starts your proof off with a **premise**. A premise is a step given to you which may or may not actually be true. Your **goal** this time is something that follows from the premise. Something you need to reach the goal is locked inside it.',
                done: (c) => c.acked('1.3/premise') || lines(c) > c.st.locked,
            },
            {
                id: '1.3/open-card',
                n: 2,
                anchor: 'rail:separation',
                text: 'Your new recipe is **Separation**. It takes one part out of a conjunction. Open it.',
                show: (c) => c.s.card === null && c.s.panel === null,
                done: (c) => cardOpen(c, 'separation') || c.s.won,
            },
            {
                id: '1.3/bind-flask',
                n: 3,
                anchor: 'card:slot:0',
                pointer: '↑ your proof',
                text: 'This time, the recipe’s ingredient is a single step which is a conjunction. Tap the step in your proof that you were given.',
                show: (c) => cardOpen(c, 'separation') && !bound(c, 0),
                done: (c) => bound(c, 0) || fired(c, 'andE'),
            },
            {
                id: '1.3/choose',
                n: 4,
                anchor: 'card:make',
                text: 'Either one of the contents of the flask can be extracted. Choose the one the goal needs (you can scroll the proof to see the goal without closing the recipe card).',
                show: (c) => cardOpen(c, 'separation') && bound(c, 0),
                done: (c) => fired(c, 'andE'),
            },
            {
                id: '1.3/finale',
                anchor: 'top:hint',
                ack: 'Got it',
                text: 'Proved. That’s the craft: find facts, use cards, match the goal. From here I speak only when something is new. Stuck? Tap **Hint**.',
                show: (c) => c.s.won && c.idle,
                done: (c) => c.acked('1.3/finale'),
            },
            {
                id: '1.3/mismatch',
                rescue: true,
                anchor: 'card:slot:0',
                text: 'That step won’t seat: it isn’t a conjunction. Wrong taps cost nothing. Try another step.',
                show: (c) => c.s.feedback?.kind === 'mismatch' && c.s.card === 'separation',
                done: (c) => !(c.s.feedback?.kind === 'mismatch' && c.s.card === 'separation'),
            },
            {
                id: '1.3/wrong-side',
                rescue: true,
                anchor: 'top:undo',
                text: 'That’s *pyrite is yellow*; the goal wants lustre. Undo, then keep the other one.',
                show: (c) => {
                    const l = c.last();
                    return !c.s.won && !!l && l.source.kind === 'rule' && l.source.rule === 'andE' && !equals(l.formula, c.L.goal);
                },
                done: (c) => {
                    const l = c.last();
                    return c.s.won || !(l && l.source.kind === 'rule' && l.source.rule === 'andE' && !equals(l.formula, c.L.goal));
                },
            },
            {
                id: '1.3/test',
                rescue: true,
                anchor: 'test:close',
                text: 'Careful: a test spends your supply, and no instrument here shows lustre. Look at your proof first.',
                show: (c) => c.s.panel === 'test' && !c.testResultShowing && c.st.supplyUsed === 0,
                done: (c) => c.s.panel !== 'test' || c.testResultShowing || c.st.supplyUsed > 0,
            },
        ],
    },
    // Opus 9 (lead, 13 Dec): the player opens the Alkahest seal; the guide stops once the Hermetic Seal is open inside it
    '9.1': {
        total: 3,
        thenTips: true,
        steps: [
            {
                id: '9.1/alkahest',
                n: 1,
                anchor: 'bench:alkahest',
                text: 'New: the **Alkahest**. Tap it to create a seal on a **white stone**: any stone at all.',
                show: (c) => c.s.panel === null && c.s.card === null,
                done: (c) => c.s.won || c.st.lines.some((l) => l.source.kind === 'assume' && !!l.source.white),
            },
            {
                id: '9.1/white',
                n: 2,
                anchor: 'seal:wax',
                pointer: '↑ the white stone',
                ack: 'Got it',
                text: 'Whatever you prove about this stone holds for **every stone**.',
                // (a step closed with its × is skipped: the next waits for the Alkahest seal it talks about)
                show: (c) => c.st.lines.some((l) => l.source.kind === 'assume' && !!l.source.white),
                done: (c) => c.acked('9.1/white') || c.s.won || hermeticInAlkahest(c),
            },
            {
                id: '9.1/seal',
                n: 3,
                anchor: 'bench:seal',
                text: 'Now create a **Hermetic Seal** inside it: suppose the white stone is fire-aligned and hot.',
                show: (c) => c.s.panel === null && c.s.card === null && c.st.lines.some((l) => l.source.kind === 'assume' && !!l.source.white),
                done: (c) => c.s.won || hermeticInAlkahest(c),
            },
        ],
    },
};

/** the levels with tutorial steps, in order */
export const TUTORIAL_LEVELS = Object.keys(TUTORIAL);

// ---------------------------------------------------------------- later new moves (design §7)
/** a one-slip tip for a spotlit element, and an optional in-card (or in-dialog) slip the first time it opens */
export interface MoveTip {
    /** the slip on the spotlit control (the first active spot only) */
    spot: string;
    /** where the spot slip points (default: the spot's own control) */
    spotAnchor?: CoachAnchor;
    /** the slip inside the card (or picker, or retorts) the first time it opens */
    inCard?: string;
    inCardAnchor?: CoachAnchor;
    /** when the in-card slip shows (default: this spot's card is open) */
    inCardShow?: (c: CoachCtx) => boolean;
    /** when the spot slip may show (default: always while the spot is active) */
    spotShow?: (c: CoachCtx) => boolean;
}

/** a one-slip note about something that comes up in a level without being a new control (Opus 11): shown once, while `show` holds */
export interface MoveNote {
    /** remembered as `note:<id>` */
    id: string;
    anchor: CoachAnchor;
    text: string;
    pointer?: string;
    show: (c: CoachCtx) => boolean;
}

/** the default anchor of a spotlit element */
export function spotAnchor(id: SpotId): CoachAnchor {
    if (id.startsWith('card:')) return `rail:${id.slice(5) as RecipeId}`;
    switch (id) {
        // everything that puts a line on the sheet lives on the bench (lead, Dec 11): tests and Recall are in the stones
        case 'test':
        case 'value':
        case 'recall':
        case 'multiRecall':
            return 'bench:stone';
        case 'book':
            return 'bench:book';
        case 'seal':
            return 'bench:seal';
        case 'alkahest':
            return 'bench:alkahest';
        case 'laws':
            return 'rail:laws';
        case 'speech':
            return 'speech';
        case 'oath':
            return 'oath';
        case 'copy':
            return 'copy';
        case 'frozen':
            return 'coin';
    }
    return 'bench:stone';
}

/** the instrument tip, for any level that introduces one (describes the move, never the solution) */
function testTip(L: LevelDef): MoveTip {
    const fams = introducedInstruments(L);
    const f = fams[0]!;
    return { spot: `New instrument: the **${INSTRUMENT[f] ?? f}** reads a stone’s ${FAMILY_NAME[f]}. Tap a stone on your bench to use it.` };
}

/**
 * Tips per level and spot. Rules for the copy: describe the move, never the solution; quote the
 * curriculum's "new" column at most, never its hint.
 */
export const MOVE_TIPS: Record<string, Partial<Record<SpotId, MoveTip>>> = {
    '1.5': { recall: { spot: 'New: **Recall**. Tap a stone on your bench to find the facts you already learned about it.' } },
    '2.1': {
        'card:projection': {
            spot: 'New card: **Projection** runs an alembic. Open it.',
            inCard: '**New card.** An **alembic**: when its left flask holds, it distils into its right flask. Bring the alembic, then a step for its **left** flask.',
            inCardAnchor: 'card',
        },
    },
    '3.1': { book: { spot: 'New: an **ancient book** of knowledge lies open on your bench. Each statement in this book is true, and they can be used in your proofs although some of the symbols are difficult to decipher. Open it.' } },
    '3.2': {
        'card:alembic': {
            spot: 'New: a **Hermetic Seal**. There is an assumption sealed inside it. This counts as true within the seal, but the seal can only be broken with special tools. Work your proof inside, then break it: tap **Alembic** under “Break the seal with”.',
            spotAnchor: 'seal:wax',
            inCard: 'Tap Alembic to break the seal you’re working in. Everything inside is lost except the step it makes.',
            inCardAnchor: 'card:slot:0',
        },
    },
    '3.3': {
        seal: {
            spot: 'Now you create a seal yourself. Tap the **Hermetic Seal**, then choose what to assume.',
            inCard: 'Pick what goes inside the seal. You can always undo it and try another.',
            inCardAnchor: 'picker',
            inCardShow: (c) => c.s.panel === 'seal' && !!c.s.picker,
        },
    },
    '3.7': { 'card:pelican': { spot: 'New card: **Pelican** repeats a step you can reach, so you can use it inside a seal. Open it.' } },
    '4.1': {
        'card:dissolution': {
            spot: 'New card: **Dissolution** makes a dumbbell. Open it.',
            inCard: '**New card.** A **dumbbell** holds when either bulb does. Bring one true step; the other bulb is your **free choice**, even something false.',
            inCardAnchor: 'card',
        },
    },
    '4.3': {
        'card:twinRetorts': {
            spot: 'New: **Twin Retorts**. Not sure which bulb holds? Try both, one retort each: tap **Twin Retorts** on your Workbench, then the dumbbell.',
            inCard: 'Work in **Retort I** and **Retort II**. When both end in the same step, close both.',
            inCardAnchor: 'twin:head',
            inCardShow: (c) => (c.st.pairs?.length ?? 0) > 0,
        },
    },
    '4.7': {
        multiRecall: { spot: 'New: a stone’s known facts can now be ticked together and poured into one conjunction. Tap a stone on your bench.' },
        laws: { spot: 'New: **Laws of the glass**. From here, the order of facts inside a conjunction doesn’t matter. Tap to read.' },
    },
    '5.1': {
        value: {
            spot: 'New: **tinted glass**. Tap a stone and ask it one exact question. A “no” goes under the smoked **bell jar**.',
            inCard: 'Pick a glass to ask one exact value. The answer is a **yes**, or a **no** under the bell jar: both are facts.',
            inCardAnchor: 'test:value',
            inCardShow: (c) => c.s.panel === 'test',
        },
    },
    '5.2': {
        'card:annihilation': {
            spot: 'New card: **Putrefaction**. A step and its bell jar rot into the **Caput Mortuum** (⊥). Open it.',
            inCard: '**New card.** Bring a step and its **bell jar**, in either order. Together they leave only ⊥.',
            inCardAnchor: 'card',
        },
    },
    '5.3': {
        'card:ashes': {
            spot: 'New card: **Multiplication**. From the Caput Mortuum, draw anything at all. Open it.',
            inCard: '**New card.** Bring a ⊥ step, then choose what comes out of it: anything at all.',
            inCardAnchor: 'card',
        },
    },
    '6.1': {
        'card:bondCrossL': {
            spot: 'New card: **Cibation** runs a twin alembic (↔) either way. Open it.',
            inCard: '**New card.** Bring the bond, then a step for one side. **Forth** feeds the left flask, **back** the right: the switch follows your step.',
            inCardAnchor: 'card',
        },
    },
    '6.3': {
        'card:bondForge': {
            spot: 'New card: **Sublimation** forges a bond (↔) from two alembics that run opposite ways. Open it.',
            inCard: '**New card.** Tap an alembic, then the one running the other way. Only one is given: forge the other with a Hermetic Seal.',
            inCardAnchor: 'card',
        },
    },
    '7.1': {
        speech: {
            spot: 'New: **masks**. Each speaks truly exactly when its words are true: its **testimony** is in your proof. Honesty is deduced, never tested.',
        },
    },
    '7.4': {
        oath: {
            spot: 'New: **Take the oath** writes a mask’s testimony in your proof, in dry ink. Take only the ones you need.',
        },
    },
    // Opus 9 (∀): the Alkahest and Distillation (9.1), Decantation (9.2)
    '9.1': {
        // (the tutorial guides 9.1 up to the Hermetic Seal inside the Alkahest seal; this tip waits for the inner seal to close)
        'card:distillation': {
            spot: 'New: **Distillation** breaks the Alkahest seal: what you proved of the white stone becomes a law for **every stone**. Tap it on the seal.',
            spotShow: (c) => c.st.lines.some((l) => l.source.kind === 'rule' && l.source.rule === 'impI' && l.depth === 1),
            inCard: '**New card.** Tap the Alkahest seal to break it. What you proved of the white stone goes under the **white jar**: true of every stone.',
            inCardAnchor: 'card:slot:0',
        },
    },
    '11.1': {
        'card:volatilisation': {
            // (the level opens on the bench: the card is of use once a step names a stone)
            spotShow: (c) => c.st.lines.length > 0,
            spot: 'New card: **Volatilisation** lets a stone’s name go. Open it.',
            inCard: '**New card.** Tap a step about a stone. The stone goes up as vapour and a **red bottle** takes its place: *some stone* is so.',
            inCardAnchor: 'card',
        },
    },
    '11.3': {
        'card:fixation': {
            spotShow: (c) => c.st.lines.some((l) => l.formula.kind === 'ex'),
            spot: 'New card: **Fixation** takes the stone out of a red jar. Open it.',
            inCard: '**New card.** Tap a step in a **red jar**. Its stone comes out in a **pouch**: you can work with it, but not learn its name.',
            inCardAnchor: 'card',
        },
    },
    '9.2': {
        book: { spot: 'A new book: **laws that hold for every stone**. Open it, and add the page you need.' },
        'card:decantation': {
            spot: 'New card: **Decantation** pours a law onto one stone. Open it.',
            inCard: '**New card.** Bring a step in the **white jar**, then choose the stone to pour it onto. Every bottle the lid binds becomes that stone.',
            inCardAnchor: 'card',
        },
    },
    // 8.2 Three Jars: the first wet-only level (the frozen coin's first real level)
    '8.2': {
        frozen: {
            spot: 'The coin has **frozen** wet side up: only the wet way here. Rectification still runs its other way, **¬¬I**.',
        },
    },
    '8.1': {
        'card:rectification': {
            spot: 'New card: **Rectification** takes a double jar apart and gives back the thing itself. Open it.',
            inCard: '**New card.** Bring a step under **two** bell jars. Rectification lifts both off: a step of the **dry way**, so it carries the dry mark.',
            inCardAnchor: 'card',
        },
    },
    '5.4': {
        'card:calcination': {
            spot: 'New: **Calcination** breaks a seal that ends in ⊥ and jars what you sealed. Tap it under “Break the seal with”.',
            // (its strip shows only once the seal you are working in ends in ⊥)
            spotShow: (c) => c.st.lines.length > 0 && c.st.lines[c.st.lines.length - 1]!.formula.kind === 'bot' && c.st.lines[c.st.lines.length - 1]!.depth > 0,
            inCard: 'Tap Calcination to break the seal you’re working in. Its last step must be ⊥.',
            inCardAnchor: 'card:slot:0',
        },
    },
};

/** nothing in hand and nothing open over the proof */
const free = (c: CoachCtx) => c.s.panel === null && c.s.card === null && c.idle;
const pouches = (c: CoachCtx) => new Set(c.st.lines.flatMap((l) => hiddensOf(l.formula))).size;

export const MOVE_NOTES: Record<string, MoveNote[]> = {
    '11.2': [
        {
            id: '11.2/places',
            anchor: 'dialog',
            text: 'Sapphire stands here **twice**. Send up one place or both: each choice makes a different step.',
            show: (c) => c.s.panel === 'places',
        },
    ],
    '11.3': [
        {
            id: '11.3/pour',
            anchor: 'dialog',
            text: 'The stone in a **pouch** is a stone like any other: a law can be poured onto it too.',
            show: (c) => c.s.panel === 'pour' && pouches(c) > 0,
        },
    ],
    '11.4': [
        {
            id: '11.4/light',
            anchor: 'sheet',
            pointer: '↑ your proof',
            text: 'Tap a **pouch** in your proof: every copy of it lights up, with the red jar it came from.',
            show: (c) => free(c) && pouches(c) > 0,
        },
    ],
    '11.5': [
        {
            id: '11.5/two',
            anchor: 'sheet',
            pointer: '↑ your proof',
            text: 'Two red jars, **two pouches**. They may hold two different stones, so they never share a number.',
            show: (c) => free(c) && pouches(c) > 1,
        },
    ],
};

/** the tips of a level, with the generic instrument tip filled in */
export function tipsFor(L: LevelDef): Partial<Record<SpotId, MoveTip>> {
    const own = MOVE_TIPS[L.id] ?? {};
    return introducedInstruments(L).length && !own.test ? { ...own, test: testTip(L) } : own;
}

/** the id under which an in-card tip is remembered as seen */
export const inCardSeenId = (spot: SpotId) => `incard:${spot}`;
/** the one-off pointer at "How it works" */
export const HOWTO_TIP = 'howto';
export const HOWTO_TIP_TEXT = 'New card. Tap **How it works** any time for a worked example.';

// ---------------------------------------------------------------- How it works (the back of each recipe card)
export interface HowTo {
    /** one sentence: what the card does */
    caption: string;
    /** the level the facts come from (never a level where this card is new) */
    from: string;
    /** what goes in (curriculum notation) */
    have: string[];
    /** a seal ingredient: its first (assume) and last (reach) lines */
    seal?: { assume: string; reach: string };
    /** a second seal (Sublimation: the mirror seal, running back) */
    seal2?: { assume: string; reach: string };
    /** what comes out */
    make: string;
    /** how the shapes were bound, in words ("△ was …") */
    bindings?: string;
    note?: string;
}

/**
 * Worked examples with real facts from earlier levels (never the answer of a level where the card is new).
 * Conjunction is the one exception to "earlier": no level before 1.2 has two facts to put together, so its
 * example uses 1.3's premise (it is no level's goal).
 */
export const HOWTO: Partial<Record<RecipeId, HowTo>> = {
    conjunction: {
        caption: 'Any two steps you have go into one conjunction, in the order you tap them.',
        from: '1.3',
        have: ['pyr.lustrous', 'pyr.yellow'],
        make: 'pyr.lustrous & pyr.yellow',
        bindings: '[tri] was *pyrite is lustrous*, [sq] was *pyrite is yellow*.',
        note: 'The shapes are blanks: they bind fresh on every use.',
    },
    separation: {
        caption: 'From a conjunction, keep either one.',
        from: '1.2',
        have: ['sap.blue & rub.red'],
        make: 'rub.red',
        bindings: '[tri] was *sapphire is blue*, [sq] was *ruby is red*; this time [sq] was kept.',
    },
    projection: {
        caption: 'An alembic and a step that fills its left flask: out comes its right flask.',
        from: '1.2',
        have: ['sap.blue > rub.red', 'sap.blue'],
        make: 'rub.red',
        bindings: '[tri] was *sapphire is blue*, [sq] was *ruby is red*.',
    },
    alembic: {
        caption: 'Break a seal: what you assumed, and what you reached inside it, become an alembic.',
        from: '1.2',
        have: [],
        seal: { assume: 'rub.red', reach: 'rub.red & sap.blue' },
        make: 'rub.red > (rub.red & sap.blue)',
        bindings: 'Inside the seal, *sapphire is blue* came from outside it.',
    },
    pelican: {
        caption: 'Copy a step you can reach to the bottom of your proof, even inside a seal.',
        from: '1.1',
        have: ['cit.yellow'],
        make: 'cit.yellow',
    },
    dissolution: {
        caption: 'One true step in one bulb; anything at all in the other.',
        from: '1.1',
        have: ['cit.yellow'],
        make: 'cit.yellow + cit.blue',
        bindings: '*Citrine is blue* is false, and the dumbbell still holds.',
    },
    annihilation: {
        caption: 'A step and its bell jar cannot both hold: together they rot into the Caput Mortuum (⊥).',
        from: '5.1',
        have: ['ame.blue', '~ame.blue'],
        make: '#',
        bindings: 'In 5.1 the glass said *amethyst is not blue*. Seal *amethyst is blue* and the two meet: [tri] was *amethyst is blue*.',
        note: 'This only happens inside a seal: the world never holds both.',
    },
    ashes: {
        caption: 'From the Caput Mortuum, anything at all may be drawn: you choose what.',
        from: '5.2',
        have: ['#'],
        make: 'pyr.blue',
        bindings: 'The dead head inside the seal of 5.2 could have become anything, even *pyrite is blue*.',
    },
    calcination: {
        caption: 'Break a seal that ends in ⊥: what you sealed goes under the bell jar.',
        from: '5.2',
        have: [],
        seal: { assume: 'ame.blue', reach: '#' },
        make: '~ame.blue',
        bindings: 'The seal of 5.2 on *amethyst is blue* rotted to ⊥. Calcination would break it and make *amethyst is not blue*.',
    },
    descension: {
        caption: 'An alembic and the bell jar of its right flask: its left flask goes under the jar too.',
        from: '5.5',
        have: ['pyr.moon > pyr.white', '~pyr.white'],
        make: '~pyr.moon',
        bindings: 'In 5.5 you proved it the long way: seal, Projection, Putrefaction, Calcination.',
        note: 'A secret recipe, on the back of Projection: par never counts it.',
    },
    precipitation: {
        caption: 'A dumbbell with one bulb jarred: the other bulb settles out.',
        from: '5.8',
        have: ['eme.blue + @star2', '~eme.blue'],
        make: '@star2',
        bindings: 'In 5.8 you proved it the long way, with Twin Retorts: one retort rotted, the other held.',
        note: 'A secret recipe, on the back of Putrefaction: par never counts it.',
    },
    rectification: {
        caption: 'Two bell jars, one inside the other: Rectification lifts them both off and gives back the thing itself.',
        from: '5.6',
        have: ['~~cit.sun'],
        make: 'cit.sun',
        bindings: 'In 5.6 you built *citrine is ruled by the Sun* under two jars, and could not take them apart. Now [tri] is *citrine is ruled by the Sun*.',
        note: 'The one classical card, the first step of the dry way: the step it writes carries the dry mark, and so does anything that rests on it.',
    },
    // Opus 9 (∀): the white tincture
    decantation: {
        caption: 'A law in the white jar holds for every stone: pour its tincture onto the one you need.',
        from: 'the Opus 9 book of canons',
        have: ['A x ~(x.hot & x.cold)'],
        make: '~(gol.hot & gol.cold)',
        bindings: 'The page says *no stone is both hot and cold*. Poured onto gold, every bottle in the jar becomes gold, and the jar lifts away.',
        note: 'You choose the stone: any stone of your bench, or the white stone of a seal you are working in. One pour fills one bottle.',
    },
    volatilisation: { ...VOL_CARD.how, have: [...VOL_CARD.how.have] },
    fixation: { ...FIX_CARD.how, have: [...FIX_CARD.how.have] },
    distillation: {
        caption: 'Prove something of the white stone inside an Alkahest seal: breaking it makes the law for every stone.',
        from: '3.2',
        have: [],
        seal: { assume: '[ws1]', reach: '(ws1.yellow & ws1.lustrous) > ws1.lustrous' },
        make: 'A x ((x.yellow & x.lustrous) > x.lustrous)',
        bindings: 'In 3.2 you proved this of citrine, but nothing in the proof needed citrine. Done on the white stone, it holds of every stone.',
        note: 'Create the seal with the Alkahest on your bench. The white stone never leaves its seal: the law that comes out cannot mention it.',
    },
    philosophersStone: {
        caption: 'Break a seal on a bell jar that rots to ⊥: the thing itself comes back, in one step.',
        from: '8.3',
        have: [],
        seal: { assume: '~@sulphur1', reach: '#' },
        make: '@sulphur1',
        bindings: 'In 8.3 you proved it the long way: Calcination made the double jar, Rectification took it apart.',
        note: 'A secret way to break a seal, of the dry way: par never counts it. Its step carries the dry mark.',
    },
    rebis: {
        caption: 'A thing or its bell jar: one of them always holds. Choose the thing, and the dumbbell is one step.',
        from: '8.4',
        have: [],
        make: '@mercury1 + ~@mercury1',
        bindings: 'In 8.4 you proved this dumbbell the long way. Now it is one step: take it into the Twin Retorts to work each case.',
        note: 'A secret recipe of the dry way, on the back of Separation: par never counts it. Its step carries the dry mark.',
    },
    inversion: {
        caption: 'Turn a bell jar inside out: over a conjunction it becomes a dumbbell of jars (and over a dumbbell, a conjunction of jars).',
        from: '8.7',
        have: ['~(@star4 & lod.moon)'],
        make: '~@star4 + ~lod.moon',
        bindings: 'In 8.7 this took three seals and one step of the dry way. The card fits itself to whichever of the four shapes you tap (5.9 and 5.10 had the others); its switch runs it either way.',
        note: 'A secret recipe, on the back of Rectification: par never counts it. Only ¬(△ ∧ □) to ¬△ ∨ ¬□ is on the dry way, and carries its mark.',
    },
    bondCrossL: {
        caption: 'Feed one side of a twin alembic: the other side comes out. Forth feeds the left flask, back the right.',
        from: '4.6',
        have: ['sal.red <> sal.fire', 'sal.red'],
        make: 'sal.fire',
        bindings: '[tri] was *Salamander stone is red*, [sq] was *Salamander stone is fire-aligned*: fed forth.',
    },
    bondForge: {
        caption: 'Two alembics that run opposite ways forge the bond: a twin alembic.',
        from: '4.6',
        have: ['sal.red > sal.fire', 'sal.fire > sal.red'],
        make: 'sal.red <> sal.fire',
        bindings: '[tri] was *Salamander stone is red*, [sq] was *Salamander stone is fire-aligned*: each alembic made with a Hermetic Seal and the Alembic.',
    },
    twinRetorts: {
        caption: 'Try each bulb of a dumbbell in its own retort; when both end in the same step, it is yours.',
        from: '1.2',
        have: ['sap.blue + rub.red'],
        make: 'rub.red + sap.blue',
        bindings: 'Retort I starts from *sapphire is blue*, Retort II from *ruby is red*; Dissolution ends both in the same dumbbell.',
    },
};

/** a HowTo's formulas, parsed */
export function howtoFormulas(h: HowTo): { have: Formula[]; seal?: { assume: Formula; reach: Formula }; seal2?: { assume: Formula; reach: Formula }; make: Formula } {
    return {
        have: h.have.map(parseC),
        ...(h.seal ? { seal: { assume: parseC(h.seal.assume), reach: parseC(h.seal.reach) } } : {}),
        ...(h.seal2 ? { seal2: { assume: parseC(h.seal2.assume), reach: parseC(h.seal2.reach) } } : {}),
        make: parseC(h.make),
    };
}

// ---------------------------------------------------------------- the engine (design §5)
export interface TutorialProgress {
    /** Skip tutorial: no tutorial steps or rescues anywhere */
    off?: boolean;
    /** No more tips: false turns off the later-move tips (the spotlight stays) */
    tips?: boolean;
    /** steps acknowledged with "Got it" (and the 1.1 intro) */
    acked: string[];
    /** tutorial levels completed (won): their steps no longer show unless replayed */
    levels: string[];
    /** tips seen: in-card tips (incard:<spot>) and the How it works pointer */
    tipsSeen: string[];
}

export const emptyTutorial = (): TutorialProgress => ({ acked: [], levels: [], tipsSeen: [] });

export type CoachView =
    | { kind: 'intro'; id: string; intro: IntroCard }
    | {
        kind: 'step' | 'rescue' | 'tip';
        id: string;
        anchor: CoachAnchor;
        text: string;
        pointer?: string;
        ack?: string;
        count?: [number, number];
        /** the footer link: Skip tutorial (Opus 1) or No more tips (later moves) */
        foot: 'skip' | 'tips';
    };

export interface CoachFlags {
    testResult?: boolean;
    material?: string;
}

// ---------------------------------------------------------------- Opus 1: the flask made the wrong way round
/** the one-off id of the swapped-flask tip in a level (tipsSeen once shown; acked once dismissed) */
export const swapTipId = (levelId: string) => `swap:${levelId}`;
/**
 * A Conjunction line whose two sides are exactly those of a flask the level needs (the goal, a flask inside it, or a
 * flask of the model proof) but swapped: that flask, or null. Only while ∧ is order-sensitive, and the tip itself
 * only in Opus 1 (lead: from Opus 2 on the player knows the rule).
 */
export function swappedFlask(L: LevelDef, f: Formula): Formula | null {
    if (L.world !== 1 || f.kind !== 'and' || equals(f.left, f.right)) return null;
    const needed: Formula[] = [];
    const walk = (g: Formula) => {
        if (g.kind === 'and') needed.push(g);
        if ('left' in g && g.left) walk(g.left as Formula);
        if ('right' in g && g.right) walk(g.right as Formula);
        if ('arg' in g && g.arg) walk(g.arg as Formula);
    };
    walk(L.goal);
    for (const l of L.solution) if (l.formula.kind === 'and') needed.push(l.formula);
    if (needed.some((g) => equals(g, f))) return null;
    return needed.find((g) => g.kind === 'and' && equals(g.left, f.right) && equals(g.right, f.left)) ?? null;
}
/** the tip's words, with the two facts' real readings */
export function swapTipText(L: LevelDef, want: Formula, read: (f: Formula) => string): string {
    if (want.kind !== 'and') return '';
    const what = equals(want, L.goal) ? 'The goal wants' : 'The conjunction you need has';
    return `Close! ${what} *${read(want.left)}* on the left and *${read(want.right)}* on the right. Remember, order matters. Tap **Undo**, then fill the blanks in the other order.`;
}

/** whether the tutorial is live for this session (worked out when the level is opened or replayed) */
export function tutorialLiveAtOpen(levelId: string, t: TutorialProgress | undefined): boolean {
    return !!TUTORIAL[levelId] && !(t?.levels ?? []).includes(levelId);
}

export function makeCtx(L: LevelDef, s: Session, p: Progress, idle: boolean): CoachCtx {
    const st = s.history[s.index]!;
    const eq = eqFor(st.orderFree);
    const t = p.tutorial ?? emptyTutorial();
    const flags = s.panel === 'test' ? (s.coachFlags ?? {}) : {};
    const last = () => st.lines[st.lastAdded ?? st.lines.length - 1];
    return {
        L,
        st,
        s,
        p,
        has: (f) => {
            const g = parseC(f);
            return st.lines.some((l) => l.depth === 0 && eq(l.formula, g));
        },
        last,
        lastIsSwappedGoal: () => {
            const l = last();
            const g = L.goal;
            return !!l && g.kind === 'and' && l.formula.kind === 'and' && !equals(g.left, g.right) && equals(l.formula.left, g.right) && equals(l.formula.right, g.left);
        },
        testResultShowing: !!flags.testResult,
        materialChosen: !!flags.material,
        acked: (id) => t.acked.includes(id),
        idle,
    };
}

const render = (text: CoachStep['text'], c: CoachCtx) => (typeof text === 'function' ? text(c) : text);

/**
 * The one coach mark to show now, or null. Order: the 1.1 intro card, then a rescue whose `show`
 * holds, then the first main step not done (if its `show` holds), then the later-move tips.
 */
export function coachFor(L: LevelDef, s: Session, p: Progress, idle = true): CoachView | null {
    if (s.forgery === 'pending' || s.forgery === 'spotted' || s.introCard === 'pending') return null;
    const t = p.tutorial ?? emptyTutorial();
    // Opus 1: a flask made the wrong way round (lead, Dec 12): pointed at the line itself, until undone or dismissed.
    // It shows whether the tutorial is on or not (playtesters with the tutorial off got stuck here).
    if (s.swapTip && s.index === s.swapTip.at && !s.won && !t.acked.includes(swapTipId(L.id)))
        return { kind: 'rescue', id: swapTipId(L.id), anchor: `line:${s.swapTip.line}`, text: s.swapTip.text, ack: 'Got it', foot: 'tips' };
    const c = makeCtx(L, s, p, idle);
    const tut = TUTORIAL[L.id];
    if (tut && !t.off && s.coachLive) {
        // the intro card, until answered; a player who goes ahead without answering it is not held up
        if (tut.intro && !t.acked.includes(`${L.id}/intro`) && s.index === 0 && s.panel === null && s.card === null)
            return { kind: 'intro', id: `${L.id}/intro`, intro: tut.intro };
        // (a slip closed with its × is done: t.acked holds its id)
        for (const step of tut.steps)
            if (step.rescue && !t.acked.includes(step.id) && (step.show?.(c) ?? true))
                return { kind: 'rescue', id: step.id, anchor: step.anchor, text: render(step.text, c), ...(step.pointer ? { pointer: step.pointer } : {}), foot: 'skip' };
        for (const step of tut.steps) {
            if (step.rescue || step.done(c) || t.acked.includes(step.id)) continue;
            if (!(step.show?.(c) ?? true)) return null;
            return {
                kind: 'step',
                id: step.id,
                anchor: step.anchor,
                text: render(step.text, c),
                ...(step.pointer ? { pointer: step.pointer } : {}),
                ...(step.ack ? { ack: step.ack } : {}),
                ...(step.n ? { count: [step.n, tut.total] as [number, number] } : {}),
                foot: 'skip',
            };
        }
        if (!tut.thenTips) return null;
    }
    if (t.tips === false || s.won || (tut && !tut.thenTips)) return null;
    const tips = tipsFor(L);
    const spots: Spot[] = activeSpots(L, p, s.won);
    // the in-card slip, the first time its card (or picker, or retorts) opens
    for (const [id, tip] of Object.entries(tips) as [SpotId, MoveTip][]) {
        if (!tip.inCard || t.tipsSeen.includes(inCardSeenId(id))) continue;
        const showing = tip.inCardShow ? tip.inCardShow(c) : id.startsWith('card:') && s.card === id.slice(5) && s.panel === null;
        if (showing) return { kind: 'tip', id: inCardSeenId(id), anchor: tip.inCardAnchor ?? 'card', text: tip.inCard, foot: 'tips' };
    }
    // the slip on the first spotlit control that has a tip
    const first = spots.find((sp) => tips[sp.id] && !t.tipsSeen.includes(`spot:${sp.id}`) && (tips[sp.id]!.spotShow?.(c) ?? true));
    if (first && s.panel === null && s.card === null) {
        const tip = tips[first.id]!;
        return { kind: 'tip', id: `spot:${first.id}`, anchor: tip.spotAnchor ?? spotAnchor(first.id), text: tip.spot, foot: 'tips' };
    }
    // the level's notes: one at a time, each once
    const note = (MOVE_NOTES[L.id] ?? []).find((n) => !t.tipsSeen.includes(`note:${n.id}`) && n.show(c));
    if (note) return { kind: 'tip', id: `note:${note.id}`, anchor: note.anchor, text: note.text, ...(note.pointer ? { pointer: note.pointer } : {}), foot: 'tips' };
    // once: How it works, on the first card opened in a level without other notes
    if (s.card && s.panel === null && !t.tipsSeen.includes(HOWTO_TIP) && HOWTO[shownCard(s.card)])
        return { kind: 'tip', id: HOWTO_TIP, anchor: 'card:howto', text: HOWTO_TIP_TEXT, foot: 'tips' };
    return null;
}

/** levels whose Hint panel offers "Show me how" */
export function hasShowMeHow(L: LevelDef): boolean {
    return !!TUTORIAL[L.id] || Object.keys(tipsFor(L)).length > 0 || !!MOVE_NOTES[L.id];
}

/** plain text of a slip (markup stripped, shapes as their glyphs): for the copy budget and the live region */
export function plainText(text: string, spoken = false): string {
    return text
        .replace(/\*\*(.+?)\*\*/g, '$1')
        .replace(/\*(.+?)\*/g, '$1')
        .replace(/\[tri\]/g, spoken ? 'triangle' : '△')
        .replace(/\[sq\]/g, spoken ? 'square' : '□');
}

/** every slip's copy (static text, and the dynamic steps rendered in a neutral context) */
export function allCopy(): { id: string; text: string }[] {
    const out: { id: string; text: string }[] = [];
    for (const [lid, tut] of Object.entries(TUTORIAL)) {
        if (tut.intro) out.push({ id: `${lid}/intro`, text: tut.intro.text });
        for (const st of tut.steps) {
            if (typeof st.text === 'string') out.push({ id: st.id, text: st.text });
            else for (const has of [false, true]) out.push({ id: st.id, text: st.text({ has: () => has, s: { binding: { bound: [{ kind: 'line', index: 12 }] } } } as unknown as CoachCtx) });
        }
    }
    for (const L of ALL_LEVELS)
        for (const [id, tip] of Object.entries(tipsFor(L)) as [SpotId, MoveTip][]) {
            out.push({ id: `${L.id}/${id}`, text: tip.spot });
            if (tip.inCard) out.push({ id: `${L.id}/${id}/in`, text: tip.inCard });
        }
    for (const n of Object.values(MOVE_NOTES).flat()) out.push({ id: `note:${n.id}`, text: n.text });
    out.push({ id: HOWTO_TIP, text: HOWTO_TIP_TEXT });
    for (const [id, h] of Object.entries(HOWTO)) out.push({ id: `howto:${id}`, text: `${h.caption} ${h.bindings ?? ''} ${h.note ?? ''}` });
    return out;
}

/** every anchor the data uses */
export function allAnchors(): string[] {
    const out: string[] = [];
    for (const tut of Object.values(TUTORIAL)) for (const st of tut.steps) out.push(st.anchor);
    for (const L of ALL_LEVELS)
        for (const [id, tip] of Object.entries(tipsFor(L)) as [SpotId, MoveTip][]) {
            out.push(tip.spotAnchor ?? spotAnchor(id));
            if (tip.inCardAnchor) out.push(tip.inCardAnchor);
        }
    for (const n of Object.values(MOVE_NOTES).flat()) out.push(n.anchor);
    out.push('card:howto');
    return out;
}
