// Makes every puzzle from its answer, as lines, areas and little drawings in millimetres.
import { ALPHABET, letter, wordLines, wordWidth } from "./font.js";
import { NAMES, SIGNS } from "./things.js";
import { KINDS } from "./kinds.js";
import { flatten } from "./font.js";
import { seeded } from "./random.js";

export const INK = "#2a1420";
export const WIDE = 174;
export const TALL = 84;
export const NUMBER_WORDS = ["ZERO", "ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN", "EIGHT", "NINE"];
const isNum = (s) => /^[0-9]+$/.test(s), line = (p, w = 0.8, c = INK, more = {}) => ({ p, w, c, ...more }), area = (p, f, c = null, w = 0) => ({ p, f, c, w, close: true });
const box = (x, y, w, h, f, c = INK, lw = 0.5) => area([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], f, c, lw);
const put = (ch, x, y, tall, w = tall * 0.13, c = INK) => letter(ch, x, y, tall).map((p) => line(p, w, c));
const write = (t, x, y, tall, w = tall * 0.13, c = INK, left = false) => wordLines(t, x, y, tall, left).map((p) => line(p, w, c));
const ring = (x, y, r, n = 72) => Array.from({ length: n + 1 }, (_, i) => [x + r * Math.cos((i / n) * 2 * Math.PI), y + r * Math.sin((i / n) * 2 * Math.PI)]);
const signAt = (i, x, y, size) => area(flatten(SIGNS[i].d, 8)[0].map(([a, b]) => [x + (a * size) / 100, y + (b * size) / 100]), SIGNS[i].color, INK, size * 0.05);
const level = (age) => ["kids", "family", "grown-ups"].indexOf(age);
export const spelled = (code) => (isNum(code) ? [...code].map((d) => NUMBER_WORDS[d]).join(" ") : code);

// Words in rows of cells, never breaking a word. Returns the cells and how many rows they took.
function rowsOf(text, per) { const rows = [""]; for (const w of text.split(" ").filter(Boolean)) { const t = `${rows.at(-1)} ${w}`.trim(); if (t.length > per && rows.at(-1)) rows.push(w); else rows[rows.length - 1] = t; } return rows.filter(Boolean); }
function message(says, code, top, bottom, draw) {
  for (let cell = 11; cell >= 5.5; cell -= 0.5) {
    const per = Math.floor((WIDE - 8) / cell), high = cell * 1.62, a = rowsOf(says, per), b = rowsOf(spelled(code), per), total = (a.length + b.length) * high + (a.length ? 3 : 0) + 4;
    if (total > bottom - top || [...a, ...b].some((r) => r.length > per)) continue;
    const marks = []; let y = top + (bottom - top - total) / 2;
    const row = (t, hot) => { const x0 = WIDE / 2 - (t.length * cell) / 2; [...t].forEach((ch, i) => { if (ch === " ") return; const x = x0 + (i + 0.5) * cell; if (hot) marks.push(box(x - cell * 0.46, y + 0.5, cell * 0.92, high - 1.5, "#ffe3ea", null)); marks.push(...draw(ch, x, y + cell * 0.55, cell), line([[x - cell * 0.34, y + high - cell * 0.22], [x + cell * 0.34, y + high - cell * 0.22]], 0.3)); }); y += high; };
    a.forEach((t) => row(t, false)); if (a.length) y += 3; const from = y; b.forEach((t) => row(t, true)); marks.push(line([[WIDE / 2 - 80, from - 1.6], [WIDE / 2 + 80, from - 1.6]], 0.3, "#c92a58"));
    return marks;
  }
  throw new Error("too long for one sheet");
}

