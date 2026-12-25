import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import { parseRecipe } from "../src/core/recipe.js";
import { forPlayers, openLock, startHints, readGame, sha256, paperLocks, from64 } from "../src/core/seal.js";
const files = fs.readdirSync(new URL("../examples", import.meta.url)), load = (f) => parseRecipe(fs.readFileSync(new URL(`../examples/${f}`, import.meta.url), "utf8"));

test("the hash is the real SHA-256", () => { for (const n of [0, 1, 55, 56, 63, 64, 65, 1000]) { const b = crypto.randomBytes(n); assert.ok(Buffer.from(sha256(b)).equals(crypto.createHash("sha256").update(b).digest())); } });
test("the players' page holds no codes, no hiding places, no ending and no answers", () => {
  for (const f of files) {
    const r = load(f), g = forPlayers(r), text = JSON.stringify(g), all = [text, ...[g.hints, ...g.locks.map((l) => l.box)].map((b) => Buffer.from(from64(b)).toString("latin1"))].join("\n").toLowerCase();
    for (const secret of [...r.locks.map((l) => l.code), ...r.clues.filter((c) => c.gives.length > 2).map((c) => c.gives), ...r.clues.flatMap((c) => [c.at.place, c.tool?.place]).filter(Boolean), r.ending.slice(0, 30), ...r.locks.map((l) => l.opens.slice(0, 20))]) { if (secret.length > 3) assert.ok(!all.includes(secret.toLowerCase()), `${f} shows "${secret}"`); assert.ok(!JSON.stringify({ ...g, hints: "", locks: g.locks.map((l) => l.name) }).toLowerCase().includes(secret.toLowerCase()), `${f} says "${secret}"`); }
  }
});
test("only the right code opens a lock, and then it brings its message, its hints and at last the ending", () => {
  const r = load("cheese.json"), g = readGame(JSON.stringify(forPlayers(r))); r.locks.forEach((l, i) => { const o = openLock(g, i, l.code); assert.equal(o.opens, l.opens); assert.equal(o.ending, i === 3 ? r.ending : undefined); });
  for (const no of ["3824", "8352", "0000", ""]) assert.equal(openLock(g, 0, no), null); assert.equal(startHints(g).length, 3); assert.equal(openLock(g, 1, "3825"), null); assert.equal(openLock(g, 0, "3825").hints[0].h.length, 3);
});
test("a link that somebody changed is refused", () => { const g = forPlayers(load("dragon.json")); for (const bad of [{ ...g, locks: [] }, { ...g, name: 7 }, { ...g, minutes: "soon" }, { ...g, v: 2 }, null, { ...g, locks: [{}, {}] }]) assert.throws(() => readGame(JSON.stringify(bad))); });
test("paper locks: the right code spells the password, few others do, and the password fits many codes", () => {
  for (const f of files) paperLocks(load(f)).forEach((p, i) => {
    const code = load(f).locks[i].code, read = (c) => [...c].map((s, k) => p.columns[k].filter((g) => g.from.includes(s)).map((g) => g.to).join("")).join(""), number = /^\d/.test(code); assert.equal(read(code), p.word);
    for (const col of p.columns) { assert.equal(col.flatMap((g) => g.from).length, number ? 10 : 26); assert.equal(new Set(col.map((g) => g.to)).size, 5); }
    const fits = p.columns.reduce((a, col, k) => a * col.find((g) => g.to === p.word[k]).from.length, 1); assert.ok(fits >= 8, `${fits} codes fit`); assert.ok(fits / (number ? 10 : 26) ** code.length <= 0.0101);
  });
});
