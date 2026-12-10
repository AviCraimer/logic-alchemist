# Implementation plan

Logic Alchemist is built in stages that follow the curriculum's worlds. Each stage
should be playable end to end before the next one starts. The logic core
(`src/core`) is complete for the whole TFL rule set from the start. Later stages add
mostly UI, content and art.

**Asset status key:** **exists** means the design canvas already has it (boards named
in brackets). **NEW** means it still has to be designed. "Code" notes where the game
draws something itself, without a dedicated asset.

## Architecture (all stages)

| Layer | What | Notes |
| --- | --- | --- |
| `src/core` | Formula AST (fact atoms, alchemical signs, ⊥), parser and printer, Fitch proof structure with an independent checker (all 13 forall x rules), recipe cards as schemas over ink shapes, the binding engine, the hidden world model, and game state | Pure TypeScript with no DOM. Fully unit- and property-tested |
| `src/levels` | `curriculum.json`, exported from the curriculum's own checked level file by `tools/export-curriculum.py`, plus a loader | CI re-checks all 70 model solutions and replays each one through the card engine |
| `src/art` | SVG generators ported from the design canvas: materials, tags, signs, glassware | Glassware is laid out **bottom-up**: each vessel is sized around its contents plus a glass-wall band for seals and highlights. Facts never shrink with nesting |
| `src/state` | Zustand store: session history (undo/redo), binding state, hints, persisted progress (`localStorage`, versioned) | |
| `src/ui` | React components | Every card, ingredient and row is a real button |

## Stage 1: vertical slice, Worlds 1–3 (this release)

**Playable:** all 24 levels of Worlds 1–3 (1.1–3.11), in any order.

