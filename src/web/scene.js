// The parlor: wallpaper, a portrait that watches you, one big padlock, and the board with the proof.
import { THINGS, SIGNS } from "../core/things.js";
import { MOODS } from "../core/recipe.js";
import { WIDE, TALL } from "../core/puzzles.js";
import { place } from "../core/board.js";

export const SERIF = 'Superclarendon, "Bookman Old Style", "Rockwell", "Cooper Black", Georgia, serif';
const SANS = '"Avenir Next", "Nunito Sans", "Segoe UI", system-ui, sans-serif';
const paths = new Map(), P = (d) => { if (!paths.has(d)) paths.set(d, new Path2D(d)); return paths.get(d); }, TAU = Math.PI * 2;
const tint = (hex, k) => `rgb(${[1, 3, 5].map((i) => Math.round(Math.max(0, Math.min(255, parseInt(hex.slice(i, i + 2), 16) * (1 + Math.min(0, k)) + (k > 0 ? (255 - parseInt(hex.slice(i, i + 2), 16)) * k : 0))))).join(",")})`;
export function thing(x, name, cx, cy, size, turn = 0) { x.save(); x.translate(cx, cy); x.rotate(turn); x.scale(size / 100, size / 100); x.lineJoin = x.lineCap = "round"; for (const a of THINGS[name].art) { if (a.fill) { x.fillStyle = a.fill; x.fill(P(a.d)); } if (a.line) { x.strokeStyle = a.line; x.lineWidth = a.w; x.stroke(P(a.d)); } } x.restore(); }
export function signOn(x, i, cx, cy, size, color) { x.save(); x.translate(cx, cy); x.scale(size / 100, size / 100); x.fillStyle = color ?? SIGNS[i].color; x.fill(P(SIGNS[i].d)); x.restore(); }

