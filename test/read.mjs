// Reads the printed sheets back the way a person with scissors and a pencil would. It knows how letters look and
// nothing else: not the answers, not the recipe, not how the puzzles were made.
import { letter } from "../src/core/font.js";
import { pages, papersOf } from "../src/core/pages.js";
const DIGITS = "0123456789", ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function parse(svg) { // drawings as plain shapes: places of points, fill, line, width, and the frame they are cut by
  const out = [], frames = []; for (const [, tag, rest, text] of svg.matchAll(/<(\/?\w+)([^>]*)>([^<]*)/g)) {
    const at = (n) => rest.match(new RegExp(`\\b${n}="([^"]*)"`))?.[1];
    if (tag === "svg") frames.push(at("viewBox").split(" ").map(Number)); else if (tag === "/svg") frames.pop();
    else if (tag === "g") { const [x, y, turn, s] = at("transform").match(/-?[\d.]+/g).map(Number); out.push({ thing: "", x, y, turn, s }); }
    else if (tag === "/g") out.push({ done: true });
    else if (tag === "text") out.push({ text, x: +at("x"), y: +at("y") });
    else if (tag === "path") { const last = out.at(-1); if (last?.thing !== undefined && !last.closed) { last.thing += at("d"); continue; } out.push({ p: at("d").replace(/ Z$/, "").slice(1).split(" L").map((q) => q.split(" ").map(Number)), close: / Z$/.test(at("d")), f: rest.match(/ fill="([^"]*)"/)[1], c: at("stroke") ?? null, w: Number(at("stroke-width") ?? 0), dash: at("stroke-dasharray") ?? null, frame: frames.length > 1 ? frames.at(-1) : null }); }
    if (tag === "/g") { out.pop(); out.at(-1).closed = true; }
  }
  return out;
}
const bounds = (l) => { const p = l.flat(), x = p.map((q) => q[0]), y = p.map((q) => q[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const thick = (l) => l.flatMap((p) => p.flatMap((q, i) => (i ? Array.from({ length: Math.max(1, Math.ceil(dist(p[i - 1], q) / 0.05)) }, (_, k, n = Math.max(1, Math.ceil(dist(p[i - 1], q) / 0.05))) => [p[i - 1][0] + ((q[0] - p[i - 1][0]) * (k + 1)) / n, p[i - 1][1] + ((q[1] - p[i - 1][1]) * (k + 1)) / n]) : [q])));
const far = (a, b) => Math.max(...a.map((p) => Math.min(...b.map((q) => dist(p, q)))));
const shape = (l) => { const [x1, y1, x2, y2] = bounds(l), k = 1 / Math.max(y2 - y1, x2 - x1); return thick(l.map((p) => p.map(([x, y]) => [(x - (x1 + x2) / 2) * k, (y - (y1 + y2) / 2) * k]))); };
const known = Object.fromEntries([...ABC, ...DIGITS].map((ch) => [ch, shape(letter(ch, 0, 0, 1))]));
// Which letter do these lines look like? Fails if it looks like two.
export function recognise(lines, chars) {
  const s = shape(lines), l = [...chars].map((ch) => [Math.max(far(s, known[ch]), far(known[ch], s)), ch]).sort((a, b) => a[0] - b[0]);
  if (l[0][0] > 0.06) throw new Error(`unreadable, nearest ${l[0]}`); if (l[1][0] - l[0][0] < 0.02) throw new Error(`"${l[0][1]}" also reads as "${l[1][1]}"`); return l[0][1];
}
// Groups pen lines that touch or cross the same small area into letters.
export function lettersIn(shapes, chars, size) {
  const groups = []; for (const s of shapes) { const b = bounds([s.p]), hit = groups.filter((g) => b[0] <= g.b[2] + size && b[2] >= g.b[0] - size && b[1] <= g.b[3] + size && b[3] >= g.b[1] - size); const g = { l: [s.p, ...hit.flatMap((h) => h.l)] }; g.b = bounds(g.l); for (const h of hit) groups.splice(groups.indexOf(h), 1); groups.push(g); }
  return groups.map((g) => ({ ch: recognise(g.l, chars), x: (g.b[0] + g.b[2]) / 2, y: (g.b[1] + g.b[3]) / 2, tall: g.b[3] - g.b[1] }));
}
const pen = (s) => s.p && !s.close && s.c, inside = (x, y, b) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3];
const NUMBERS = ["ZERO", "ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN", "EIGHT", "NINE"], lines = (l, gap) => { const rows = []; for (const q of [...l].sort((a, b) => a.y - b.y)) { const r = rows.at(-1); if (r && Math.abs(r[0].y - q.y) < gap) r.push(q); else rows.push([q]); } return rows.map((r) => r.sort((a, b) => a.x - b.x)); };
const said = (text) => { let rest = text, out = ""; while (rest) { const i = NUMBERS.findIndex((n) => rest.startsWith(n)); if (i < 0) return text; out += i; rest = rest.slice(NUMBERS[i].length); } return out; };

export const SOLVE = {
  mirror(svg) { const s = parse(svg).filter(pen), big = Math.max(...s.map((q) => q.w)), all = lettersIn(s.filter((q) => q.w === big).map((q) => ({ p: q.p.map(([x, y]) => [-x, y]) })), ABC + "", 0.4); return said(lines(all, 5).flat().map((q) => q.ch).join("")); },
  fold(svg, number) {
    const s = parse(svg), [a, b] = s.filter((q) => q.dash && q.p.length === 2).map((q) => q.p[0][1]).sort((x, y) => x - y), ink = s.filter((q) => pen(q) && !q.dash && q.w > 1), up = ink.filter((q) => q.frame[1] + q.frame[3] <= a + 0.01), down = ink.filter((q) => q.frame[1] >= b - 0.01).map((q) => ({ p: q.p.map(([x, y]) => [x, y - (b - a)]) }));
    return lettersIn([...up, ...down], number ? DIGITS : ABC, 0.2).sort((x, y) => x.x - y.x).map((q) => q.ch).join("");
  },
  maze(svg, number) {
    const s = parse(svg), walls = s.filter((q) => pen(q) && q.p.length === 2 && (q.p[0][0] === q.p[1][0] || q.p[0][1] === q.p[1][1]) && q.w === 0.9), [x1, y1, x2, y2] = bounds(walls.map((w) => w.p)), rows = Math.round((y2 - y1) / Math.min(...walls.map((w) => dist(...w.p)))), size = (y2 - y1) / rows, cols = Math.round((x2 - x1) / size);
    const blocked = (a, b) => walls.some((w) => { const [[p, q], [u, v]] = w.p, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return a[1] === b[1] ? p === u && Math.abs(p - m[0]) < 0.1 && Math.min(q, v) < m[1] && Math.max(q, v) > m[1] : q === v && Math.abs(q - m[1]) < 0.1 && Math.min(p, u) < m[0] && Math.max(p, u) > m[0]; }), mid = (i, j) => [x1 + (i + 0.5) * size, y1 + (j + 0.5) * size];
    const doors = [0, cols - 1].map((i, side) => { const l = Array.from({ length: rows }, (_, j) => j).filter((j) => !blocked(mid(i, j), mid(i + (side ? 1 : -1), j))); if (l.length !== 1) throw new Error(`${l.length} doors on one side`); return [i, l[0]]; });
    const ways = [], walk = (at, path) => { if (ways.length > 1) return; if (at[0] === doors[1][0] && at[1] === doors[1][1]) { ways.push(path); return; } for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [at[0] + a, at[1] + b]; if (n[0] < 0 || n[1] < 0 || n[0] >= cols || n[1] >= rows || path.some((p) => p[0] === n[0] && p[1] === n[1]) || blocked(mid(...at), mid(...n))) continue; walk(n, [...path, n]); } };
    walk(doors[0], [doors[0]]); if (ways.length !== 1) throw new Error(`${ways.length} ways through the maze`);
    const all = lettersIn(s.filter((q) => pen(q) && q.w !== 0.9), number ? DIGITS : ABC, 0.2), cell = (l) => `${Math.floor((l.x - x1) / size)},${Math.floor((l.y - y1) / size)}`; return ways[0].flatMap((p) => all.filter((l) => cell(l) === p.join())).map((l) => l.ch).join("");
  },
  count(svg) { const s = parse(svg).filter((q) => q.thing), low = Math.max(...s.map((q) => q.y)), asked = s.filter((q) => q.y === low).sort((a, b) => a.x - b.x), field = s.filter((q) => q.y !== low); for (const a of s) for (const b of s) if (a !== b && dist([a.x, a.y], [b.x, b.y]) < (a.s + b.s) * 50 * 0.92) throw new Error("two things overlap"); return asked.map((a) => field.filter((f) => f.thing === a.thing).length).join(""); },
  pieces(svg, number) {
    const s = parse(svg), frames = s.filter((q) => q.dash && q.close).map((q) => bounds([q.p])), ink = (b) => s.filter((q) => pen(q) && q.frame && Math.abs(q.frame[0] - b[0]) < 0.02 && Math.abs(q.frame[1] - b[1]) < 0.02), order = ink(frames[0]).length && [...new Set(s.filter(pen).map((q) => q.c))];
    const pieces = frames.map((b) => { const w = b[2] - b[0], h = b[3] - b[1], l = ink(b).map((q) => ({ ...q, p: q.p.map(([x, y]) => [x - b[0], y - b[1]]) })), edge = (axis, at) => l.flatMap((q) => q.p.slice(1).flatMap((v, i) => { const u = q.p[i]; if ((u[axis] - at) * (v[axis] - at) > 0 || Math.abs(u[axis] - v[axis]) < 0.03) return []; const k = (at - u[axis]) / (v[axis] - u[axis]), o = u[1 - axis] + k * (v[1 - axis] - u[1 - axis]); return o < 0 || o > (axis ? w : h) ? [] : [[q.c, q.w, o, Math.min(o, (axis ? w : h) - o) < 0.3]]; })); return { w, h, l, left: edge(0, 0), right: edge(0, w), top: edge(1, 0), bottom: edge(1, h) }; });
    const fits = (a, b) => { const one = (x, y) => x.every(([c, w, o, corner]) => corner || y.some(([d, v, p]) => c === d && w === v && Math.abs(o - p) < 0.15)); return a.length + b.length > 0 && one(a, b) && one(b, a); }, rows = new Set(frames.map((b) => b[1])).size, cols = frames.length / rows, found = [];
    const lay = (l) => { if (l.length === pieces.length) { found.push(l); return; } const i = l.length; pieces.forEach((p, k) => { if (l.includes(k)) return; if (i % cols && !fits(pieces[l[i - 1]].right, p.left)) return; if (i >= cols && !fits(pieces[l[i - cols]].bottom, p.top)) return; lay([...l, k]); }); }; lay([]);
    if (found.length !== 1) throw new Error(`the pieces fit in ${found.length} ways`); const { w, h } = pieces[0], black = order.at(-1), big = found[0].flatMap((k, i) => pieces[k].l.filter((q) => q.c === "#2a1420" && q.w > 3).map((q) => ({ w: q.w, p: q.p.map(([x, y]) => [x + (i % cols) * w, y + Math.floor(i / cols) * h]) })));
    return lettersIn(big, number ? DIGITS : ABC, 0.2).sort((a, b) => a.x - b.x).map((q) => q.ch).join("");
  },
  window(svg, number, tool) {
    const s = parse(svg), card = parse(tool), square = (l) => bounds([l.find((q) => q.close).p]), a = square(s), b = square(card), holes = card.filter((q) => q.dash && q.close).map((q) => bounds([q.p])).map((h) => h.map((v, i) => v - b[i % 2] + a[i % 2])), all = lettersIn(s.filter((q) => pen(q) && q.w > 0.3), number ? DIGITS : ABC, 0.2), black = s.filter((q) => q.close && q.f === "#2a1420").map((q) => bounds([q.p]));
    const W = a[2] - a[0], turnings = [(x, y) => [x, y], (x, y) => [W - y, x], (x, y) => [W - x, W - y], (x, y) => [y, W - x], (x, y) => [W - x, y], (x, y) => [x, W - y], (x, y) => [y, x], (x, y) => [W - y, W - x]];
    const reads = turnings.map((t) => { let bad = false; const l = []; for (const h of holes) { const [x, y] = t((h[0] + h[2]) / 2 - a[0], (h[1] + h[3]) / 2 - a[1]); if (black.some((q) => inside(x + a[0], y + a[1], q))) bad = true; const hit = all.find((q) => Math.abs(q.x - x - a[0]) < 5 && Math.abs(q.y - y - a[1]) < 5); if (hit) l.push(hit); } return bad ? null : lines(l, 3).flat().map((q) => q.ch).join(""); });
    if (reads.slice(1).some((r) => r)) throw new Error("the card also works the wrong way round"); return reads[0];
  },
  symbols(svg, number, tool) {
    const sig = (l) => { const b = bounds(l.filter((q) => !q.close).map((q) => q.p)); const k = 1 / Math.max(b[2] - b[0], b[3] - b[1]); return l.flatMap((q) => (q.close ? [`dot ${Math.round(((bounds([q.p])[0] + bounds([q.p])[2]) / 2 - b[0]) * k * 4)} ${Math.round(((bounds([q.p])[1] + bounds([q.p])[3]) / 2 - b[1]) * k * 4)}`] : q.p.slice(1).map((v, i) => [q.p[i], v].map((r) => r.map((z, n) => Math.round((z - b[n]) * k * 4)).join(",")).sort().join("-")))).sort().join("|"); };
    const cards = parse(tool), frames = cards.filter((q) => q.close && q.c).map((q) => bounds([q.p])), key = new Map(frames.map((b) => { const l = cards.filter((q) => q.p && q.w !== 0.3 && inside(q.p[0][0], q.p[0][1], b) && !(q.close && q.c)), half = b[1] + 16, top = l.filter((q) => q.p[0][1] < half); return [sig(top), recognise(l.filter((q) => q.p[0][1] >= half).map((q) => q.p), ABC)]; })); if (key.size !== 26) throw new Error("two letters share a symbol");
    return codeRows(svg, (l) => key.get(sig(l)) ?? "?");
  },
  wheel(svg, number, tool) {
    const wheels = parse(tool), discs = wheels.filter((q) => q.close).map((q) => bounds([q.p])).sort((a, b) => b[2] - b[0] - (a[2] - a[0])), big = discs[0], small = discs.find((d) => d[0] > big[2]), ringOf = (d) => { const c = [(d[0] + d[2]) / 2, (d[1] + d[3]) / 2], out = Array.from({ length: 26 }, () => []); for (const q of wheels) { if (!pen(q) || q.w < 0.5) continue; if (!inside(q.p[0][0], q.p[0][1], d)) continue; const b = bounds([q.p]), m = Math.atan2((b[0] + b[2]) / 2 - c[0], c[1] - (b[1] + b[3]) / 2), i = (Math.round((m / (2 * Math.PI)) * 26) + 26) % 26, t = (-i / 26) * 2 * Math.PI; out[i].push(q.p.map(([x, y]) => [(x - c[0]) * Math.cos(t) - (y - c[1]) * Math.sin(t), (x - c[0]) * Math.sin(t) + (y - c[1]) * Math.cos(t)])); } return out.map((l) => recognise(l, ABC)); };
    const outer = ringOf(big), inner = ringOf(small), s = parse(svg), boxes = s.filter((q) => q.close && q.c).map((q) => bounds([q.p])), [k, a] = boxes.map((b) => recognise(s.filter((q) => pen(q) && inside(q.p[0][0], q.p[0][1], b)).map((q) => q.p), ABC)), turn = outer.indexOf(k) - inner.indexOf(a);
    return codeRows(svg, (l) => inner[(outer.indexOf(recognise(l.map((q) => q.p), ABC)) - turn + 26) % 26]);
  },
};
// The code is in the tinted boxes at the end of a message.
function codeRows(svg, read) { const s = parse(svg), cells = s.filter((q) => q.close && q.f === "#ffe3ea").map((q) => bounds([q.p])), out = cells.map((b) => ({ x: b[0], y: b[1], ch: read(s.filter((q) => q.p && q.w !== 0.3 && q.f !== "#ffe3ea" && inside((bounds([q.p])[0] + bounds([q.p])[2]) / 2, (bounds([q.p])[1] + bounds([q.p])[3]) / 2, b))) })); return said(lines(out, 3).flat().map((q) => q.ch).join("")); }
// Takes the drawings out of the printed cards: one entry for each paper, by its number.
export function cardsIn(sheets) { return Object.fromEntries(sheets.join("").split("<article").slice(1).filter((a) => /class="half (clue|tool)"/.test(a)).map((a) => [Number(a.match(/<small>Paper (\d+)/)[1]), { tool: /class="half tool"/.test(a), title: a.match(/<h2>(.*?)<\/h2>/)[1], slots: a.match(/class="slots">(.*?)<\/div>/)?.[1].match(/<i[^>]*>/g).map((i) => /on/.test(i)), svg: a.slice(a.indexOf('<svg class="art"'), a.lastIndexOf("</svg>") + 6) }])); }
export function solveSheets(recipe) { // returns what each clue gives, read from the printed sheets only
  const cards = cardsIn(pages(recipe)), papers = papersOf(recipe);
  return recipe.clues.map((c, i) => { const no = (t) => papers.find((p) => p.clue === i && p.tool === t)?.no, number = /^\d/.test(recipe.locks[c.lock].code); return SOLVE[c.kind](cards[no(false)].svg, number, cards[no(true)]?.svg); });
}