// Twenty-six secret signs: the old pigpen shapes, in a new order for every game.
const PIG = [];
for (const spot of [0, 1]) for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const l = []; if (i < 2) l.push([[1, -1], [1, 1]]); if (i > 0) l.push([[-1, -1], [-1, 1]]); if (j < 2) l.push([[-1, 1], [1, 1]]); if (j > 0) l.push([[-1, -1], [1, -1]]); PIG.push({ l, dot: spot ? [0, 0] : null }); }
for (const spot of [0, 1]) for (const [p, d] of [[[[-1, -1], [0, 0.9], [1, -1]], [0, -0.55]], [[[1, -1], [-0.9, 0], [1, 1]], [0.55, 0]], [[[-1, -1], [0.9, 0], [-1, 1]], [-0.55, 0]], [[[-1, 1], [0, -0.9], [1, 1]], [0, 0.55]]]) PIG.push({ l: [p], dot: spot ? d : null });
const pig = (k, x, y, s) => [...PIG[k].l.map((p) => line(p.map(([a, b]) => [x + a * s, y + b * s]), s * 0.24)), ...(PIG[k].dot ? [area(ring(x + PIG[k].dot[0] * s, y + PIG[k].dot[1] * s, s * 0.26, 16), INK)] : [])];

const MAKE = {
  mirror(c) {
    const text = spelled(c.gives), m = [], frame = "#b8862b", rows = rowsOf(text, isNum(c.gives) ? 13 : 12), says = rowsOf(c.says, 26), tall = Math.min(15, (WIDE - 34) / Math.max(...rows.map((r) => wordWidth(r, 1))), (58 - says.length * 10) / rows.length / 1.35);
    m.push(area(round(2, 1, WIDE - 4, TALL - 2, 14), frame), area(round(7, 6, WIDE - 14, TALL - 12, 10), "#eef6fb", INK, 0.4)); for (const x of [14, WIDE - 14]) for (const y of [13, TALL - 13]) m.push(area(ring(x, y, 1.6, 20), frame));
    const total = says.length * 10 + rows.length * tall * 1.35; let y = TALL / 2 - total / 2; const t = []; for (const s of says) { t.push(...write(s, WIDE / 2, y + 4, 5.6)); y += 10; } for (const r of rows) { y += tall * 0.675; t.push(...write(r, WIDE / 2, y, tall, tall * 0.13, "#8a1840")); y += tall * 0.675; }
    return { marks: [...m, ...t.map((k) => ({ ...k, p: k.p.map(([x, q]) => [WIDE - x, q]) }))] };
  },
  fold(c, r) {
    const n = c.gives.length, tall = Math.min(34, ((WIDE - 24) / n) * 1.3), half = tall / 2, a = 6 + half, b = TALL - 6 - half, m = [], cell = Math.min(tall * 1.05, (WIDE - 16) / n), x0 = WIDE / 2 - (n * cell) / 2, thick = tall * 0.12;
    const cut = (lines, y, up) => lines.flatMap((p) => clip(p, up ? [-1e3, -1e3, 1e3, y] : [-1e3, y, 1e3, 1e3]));
    const color = "#8a1840"; [...c.gives].forEach((ch, i) => { const x = x0 + (i + 0.5) * cell; for (const p of cut(letter(ch, x, a, tall - thick), a, true)) m.push(line(p, thick, color, { in: [0, 0, WIDE, a] })); for (const p of cut(letter(ch, x, b, tall - thick), b, false)) m.push(line(p, thick, color, { in: [0, b, WIDE, TALL - b] })); });
    // In the middle every half runs on into the half of another letter, so the page only makes sense once it is folded.
    const mid = b - a, h2 = half - 0.5, others = [...(isNum(c.gives) ? "0123456789" : ALPHABET)]; m.unshift(box(0, a, WIDE, mid, "#fdeef2", null));
    [...c.gives].forEach((ch, i) => { const x = x0 + (i + 0.5) * cell, [p1, p2] = r.shuffle(others.filter((o) => o !== ch)); for (const p of cut(letter(p1, x, a, tall - thick), a, false)) m.push(line(p, thick, color, { in: [0, a, WIDE, h2 + 0.5] })); for (const p of cut(letter(p2, x, b, tall - thick), b, true)) m.push(line(p, thick, color, { in: [0, b - h2 - 0.5, WIDE, h2 + 0.5] })); });
    const free = mid - half * 2 - 2; if (free > 8) for (let i = 0; i < 9; i++) m.push({ thing: r.pick(["fish", "duck", "boat", "fish", "umbrella"]), x: 11 + i * 19, y: a + mid / 2, r: Math.min(8, free * 0.42), turn: r.between(-14, 14) });
    for (const [y, t] of [[a, "A"], [b, "B"]]) { m.push(line([[0, y], [WIDE, y]], 0.8, INK, { dash: [0.1, 2] })); for (const x of [4, WIDE - 4]) m.push(...[area(ring(x, y, 3.4, 24), "#ffffff", INK, 0.4), ...put(t, x, y, 3.6, 0.6)].map((k) => ({ ...k, sign: true }))); }
    return { marks: m, fold: [a, b] };
  },
  pieces(c, r, lv) {
    const cols = [3, 4, 4][lv], rows = [2, 2, 3][lv], gap = 4, w = (WIDE - gap * (cols - 1)) / cols, h = (TALL - gap * (rows - 1)) / rows, W = w * cols, H = h * rows, art = [], colors = r.shuffle(["#f08bab", "#f2c14e", "#63c2b8", "#9b83d6", "#f29559", "#7fb2ea"]);
    // Colored waves run along every row and down every column, so each edge between two pieces is crossed by one.
    const wave = (k, long, side, at, room) => { const f = r.between(0.05, 0.11), q = r.next() * 6, amp = room * r.between(0.16, 0.3); return line(Array.from({ length: Math.ceil(long / 2) + 7 }, (_, i) => { const u = i * 2 - 6, v = at + Math.sin(u * f + q) * amp; return side ? [v, u] : [u, v]; }), H * 0.085, colors[k % 6]); };
    const waves = () => r.shuffle([...Array.from({ length: rows }, (_, k) => wave(k, W, false, (k + r.between(0.3, 0.7)) * h, h)), ...Array.from({ length: cols }, (_, k) => wave(rows + k, H, true, (k + r.between(0.3, 0.7)) * w, w))]);
    const helped = (l) => { for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) for (const [x1, y1, x2, y2] of [i ? [i * w, j * h, i * w, (j + 1) * h] : null, j ? [i * w, j * h, (i + 1) * w, j * h] : null].filter(Boolean)) if (l.filter((a) => a.p.some((v, k) => { if (!k) return false; const u = a.p[k - 1], z = x1 === x2 ? 0 : 1, at = z ? y1 : x1, t = (at - u[z]) / (v[z] - u[z]), o = u[1 - z] + t * (v[1 - z] - u[1 - z]); return t >= 0 && t <= 1 && Math.abs(v[z] - u[z]) > 0.1 && o > (z ? x1 : y1) + 2 && o < (z ? x2 : y2) - 2; })).length < 1) return false; return true; };
    let sea = waves(); for (let go = 0; go < 400 && !helped(sea); go++) sea = waves(); art.push(...sea);
    const n = c.gives.length, tall = Math.min(H * 0.72, ((W - 14) / n) * 1.25), cell = Math.min(tall * 0.98, (W - 8) / n); for (const [t, col] of [[tall * 0.27, "#ffffff"], [tall * 0.15, INK]]) [...c.gives].forEach((ch, i) => { for (const p of letter(ch, W / 2 + (i - (n - 1) / 2) * cell, H / 2, tall)) art.push(line(p, t, col)); });
    const home = Array.from({ length: cols * rows }, (_, i) => i); let mix = r.shuffle(home); while (mix.some((v, i) => v === i)) mix = r.shuffle(home);
    const tiles = mix.map((from, to) => { // tile number "from" of the picture is printed in spot "to"
      const fx = (from % cols) * w, fy = Math.floor(from / cols) * h, x = (to % cols) * (w + gap), y = Math.floor(to / cols) * (h + gap), marks = [box(x, y, w, h, "#fff7fa", null)];
      for (const a of art) for (const p of clip(a.p, [fx - a.w / 2, fy - a.w / 2, fx + w + a.w / 2, fy + h + a.w / 2])) marks.push(line(p.map(([u, v]) => [u - fx + x, v - fy + y]), a.w, a.c, { in: [x, y, w, h] }));
      marks.push({ ...area(ring(x + 4, y + 4, 2.7, 24), "#ffffff", INK, 0.4), sign: true }, { ...area([[x + 2.5, y + 4.9], [x + 4, y + 2.1], [x + 5.5, y + 4.9]], INK, INK, 0.2), sign: true }, { ...box(x, y, w, h, null, INK, 0.35), dash: [2, 1.5] });
      return { x, y, w, h, marks };
    });
    return { marks: tiles.flatMap((t) => t.marks), tiles: tiles.map((t, to) => ({ ...t, from: mix[to] })), cols };
  },
  maze(c, r, lv) {
    const cols = [10, 12, 15, 6][lv], rows = [6, 7, 9, 6][lv], s = TALL / rows, left = (WIDE - cols * s) / 2, n = cols * rows, id = (i, j) => j * cols + i; let open, way;
    for (;;) { // a maze without rounds, so there is only one way from any place to any other
      open = Array.from({ length: n }, () => new Set()); const seen = new Set([0]), stack = [0];
      while (stack.length) { const k = stack.at(-1), i = k % cols, j = Math.floor(k / cols), next = r.shuffle([[1, 0], [-1, 0], [0, 1], [0, -1]]).map(([a, b]) => [i + a, j + b]).find(([a, b]) => a >= 0 && b >= 0 && a < cols && b < rows && !seen.has(id(a, b))); if (!next) { stack.pop(); continue; } const q = id(...next); open[k].add(q); open[q].add(k); seen.add(q); stack.push(q); }
      const from = id(0, Math.floor(rows / 2)), to = id(cols - 1, Math.floor(rows / 2)), back = new Map([[from, -1]]), todo = [from]; while (todo.length) { const k = todo.shift(); for (const q of open[k]) if (!back.has(q)) { back.set(q, k); todo.push(q); } }
      way = []; for (let k = to; k !== -1; k = back.get(k)) way.unshift(k); if (way.length >= Math.max(cols + 4, c.gives.length * 3 + 4) && way.length < n * 0.72) break;
    }
    const m = [box(left, 0, cols * s, TALL, "#f4fbf6", null)], len = c.gives.length, used = new Set(way), signs = new Map(), chars = isNum(c.gives) ? "0123456789" : ALPHABET;
    [...c.gives].forEach((ch, i) => { const at = way[Math.round(((i + 1) * (way.length - 1)) / (len + 1))]; signs.set(at, ch); m.push(area(ring(left + (at % cols + 0.5) * s, (Math.floor(at / cols) + 0.5) * s, s * 0.4, 28), "#ffe3ea"), ...put(ch, left + (at % cols + 0.5) * s, (Math.floor(at / cols) + 0.5) * s, s * 0.52)); });
    const ends = r.shuffle(open.map((o, k) => k).filter((k) => !used.has(k) && open[k].size === 1)).slice(0, len + 2 + (lv % 3)); for (const at of ends) { const ch = r.pick([...chars]); signs.set(at, ch); m.push(area(ring(left + (at % cols + 0.5) * s, (Math.floor(at / cols) + 0.5) * s, s * 0.4, 28), "#ffe3ea"), ...put(ch, left + (at % cols + 0.5) * s, (Math.floor(at / cols) + 0.5) * s, s * 0.52)); }
    const wall = (x1, y1, x2, y2) => m.push(line([[left + x1 * s, y1 * s], [left + x2 * s, y2 * s]], 0.9, INK, { wall: true })), mid = Math.floor(rows / 2);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { if (i < cols - 1 && !open[id(i, j)].has(id(i + 1, j))) wall(i + 1, j, i + 1, j + 1); if (j < rows - 1 && !open[id(i, j)].has(id(i, j + 1))) wall(i, j + 1, i + 1, j + 1); }
    wall(0, 0, cols, 0); wall(0, rows, cols, rows); for (const x of [0, cols]) { if (mid) wall(x, 0, x, mid); if (mid < rows - 1) wall(x, mid + 1, x, rows); }
    const yy = (mid + 0.5) * s, arrow = (x) => area([[x - 4, yy - 1.2], [x, yy - 1.2], [x, yy - 3.4], [x + 4.4, yy], [x, yy + 3.4], [x, yy + 1.2], [x - 4, yy + 1.2]], "#c92a58"); m.push(arrow(left - 6), arrow(left + cols * s + 6)); // the arrow shows where to go in, and where to come out
    const [a, b] = [c.things[0] ?? "mouse", c.things[1] ?? "cheese"]; const off = lv === 3 ? 9 : left / 2 + 1; m.push({ thing: a, x: left - off, y: yy - 12, r: 7, turn: 0 }, { thing: b, x: WIDE - left + off, y: yy - 12, r: 7, turn: 0 });
    return { marks: m, view: [left - 17, cols * s + 34], maze: { left, s, cols, rows, open, way, signs } };
  },
  count(c, r, lv) {
    const asked = [...c.things, ...r.shuffle(NAMES.filter((n) => !c.things.includes(n)))].slice(0, c.gives.length), rest = r.shuffle(NAMES.filter((n) => !asked.includes(n) && !c.things.includes(n))).slice(0, 1 + (lv % 3)), all = [];
    [...c.gives].forEach((d, i) => { for (let k = 0; k < Number(d); k++) all.push(asked[i]); }); for (const n of rest) for (let k = 0; k < 2 + r.upTo(3); k++) all.push(n); while (all.length < 12) all.push(rest[0]);
    const high = 64, W = lv === 3 ? 122 : WIDE; let cols = 1; while (Math.ceil(all.length / cols) * (W / cols) > high * (lv === 3 ? 1.2 : 1)) cols++; const rows = Math.ceil(all.length / cols), cw = W / cols, ch = high / rows, size = Math.min(cw, ch) * 0.4, spots = r.shuffle(Array.from({ length: cols * rows }, (_, i) => i)).slice(0, all.length), m = [box(0, 0, W, high + 1, "#fdf3f6", null)];
    all.forEach((thing, i) => { const s = spots[i], jx = Math.max(0, cw / 2 - size * 1.12), jy = Math.max(0, ch / 2 - size * 1.12); m.push({ thing, x: ((s % cols) + 0.5) * cw + r.between(-jx, jx), y: (Math.floor(s / cols) + 0.5) * ch + r.between(-jy, jy), r: size, turn: r.between(-22, 22) }); });
    const step = Math.min(34, W / asked.length), x0 = W / 2 - (step * asked.length) / 2; asked.forEach((thing, i) => { const x = x0 + (i + 0.5) * step; m.push({ thing, x: x - 7.5, y: 76, r: 6.4, turn: 0, asked: true }, line([[x + 0.5, 75], [x + 3.5, 75]], 0.7), line([[x + 0.5, 77.2], [x + 3.5, 77.2]], 0.7), box(x + 5, 70.5, 9, 11, "#ffffff", INK, 0.6)); });
    return { marks: m, view: [0, W], asked, boxes: asked.map((_, i) => x0 + (i + 0.5) * step + 9.5) };
  },
  window(c, r, lv) {
    const n = [5, 6, 7][lv], s = TALL / n, len = c.gives.length, spot = (k) => [k % n, Math.floor(k / n)], turns = [([x, y]) => [n - 1 - y, x], ([x, y]) => [n - 1 - x, n - 1 - y], ([x, y]) => [y, n - 1 - x], ([x, y]) => [n - 1 - x, y], ([x, y]) => [x, n - 1 - y], ([x, y]) => [y, x], ([x, y]) => [n - 1 - y, n - 1 - x]];
    let holes, black; const corner = 0; // the sign sits in the first square
    for (;;) { // however else the card is laid down, at least one window shows a black square
      holes = r.shuffle(Array.from({ length: n * n - 1 }, (_, i) => i + 1)).slice(0, len).sort((a, b) => a - b); black = new Set(); let fine = holes.every((h, i) => !i || h - holes[i - 1] > 1);
      for (const t of turns) { const hit = holes.map((h) => { const [x, y] = t(spot(h)); return y * n + x; }).filter((k) => !holes.includes(k) && k !== corner); if (!hit.length) { fine = false; break; } if (!hit.some((k) => black.has(k))) black.add(r.pick(hit)); }
      if (fine) break;
    }
    const chars = [...(isNum(c.gives) ? "0123456789" : ALPHABET)], m = [box(0, 0, TALL, TALL, "#fffafc", INK, 0.7)], card = [box(0, 0, TALL, TALL, "#ffd9e3", INK, 0.7)];
    for (let k = 0; k < n * n; k++) { const [x, y] = spot(k), cx = (x + 0.5) * s, cy = (y + 0.5) * s; if (k === corner) { m.push(signAt(c.lock, cx, cy, s * 0.7)); card.push(signAt(c.lock, cx, cy, s * 0.7)); continue; } if (black.has(k)) { m.push(box(x * s, y * s, s, s, INK, null)); continue; } m.push(...put(holes.includes(k) ? c.gives[holes.indexOf(k)] : r.pick(chars), cx, cy, s * 0.56)); }
    for (let k = 1; k < n; k++) m.push(line([[k * s, 0], [k * s, TALL]], 0.25, "#9b8790"), line([[0, k * s], [TALL, k * s]], 0.25, "#9b8790")); for (const h of holes) { const [x, y] = spot(h); card.push({ ...box(x * s + 0.8, y * s + 0.8, s - 1.6, s - 1.6, "#ffffff", INK, 0.5), dash: [2, 1.4], hole: true }); }
    const shift = (l) => l.map((k) => ({ ...k, p: k.p.map(([x, y]) => [x + (WIDE - TALL) / 2, y]) }));
    return { marks: shift(m), tool: { tall: TALL, marks: shift(card), how: "Lay it on the square with the same sign, sign on sign.", prep: "Cut out the square, then its windows (fold the card and snip)." } };
  },
  symbols(c, r, lv, key) {
    const m = message(c.says, c.gives, 0, TALL, (ch, x, y, s) => pig(key[ALPHABET.indexOf(ch)], x, y, s * 0.33)), card = [], s = WIDE / 13;
    [...ALPHABET].forEach((ch, i) => { const x = ((i % 13) + 0.5) * s, y = Math.floor(i / 13) * 32; card.push(box(x - s * 0.46, y + 1, s * 0.92, 29, i % 2 ? "#ffffff" : "#fdeef2", INK, 0.3), ...pig(key[i], x, y + 9.5, 4), ...put(ch, x, y + 22.5, 7)); });
    return { marks: m, tool: { tall: 62, marks: card, how: "Every symbol is a letter. Keep this one safe.", prep: "" } };
  },
  wheel(c, r) {
    const turn = 3 + r.upTo(20), secret = (ch) => ALPHABET[(ALPHABET.indexOf(ch) + turn) % 26], m = message(c.says, c.gives, 24, TALL, (ch, x, y, s) => put(secret(ch), x, y, s * 0.62));
    m.push(box(WIDE / 2 - 8, 0, 16, 11, "#c92a58", INK, 0.5), ...put(ALPHABET[turn], WIDE / 2, 5.5, 7, 1, "#ffffff"), box(WIDE / 2 - 6, 11, 12, 10, "#ffffff", INK, 0.5), ...put("A", WIDE / 2, 16, 5.6)); m.push({ text: "On the big ring:", x: WIDE / 2 - 12, y: 7.2, size: 4.2, end: true }, { text: "Under it, on the small wheel:", x: WIDE / 2 - 12, y: 17.6, size: 4.2, end: true });
    const disc = (x, y, out, at, inner, tall, fill, text) => { const l = [area(ring(x, y, out), fill, INK, 0.5)]; if (inner) l.push(area(ring(x, y, inner), "#ffffff", INK, 0.4)); [...ALPHABET].forEach((ch, i) => { const a = (i / 26) * 2 * Math.PI, e = ((i + 0.5) / 26) * 2 * Math.PI, spin = ([p, q]) => [x + p * Math.cos(a) - q * Math.sin(a), y + p * Math.sin(a) + q * Math.cos(a)]; for (const p of letter(ch, 0, -at, tall)) l.push(line(p.map(spin), tall * 0.13, text)); l.push(line([[x + Math.sin(e) * (inner || out - 11), y - Math.cos(e) * (inner || out - 11)], [x + Math.sin(e) * out, y - Math.cos(e) * out]], 0.25, text)); }); l.push(line([[x - 2, y], [x + 2, y]], 0.4), line([[x, y - 2], [x, y + 2]], 0.4)); return l; };
    return { marks: m, turn, tool: { tall: 97, marks: [...disc(48.5, 48.5, 48, 42.2, 36.6, 6.4, "#c92a58", "#ffffff"), ...disc(134, 48.5, 36, 30.6, 0, 5.6, "#fdeef2", INK)], how: "Lay the small wheel on the big one, cross on cross, and turn it.", prep: "Cut out both wheels. A split pin through the crosses is nice, but not needed." } };
  },
};
function round(x, y, w, h, r) { const p = []; for (const [cx, cy, a] of [[x + w - r, y + r, -90], [x + w - r, y + h - r, 0], [x + r, y + h - r, 90], [x + r, y + r, 180]]) for (let k = 0; k <= 8; k++) { const t = ((a + (k * 90) / 8) * Math.PI) / 180; p.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); } return p; }
// The parts of a line of points that lie inside a rectangle.
export function clip(p, [x1, y1, x2, y2]) {
  const out = []; let now = null; if (p.length < 2) return p.length && p[0][0] >= x1 && p[0][0] <= x2 && p[0][1] >= y1 && p[0][1] <= y2 ? [p] : [];
  for (let i = 1; i < p.length; i++) {
    const [ax, ay] = p[i - 1], dx = p[i][0] - ax, dy = p[i][1] - ay; let a = 0, b = 1;
    for (const [d, q] of [[-dx, ax - x1], [dx, x2 - ax], [-dy, ay - y1], [dy, y2 - ay]]) { if (d === 0) { if (q < 0) a = 2; } else if (d < 0) a = Math.max(a, q / d); else b = Math.min(b, q / d); }
    if (a > b) { now = null; continue; } const s = [ax + a * dx, ay + a * dy], e = [ax + b * dx, ay + b * dy]; if (now && a === 0) now.push(e); else out.push((now = [s, e])); if (b < 1) now = null;
  }
  return out;
}

// Every puzzle of a game. The same recipe always gives the same puzzles.
export function makePuzzles(recipe) {
  const lv = level(recipe.age), key = seeded(`${recipe.name}|signs`).shuffle(PIG.map((_, i) => i));
  return recipe.clues.map((c, i) => { const r = seeded(`${recipe.name}|${i}|${c.kind}|${c.gives}|${c.says}|${recipe.age}`); return { kind: c.kind, title: KINDS[c.kind].title, ...MAKE[c.kind](c, r, lv, key) }; });
}
// One puzzle by itself for a locked message, with big parts for a finger. "words" decides how it is mixed.
export const onePuzzle = (kind, gives, words) => MAKE[kind]({ gives, says: "", things: [], lock: 0 }, seeded(words), kind === "maze" || kind === "count" ? 3 : 0, null);
