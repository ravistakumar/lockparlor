# Contributing

New example games and new kinds of puzzle are the most welcome contributions. So are photos of people looking under sofas.

- No dependencies. You need Node.js 20 or newer and nothing else.
- `src/core/kinds.js` lists the kinds of puzzle, and `src/core/puzzles.js` draws them. `src/core/things.js` holds the little pictures and the signs.
- `src/core/prove.js` plays a game and finds what is wrong with it. `src/core/recipe.js` reads what an AI wrote and explains mistakes.
- `src/core/seal.js` makes the players' version, without answers. `src/core/pages.js` makes the sheets to print.
- `src/core/prompt.js` is what every AI reads. If you add a kind of puzzle, explain it there.
- `src/web` is the page, and `src/web/scene.js` is the parlor. `npm run build` joins everything into `lockparlor.html` and refreshes `skills/lockparlor/SKILL.md`. Commit both.
- `npm test` runs all the checks. A new kind of puzzle also needs a reader in `test/read.mjs`, which has to find the code from the printed drawing alone, without looking at how it was made.

If a game says it can be won and you got stuck anyway, please open an issue with the recipe. That is the bug we care about most.
