# Design rules (from the lead)

Rules that hold across the whole game. Check new designs and layout changes against them.

## The size rule: nothing innermost is drawn under 28 px

In a proof step and in the goal, the most deeply nested stone, sign, bottle or pouch is drawn at **28 px or more**, however
deep it is nested. (28 px is the stone; the whole fact with its tag is 34 px.) This is the sheet's normal size, so in
practice **a proof picture never shrinks**.

- Vessels are laid out from the inside out, so a deeply nested statement gets **large**. That is intended.
- A picture wider than its row keeps its size and the row **scrolls sideways**, on a phone and on desktop. Never shrink a
  statement to make it fit.
- **Exceptions**, where small summaries are fine: the result previews when breaking a seal, the Twin Retorts summaries, the
  arguments filled in on a recipe card, and thumbnails in dialogs and books.

In the code: `PIC_FLOOR` in `src/ui/rowGrid.ts`. `test/sizes.test.tsx` checks the sizes pictures ask for;
`tools/measure-sizes.py` measures what a browser really draws, for every level.

(On 13 Dec 2026 a goal-box hotfix replaced this with "never below 55%", which let facts shrink to 19 px (of 34), and
capped wide goals to the row, which took 6.9's to 5 px. Restored 21 Dec.)

## Nested jars

Jars may nest tightly, as long as nothing overlaps or touches.

In the code: `src/art/nest.ts`. `tools/check-overlap.py` measures every statement of the curriculum in a browser; run it after
any change to a vessel's drawing or to the statements.

## Wide pictures show that they continue

Where a proof picture is cut off and scrolls sideways, a soft fade marks the side that has more.

In the code: `markFade` in `src/ui/rowGrid.ts`. `tools/check-fade.py` scrolls every wide picture in a browser.

## Hidden Stones

Every pouch is the same rose velvet. Only the Roman numeral tells pouches apart, never the colour.

## Known facts about two stones

A scratch ("Sapphire scratches Citrine") is a fact about both stones. Once the player knows it, it is listed under both, in the
stone's panel and in the Notebook's Codex, from the first level that teaches one (7.10).
