# Logic Alchemist — To-do

The single list of open work. Decisions behind each item are in `implementation-plan.md` (backlog) and the curriculum and recipe-names docs. Tick items off here as they land.

## Next build: priority order (set by the lead)

1. **Game:** rename the recipes, and make Hermetic Seal a move with an Alembic card for →I.
2. **Game:** build Worlds 4–8, including n-ary ∧ after the Bundle unlock, black, and the Twin Retorts layout these worlds need.
3. Only if tokens remain: update the curriculum doc and the design canvas with the final names.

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
| IP | Revivification (closes a seal) |
| DS | Precipitation (Grimoire) |
| MT | Descension (Grimoire) |
| DNE | Purification (Grimoire) |
| LEM | Rebis (Grimoire) |
| De Morgan | Inversion (Grimoire) |

- [ ] **Game:** make Hermetic Seal a move, add the Alembic card for →I, rename ¬I to Calcination, label ⊥ as Caput Mortuum. Update rail icons, card text, justifications ("→I · Alembic") and level intros.
  - **Hermetic Seal move (lead's spec):**
    - It sits on the bench ("On the bench") once unlocked, always the left-most tile, the same size as the material tiles. Picture: the glass jar with the red wax seal.
    - Tapping it opens no card: it goes straight to the "What do you seal in the flask?" assumption picker.
  - **Alembic card (→I):**
    - Looks like the current Hermetic Seal card. The HAVE part above the line is filled in automatically with the current open seal: the innermost seal, assumption △ … last line □.
    - If no seal is open, the jar on the card is greyed out. Tapping it closes the card and shakes the Hermetic Seal tile on the bench. That teaches the player to open seals from the bench, not from the card.
  - Calcination (¬I) and Revivification (IP) cards follow the same pattern: the player opens the seal with the bench tile, and the card closes it. Calcination closes A … ⊥ to make ¬A; Revivification closes ¬A … ⊥ to make A. Revivification no longer opens its own seal; instead, from World 8 the seal picker suggests the negated goal. Update the curriculum's inventory to match.
- [ ] **Curriculum doc + data:** apply the names above, drop every "(proposed)" label, and update the rule inventory (Hermetic Seal becomes a move).
- [ ] **Design canvas:** rename the recipe cards (Alembic card, Calcination card), make Hermetic Seal a move, and label the ⊥ glyph Caput Mortuum.

## Waiting on the lead

- [ ] **Par shortcuts found by the verifier:**
  - 5.5: 6 lines instead of 7, via Multiplication and a dashed Forger line. Lower par, or count only undashed results?
  - 7.5: 11 lines instead of 13, by reusing one closed seal in two Twin Retorts. Allow it and lower par, or block seal reuse?
  - 8.7: 10 lines instead of 15, skipping the ✶Ⅳ decipher. Reshape the level.
- [ ] **Relations timing** (tabled until the first worlds are settled).

## Game: decided, not yet built

- [ ] n-ary ∧ after the Bundle unlock (4.5/4.6); Separation takes any conjunct in one step. Then re-run the par search, since some pars may drop.
- [ ] Black in the colour palette and game data (the v2 world table already has it).
- [ ] Codex shows facts out of 8 (Principle counts).
- [ ] 12 Marginalia pages (3 Ruling Light + 9 Principle).
- [ ] Remix replays count toward Gilded; drop the fallback.
- [ ] Twin Retorts layout: stacked on phones, side by side on wide screens.
- [ ] Worlds 4–8 (levels 4.1 onward).
- [ ] Codex and Notebook screens, recipe-box art, binding-overlay animation, sound.
- [ ] Challenge tracking (challenge text is hidden in the win bar until then).

## Verification

- [ ] Par still unproven for 7.11, 8.6 and B.1: the search timed out. Re-run with a larger budget, or accept par.
- [ ] Re-run `npm run verify:curriculum` after n-ary ∧ and the seal/naming changes.
