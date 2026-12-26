import test from "node:test";
import assert from "node:assert/strict";
import { SORTS, plan, lockUp, readBox, firstStep, openBox, drawn, task, answerProblem, bare, MOST } from "../src/core/box.js";
import { from64 } from "../src/core/seal.js";
const all = Object.keys(SORTS), note = "Happy birthday! Your present is in the washing machine.";

test("every puzzle can be solved from its own drawing, however it is mixed", () => {
  for (let k = 0; k < 60; k++) for (const kinds of [["maze", "pieces", "count"], ["mirror", "fold"]]) for (const s of plan({ kinds, seed: `s${k}` }).steps) {
    const z = drawn(s); assert.ok(z.marks.length > 5); assert.ok(task(s).length > 10);
    if (s.kind === "maze") { const { way, open, signs } = z.maze; assert.equal(way.filter((c) => signs.has(c)).map((c) => signs.get(c)).join(""), s.gives); way.forEach((c, i) => assert.ok(!i || open[way[i - 1]].has(c))); }
    if (s.kind === "count") assert.equal(z.asked.map((n) => z.marks.filter((m) => m.thing === n && !m.asked).length).join(""), s.gives);
    if (s.kind === "pieces") { assert.deepEqual(z.tiles.map((t) => t.from).sort((a, b) => a - b), z.tiles.map((_, i) => i)); assert.ok(z.tiles.every((t, i) => t.from !== i)); }
    if (s.kind === "fold") assert.ok(z.fold[1] > z.fold[0]);
  }
});
test("a locked message opens lock by lock and only then shows its words", () => {
  const p = plan({ to: "Maya", by: "Dad", note, kinds: all.slice(0, 3), ask: "What was our first dog called?", answer: "Bis-cuit", seed: "q1" }), g = readBox(JSON.stringify(lockUp(p)));
  assert.equal(g.locks.length, 4); let s = firstStep(g); assert.deepEqual(s, { kind: "ask", ask: "What was our first dog called?", hint: "B" });
  const codes = p.steps.map((x) => bare(x.gives)); p.steps.forEach((x, i) => { assert.equal(openBox(g, i, [...codes.slice(0, i), "WRONG"]), null); assert.equal(g.locks[i].size, x.gives.length); const o = openBox(g, i, codes.slice(0, i + 1)); if (i === 3) assert.equal(o.note, note); else { assert.equal(o.note, undefined); s = o.next; assert.equal(s.kind, p.steps[i + 1].kind); } });
});
test("the link holds neither the message nor the answer to a question in plain sight", () => {
  const g = lockUp(plan({ note, kinds: ["maze"], ask: "Where did we meet?", answer: "Lisbon", seed: "q2" })), text = [JSON.stringify(g), ...[g.first, ...g.locks.map((l) => l.box)].map((b) => Buffer.from(from64(b)).toString("latin1"))].join("\n").toLowerCase();
  for (const no of ["lisbon", "washing", "birthday", "where did"]) assert.ok(!text.includes(no), no); assert.ok(!JSON.stringify(firstStep(g)).toLowerCase().includes("lisbon"));
});
test("odd choices still make a box that opens", () => {
  for (const d of [{}, { kinds: ["nope"] }, { kinds: [], ask: "Hm?", answer: "" }, { to: "x".repeat(90), by: "\u202e\n", note: "🎂".repeat(400), kinds: [...all, ...all], mood: "?", portrait: "?" }]) { const p = plan({ ...d, seed: "z" }), g = readBox(lockUp(p)); assert.ok(g.locks.length >= 1 && g.locks.length <= 4); assert.ok([...g.to].length <= MOST.to); const last = p.steps.length - 1; assert.ok(openBox(g, last, p.steps.map((x) => x.gives)).note.length); }
  assert.equal(answerProblem("Lisbon"), ""); assert.equal(answerProblem("1998"), ""); assert.ok(answerProblem("B12")); assert.ok(answerProblem("")); assert.ok(answerProblem("Constantinople")); assert.ok(answerProblem("é")); assert.equal(answerProblem("Zoé"), "");
});
test("nobody gets past the question, even when every later code is known", () => {
  const p = plan({ note, kinds: ["maze", "fold"], ask: "Where did we meet?", answer: "Lisbon", seed: "the-seed-of-this-one" }), g = readBox(lockUp(p)), [, a, b] = p.steps.map((s) => s.gives);
  assert.equal(openBox(g, 2, [b]), null); assert.equal(openBox(g, 2, ["", a, b]), null); assert.equal(openBox(g, 2, ["PARIS", a, b]), null); assert.equal(openBox(g, 1, [a]), null); assert.ok(!JSON.stringify(g).includes("the-seed-of-this-one")); assert.equal(openBox(g, 2, ["LISBON", a, b]).note, note);
});
test("a message that is changed and locked again shares nothing with the first one", () => {
  const p = plan({ note, kinds: ["maze"], seed: "q4" }), a = lockUp(p), b = lockUp(p); assert.notEqual(a.salt, b.salt); assert.ok(a.salt.length >= 12); assert.notEqual(a.locks[0].box, b.locks[0].box);
});
test("a changed link is refused", () => { const g = lockUp(plan({ kinds: ["maze"], seed: "y" })); for (const no of [null, { ...g, v: 1 }, { ...g, locks: [] }, { ...g, locks: [{}] }, { ...g, mood: "toString" }, { ...g, portrait: "x" }, { ...g, first: "abcd" }, { ...g, to: 4 }]) assert.throws(() => readBox(no)); });
test("puzzles for a finger have parts that are big enough on a phone", () => {
  for (let k = 0; k < 40; k++) for (const s of plan({ kinds: ["maze", "count"], seed: `f${k}` }).steps) { const z = drawn(s), px = 360 / (z.view[1] + 2); for (const m of z.marks) if (m.thing) assert.ok(m.x - m.r * 1.1 >= z.view[0] - 1 && m.x + m.r * 1.1 <= z.view[0] + z.view[1] + 1, "inside the picture"); if (z.maze) assert.ok(z.maze.s * px >= 40); else assert.ok(Math.min(...z.marks.filter((m) => m.thing && !m.asked).map((m) => m.r * 2 * px)) >= 38); }
});
