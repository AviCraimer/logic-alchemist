# Logic Alchemist — To-do

The single list of open work. Decisions behind each item are in `implementation-plan.md` (backlog) and the curriculum and recipe-names docs. Tick items off here as they land.

## Staged plan (set with the lead, 9 Dec)

**Stage 1 — tonight (small budget; World 3 polish only):**
1. [x] Sign numerals: a large I / II / III badge on every secret sign.
2. [x] The Forgery's sign: ☽Ⅰ = Amethyst is ruled by the Moon (was ☉Ⅱ Pyrite/Sun). The following signs are renumbered (☉Ⅱ Salamander, ☉Ⅲ Bologna; ☽Ⅱ Selenite, ☽Ⅲ Rock crystal, ☽Ⅳ Silver). The curriculum checker passes all 70 levels and the data is re-exported.
3. [x] Swap 3.7 ↔ 3.8: Pelican first, then The Forgery.
4. [x] Quick wins: the AS line label reads "Hermetic Seal". (The decipher message already named the stone.)
5. [x] Tests and build pass; pushed and deployed. The curriculum doc and the design boards still show the old numbering and order (Stage 4).

**Stage 2 — after the weekly reset (Saturday):**
- [x] Hermetic Seal as a bench move, with an Alembic card for →I. Rename the recipes to their final names (see the table below). (Done 10 Dec.)
- [x] World 4 (∨): new 4.6 Solve et Coagula, order-free ∧ and n-ary flasks from 4.7, recalling several facts, the Twin Retorts pair (balance / gold chain, active retort, gold conclusion seals), the shared proposition picker, the unlock banner and the order-free tutorial. (Done 10 Dec; see the World 4 build log.)
- [x] Opus 5 *Caput Corvi* (pure negation, the 11 Dec restructure; done 11 Dec, see the Opus 5 section below).
- [x] ~~5.5: keep par 7, dashed goals~~ — superseded: the Forger level is now 5.4 with a speech card, par 6, no taint in Opus 5.

**Stage 3:**
- [x] Worlds 6–8: ↔ (Opus 6 done 12 Dec), the review world (Opus 7 done 12 Dec), and World 8 classical with Purification (DNE) as the basic rule and Revivification as a Grimoire shortcut, the secret level B.1 and the Sealed Doors opening (Opus 8 done 12 Dec; see below).
- [x] 7.5: lower par to 11 (seal reuse allowed). 8.7: redesigned (the curriculum split it: 8.7 The Ouroboros reads ✶Ⅳ, 8.8 The Recipe Unmasked has no decipher).

**Stage 4:**
- The merged Alchemist's Notebook: Stones/Codex, Signs, Recipes with the logic pages, and the Cabinet. Finishes, remixes, the 12 Marginalia pages, under-par rewards, sound.
- Then update the curriculum doc and the design canvas with everything decided.

## Opus 5 · Caput Corvi (built 11 Dec, overnight)

