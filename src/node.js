// Shared by the command line and the MCP server: check a game and save it as a page, a players' page and a picture.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { parseRecipe, writeRecipe, MOODS } from "./core/recipe.js";
import { prove } from "./core/prove.js";
import { board, place } from "./core/board.js";
import { makePuzzles, WIDE, TALL } from "./core/puzzles.js";
import { flatten, wordLines, wordWidth, plain } from "./core/font.js";
import { THINGS, SIGNS } from "./core/things.js";
import { forPlayers } from "./core/seal.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const version = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")).version;
export const fileName = (name) => name.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "escape-room";

function pageWith(id, data) {
  const page = fs.readFileSync(path.join(root, "lockparlor.html"), "utf8"), at = page.lastIndexOf('<script type="module">');
  return `${page.slice(0, at)}<script type="application/json" id="${id}">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>\n${page.slice(at)}`;
}
export const hostPage = (recipe) => pageWith("host-game", writeRecipe(recipe));
// The examples hold their own answers, so the players' page comes without them.
export const playersPage = (recipe) => pageWith("players-game", forPlayers(recipe)).replace(/^export const EXAMPLES = .*$|^const EXAMPLES = .*$/m, "const EXAMPLES = {};");

// The map of the proof, with every puzzle in small, as a PNG file. This is how an AI can look at its own game.
export function snapshot(recipe, width = 1200, height = 800) {
  const proof = prove(recipe), W = width * 2, H = height * 2, px = Buffer.alloc(W * H * 3), hex = (c) => (c.length === 4 ? [1, 2, 3].map((i) => parseInt(c[i] + c[i], 16)) : [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))), wall = hex(MOODS[recipe.mood]);
  for (let i = 0; i < px.length; i++) px[i] = wall[i % 3];
  let frame = [0, 0, W, H];
  const fill = (polys, color) => { const c = hex(color), ys = polys.flat().map((p) => p[1]); for (let j = Math.max(Math.ceil(frame[1]), Math.floor(Math.min(...ys))); j < Math.min(frame[3], Math.max(...ys) + 1); j++) { const hits = []; for (const l of polys) l.forEach((p, i) => { const q = l[(i + 1) % l.length]; if (p[1] <= j + 0.5 !== q[1] <= j + 0.5) hits.push([p[0] + ((j + 0.5 - p[1]) / (q[1] - p[1])) * (q[0] - p[0]), q[1] > p[1] ? 1 : -1]); }); hits.sort((u, v) => u[0] - v[0]); let turns = 0; hits.forEach(([x, way], i) => { turns += way; if (turns) for (let q = Math.max(Math.ceil(frame[0]), Math.round(x)); q < Math.min(frame[2], Math.round(hits[i + 1]?.[0] ?? x)); q++) px.set(c, (j * W + q) * 3); }); } };
  const pen = (p, w, color) => { const r = Math.max(0.8, w / 2); for (let i = 0; i < p.length; i++) { const [x, y] = p[i]; if (r > 1.2) fill([Array.from({ length: 12 }, (_, k) => [x + r * Math.cos((k * Math.PI) / 6), y + r * Math.sin((k * Math.PI) / 6)])], color); if (!i) continue; const [u, v] = p[i - 1], d = Math.hypot(x - u, y - v) || 1, a = ((y - v) / d) * r, b = ((x - u) / d) * r; fill([[[u - a, v + b], [x - a, y + b], [x + a, y - b], [u + a, v - b]]], color); } };
  const art = (marks, X, Y, k) => { for (const m of marks) { frame = [0, 0, W, H]; if (m.in) frame = [X + m.in[0] * k, Y + m.in[1] * k, X + (m.in[0] + m.in[2]) * k, Y + (m.in[1] + m.in[3]) * k]; if (m.thing) thing(m.thing, X + m.x * k, Y + m.y * k, (m.r * k) / 50, m.turn); else if (m.p) { const p = m.p.map(([x, y]) => [X + x * k, Y + y * k]); if (m.f) fill([p], m.f); if (m.c && m.w) pen(m.close ? [...p, p[0]] : p, m.w * k, m.c); } } frame = [0, 0, W, H]; };
  const thing = (name, x, y, s, turn = 0) => { const c = Math.cos((turn * Math.PI) / 180) * s, d = Math.sin((turn * Math.PI) / 180) * s; for (const a of THINGS[name].art) { const l = flatten(a.d, 6).map((p) => p.map(([u, v]) => [x + u * c - v * d, y + u * d + v * c])); if (a.fill) fill(l, a.fill); if (a.line) for (const p of l) pen(p, a.w * s, a.line); } };
  const say = (text, x, y, tall, color, room) => { const t = plain(text), size = Math.min(tall, room / Math.max(0.1, wordWidth(t, 1))); for (const p of wordLines(t, x, y, size)) pen(p, size * 0.15, color); };
  say(recipe.name, W / 2, 70, 46, "#ffd9e3", W * 0.9); const b = board(recipe, proof), at = place(b, W - 80, H - 230, 300), P = (k) => { const [x, y] = at.at.get(k); return [x + 40, y + 130]; }, S = at.size;
  for (const [u, v, why] of b.links) { const p = P(u), q = P(v); pen([p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 14], q], 5, why === "in" ? "#d9a441" : "#ff8fa9"); }
  const puzzles = makePuzzles(recipe);
  for (const n of b.nodes) {
    const [x, y] = P(n.key), s = S * 0.94, lines = SIGNS[n.lock];
    if (n.type === "lock") { fill([flatten(`M${x - s * 0.36} ${y + s * 0.42} V${y - s * 0.1} H${x + s * 0.36} V${y + s * 0.42} Z`)[0]], "#e2a72e"); pen(flatten(`M${x - s * 0.22} ${y - s * 0.1} C${x - s * 0.22} ${y - s * 0.6} ${x + s * 0.22} ${y - s * 0.6} ${x + s * 0.22} ${y - s * 0.1}`)[0], s * 0.09, "#dfe3ee"); fill([Array.from({ length: 24 }, (_, i) => [x + s * 0.17 * Math.cos((i * Math.PI) / 12), y + s * 0.06 + s * 0.17 * Math.sin((i * Math.PI) / 12)])], "#ffffff"); fill([flatten(lines.d)[0].map(([u, v]) => [x + u * s * 0.0026, y + s * 0.06 + v * s * 0.0026])], lines.color); say(recipe.locks[n.lock].code, x, y + s * 0.335, s * 0.12, "#2a1420", s * 0.62); say(n.label, x, y + s * 0.56, s * 0.09, "#ffffff", s * 1.1); continue; }
    const w = s, z = n.type === "tool" ? puzzles[n.clue].tool : puzzles[n.clue], tall = n.type === "tool" ? z.tall : TALL, k = Math.min((w * 0.92) / WIDE, (w * 0.5) / tall), hh = w * 0.62; fill([[[x - w / 2, y - hh / 2], [x + w / 2, y - hh / 2], [x + w / 2, y + hh / 2], [x - w / 2, y + hh / 2]]], "#ffffff"); art(z.marks, x - (WIDE * k) / 2, y - (tall * k) / 2, k); say(n.label, x, y + hh / 2 + w * 0.07, w * 0.08, "#ffd9e3", w);
  }
  if (proof.works) say(`${proof.low} to ${proof.high} minutes  ${proof.word}  every lock opens`, W / 2, H - 46, 26, "#ffd9e3", W * 0.8);
  const rows = Buffer.alloc((width * 3 + 1) * height); // four dots become one, for smooth edges
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) for (let c = 0; c < 3; c++) { const o = (j * 2 * W + i * 2) * 3 + c; rows[j * (width * 3 + 1) + 1 + i * 3 + c] = (px[o] + px[o + 3] + px[o + W * 3] + px[o + W * 3 + 3]) >> 2; }
  const chunk = (type, body) => { const d = Buffer.concat([Buffer.from(type), body]), out = Buffer.alloc(d.length + 8); out.writeUInt32BE(body.length); d.copy(out, 4); let crc = 0xffffffff; for (const v of d) { crc ^= v; for (let k = 0; k < 8; k++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1; } out.writeUInt32BE((crc ^ 0xffffffff) >>> 0, d.length + 4); return out; };
  const head = Buffer.alloc(13); head.writeUInt32BE(width); head.writeUInt32BE(height, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", zlib.deflateSync(rows)), chunk("IEND", Buffer.alloc(0))]);
}

// Writes <name>.html for the host and <name>-players.html for the players, once the game can be won. Existing
// files are never replaced: the next game with the same name gets a number.
export function saveGame(input, folder, { withPicture = false } = {}) {
  const recipe = parseRecipe(input), p = prove(recipe); if (!p.works) return { works: false, problems: p.problems };
  fs.mkdirSync(folder, { recursive: true }); let base = path.join(folder, fileName(recipe.name));
  for (let i = 2, first = base; [".html", "-players.html", ".png"].some((e) => fs.existsSync(`${base}${e}`)); i++) base = `${first}-${i}`;
  fs.writeFileSync(`${base}.html`, hostPage(recipe), { flag: "wx" }); fs.writeFileSync(`${base}-players.html`, playersPage(recipe), { flag: "wx" }); if (withPicture) fs.writeFileSync(`${base}.png`, snapshot(recipe), { flag: "wx" });
  return { works: true, problems: [], name: recipe.name, locks: recipe.locks.length, papers: p.papers, low: p.low, high: p.high, difficulty: p.word, order: p.order.map((i) => recipe.locks[i].name), html: `${base}.html`, players: `${base}-players.html`, ...(withPicture && { picture: `${base}.png` }) };
}