const papers = new Map();
function wallpaper(mood, k) { // one tile of an old pattern, drawn once
  const key = `${mood}${k}`; if (papers.has(key)) return papers.get(key);
  const c = document.createElement("canvas"), s = Math.round(150 * k); c.width = s; c.height = Math.round(s * 1.3); const x = c.getContext("2d"), base = MOODS[mood]; x.fillStyle = base; x.fillRect(0, 0, c.width, c.height); x.scale(s / 150, s / 150); x.fillStyle = tint(base, 0.075); x.strokeStyle = tint(base, 0.12); x.lineWidth = 1.6;
  const motif = (cx, cy) => { x.save(); x.translate(cx, cy); for (const m of [1, -1]) { x.save(); x.scale(m, 1); x.fill(P("M0 -62 C26 -48 34 -24 14 -4 C36 -14 56 -2 52 20 C48 40 24 40 20 24 C34 28 38 12 26 8 C12 4 4 18 4 34 C4 48 14 54 0 66 Z")); x.stroke(P("M0 -44 C12 -34 14 -20 0 -8 M8 44 C22 52 34 48 40 40")); x.restore(); } x.restore(); };
  motif(75, 97.5); for (const [a, b] of [[0, 0], [150, 0], [0, 195], [150, 195]]) motif(a, b); papers.set(key, c); return c;
}
export function room(x, W, H, o) { // o: mood, scale, time, light (where the lamp hangs), warm (0 to 1)
  const k = o.scale, tile = wallpaper(o.mood, k), base = MOODS[o.mood], floor = o.floor; x.setTransform(1, 0, 0, 1, 0, 0);
  for (let j = 0; j < floor; j += tile.height) for (let i = 0; i < W; i += tile.width) x.drawImage(tile, i, j);
  x.fillStyle = tint(base, -0.42); x.fillRect(0, floor, W, H - floor); x.fillStyle = tint(base, -0.15); x.fillRect(0, floor, W, 10 * k); x.fillStyle = tint(base, 0.18); x.fillRect(0, floor, W, 2.5 * k);
  x.strokeStyle = tint(base, -0.62); x.lineWidth = 2.5 * k; const step = 210 * k; for (let i = 0; i < W + step; i += step) { x.strokeRect(i + 14 * k, floor + 26 * k, step - 28 * k, Math.max(0, H - floor - 44 * k)); }
  const [lx, ly] = o.light, flick = 1 + Math.sin(o.time * 7) * 0.012 + Math.sin(o.time * 17.3) * 0.01, g = x.createRadialGradient(lx, ly, 0, lx, ly, Math.max(W, H) * 0.75 * flick); g.addColorStop(0, `rgba(255,205,150,${0.42 + o.warm * 0.25})`); g.addColorStop(0.35, `rgba(255,170,130,${0.13 + o.warm * 0.12})`); g.addColorStop(1, "rgba(255,150,120,0)"); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const v = x.createRadialGradient(o.mid[0], o.mid[1], Math.min(W, H) * 0.3, o.mid[0], o.mid[1], Math.max(W, H) * 0.8); v.addColorStop(0, "rgba(10,0,8,0)"); v.addColorStop(1, `rgba(10,0,8,${0.62 - o.warm * 0.3})`); x.fillStyle = v; x.fillRect(0, 0, W, H);
}
export function lamp(x, cx, cy, s) { // a small wall lamp with a pink shade
  x.save(); x.translate(cx, cy); x.scale(s / 100, s / 100); x.lineCap = "round"; x.strokeStyle = "#c98f2b"; x.lineWidth = 7; x.stroke(P("M0 88 C0 60 34 70 34 40 M0 88 C-2 108 14 112 18 100")); x.fillStyle = "#e2a72e"; x.beginPath(); x.ellipse(0, 88, 9, 20, 0, 0, TAU); x.fill();
  const g = x.createLinearGradient(0, -30, 0, 44); g.addColorStop(0, "#ff9fb4"); g.addColorStop(1, "#ffe2c0"); x.fillStyle = g; x.fill(P("M12 -30 H56 L76 40 C60 48 8 48 -8 40 Z")); x.strokeStyle = "#a83a5a"; x.lineWidth = 3; x.stroke(P("M12 -30 H56 M-8 40 C8 48 60 48 76 40")); x.restore();
}
export function portrait(x, name, cx, cy, s, o) { // o: look [x, y] in the same units, time
  const w = s, h = s * 1.16; x.save(); x.translate(cx, cy); x.shadowColor = "rgba(0,0,0,.5)"; x.shadowBlur = s * 0.12; x.shadowOffsetY = s * 0.06; x.fillStyle = "#b67d1e"; rr(x, -w / 2, -h / 2, w, h, s * 0.05); x.fill(); x.shadowColor = "transparent"; const g = x.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); g.addColorStop(0, "#ffdf8a"); g.addColorStop(0.5, "#d69a2c"); g.addColorStop(1, "#8f5d10"); x.fillStyle = g; rr(x, -w / 2, -h / 2, w, h, s * 0.05); x.fill(); x.strokeStyle = "rgba(90,50,0,.55)"; x.lineWidth = s * 0.012; rr(x, -w * 0.455, -h * 0.46, w * 0.91, h * 0.92, s * 0.03); x.stroke();
  const b = x.createRadialGradient(0, -h * 0.05, 0, 0, 0, h * 0.6); b.addColorStop(0, "#7d9a94"); b.addColorStop(1, "#2d413f"); x.fillStyle = b; x.fillRect(-w * 0.4, -h * 0.405, w * 0.8, h * 0.81); x.beginPath(); x.rect(-w * 0.4, -h * 0.405, w * 0.8, h * 0.81); x.clip();
  const k = s * 0.66, bob = Math.sin(o.time * 1.6) * s * 0.006; thing(x, name, 0, bob, k); const [ex, ey, gap, r] = THINGS[name].eyes, shut = o.time % 4.3 < 0.13;
  for (const m of [-1, 1]) { const px = ((ex + (m * gap) / 1.7) * k) / 100, py = (ey * k) / 100 + bob, q = (r * k) / 100; x.fillStyle = "#fff"; x.strokeStyle = "#2a1420"; x.lineWidth = q * 0.28; x.beginPath(); x.ellipse(px, py, q, shut ? q * 0.1 : q, 0, 0, TAU); x.fill(); x.stroke(); if (shut) continue; const d = [o.look[0] - cx - px, o.look[1] - cy - py], l = Math.hypot(...d) || 1, f = Math.min(1, l / (s * 0.8)) * q * 0.45; x.fillStyle = "#2a1420"; x.beginPath(); x.arc(px + (d[0] / l) * f, py + (d[1] / l) * f, q * 0.48, 0, TAU); x.fill(); }
  x.fillStyle = "#d6336c"; x.strokeStyle = "#2a1420"; x.lineWidth = k * 0.02; x.lineJoin = "round"; x.translate(0, k * 0.52 + bob); x.scale(k / 100, k / 100); x.lineWidth = 3; const tie = P("M0 -3 L-20 -11 V11 L0 3 L20 11 V-11 Z"); x.fill(tie); x.stroke(tie); x.restore();
}
export function rr(x, a, b, w, h, r) { x.beginPath(); x.roundRect(a, b, w, h, r); }