Curriculum: the approved draft (`curriculum/v2_opus57_draft`) is adopted as `curriculum/v2` (73 levels, 0 failures; backup in `v2_before_opus57`). Exported to `curriculum.json` / `world.json`; Opus 1–4 data unchanged, no save migration (5.x+ were never playable). The ✶ numerals moved (Emerald ✶Ⅰ, Ruby ✶Ⅱ, Sapphire ✶Ⅲ; keys unchanged).
- [x] Value tests (tinted glass) with the same fanfare for a "no"; "Test (value)" justification.
- [x] ⊥ drawn as the Caput Mortuum (designer's variant E, `src/art/caputMortuum.ts`) everywhere, incl. "Amethyst is blue → ⊥".
- [x] Cards: Putrefaction (¬E, either order), Multiplication (X, through the proposition picker), Calcination (¬I, incl. nested in an Alembic). Rail icons, How it works backs, in-card tips, spotlight.
- [x] 5.2's pre-opened seal (Recall lands above it). 5.4 speech card (masked Forger, nothing on the sheet; the seal picker lists his words first). 5.7 Three Doors with counter-examples. 5.3 discussion card. 5.8 ✶Ⅰ decipher. Dark-chamber banner after 5.10.
- [x] Grimoire: Descension (MT, earned in 5.5) and Precipitation (DS, either bulb, earned in 5.8): Grimoire cards in the recipe box from Opus 5 on (incl. replays), Grimoire page with challenge runs and a "Shortcuts in play" switch, under-par stamp. The Sealed Door (¬¬A ⊢ A) after 5.6.
- [x] Par verification for 5.1–5.10: all OPTIMAL, every par as designed.
- [ ] The Opus 7 Turba sessions (7.1–7.4, 7.6, 7.7, 7.9, 7.11, 7.12) use honesty atoms, oaths and wet ink: the loader skips them until Opus 7 is built (`UNSUPPORTED_LEVELS`).
- [ ] Re-run the full `npm run verify:curriculum` on the 73-level campaign (only Opus 5's rows are current).
- [x] Phones: a "New card … Open it" slip could cover the bench's Hermetic Seal tile (5.4). Fixed in the polish pass (12 Dec): slips keep the bench's tiles, the masks' medallions and their own mask's words clear (`placeSlip` keep boxes, a dashed stem when moved out).

**Decisions:**
- The Opus 5 title *Caput Corvi* is **provisional** (the lead picks from Caput Corvi, Porta Putrefactionis, Opus Nigrum). It lives in one place: `WORLD_TITLE[5]` in `src/levels/index.ts`.
- **Par counts solid lines only** (for Opus 7 later: wet ink is blotted and never counts). Grimoire shortcuts never count toward par; finishing under par is allowed and stamped.

## Opus 6 · Speculum Lunae (built 11–12 Dec, overnight)

Levels 6.1–6.9 from the curriculum (`curriculum.json`), playable end to end (store test plays every model proof through the UI at par; real-browser playthrough at 390×844 and 1280×800). Build log: `outputs/claude/dev/opus6/LOG.md`.
- [x] Cibation (↔E): one card on the rail with a forth / back switch (bondCrossR is `shownAs` bondCrossL); it turns round by itself when the tapped line fits only the other side, with a note. Direction picture on wide cards. Rail icons are the designer's (`sublime`, `cibate`, `cibateBack`), no longer Conjunction's and Projection's.
- [x] Sublimation (↔I): the mirror pair. The card's MAKE opens the bond picker ("Which bond will you forge?" / Open the mirror); both seals open at once (forth assumes the left side, back the right), forth active; red start and gold mark capsules, the Moon's phase (new / half / full), "Close the mirror → line N" only at full moon; the seal that reaches its mark hands the work to its twin; closed pair folds with the hand mirror. Engine: mirror pairs share `GameState.pairs` with Twin Retorts (a pair with `bond`), so nesting (Twin Retorts inside a mirror seal, seals inside, mirrors inside mirrors) and undo work the same.
- [x] Dark chamber: unlock banner after 5.10 with the designer's cabinet and "Sun a stone…" copy; the Test dialog shows it (glows / dark).
- [x] Qualities token (B8) on a stone's page in Recall, only once a Quality is known; 6.1's top-level flask teaches its Qualities to the codex.
- [x] 6.8 The Liar's Crystal: twist intro card (until first won), "The mirror cracks" after the win, then the Turba foreshadowing as its own short card. 6.9 The Great Work: boss intro card (Not yet / Begin the Work), "The Great Work is done" after the win, the emblem on its level node.
- [x] Intros 6.1–6.9, spotlight + in-card tips (6.1 Cibation, 6.3 Sublimation), How it works backs for both cards, hints point at the Sublimation card for a mirror start.
- [x] Par verification 6.1–6.8 (`--budget=150000`): 6.1–6.4, 6.6–6.8 OPTIMAL. **6.5: the verifier finds 3 lines** by recalling "shines in the dark ∧ red" as one flask after Keep testing in the same attempt; the game forbids that since "discoveries count only on a win" (the very reason 6.5 was fixed), so par 5 stands (the curriculum's own par search says OPTIMAL under the new rule). The verifier's Keep-testing model (`src/verify/search.ts`, bundles) predates the rule and should be updated. 6.9: see `docs/curriculum-verification.md`.
- [ ] B13: 6.9 needs the wide layout / collapsed vessel outline. For now its goal (1720 px) is scaled to the sheet with its reading under it, and the long lines inside the mirror seals scroll in their rows.
- [ ] An Opus 6 completion screen beyond 6.9's after-win card (design mentions the emblem there).
- [x] Phones: after a mirror seal reaches its mark (or a retort auto-switch) the sheet now scrolls gently to the twin's "next line goes here", only if it is out of view and never on a card open or a line tap (polish pass, 12 Dec). Nested sticky pair headers (6.9) now stack.

**Decisions (provisional, lead to confirm; each lives in one place):**
1. Sublimation opens a mirror pair from a bond picker (`openBondPicker`, `openMirror`), like Twin Retorts; there is no manual two-seal route.
2. Cibation is one card with a switch that flips by itself (`mirrorRecipe` in the store's `clickRow`).
3. 6.9's goal art is scaled to the sheet width (`useWideGoal` in ProofSheet; only goals wider than twice the sheet), until B13.
4. Twin alembic bulbs stay equal size (no change to `vessels.ts`).
5. The Qualities panel shows only after a Quality of that stone is known (`QualitiesPanel` in Panels.tsx); `factsLearned` learns the Qualities in a top-level flask.
6. Silver is used for the mirror and the Moon only, never on lines.
7. 6.8's foreshadowing line is its own short card after the win (`AFTER_WIN_6` in `src/levels/opus6.ts`).
Also (developer's choices): the twist/boss intro cards show on every entry until the level is first won; when a mirror seal reaches its mark, new lines go to its twin (as in the design mockup).

## Opus 7 · Turba Lapidum (built 12 Dec, overnight)

Levels 7.1–7.12 from the curriculum (`curriculum.json`; the loader no longer skips anything), playable end to end (store test plays every model proof through the UI at par with 3 stars; real-browser playthrough at 390×844 and 1280×800). Build log: `outputs/claude/dev/opus7/LOG.md`.
- [x] Honesty facts `hon.<session>.<mask>` ("the Lion speaks truly"; the bell jar: "speaks falsely"): the designer's roundel + speech tag on the sheet (vessels.ts hook), per-session truth table (world.py HON), deduce-only (the checker rejects a test of it; no bench card, never in Recall or the codex).
- [x] Testimony lines "X speaks truly ↔ words": givens in Sessions I–III, oaths from Session IV (**Take the oath**: top level, dry, once per mask, counts like a book page). Speech cards (wide: side column, one open at a time, folded while a recipe card is in hand; phone: a bar of medallions above the sheet). The Assembly's ruling card. 7.11's Eagle: "Nothing here to weigh".
- [x] Wet ink: **Copy the words** (at the cursor, may go inside a seal) and 7.3's pre-placed line. Taint as engine.py (direct cites; a seal only through its last line). Dashed rows with blot/smear and "WET · CITES n", the seal note (dry/wet), the wet-goal message, the counter "N lines · +M wet · par P"; wet ink never enters the codex, the Roll or a decipher; the first wet line brings the Archivist's note. Blotting at the win (rocker blotter row by row, then the sheet redrawn without the wet rows and the numbers closed up, old numbers struck through for 1.5 s; reduced motion: a short fade); Undo brings the wet rows back.
- [x] 7.5 (par 11): Twin Retorts can **reuse a closed seal** as one retort (the ☽Ⅳ retort serves both ∨E): binding a dumbbell whose bulb a closed, citable seal already assumes asks "Reuse lines 4–5" / "Two new retorts".
- [x] Session intro cards (I–IX), emblem plates (7.5, 7.8, 7.10; the plate also heads the Book dialog), the Roll of the Assembly (Notebook page: level list and the Opus 7 rail), 7.3 discussion card, Sealed Door II after 7.8 (opens 8.4), deciphers ✶Ⅱ (7.4) and ✶Ⅲ (7.7), Opus 7 node emblem, crumb "7.4 IV · The Lion's Recipe", Next: "Session IV", chair's win lines.
- [x] Spotlight/tips: the masks (7.1), Take the oath (7.4, with a slip) and Copy the words (7.4, pulse only); tier-2 hint points at the oath to take; ghost row names it. Grimoire page lists the Precipitation runs of 7.6 (8), 7.7 (11), 7.9 (9), 7.12 (16) once reached.
- [x] Verifier: no more Keep-testing bundles (the game's provisional-discovery rule): **6.5 is now OPTIMAL at par 5**. Oaths are premise-like moves; claims are left out (wet ink never helps a dry goal). See `docs/curriculum-verification.md`.
- [ ] Mask-slip animation (`w7slip`): only the 0.3 s cross-fade is built (decision 7).
- [x] Testimony lines whose words are a big recipe (7.4's Lion, 7.11's Peacock) are scaled to the row on phones with the reading under it (polish pass, 12 Dec; `fitsRow` in ProofSheet.tsx). On wide screens they still scroll in their row.
- [ ] Challenges (7.3 "never cite line 1", the Grimoire runs) are not judged yet (as everywhere: challenge tracking is still to do).
- [ ] Writer's pass on the plate verses and mottos (designer's draft copy) and on the session chair lines.

**Decisions (provisional, lead to confirm; each lives in one place):**
1. Par counts dry lines only; wet lines are blotted at the end and shown as "+N wet"; the goal must be reached in dry ink (`lineCount`/`wetLines` in `src/core/game.ts`/`proof.ts`; the counter in Play.tsx).
2. Copy the words is built alongside Take the oath (`copyWords` in the store; `.w7copy` in Opus7Screens.tsx).
3. All 12 levels kept.
4. Testimony twin alembics (one side an honesty fact) size each bulb to its own contents; other twin alembics keep equal bulbs (`own` in `vessels.ts`).
5. A speaker's portrait follows what the player has proved (dry, top level, or on the Roll), never the hidden answer (`maskState` in Opus7Screens.tsx).
6. Plate verses/mottos: the designer's draft copy (`PLATES` in `src/art/w7Plates.ts`), flagged for a writer's pass.
7. Mask slip: a simple cross-fade (`.w7portrait`, CSS).
8. 7.11's Eagle: the oath button disabled, "Nothing here to weigh".
Also (developer's choices): session intros and plates show on every entry until the level is first won; the 7.5 reuse is offered as a question when Twin Retorts are bound; a won level's portraits keep their Roll state on replay.

## Opus 8 · Via Sicca: the two Ways (reworked 12 Dec; WAYS-DESIGN.md)

- [x] **Purification → Reduction → Rectification** (DNE; lead, Dec 12: "reductio" means reductio ad absurdum): card id `rectification` (save v9), every player-facing mention, the recipe text (recipes.json), the tips, the spotlight, Door I, the Grimoire derivations. The card keeps the two-jars picture; its rail icon is the designer's `reductionIconSvg`.
- [x] **The Stone mark → the dry way's mark** (via sicca, `dryMarkSvg`): a dry step (Reduction, Revivification, Rebis, classical Inversion) carries the clod split by the crack, and a line that rests on one carries the dust. It spreads exactly as before (`dryWayLines`, `dryWayMarks` with `steps` and `onWay`), and the line number turns ochre. The red Stone is never a line mark now.
- [x] **Pure → the wet way** (via humida, `wetMarkSvg`): the win-bar stamp, the chip and the level list. The wet-way challenges 8.2 and 8.8 (`WET_WAY_CHALLENGE`) now show as a chip while you work too.
- [x] **8.3's card: the two Ways.** Brouwer's wet way stops at line 8; Hilbert's dry way takes line 9. It has the two-ways emblem. 8.4's margin card reads "One dry step is enough".
- [x] **Opus 8 is now "The Scorching Way"** (lead, 12 Dec; was "Via Sicca"; the dry way is still called the dry way in cards and marks). Its level-list emblem was removed (players discover it in the game). Its level-list emblem is the Alkahest's egg in a dry ring. **8.9 is "Alkahest the Universal Solvent"**; its intro still names Peirce's law. **The finale is the Alkahest** (`alkahestSvg`, `ALKAHEST_COPY`; the tally counts levels won "by the wet way").
- [x] **Feats:** Two Schools → **Two Ways** (`two-ways`, marks `ways:*`). One Drop's text now says "a single Reduction". Both feats' group is now "Opus 8 · Via Sicca".
- [x] **Save v8** (`migrateWays`): renames every id wherever a save keeps it (`purification` → `reduction`, `pure` → `wetWay`, `two-schools` → `two-ways`, `schools:*` → `ways:*`, `note:stone` → `note:dryway`). Stars, facts and earned feats are kept.
- [ ] **Open (lead):**
  - (decided) 8.1 is now "Rectificatio Rapida"; its win line is "One rectification, quickly done: the jars are lifted."
  - The designer's WAYS_COPY (w8Ways.ts) still says Reduction: `legendStep`, `markLabel.step`, `firstTime`, `ruleName`, `ruleCard`, `card84.paras[1]`. The game overrides them in `src/levels/waysCopy.ts` until the designer updates them.
  - Whether the two-ways emblem keeps its small red Stone.
  - Whether "by the wet way" should count levels or proofs.
  - The designer's art modules still hold the old words in their own copy (w8Doors `DOOR_OPEN_COPY`, w8Stone `STONE_COPY`/`FINALE_COPY`). The game overrides or no longer uses them (`src/ui/opus8Art.ts`).

## Opus 8 · The Philosopher's Stone (built 12 Dec, overnight; superseded by the two Ways above)

Curriculum: the curriculum designer's Opus 8 rewrite (`curriculum/v2_opus8_draft`, OPUS-8-PROPOSAL.md) is adopted as `curriculum/v2` (74 levels, 0 failures, 16/16 signs; backup in `v2_before_opus8`). Exported to `curriculum.json`; Opus 1–7 entries byte-identical and `world.json` unchanged, so no save migration (Opus 8 was never playable; ids 8.2–8.9 changed meaning, see the curriculum's CHANGES.md). Levels 8.1–8.9 and B.1 are playable end to end (store test plays every model proof through the UI at par with 3 stars, Notebook 16/16; real-browser playthrough at 390×844 and 1280×800). Build log: `outputs/claude/dev/opus8/LOG.md`.
- [x] **Purification** (DNE, ¬¬△ ⊢ △): the one basic classical card, from 8.1 (rail icon, How it works, in-card tip, spotlight). Checker rule `DNE` in `src/core/proof.ts`; the par search knows it (¬¬φ candidates, so seals on ¬φ are in reach).
- [x] **Grimoire shortcuts:** Revivification (IP, earned in 8.2; closes a seal on a bell jar, also from the seal's close bar), **Rebis** (LEM as cases, earned in 8.3: the card asks "What do you split on?" and opens two retorts at once, A and ¬A, closed like Twin Retorts; rule `LEM`), **Inversion** (De Morgan, earned in 8.6: one card with four shapes that turns to fit the line tapped, like Cibation; rule `DEM`). Earned screens with the designer's emblems; Grimoire page runs (8.3–8.9 Revivification, 8.4–8.6 Rebis, 5.9/5.10 Inversion replays).
- [x] **Sealed Doors open:** Door I on the win of 8.1 (8.1's intro card *is* the door), Door II on the win of 8.4 (then the Archivist's margin, "One drop is enough"). The Grimoire page marks them open; the level list shows a door badge on 8.1 and 8.4.
- [x] **The Stone mark (B12):** automatic, spreads like wet ink (`stoneLines` in proof.ts; drops and touched in `src/levels/opus8.ts`), a red speck in the line-number gutter (a cut stone on the classical step itself), the goal box too; the win bar counts the touched lines. **Pure:** a win whose goal line the Stone never touched, or whose Pure challenge is met (8.2 "only one line touched", 8.8 "keep *Lodestone is not ruled by the Moon* free of the Stone"), is recorded (`progress.pure`) and shows a lily in the win bar and the level list.
- [x] **Liber Mutus:** every Opus 8 book page is a plate: the Book dialog shows the plate engraving and the page as a picture only (the words for screen readers), "Add the plate"; on the sheet the row has a plate frame and no reading under it. A switch, "Words under the plates", shows the words (persisted).
- [x] Opus 8 seal picker: on the outer sheet it lists **the bell jar of the goal first**, tagged with the Stone.
- [x] Decipher beats 🜔 (8.1), 🜍Ⅱ (8.2), ☽Ⅳ (8.5), **✶Ⅳ (8.7, The Ouroboros: the goal is the sign, so it cannot be skipped)**, ☿Ⅱ (8.9). 8.3 two-schools discussion card. Win lines (8.1, 8.4, 8.7, 8.9, B.1). Intros 8.1–8.9 and B.1. Opus 8 node emblem.
- [x] **Finale** after the first win of 8.9: the Stone revealed (the designer's Ouroboros), with the tally (signs, under par, pure proofs) and the secret-shelf hint.
- [x] **B.1 Dummett's Choice (secret):** hidden from the level list (and from "Next") until every Opus 8 level 8.1–8.9 is finished at par or under; until then the Opus 8 section ends with a bookcase and "One book on the Opus 8 shelf has no title. n/9 at par." It opens on the secret-door intro card.
- [ ] Challenges other than the two Pure ones are still not judged (challenge tracking, as everywhere).
- [ ] The mid-proof Stone-mark "spread" animation (`w8spread`) is styled but not triggered.
- [ ] Rebis splits that the player closes are drawn as two plain closed seals (no folded "closed pair" band as Twin Retorts have).

**Decisions (provisional, lead to confirm; each lives in one place):**
1. 8.7 The Ouroboros added (74 levels) — the curriculum's open question 1.
2. The Stone mark is automatic, not a player quiz (open question 2); Pure = the goal line untouched, or the level's Pure challenge met (`proofPure`, `PURE_CHALLENGE` in `src/levels/opus8.ts`).
3. Rebis is the cases form (A … B, ¬A … B ⟹ B), opened as a split pair (open question 3).
4. The Liber Mutus title plate carries no author name (open question 4).
5. B.1 unlock: every Opus 8 level at par or under (open question 5; `secretUnlocked` in `src/levels/opus8.ts`).
6. 8.8's flask goal: the codex learns only top-level atoms, as before (open question 6: nothing new learned from the flask).
7. Revivification and Rebis/Inversion are offered in Opus 5–7 replays too (as Descension and Precipitation are): Inversion's 5.9/5.10 replays are the curriculum's own runs.

## The Library (curriculum's volumes, feats and recipes adopted 11 Dec, M6)

- [x] Volumes from the curriculum's `volumes.json` (one per Opus 3–8; 51 pages, 15 of them thematic; one leaf per page with its own prose; plates from the level that uses the page). `VOLUMES_PROVISIONAL` is false.
- [x] Feats from `achievements.json`: 21 feats, 8 hidden, every one judged at the win (plus retro judges where an old save can decide: Economy of the Stone, The Untitled Book, Dummett's Choice, Magnum Opus). Event marks kept in `progress.featMarks` (tinted glasses, 5.7's doors, page and early-reading marks, Tabula Rasa levels, routes).
- [x] Recipes from `recipes.json` via `fromCurriculum`; the Hermetic Seal and Caput Mortuum (not recipe cards) still get Notebook entries.
- [x] Level changes from the curriculum: 3.6 (par 3 → 5), 3.11, 4.4 and 4.6 (their pages are givens now), 4.5, 4.9, 5.7 (the doors speak of salt), 8.4 / 8.6 (lodestone, earth), 8.8 (the page is a given), 8.7 / 8.9 novelty. Save v7: stars and wins kept for every changed level; 3.6's best rises to the new par.

**Decisions (confirmed by the lead, 11 Dec — no longer provisional):**
- Premises come only from the current Opus's volume (the whole volume, not just the level's pages).
- Early deciphers are allowed (reading a sign in a volume before its level), with the hidden feat "Reading Ahead".
- 4.4, 4.6 and 8.8: their pages become givens; 3.6's par goes from 3 to 5.
- The book hint on a level that needs no page says "No page is needed here." and costs no star.
- Thematic pages stay inert (readable, addable, never needed).

**Open:**
- [ ] Volume titles differ: the curriculum names v4 *De Tribus Principiis*, v5 *Caput Corvi*, v6 *Speculum Lunae*, v7 *Emblemata Turbae*; the designer's shelf art (`src/art/libShelf.ts`, not ours to edit) names them *Liber Trium Principiorum*, *Liber Corvi*, *Tabula Smaragdina*, *Tabulae Aulae* (and the bench tile of v4 reads *Tria Prima*). The game shows the designer's titles; designer and curriculum to agree.

## World 3 fixes (Stage 1 details — done 9 Dec)

- [x] **Swap 3.7 and 3.8:** Pelican comes first (3.7), then The Forgery (3.8), because the Forger's cheat is a misuse of Pelican. Already checked in a scratch copy of the curriculum checker: all 70 levels pass and the decipher order is unchanged. Apply in `research/tools/v2/levels.py`, re-export the game data, and move the intros and the forgery screen with the level.
- [x] **Make sign numerals legible:** ☉Ⅰ and ☉Ⅱ currently look identical because the Roman numeral is tiny. Draw the numeral large and clear on every sign, and name the stone in the Notebook once deciphered.
- [x] **Vary the Forgery's sign:** use a ☽ Moon fact about a stone the world table rules by the Moon (e.g. Amethyst or Selenite) instead of ☉Ⅱ, so it isn't a second Sun decipher in a row. Renumber the Sun and Moon signs that follow, and re-run the checker.

## Final recipe names

Settled names (see the Recipe Names doc):

| Formal | Name |
| --- | --- |
| ∧I | Conjunction |
| ∧E | Separation |
| →E | Projection |
| AS (assumption) | **Hermetic Seal** — a move that opens a seal, not a recipe card |
| →I | **Alembic** (recipe card; closes a seal) |
| R | Pelican |
| ∨I | Dissolution |
| ∨E | Twin Retorts |
| ¬E | Putrefaction |
| X | Multiplication |
| ¬I | **Calcination** (closes a seal) |
| ⊥ | **Caput Mortuum** (the name and glyph of ⊥ itself, not a rule) |
| ↔E | Cibation |
| ↔I | Sublimation |
| DNE | **Reduction** (was Purification) — the basic classical rule (World 8, the dry way), replacing IP |
| IP | Revivification — Grimoire shortcut, earned by proving it with Calcination + Reduction |
| DS | Precipitation (Grimoire) |
| MT | Descension (Grimoire) |
| LEM | Rebis (Grimoire) |
| De Morgan | Inversion (Grimoire) |

- [x] **Game:** make Hermetic Seal a move, add the Alembic card for →I, rename ¬I to Calcination, label ⊥ as Caput Mortuum. Update rail icons, card text, justifications ("→I · Alembic") and level intros.
  - **Hermetic Seal move (lead's spec):**
    - It sits on the bench ("On the bench") once unlocked, always the left-most tile, the same size as the material tiles. Picture: the glass jar with the red wax seal.
    - Tapping it opens no card: it goes straight to the "What do you seal in the flask?" assumption picker.
  - **Alembic card (→I):**
    - Looks like the current Hermetic Seal card. The HAVE part above the line is filled in automatically with the current open seal: the innermost seal, assumption △ … last line □.
    - If no seal is open, the jar on the card is greyed out. Tapping it closes the card and shakes the Hermetic Seal tile on the bench. That teaches the player to open seals from the bench, not from the card.
  - The Calcination (¬I) card follows the same pattern: the player opens the seal with the bench tile, and the card closes it (A … ⊥ gives ¬A). From World 8 the seal picker suggests the negated goal, so the player can follow up with Purification (¬¬A gives A). The Revivification shortcut, once earned, closes ¬A … ⊥ straight to A.
- [ ] **Curriculum doc + data:** apply the names above, drop every "(proposed)" label, and update the rule inventory (Hermetic Seal becomes a move).
- [ ] **Design canvas:** rename the recipe cards (Alembic card, Calcination card), make Hermetic Seal a move, and label the ⊥ glyph Caput Mortuum.

## Decided: DNE replaces IP as the classical rule

The lead's call: players should see the classical step on its own. ¬I + DNE derives IP, and IP + ¬I derives DNE, so either can be the primitive.
- [x] **Curriculum:** World 8 uses Purification (DNE: from ¬¬A infer A) as its one classical rule. The usual pattern is a seal on ¬A … ⊥, Calcination to make ¬¬A, then Purification to make A. Re-plan the World 8 levels and pars; each former IP step costs one extra line. Revivification (IP) becomes a Grimoire shortcut, earned in the level where the player first proves it.
- [x] **Game and design:** the Purification card becomes a basic rule (not Grimoire); Revivification gets the Grimoire border.
- [x] Re-run the verifier on World 8 afterwards (12 Dec; see `docs/curriculum-verification.md`).

## Later (when the Grimoire worlds are built): under-par rewards

The lead's call: par stays as it is, computed with basic rules only. Shortcuts don't count toward par.
- [x] (Opus 5: a small under-par stamp on the win bar, the level list and the Grimoire page.) Add an "under par" reward for finishing a level in fewer lines than par, which Grimoire shortcuts make possible, including on replays of earlier levels with shortcuts earned later. For example, a small Grimoire stamp on the level, possibly counted on the finish ladder.
- [ ] Not a priority: do it once Worlds 5–8 (where shortcuts are earned) are in the game.

## Waiting on the lead

- [x] **Par shortcuts found by the verifier: decided.**
  - 5.5: keep par 7. A result that depends on a Forger claim is dashed and doesn't count as solving the level; the game must enforce this (the goal must be reached undashed).
  - 7.5: reusing one closed seal in two Twin Retorts is allowed; lower par from 13 to 11 (Stage 2/3 data change, then re-verify).
  - [x] 8.7: redesigned before building World 8 (split into 8.7 The Ouroboros, whose goal is ✶Ⅳ itself, and 8.8 The Recipe Unmasked, no decipher).
- [ ] **Relations timing** (tabled until the first worlds are settled).

## Game: decided, not yet built

- [x] n-ary ∧ and order-free matching from 4.7 (unlocked by 4.6); Separation takes any conjunct in one step. World 4 pars re-verified: none dropped.
- [ ] Re-verify Worlds 5–8 pars with order-free ∧ when those worlds are built.
- [ ] Black in the colour palette and game data (the v2 world table already has it).
- [ ] Codex shows facts out of 8 (Principle counts).
- [ ] 12 Marginalia pages (3 Ruling Light + 9 Principle).
- [ ] Remix replays count toward Gilded; drop the fallback.
- [x] Twin Retorts layout: stacked on phones, side by side on wide screens.
- [x] World 4 playable (4.1–4.9).
- [x] Opus 5 (5.1–5.10).
- [x] Opus 8 (12 Dec; see the Opus 8 section).
- [ ] Notebook › Recipes "Laws of the glass" page (for now the order-free tutorial is re-opened from a "Laws of the glass" entry at the foot of the recipe box, in levels from 4.7).
- [ ] **One book for the Codex and the Notebook** (lead's idea): a single "Alchemist's Notebook" opened from one button, with sections (tabs) for Stones (the Codex pages), Signs (deciphered and still-mysterious symbols, n/16), the Recipes (the recipe box) and the Cabinet. The book is handwritten; the old printed books stay separate. Deciphering a sign also stamps the fact on that stone's page as DEDUCED, with links both ways. Update the design boards to match.
  - **Recipes section adds real logic** (lead's idea): each recipe's page shows its official name (e.g. Projection: *Conditional elimination*, modus ponens, →E), the rule written in standard notation (A → B, A ⊢ B, with the Fitch/forall x layout), a short plain-language explanation of why it is valid, and a line of history or context where there is one (e.g. modus ponens, ex falso quodlibet, De Morgan, Peirce's law; why IP is classical). Grimoire pages also show the derivation that earned the shortcut. Aim for 3–5 short paragraphs per rule at a 12–17 reading level. The text should be written by the curriculum designer and checked by a logician.
- [ ] Recipe-box art, binding-overlay animation, sound.
- [ ] Challenge tracking (challenge text is hidden in the win bar until then).

## Level-design notes

- A level's discoveries (test results, top-level facts, deciphered signs) join the codex only when the level is won; until then Recall does not offer them, and Restart, Undo past the discovery or leaving the level drops them. A result tested but not written down stays addable as a Test line from the Test dialog in that attempt.
- A one-test choice only bites on the first playthrough: a won level's discoveries are permanent, so replays can recall them.
- [x] **6.5:** redesigned in the curriculum (par 5); the par search no longer bundles parts tested in the same attempt (12 Dec), and finds 6.5 OPTIMAL.

## Verification

- [x] Re-ran `npm run verify:curriculum` with the whole-volume premises (11 Dec, M6; 4594 s, 60 s per level and 300 s for the 13 hard levels): 74/74 valid, **no shorter proof**, 51 OPTIMAL, 23 INCONCLUSIVE with lower bounds (see `docs/curriculum-verification.md`).
- [ ] Par is unproven by the game's own search, with the whole volume, for 4.5, 4.8, 4.9, 5.9, 5.10, 6.7–6.9, 7.4–7.9, 7.11, 7.12, 8.3–8.6, 8.8, 8.9 and B.1. The curriculum checker and the earlier own-page runs cover most of them. A long overnight run (e.g. `--budget=1800000`), or a search that prunes inert or thematic pages, would close the gap.

## Future idea (lead, Dec 11): later books unlock under-par replays
Not a priority yet. A page in a later Opus's volume could let the player beat par on an earlier level when replaying it, giving another reason to read the Library and replay levels. Needs:
- a rule for which volumes a replay may draw premises from (today, as the lead confirmed for play, only the level's own Opus volume);
- curriculum work choosing such pages on purpose and verifying the new routes, without making the first playthrough easier;
- a way to surface these routes, e.g. as Grimoire-style "Where it beats par" entries or as feats.

## Pending the lead's playthrough: the speaker tile (5.4, Opus 7 Turba) — 12 Dec
The lead wants to play the current Opus 5 and Opus 7 speaker levels before deciding anything here.
- Today: the speaker's card (the Forger's masked speech, the Assembly's testimony) sits above the sheet; the bench tile only scrolls it into view (and re-shows it on phones). Its actions ("Seal his words", "Take the oath", "Copy the words") are on the card.
- Proposal under consideration: tapping the tile opens the speech card as a dialog with the same actions, like the Book and the stones, so the card no longer sits above the sheet.
- No change until the lead decides. The speaker tile appears only on those levels, so it doesn't crowd the Opus 9+ bench (Book · Tome · Hermetic Seal · Alkahest · stones).

## Workbench redesign (designed, waiting) — 13 Dec
The lead wants to come back to this. Design: /home/claude/outputs/claude/design/workbench/WORKBENCH-DESIGN.md (+ after/*.png).
- Phone: a main menu at the bottom — Special apparatus · Recipe box · Materials · Books — each opening a submenu with a back button and tabs; closing moves (Alembic, Calcination, Revivification, Distillation, close retorts/mirror) live only on the apparatus close bar; the Grimoire merges into the recipe box as a violet section; the speaker tile goes in Books under "Voices".
- Desktop: no menu; recipe box as one list on the left, Special apparatus / Materials / Books on the right.
- Open questions for the lead: flat mode for ≤ 4 items; single-item groups; greyed vs hidden closers; reopen the last group vs return to the menu; "Books & voices"; Grimoire marking.

### Revised plan, in progress with the lead — 18 Dec (supersedes the 13 Dec design above; not yet sent to the designer)
- Three areas, each a real place in the workshop: **Workbench** (stones, books, tome) · **Cabinet** (apparatus that opens a structure: Hermetic Seal, Alkahest, Twin Retorts, Sublimation, Rebis) · **Recipe box**. Phone: tabs at the bottom. Desktop: all three visible; arrangement depends on the rest of the layout (if they sit in a side column, stack them vertically).
- Closers live on their seal or retort, not in the box: Alembic, Calcination, Revivification, Distillation.
- Speakers keep their card above the proof; their bench tile is dropped.
- **No Grimoire cards.** Each secret recipe is the back of the basic card it pairs with; once discovered, the card can be flipped either way at any time (3D flip animation). Pairs (revised 18 Dec, 11:45):
  - Projection ⇄ Descension (MT)
  - Putrefaction ⇄ Precipitation (DS)
  - Separation ⇄ Rebis (LEM; see the open question below)
  - Rectification ⇄ Inversion (DeM)
  - Calcination ⇄ Revivification (IP), on the seal

  Twin Retorts stays in the cabinet with no back. Cards need a real card design.
- **No merging of introduction and elimination cards**: doing it for some would raise why not for all.
- **Decided: Sublimation becomes a recipe card.** From A→B and B→A it makes A↔B. The paired "mirror" seals go; players build the two alembics with the Hermetic Seal. Opus 6 pars and any text about the mirror pair need re-checking. The cabinet is left with three items: Hermetic Seal, Twin Retorts and Alkahest.
- **Decided: Rebis makes the single step A ∨ ¬A, with no seal.** The player then takes it into the Twin Retorts; there is no special apparatus for Rebis. Pars of Opus 8 levels that used the old two-seal Rebis may rise by one, so the curriculum must re-check them.
- **No card bloat:** a future secret recipe is added only if it pairs well with an existing card.
- **The Grimoire is eliminated** (too confusing alongside the tome).
- Glassware / other split of the recipe box: on hold.
- **Later, after this round:** consider renaming the tome "Grimoire". Not before, to avoid confusion.
- **Two-way cards for equivalences** (like Cibation's existing forward/back switch):
  - Inversion covers De Morgan in both directions. ¬A∨¬B ⊢ ¬(A∧B) is wet-safe; ¬(A∧B) ⊢ ¬A∨¬B is dry.
  - Rectification gains the constructive direction A ⊢ ¬¬A alongside its elimination ¬¬A ⊢ A, which is dry.
- **Dry/wet way toggle:**
  - **Where:** a coin-like token with the wet or dry symbol etched in it, sitting on the line between the proof steps and the goal. It appears from Opus 8.
  - **Behaviour:** tapping flips the coin, with a flip animation. Wet mode disables every dry rule or direction: Rectification's elimination, Revivification on the seal, Rebis on the Twin Retorts, and De Morgan's dry direction.
  - **Can't switch:** if the proof already holds dry steps, tapping toward wet makes the coin shake. Only the steps made directly by a dry rule are highlighted; steps that rest on them keep their normal dry mark.
  - **Levels that must be done the wet way:** the coin flips to its wet side as the level opens and freezes in ice. It can't be flipped there.
  - **Marks and par:** dry marks stay. Par is worked out per way where a level allows both.

### Decided 20 Dec: recalled facts on replays
- Recall offers every fact the player has learned, including facts from levels won later (for example 4.8 gives "Gold is lustrous", which shortens a replay of 3.11 to 6 steps against par 8). The lead chose to leave this as it is: later knowledge is a legitimate edge on replays. Pars are still computed from what the level and earlier levels offer.
