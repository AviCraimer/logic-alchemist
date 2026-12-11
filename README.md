# Logic Alchemist

A browser game that teaches natural deduction (propositional logic, Fitch style) to
12–17 year olds. You are an apprentice alchemist: statements are facts about real
materials ("Citrine is yellow"), connectives are glassware (∧ round flask, ∨ dumbbell,
→ alembic, ↔ twin alembic, ¬ smoked bell jar), and inference rules are recipe cards.
Underneath, it is the TFL proof system of *forall x: Calgary*.

This is **Stage 1**: Worlds 1–3 (Test, Recall, books, ∧I, ∧E, →E, →I with Hermetic
Seals and the Alembic, and Pelican R). See [docs/implementation-plan.md](docs/implementation-plan.md)
for the staged plan.

## Play

- Pick a level. The goal is at the top; your proof sheet is below it.
- **Bench moves** (left rail): *Run test* puts a material under an instrument and gives
  a true fact; *Recall* adds a fact you already know; *Old book* adds an optional premise.
- **Recipe cards**: pick a card, click an ingredient shape on it, then click the row you
  think fits. A wrong row just won't seat. When every ingredient is bound, the rule fires.
- **Hermetic Seal** (bench move, from 3.2): the jar tile on the bench opens a new seal, an
  indented block with an assumption. The **Alembic** card (→I) closes the innermost open
  seal into an alembic; **Calcination** (¬I) closes a seal that reaches the Caput Mortuum (⊥).
- Stars: ★ solved, ★★ at or under par (par counts every line), ★★★ at par with no hints.

Keyboard: every card, ingredient and row is a button (Tab / Enter). Escape puts down a
picked ingredient; Ctrl/Cmd+Z undoes, Shift+Ctrl/Cmd+Z redoes.

## Develop

Requires Node 22+.

```sh
npm install
npm run dev        # dev server at http://localhost:5173/logic-alchemist/
npm test           # unit, property (fast-check) and level-data tests
npm run build      # type-check (tsc) and production build into dist/
npm run preview    # serve the production build
npm run verify:curriculum   # validity + par-minimality search for all 70 levels;
                            # writes docs/curriculum-verification.md (--budget=ms per level, --only=1.1,2.3)
```

Pushing to `main` runs `.github/workflows/deploy.yml`: test, build, and deploy `dist/` to
GitHub Pages (enable Pages with source "GitHub Actions" in the repository settings).

## Layout

```
src/core/      pure logic, no DOM/React: formulas, parser, Fitch checker, recipe cards
               and the binding engine, hidden world model, game state
src/levels/    level data (curriculum.json, exported from the curriculum's checked
               level file) and the loader that turns it into core formulas
src/art/       SVG generators: materials, property tags, glassware (bottom-up layout)
src/state/     Zustand store: session history (undo/redo), progress (localStorage)
src/ui/        React components
test/          Vitest: core, properties, every curriculum level, store-level play
src/verify/    curriculum verifier: campaign validity (also in CI) and the shortest-proof search
scripts/       verify-curriculum.ts (runs the verifier and writes the report)
tools/         export-curriculum.py (regenerates src/levels/curriculum.json)
```

Every model solution in the curriculum (all 70 levels, not just Stage 1) is checked in
CI by the TypeScript checker and replayed through the recipe-card binding engine, so
each level is known to be solvable by clicking cards and rows.

## Licence

Logic Alchemist © 2026 Avi Craimer is licensed under
[Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International](https://creativecommons.org/licenses/by-nc-sa/4.0/)
(CC BY-NC-SA 4.0). This covers the code, the curriculum, the art and the text. The full
licence is in [LICENSE](LICENSE).

- **Free to use** for any non-commercial purpose, including classrooms, schools, home
  schooling and private play.
- **Free to remix** (change it, translate it, build on it) as long as you credit the original
  (Logic Alchemist by Avi Craimer, with a link to this repository) and release your version
  under the same licence.
- **Commercial use** (selling it, or using it in a paid product or service) needs separate
  permission. Teachers and tutors who are unsure whether their use counts as commercial are
  welcome to ask by opening an issue on this repository.