const DIGITS = [..."0123456789"], ABC = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
export const charsOf = (lock) => (lock.number ? DIGITS : ABC);
// How big things are on a padlock that is w wide. The wheels are where a finger has to land.
export function lockShape(cx, cy, w, n) { const slot = w * 0.86, one = Math.min(slot / n, w * 0.215), all = one * n, high = w * 0.36; return { body: [cx - w / 2, cy - w * 0.36, w, w * 0.82], wheels: [cx - all / 2, cy + w * 0.0, all, high], one }; }
export function padlock(x, cx, cy, w, lock, o) { // o: pos (one number for each wheel), open 0 to 1, shake, focus, glow
  const s = lockShape(cx + (o.shake ?? 0), cy, w, lock.size), [bx, by, bw, bh] = s.body, up = Math.min(1, o.open * 1.8), swing = Math.max(0, o.open * 1.8 - 0.8); x.save(); x.lineCap = "butt";
  // the bow
  x.save(); const leg = w * 0.27; x.translate(cx + (o.shake ?? 0) + leg, by + w * 0.02 - up * w * 0.13); const far = leg * 2 * (1 - swing * 0.55); const steel = x.createLinearGradient(-far - leg * 0.3, 0, leg * 0.3, 0); steel.addColorStop(0, "#8790a8"); steel.addColorStop(0.12, "#f7f9ff"); steel.addColorStop(0.3, "#9aa3bb"); steel.addColorStop(0.75, "#eef1fa"); steel.addColorStop(1, "#6d7690");
  const bow = new Path2D(`M0 ${w * 0.2} V${-w * 0.13} C0 ${-w * 0.5} ${-far} ${-w * 0.5} ${-far} ${-w * 0.13} V${up > 0.02 ? -w * 0.02 : w * 0.2}`); x.strokeStyle = "rgba(30,8,20,.85)"; x.lineWidth = w * 0.125; x.stroke(bow); x.strokeStyle = steel; x.lineWidth = w * 0.1; x.stroke(bow); x.restore();
  // the body
  x.save(); x.shadowColor = "rgba(0,0,0,.55)"; x.shadowBlur = w * 0.12; x.shadowOffsetY = w * 0.05; const brass = x.createLinearGradient(bx, by, bx + bw, by + bh); brass.addColorStop(0, "#ffe29a"); brass.addColorStop(0.3, "#eab540"); brass.addColorStop(0.65, "#c98a1e"); brass.addColorStop(1, "#8b570d"); x.fillStyle = brass; rr(x, bx, by, bw, bh, w * 0.11); x.fill(); x.restore();
  x.strokeStyle = "rgba(255,245,205,.75)"; x.lineWidth = w * 0.008; rr(x, bx + w * 0.022, by + w * 0.022, bw - w * 0.044, bh - w * 0.044, w * 0.09); x.stroke(); x.strokeStyle = "rgba(95,52,0,.5)"; rr(x, bx + w * 0.036, by + w * 0.036, bw - w * 0.072, bh - w * 0.072, w * 0.08); x.stroke();
  x.fillStyle = "rgba(95,52,0,.65)"; for (const a of [0.075, 0.925]) for (const b of [0.09, 0.91]) { x.beginPath(); x.arc(bx + bw * a, by + bh * b, w * 0.014, 0, TAU); x.fill(); }
  x.fillStyle = "#fff6f8"; x.strokeStyle = "#7d4c08"; x.lineWidth = w * 0.012; x.beginPath(); x.ellipse(cx + (o.shake ?? 0), by + w * 0.17, w * 0.13, w * 0.115, 0, 0, TAU); x.fill(); x.stroke(); signOn(x, lock.sign, cx + (o.shake ?? 0), by + w * 0.17, w * 0.15);
  // the wheels
  const [wx, wy, ww, wh] = s.wheels, chars = charsOf(lock); x.fillStyle = "#2a1006"; rr(x, wx - w * 0.024, wy - w * 0.024, ww + w * 0.048, wh + w * 0.048, w * 0.035); x.fill(); x.save(); rr(x, wx, wy, ww, wh, w * 0.02); x.clip(); x.textAlign = "center"; x.textBaseline = "middle";
  for (let i = 0; i < lock.size; i++) {
    const l = wx + i * s.one, m = l + s.one / 2, p = o.pos[i], near = Math.round(p); x.fillStyle = o.open > 0 ? "#fff3d0" : "#f8e9ee"; x.fillRect(l, wy, s.one, wh);
    for (let k = near - 2; k <= near + 2; k++) { const a = (k - p) * 0.72; if (Math.abs(a) > 1.45) continue; x.save(); x.translate(m, wy + wh / 2 + Math.sin(a) * wh * 0.52); x.scale(1, Math.cos(a)); x.font = `800 ${Math.min(s.one * 0.78, wh * 0.5)}px ${SERIF}`; x.fillStyle = Math.abs(k - p) < 0.5 ? "#4a0f28" : "rgba(74,15,40,.55)"; x.fillText(chars[((k % chars.length) + chars.length) % chars.length], 0, s.one * 0.03); x.restore(); }
    x.fillStyle = "rgba(42,16,6,.75)"; if (i) x.fillRect(l - w * 0.005, wy, w * 0.01, wh); if (o.focus === i) { x.strokeStyle = "#ff5d8f"; x.lineWidth = w * 0.014; x.strokeRect(l + w * 0.008, wy + w * 0.008, s.one - w * 0.016, wh - w * 0.016); }
  }
  const round = x.createLinearGradient(0, wy, 0, wy + wh); round.addColorStop(0, "rgba(40,8,20,.82)"); round.addColorStop(0.28, "rgba(40,8,20,.1)"); round.addColorStop(0.5, "rgba(255,255,255,.12)"); round.addColorStop(0.72, "rgba(40,8,20,.1)"); round.addColorStop(1, "rgba(40,8,20,.82)"); x.fillStyle = round; x.fillRect(wx, wy, ww, wh); x.restore();
  x.fillStyle = "#c92a58"; for (const m of [-1, 1]) { const e = cx + (o.shake ?? 0) + m * (ww / 2 + w * 0.026); x.beginPath(); x.moveTo(e + m * w * 0.035, wy + wh / 2 - w * 0.025); x.lineTo(e, wy + wh / 2); x.lineTo(e + m * w * 0.035, wy + wh / 2 + w * 0.025); x.fill(); } x.restore();
}
// Light, sparks and little stars, a function of the time since the lock went pop.
export function burst(x, cx, cy, w, t) {
  if (t < 0 || t > 2.6) return; const fade = Math.max(0, 1 - t / 2.6); x.save(); x.translate(cx, cy); x.globalCompositeOperation = "lighter"; const g = x.createRadialGradient(0, 0, 0, 0, 0, w * 1.3); g.addColorStop(0, `rgba(255,215,130,${0.26 * fade * Math.min(1, t * 8)})`); g.addColorStop(1, "rgba(255,180,100,0)"); x.fillStyle = g; x.beginPath(); x.arc(0, 0, w * 1.3, 0, TAU); x.fill(); x.globalCompositeOperation = "source-over";
  for (let i = 0; i < 46; i++) { const a = i * 2.399, v = w * (0.75 + ((i * 7) % 11) / 9), px = Math.cos(a) * v * (1 - Math.exp(-t * 2.4)), py = Math.sin(a) * v * (1 - Math.exp(-t * 2.4)) + w * 0.55 * t * t, q = w * (0.028 + ((i * 5) % 7) * 0.005); x.save(); x.globalAlpha = Math.min(1, fade * 1.8, t * 6); x.translate(px, py); x.rotate(t * (3 + (i % 5)) * (i % 2 ? 1 : -1)); if (i % 3) { x.fillStyle = ["#ffd86b", "#ff8fa9", "#fff3d0", "#8fd6cc"][i % 4]; x.fillRect(-q, -q * 0.6, q * 2, q * 1.2); } else signOn(x, 0, 0, 0, q * 5, "#ffd86b"); x.restore(); } x.restore();
}

