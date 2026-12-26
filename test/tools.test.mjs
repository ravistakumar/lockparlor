import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { handle } from "../src/mcp.js";
import { fileName } from "../src/node.js";
import { EXAMPLE, chatPrompt, changePrompt, fixPrompt } from "../src/core/prompt.js";
import { parseRecipe } from "../src/core/recipe.js";
import { prove } from "../src/core/prove.js";
import { readGame } from "../src/core/seal.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), bin = path.join(root, "bin/lockparlor.mjs");
const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "lockparlor-")));
test.after(() => fs.rmSync(dir, { recursive: true }));
const run = (args, input) => spawnSync(process.execPath, [bin, ...args], { input, encoding: "utf8", cwd: dir });
const tiny = path.join(root, "examples/dragon.json"), good = JSON.parse(EXAMPLE);
const stuck = { ...good, clues: good.clues.map((c) => (c.puzzle === "count" ? { ...c, place: undefined, in: "drawer" } : c.puzzle === "mirror" ? { ...c, place: undefined, in: "cage" } : c)) }; // the cage and the drawer now hold each other's paper

test("the built page and skill match the sources", () => {
  const r = spawnSync(process.execPath, [path.join(root, "scripts/build.mjs"), "--check"], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
});
test("the page loads nothing from the network", () => {
  const page = fs.readFileSync(path.join(root, "lockparlor.html"), "utf8");
  assert.doesNotMatch(page, /<(script|link|img|iframe)[^>]+(src|href)="?(https?:)?\/\//);
  assert.doesNotMatch(page, /\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket/);
});
const slug = fileName(JSON.parse(fs.readFileSync(tiny, "utf8")).name), isPng = (b) => b.subarray(1, 4).toString() === "PNG" && b.length > 5000;
test("make writes a page and a preview picture, and never replaces one", () => {
  const a = run(["make", tiny]), b = run(["make", tiny, "--json", "--picture"]);
  assert.equal(a.status, 0, a.stderr); assert.match(a.stdout, /proven\. All 3 locks can be opened/);
  const r = JSON.parse(b.stdout); assert.equal(r.html, path.join(dir, `${slug}-2.html`)); assert.ok(isPng(fs.readFileSync(r.picture)));
  assert.match(fs.readFileSync(path.join(dir, `${slug}.html`), "utf8"), /id="host-game">\{"name":/);
  const players = fs.readFileSync(r.players, "utf8"), recipe = JSON.parse(fs.readFileSync(tiny, "utf8"));
  const game = readGame(players.match(/id="players-game">(.*?)<\/script>/)[1]); assert.equal(game.locks.length, 3);
  const plain = fs.readFileSync(path.join(root, "lockparlor.html"), "utf8"), host = fs.readFileSync(r.html, "utf8"); assert.equal(host.replace(/<script type="application\/json" id="host-game">.*<\/script>\n/, ""), plain); assert.ok(host.indexOf('id="host-game">{') < host.indexOf("const m0"));
  for (const secret of [recipe.ending, ...recipe.locks.map((l) => l.opens), ...recipe.clues.map((c) => c.name)]) assert.ok(!players.includes(secret.slice(0, 30)), `the players' page shows "${secret}"`);
  assert.doesNotMatch(players, /"code":\s?"(352|FUN|ROAR)"/);
});
test("a name can't break out of the page or the folder", () => {
  const r = JSON.parse(run(["make", "-", "--json"], JSON.stringify({ ...good, name: "../../x </script><script>alert(1)" })).stdout);
  assert.equal(path.dirname(r.html), dir);
  assert.doesNotMatch(fs.readFileSync(r.html, "utf8"), /<script>alert/);
});
test("the prompts carry the wish, the game and the problems, and the example works", () => {
  assert.equal(parseRecipe(EXAMPLE).locks.length, 3); assert.equal(prove(parseRecipe(EXAMPLE)).works, true);
  const readme = [...fs.readFileSync(path.join(root, "docs/agents.md"), "utf8").matchAll(/```json\r?\n([^]*?)```/g)].at(-1)[1]; assert.deepEqual(prove(parseRecipe(readme)).problems, []);
  assert.match(chatPrompt("pirates"), /pirates[^]*"puzzle"/); assert.match(changePrompt("add a dog", parseRecipe(EXAMPLE)), /add a dog[^]*The parrot knows/);
  assert.match(fixPrompt(["The cage is stuck."], parseRecipe(EXAMPLE)), /The cage is stuck\.[^]*The parrot knows/); assert.match(fixPrompt(["x"], "half a recipe"), /half a recipe/);
});
test("clear exit codes: 1 for a recipe to fix, 2 for a wrong command", () => {
  const bad = run(["make", "-"], JSON.stringify(stuck));
  assert.equal(bad.status, 1); assert.match(bad.stdout, /(isn.t ready|can.t be won) yet[^]*bird cage/i);
  assert.equal(run(["make", "-"], "hello").status, 1);
  for (const args of [["make"], ["make", "nope.json"], ["fly"], ["make", tiny, "--out"], ["make", tiny, "--shiny"]]) { const r = run(args); assert.equal(r.status, 2, args.join(" ")); assert.ok(r.stderr); assert.doesNotMatch(r.stderr, /at .*\.js/); }
});

const meta = (v = "2026-07-28") => ({ _meta: { "io.modelcontextprotocol/protocolVersion": v, "io.modelcontextprotocol/clientCapabilities": {} } });
const ask = (method, params) => handle({ jsonrpc: "2.0", id: 1, method, params });
const make = (args) => ask("tools/call", { name: "make_game", arguments: args }).result;
test("MCP: apps on the 2026-07-28 revision", () => {
  const d = ask("server/discover", meta()).result;
  assert.deepEqual([d.resultType, d.supportedVersions[0], d.cacheScope], ["complete", "2026-07-28", "public"]);
  const list = ask("tools/list", meta()).result;
  assert.ok(list.ttlMs > 0); assert.deepEqual(list.tools.map((t) => t.name), ["game_guide", "make_game"]);
  assert.equal(ask("server/discover", meta("1900-01-01")).error.code, -32022);
  assert.equal(ask("server/discover", {}).error.code, -32602);
});
test("MCP: older apps that start with initialize", () => {
  assert.equal(ask("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: {} }).result.protocolVersion, "2025-06-18");
  assert.equal(handle({ jsonrpc: "2.0", method: "notifications/initialized" }), null);
  assert.equal(ask("tools/list").result.resultType, undefined);
  assert.equal(ask("nope").error.code, -32601);
});
test("MCP: makes a game, shows a map of it, and explains what to fix", () => {
  const r = make({ recipe: good, folder: dir });
  assert.equal(r.isError, false); assert.ok(fs.existsSync(r.content[0].text.match(/print and run it \(has the answers\): (.*)/)[1]));
  assert.ok(isPng(Buffer.from(r.content[1].data, "base64")));
  assert.match(make({ recipe: stuck, folder: dir }).content[0].text, /(isn.t ready|can.t be won) yet[^]*bird cage/i);
  for (const args of [undefined, null, {}, { recipe: "x" }, { recipe: good, folder: "here" }, { recipe: good, folder: "//server/share" }, { recipe: good, folder: "\\\\server\\share" }]) assert.equal(make(args).isError, true);
  assert.equal(ask("tools/call", { name: "x" }).error.code, -32602);
});
test("MCP: answers over standard input and output, one line each", () => {
  const r = run(["mcp"], `{"jsonrpc":"2.0","id":1,"method":"ping"}\nnot json\n`);
  assert.deepEqual(r.stdout.trim().split("\n").map((l) => JSON.parse(l).error?.code ?? "ok"), ["ok", -32700]);
});
test("The page's screen styles never reach a printed sheet", () => {
  const css = fs.readFileSync(path.join(root, "src/web/style.css"), "utf8"), pages = fs.readFileSync(path.join(root, "src/core/pages.js"), "utf8");
  const sheets = [...pages.matchAll(/\badd\("([a-z ]+)"/g)].flatMap((m) => m[1].split(" "));
  assert.ok(sheets.includes("letter"));
  for (const name of sheets) assert.doesNotMatch(css, new RegExp(`\\.${name}\\b`), `.${name} is a printed sheet`);
});
