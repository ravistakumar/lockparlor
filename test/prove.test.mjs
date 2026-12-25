import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { parseRecipe } from "../src/core/recipe.js";
import { prove } from "../src/core/prove.js";
import { pages } from "../src/core/pages.js";
import { seeded } from "../src/core/random.js";
import { solveSheets } from "./read.mjs";

const load = (f) => JSON.parse(fs.readFileSync(new URL(`../examples/${f}.json`, import.meta.url), "utf8")), NAMES = fs.readdirSync(new URL("../examples", import.meta.url)).map((f) => f.replace(".json", ""));
// A second solver that shares nothing with the first. It tries every order of opening locks, and to open one it
// has to hold the papers and type a code. "without" takes one paper away, to see if the game still works.
function brute(recipe, answers, without = null) {
  const papers = recipe.clues.flatMap((c, i) => [[`c${i}`, c.at.inside], ...(c.tool ? [[`t${i}`, c.tool.inside]] : [])]).filter(([k]) => k !== without), start = new Set(), todo = [0], full = 2 ** recipe.locks.length - 1; start.add(0);
  while (todo.length) {
    const open = todo.pop(), hand = new Set(papers.filter(([, at]) => at === null || open & (1 << at)).map(([k]) => k));
    recipe.locks.forEach((l, i) => { if (open & (1 << i)) return; const typed = recipe.clues.map((c, k) => (c.lock !== i ? "" : hand.has(`c${k}`) && (!c.tool || hand.has(`t${k}`)) ? answers[k] : "?")).join(""); if (typed === l.code) { const next = open | (1 << i); if (!start.has(next)) { start.add(next); todo.push(next); } } });
  }
  return { all: start.has(full), end: [...start].some((s) => s & (1 << (recipe.locks.length - 1))), states: start.size };
}
const papersIn = (r) => r.clues.flatMap((c, i) => [`c${i}`, ...(c.tool ? [`t${i}`] : [])]);
for (const f of NAMES) test(`${f}: a second solver wins with the printed sheets alone, and needs every one of them`, () => {
  const r = parseRecipe(load(f)), answers = solveSheets(r), p = prove(r); assert.deepEqual([p.works, p.problems], [true, []]); assert.ok(brute(r, answers).all);
  for (const paper of papersIn(r)) assert.equal(brute(r, answers, paper).end, false, `${paper} is not needed`);
  assert.equal(new Set(r.locks.map((l) => l.code)).size, r.locks.length); assert.deepEqual([...p.order].sort(), r.locks.map((_, i) => i));
});
test("random games: the proof and the second solver always agree", () => {
  const r = seeded("random games"); let good = 0, bad = 0;
  for (let n = 0; n < 4000; n++) {
    const L = 2 + r.upTo(4), C = L + r.upTo(3), where = () => (r.next() < 0.42 ? null : r.upTo(L)), locks = Array.from({ length: L }, (_, i) => ({ name: `L${i}`, code: String(100 + n * 7 + i * 13), opens: "" })), kinds = r.shuffle(["wheel", "symbols", "window", "maze", "maze", "maze", "count", "fold"]);
    const clues = Array.from({ length: C }, (_, i) => ({ name: `C${i}`, kind: kinds[i], lock: i < L && r.next() < 0.85 ? i : r.upTo(L), story: "", says: "", hint: "", things: [], at: { place: "", inside: where() }, ...(["wheel", "symbols", "window"].includes(kinds[i]) && { tool: { place: "", inside: where() } }) }));
    locks.forEach((l, i) => { const mine = clues.filter((c) => c.lock === i); mine.forEach((c, k) => { c.gives = mine.length === 1 ? l.code : l.code.slice(k, k === mine.length - 1 ? undefined : k + 1); }); });
    const g = { name: "x", line: "", age: "family", story: "", ending: "", minutes: null, locks, clues }, answers = clues.map((c) => c.gives), fine = brute(g, answers).all && papersIn(g).every((p) => !brute(g, answers, p).end);
    if (clues.filter((c) => c.lock === clues[0].lock).length > 3) continue;
    const p = prove(g); assert.equal(p.works, fine, JSON.stringify({ clues: clues.map((c) => [c.lock, c.at.inside, c.tool?.inside]), problems: p.problems })); if (fine) good++; else { bad++; assert.ok(p.problems.length); }
  }
  assert.ok(good > 40 && bad > 1000, `${good} good, ${bad} bad`);
});
const spoil = (f, change) => { const r = load(f); change(r); try { return prove(parseRecipe(r)).problems.join("\n"); } catch (e) { return e.problems.join("\n"); } };
test("planted mistakes are caught and explained", () => {
  const cases = [
    ["a clue is missing", (r) => r.clues.shift(), /"The suspicious lunchbox" can never be opened, because no clue is for it/],
    ["half a code is missing", (r) => r.clues.splice(2, 1), /has the code "BROOM", but its clue gives "BR"/],
    ["locked behind itself", (r) => { delete r.clues[0].place; r.clues[0].in = "lunchbox"; }, /circle: opening "The suspicious lunchbox" needs something that is locked behind "The suspicious lunchbox"/],
    ["two locks wait for each other", (r) => { delete r.clues[0].place; r.clues[0].in = "alibi"; }, /circle: opening "The suspicious lunchbox" needs something that is locked behind "The box of alibis", and opening "The box of alibis" needs something that is locked behind "The suspicious lunchbox"/],
    ["a lock with nothing behind it", (r) => { r.clues[4].tool_in = "alibi"; }, /Nothing is waiting behind lock "The cleaning rota"/],
    ["a clue after the end", (r) => { r.clues[1].in = "vault"; delete r.clues[1].place; }, /locked behind the final lock/],
    ["the same code twice", (r) => { r.locks[2].code = "3825"; r.clues[3].gives = "3825"; }, /have the same code/],
    ["the code is written in the story", (r) => { r.story += " Bring a broom."; }, /The story gives away the code "BROOM"/],
    ["a code with two readings", (r) => { r.locks[1].code = "MOTH"; r.clues[1].gives = "MOTH"; r.clues.splice(2, 1); r.clues[2].tool_in = "lunchbox"; }, /"MOTH" has two readings/],
    ["a number in the message", (r) => { r.clues[1].says = "seven mice"; }, /has a number in it/],
    ["found too early", (r) => { r.clues[2].place = "between the two books"; }, /found too early/],
    ["counting to nothing", (r) => { r.locks[0].code = "3805"; }, /can't count to 0/],
    ["an unknown lock", (r) => { r.clues[0].lock = "garage"; }, /no lock with that id/],
    ["too little time", (r) => { r.minutes = 10; }, /10 minutes is too short/],
  ];
  for (const [name, change, wanted] of cases) assert.match(spoil("cheese", change), wanted, name);
});
test("dangerous hiding places and dares are refused, normal ones are not", () => {
  const at = (place) => spoil("cheese", (r) => { r.clues[0].place = place; });
  for (const p of ["inside the oven", "behind a power socket", "in the medicine cabinet", "under the sink", "in the knife drawer".replace("knife", "knives"), "on the balcony", "on top of the wardrobe", "behind the toaster", "in the washing machine", "next to the bleach"]) assert.match(at(p), /Choose a safer place/, p);
  for (const p of ["under the sofa cushion", "behind the third book on the shelf", "in a coat pocket", "under the table, taped from below", "inside a clean mug", "in the piano stool", "on the fridge door, under a magnet"]) assert.equal(at(p), "", p);
  assert.match(spoil("cheese", (r) => { r.locks[0].opens = "Now light the candle."; }), /Keep it safe/); assert.match(spoil("cheese", (r) => { r.story += " Lock them in and start."; }), /Keep it safe/);
});
test("the host's sheets: every paper has a place, and codes are only on the last sheet", () => {
  for (const f of NAMES) { const r = parseRecipe(load(f)), s = pages(r); s.slice(0, -1).forEach((x, i) => { const words = x.replace(/<svg[^]*?<\/svg>/g, " ").replace(/<[^>]*>/g, " "); for (const l of r.locks) assert.ok(!new RegExp(`\\b${l.code}\\b`).test(words), `${f}: sheet ${i + 1} shows ${l.code}`); }); for (const l of r.locks) assert.match(s.at(-1), new RegExp(l.code)); for (const c of r.clues) if (c.at.place) assert.ok(s[0].includes(c.at.place)); }
});