// Every printed puzzle in small, as a picture to pin on the board.
export function miniature(marks, tall = TALL, k = 2.4) {
  const c = document.createElement("canvas"); c.width = Math.round((WIDE + 10) * k); c.height = Math.round((tall + 10) * k); const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.scale(k, k); x.translate(5, 5); x.lineJoin = x.lineCap = "round";
  for (const m of marks) { x.save(); if (m.in) { x.beginPath(); x.rect(...m.in); x.clip(); } if (m.thing) thing(x, m.thing, m.x, m.y, m.r * 2, (m.turn * Math.PI) / 180); else if (m.text) { x.font = `${m.size}px ${SANS}`; x.fillStyle = "#2a1420"; x.textAlign = m.end ? "right" : "left"; x.fillText(m.text, m.x, m.y); } else { x.beginPath(); m.p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); if (m.close) x.closePath(); if (m.f) { x.fillStyle = m.f; x.fill(); } if (m.c && m.w) { x.strokeStyle = m.c; x.lineWidth = m.w; if (m.dash) x.setLineDash(m.dash); x.stroke(); } } x.restore(); }
  return c;
}
// The board. "lit" says for how many seconds each thing has been lit (undefined: still dark).
export function drawBoard(x, [l, t, r, b], map, look, lit, time) {
  const w = r - l, h = b - t, pad = Math.min(w, h) * 0.035; x.save(); x.shadowColor = "rgba(0,0,0,.6)"; x.shadowBlur = pad * 2; x.shadowOffsetY = pad * 0.6; x.fillStyle = "#a8701a"; rr(x, l, t, w, h, pad * 0.5); x.fill(); x.shadowColor = "transparent"; const f = x.createLinearGradient(l, t, r, b); f.addColorStop(0, "#f3c968"); f.addColorStop(0.5, "#c98a22"); f.addColorStop(1, "#7f520c"); x.fillStyle = f; rr(x, l, t, w, h, pad * 0.5); x.fill(); const q = pad * 0.55; x.fillStyle = "#241019"; x.fillRect(l + q, t + q, w - q * 2, h - q * 2);
  x.fillStyle = "rgba(255,255,255,.035)"; for (let i = 0; i < 90; i++) x.fillRect(l + q + ((i * 97.3) % (w - q * 2)), t + q + ((i * 53.9) % (h - q * 2)), pad * 0.12, pad * 0.12);
  const inner = [l + pad * 1.1, t + pad * 1.1, w - pad * 2.2, h - pad * 2.2], at = place(map, inner[2], inner[3], Math.min(w, h) * 0.36), pos = (k) => { const p = at.at.get(k); return [p[0] + inner[0], p[1] + inner[1] - at.size * 0.06]; }, S = at.size, ease = (v) => { const u = Math.max(0, Math.min(1, v)); return 1 - (1 - u) ** 3; };
  for (const [u, v, why] of map.links) { // strings, first grey, then glowing
    const [a, c] = [pos(u), pos(v)], sag = Math.hypot(a[0] - c[0], a[1] - c[1]) * 0.07, m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 + sag], curve = (n) => { x.beginPath(); for (let i = 0; i <= 24 * n; i++) { const e = i / 24, d = 1 - e; x.lineTo(d * d * a[0] + 2 * d * e * m[0] + e * e * c[0], d * d * a[1] + 2 * d * e * m[1] + e * e * c[1]); } }; x.lineCap = "round"; curve(1); x.strokeStyle = "rgba(255,255,255,.16)"; x.lineWidth = S * 0.018; x.stroke();
    const from = lit.get(u), go = why === "in" ? from : from === undefined ? undefined : from; if (go === undefined) continue; const n = ease(go / 0.45); curve(n); x.strokeStyle = why === "in" ? "#ffc94d" : "#ff6f93"; x.save(); x.shadowColor = x.strokeStyle; x.shadowBlur = S * 0.1; x.lineWidth = S * 0.028; x.stroke(); x.restore();
  }
  x.textAlign = "center"; x.textBaseline = "middle";
  for (const n of map.nodes) {
    const [cx, cy] = pos(n.key), on = lit.get(n.key), pop = on === undefined ? 0 : ease(on / 0.35), jump = on === undefined ? 1 : 1 + Math.sin(Math.min(1, on / 0.4) * Math.PI) * 0.16, s = S * jump, name = (y) => { if (S < 46) return; const size = Math.max(9.5 * look.unit, S * 0.092); x.font = `700 ${size}px ${SANS}`; x.fillStyle = on === undefined ? "rgba(255,225,232,.55)" : "#ffe3ea"; const most = at.down ? (w / n.of) * 0.94 : (w / map.columns) * 0.96, l = [""]; for (const word of n.label.split(" ")) { const t = `${l.at(-1)} ${word}`.trim(); if (!at.down && l.length < 2 && l[0] && x.measureText(t).width > most) l.push(word); else l[l.length - 1] = t; }
      x.strokeStyle = "#241019"; x.lineWidth = size * 0.45; x.lineJoin = "round"; l.forEach((t, i) => { let text = t; while (x.measureText(text).width > most && text.length > 4) text = `${text.replace(/\.\.\.$/, "").slice(0, -1).trim()}...`; x.strokeText(text, cx, y + i * size * 1.08); x.fillText(text, cx, y + i * size * 1.08); }); };
    if (n.type === "lock") { x.save(); x.globalAlpha = on === undefined ? 0.55 : 1; if (on !== undefined) { const g = x.createRadialGradient(cx, cy, 0, cx, cy, s * 0.75); g.addColorStop(0, "rgba(255,205,110,.5)"); g.addColorStop(1, "rgba(255,205,110,0)"); x.fillStyle = g; x.fillRect(cx - s, cy - s, s * 2, s * 2); } const lock = look.locks[n.lock], code = [...(look.codes?.[n.lock] ?? "")], chars = charsOf(lock); const lw = s * (at.down ? 0.52 : 0.66); padlock(x, cx, cy + lw * 0.17, lw, lock, { pos: code.map((c, i) => (on === undefined ? 0 : chars.indexOf(c) * ease(on / 0.3 - i * 0.05))), open: on === undefined ? 0 : ease((on - 0.25) / 0.4) }); x.restore(); name(cy + S * (at.down ? 0.42 : 0.5)); continue; }
    const cw = s * 0.98, ch = cw * 0.6, flip = Math.abs(Math.cos(pop * Math.PI)), front = pop > 0.5; x.save(); x.translate(cx, cy); x.rotate(((n.clue * 37) % 7) * 0.009 - 0.027); x.scale(on === undefined ? 1 : Math.max(0.04, flip), 1); x.shadowColor = "rgba(0,0,0,.5)"; x.shadowBlur = s * 0.06; x.shadowOffsetY = s * 0.03;
    if (front) { x.fillStyle = "#fff"; x.fillRect(-cw / 2, -ch / 2, cw, ch); x.shadowColor = "transparent"; const im = look.cards.get(n.key), z = Math.min((cw * 0.97) / im.width, (ch * 0.95) / im.height); x.drawImage(im, (-im.width * z) / 2, (-im.height * z) / 2, im.width * z, im.height * z); }
    else { x.fillStyle = "#8a1840"; x.fillRect(-cw / 2, -ch / 2, cw, ch); x.shadowColor = "transparent"; x.strokeStyle = "#ffb3c5"; x.lineWidth = s * 0.012; x.strokeRect(-cw * 0.45, -ch * 0.42, cw * 0.9, ch * 0.84); signOn(x, n.lock, 0, 0, s * 0.26, n.type === "tool" ? "#ffd86b" : "#ffb3c5"); }
    x.restore(); x.fillStyle = "#ff5d8f"; x.beginPath(); x.arc(cx, cy - ch / 2 + s * 0.02, s * 0.03, 0, TAU); x.fill();
    if (front && n.type === "clue") { const text = look.gives[n.clue], z = S * 0.15, k = ease((on - 0.2) / 0.3); if (k > 0) { x.save(); x.translate(cx + cw * 0.3, cy + ch * 0.42); x.scale(k, k); x.font = `800 ${z}px ${SERIF}`; const tw = x.measureText(text).width + z * 0.9; x.fillStyle = "#ffc94d"; rr(x, -tw / 2, -z * 0.75, tw, z * 1.5, z * 0.35); x.fill(); x.fillStyle = "#3a0a1e"; x.fillText(text, 0, z * 0.06); x.restore(); } } name(cy + S * 0.44);
  }
  x.restore();
}
