import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { parseRecipe } from "../src/core/recipe.js";
import { pages } from "../src/core/pages.js";
import { KINDS, KIND_NAMES } from "../src/core/kinds.js";
import { solveSheets, cardsIn } from "./read.mjs";

const read = (f) => parseRecipe(fs.readFileSync(new URL(`../examples/${f}`, import.meta.url), "utf8"));
for (const f of fs.readdirSync(new URL("../examples", import.meta.url))) test(`${f}: every printed puzzle gives the right part of the code`, () => { const r = read(f); assert.deepEqual(solveSheets(r), r.clues.map((c) => c.gives)); });

const base = { story: "Once.", ending: "Done.", locks: [{ id: "a", name: "First box", code: "123" }, { id: "b", name: "Second box", code: "999" }] };
const codes = { numbers: ["111", "888", "906", "169", "2468", "1357", "70707", "99999", "538214"], letters: ["OWL", "ZOO", "QUIZ", "HELLO", "JIGSAW", "WIZARDRY", "BUBBLES", "MINIMUM"] };
for (const kind of KIND_NAMES) test(`${kind}: many codes, for every age, can be read back from paper in one way only`, () => {
  let done = 0; for (const age of ["kids", "family", "grown-ups"]) for (const [type, list] of Object.entries(codes)) for (const code of list) {
    const most = KINDS[kind].most[type === "numbers" ? 0 : 1]; if (code.length > most || (kind === "count" && code.includes("0")) || (kind === "wheel" && age === "kids")) continue;
    let r; try { r = parseRecipe({ ...base, name: `Game ${code} ${age}`, age, locks: [base.locks[0], { ...base.locks[1], code }], clues: [{ name: "One", puzzle: "maze", lock: "a", place: "x" }, { name: "Two", puzzle: kind, lock: "b", in: "a", says: "hello there you", gives: code }] }); } catch (e) { if (/two readings/.test(e.message)) continue; throw e; }
    assert.equal(solveSheets(r)[1], code, `${kind} ${age} ${code}`); done++;
  }
  assert.ok(done >= 9, `only ${done} tried`);
});
test("the printed boxes show which part of the code a clue gives", () => { const r = read("cheese.json"), cards = cardsIn(pages(r)), of = (t) => Object.values(cards).find((c) => c.title === t).slots.map(Number).join(""); assert.equal(of("Note on the mirror"), "11000"); assert.equal(of("Torn-up rota"), "00111"); });