Features:
- Bench moves: Run test (generic, always-positive tests, with a per-level supply and "Keep testing"), Recall (from the known-facts list), Old book pages (optional premises, top level only), and given premises.
- Recipe cards: Conjunction ∧I, Separation ∧E (pick a side), Projection →E, Hermetic Seal →I, Pelican R. Each card appears from the level that introduces it.
- Card interaction: pick a card, pick an ingredient, click a row. Nothing is pre-highlighted. Wrong glass shakes and fogs the row, a clashing shape glows, and a closed-seal row gives the violet "sealed" bounce. One-off Archivist texts cover affirming the consequent (2.4) and scope (the first closed-seal attempt).
- Hermetic Seal: open it from the card ("Open a new seal…", with the seal picker); the seal block is indented with its sealed fact on a wax medallion and tinted by depth; close it from the "Close this seal with…" menu or by binding the card's flask; closed seals are stoppered and dimmed. 3.2 starts with a scaffolded, locked seal.
- Deciphering: a sign standing alone on a top-level line is deciphered (toast, counted towards the Notebook's 16) and is drawn as its fact from then on.
- Par counts every line. Stars: ★ solved, ★★ at par, ★★★ at par with no hints. Hints come in 3 tiers, only when asked: strategy, then tactic plus card pointer, then the ghosted next model line.
- Undo and redo (also with Ctrl/Cmd+Z), restart, level select, and progress saved in the browser.

Known gaps in Stage 1: the binding overlay animation (A5), the Forger pre-screen in 3.7 (B4; the level is playable without it), the Notebook and Codex screens, challenge tracking (challenges are shown as text only), "new" glints on instruments, the recipe-box art (cards are listed in the rail), sound, and phone layout beyond a basic single column.

| Asset | Status |
| --- | --- |
| 14 main-line materials | exists (Species) |
| Property tags: colour (with patterns), lustre, element, fineness, hardness, inner light, ruling light | exists (Properties) |
| Glassware ∧ ∨ → ↔ ¬ with wax seals | exists (Connectives). Layout is now computed in code |
| Alchemical signs with numerals (☉Ⅰ, ☉Ⅱ…) | exists (Oracle, Notebook) |
| Instrument icons | exists (Experiment, Properties) |
| Recipe cards ∧I, ∧E, →E, →I, R; card states; bound slot with "row N" chip; choose slot | exists (Stage 1 rule cards, Recipes) |
| Rail icons, including Pelican | exists (Stage 1 rule cards) |
| Hermetic Seal open, closing and closed; depth tints | exists (Stage 1 play elements A2) |
| Mismatch: shake and fog; violet "sealed" variant | exists (A4) |
| Hint tier 2 card pointer, tier 3 ghost row; scaffolded seal | exists (A5) |
| Binding overlay animation | exists (A5); not yet implemented |
| Level screen, known-facts popover, discovery banner, book panel | exists (Level, Popover, Experiment) |
| Level select / world map | **NEW** (code has a plain grid) |
| Level-complete screen (stars, par, next) | **NEW** (code has a bar) |
| Seal picker (choosing what to seal) | **NEW** (B1; code has a list dialog) |
| "No result" state for a generic test (e.g. a stone with no lustre) | **NEW** |
| Forgery pre-screen for 3.7 | **NEW** (B4) |
| Decipher fanfare with Notebook entry | partly exists (Oracle storyboard); code has a toast |
| Archivist (portrait or framing for one-off texts) | **NEW** |
| Tablet and phone layout of the level screen | **NEW** |
| Favicon / app icon | **NEW** (code uses a ∧ seal) |
| Sound effects | **NEW** |

## Stage 2: World 4 (∨I, ∨E, Bundle)

- Dissolution ∨I with the choose slot and free-choice picker. The engine supports it already, including left or right placement.
- Twin Retorts ∨E: two sibling seals, each pre-filled with one side, and a matching gauge. The engine supports sibling seals and ending a seal without a rule. The UI needs the paired layout.
- Bundle (tick several known facts → one ∧ line), the Touchstone and the Jeweller's file.
- Mismatch log per card (for the teacher view later).

| Asset | Status |
| --- | --- |
| Dissolution and Twin Retorts cards | exists (Recipes) |
| Paired seals with a matching gauge | **NEW** (A3) |
| Free-choice picker | **NEW** (B2) |
| Bundle multi-select popover | exists (Combine, Popover) |
| Touchstone and Jeweller's file instruments; "new test unlocked" banner | exists (Experiment) |

## Stage 3: World 5 (¬, ⊥, value tests, the Turba)

- Value tests (exact value, positive or ¬), the bell jar in play, ⊥ lines.
- Putrefaction ¬E, Multiplication X, Caput Mortuum ¬I (closing a seal on ⊥).
- Turba claims: dashed lines with taint propagation (never entering the codex), the masked Forger.
- Grimoire shortcuts earned (DS, MT) as Grimoire cards.

| Asset | Status |
| --- | --- |
| Value-test flow and negative facts | exists (ExperimentValue) |
| Caput Mortuum card | exists (Recipes) |
| Putrefaction and Multiplication cards and icons | **NEW** (A1) |
| ⊥ / caput mortuum 🝎 glyph as a drawn fact | **NEW** (code draws a placeholder) |
| Turba speaker cards, masked Forger, dashed claim lines | **NEW** (B5) |
| Grimoire page; Grimoire card state | page **NEW** (B7); card state exists |
| Sealed Door | **NEW** (B6) |

## Stage 4: Worlds 6–7 (↔, review, relations preview)

- Cibation ↔E, Sublimation ↔I (paired seals in opposite directions), the dark chamber, Qualities.
- Three Doors (choosing a goal, with a counter-example view), emblem premises, the relation preview (7.9), and a wide layout for 7.11.

| Asset | Status |
| --- | --- |
| Cibation and Sublimation cards and icons | **NEW** (A1) |
| Dark chamber instrument | exists |
| Qualities token on the codex page | **NEW** (B8) |
| Three Doors screen with counter-examples | **NEW** (B9) |
| Relation fact (cord between two stones) | exists as a plan (Properties); code draws a simple cord |
| Emblem premise card | **NEW** (B11) |
| Wide layout and collapsed vessel outline | **NEW** (B13) |

## Stage 5: World 8 (classical logic) and the secret level

- Revivification IP. Grimoire DNE, LEM (Rebis) and DeM. "Pure" marking. Liber Mutus pages.

| Asset | Status |
| --- | --- |
| Revivification card and icon | **NEW** (A1) |
| Liber Mutus (symbol-only) page | **NEW** (B11) |
| "Pure" line marking | **NEW** (B12) |

## Stage 6: meta-game and classroom

- Codex and Notebook screens, the finish ladder (Raw → Prismatic), Workbench, Marginalia, remix replays.
- Teacher dashboard and export (plain Fitch / LaTeX with P/Q/R letters), PWA/offline, i18n (strings are not yet extracted).

| Asset | Status |
| --- | --- |
| Codex and Notebook | exists (Codex, Notebook) |
| Finishes (plinths, sparkles, halos) | exists (Variants) |
| Workbench, Marginalia pages, remix framing | **NEW** (B14–B16) |
| Teacher dashboard | **NEW** (B17) |

## Testing approach

- `test/core.test.ts`: parser round-trips and key injectivity (fast-check); checker cases (scope leaks, sibling seals); binding-engine mismatches; and a soundness property where random play through the card engine always passes the independent checker and only derives classically entailed top-level lines.
- `test/levels.test.ts`: for every curriculum level, the model solution checks, par equals its line count, premises and tests agree with the hidden world, Recall only uses known facts, and every rule line can be made with the recipe cards.
- `test/store.test.ts`: plays levels through the store actions the UI uses.

## Backlog: decisions from the play-tests (later stages)

Decided by the project lead; not yet built unless marked done.

- **Done:** Test, Recall and book lines made inside a seal go on the outermost sheet, inserted just above the outermost open seal, with citations renumbered. This closes the 3.8 shortcut, where a fact recalled inside the seal let it close without Pelican. The par search uses the same placement.
- **Done:** the Forgery screen (B4) opens 3.7. Challenges are hidden in the win bar until they are tracked.
- Add the colour **black**. The world table will change: the curriculum designer is updating the data. Re-export `curriculum.json` and re-run `npm run verify:curriculum` when it lands.
- **n-ary ∧** after the Bundle unlock, with Separation (∧E) picking any conjunct. The core then needs an n-ary `and` node, or a flattening convention in the card engine and the checker.
- Codex counts facts **out of 8** (Principle counts).
- **11 more Marginalia pages**, so that every deduce-only fact has a source.
- **Remixes count toward Gilded** on the finish ladder.
- **Secret signs only for deduce-only facts**. Two signs change, at 4.6 and 6.5. This is a data change from the curriculum designer, followed by a re-export and re-verify.
- **Canadian spelling throughout:** colour, -ize, practice (noun) / practise (verb). The UI strings were checked when this was decided; keep to it in new text.
- **Twin Retorts (∨E) layout:** the two seals stack one above the other on phones and sit side by side on wide screens.
- **Hermetic Seal becomes a move, →I becomes "Alembic"** (lead's decision). Hermetic Seal is no longer a recipe card: it's a bench/top-bar move that opens a seal on an assumption. Closing is always done with a recipe card: Alembic (→I), Caput Mortuum (¬I), Revivification (IP). Rename the card, rail icon and justifications ("→I · Alembic"), and update the curriculum text and boards.
