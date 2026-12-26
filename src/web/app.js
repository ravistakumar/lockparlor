import { parseRecipe, writeRecipe, RecipeError, MOODS } from "../core/recipe.js";
import { prove } from "../core/prove.js";
import { board } from "../core/board.js";
import { makePuzzles } from "../core/puzzles.js";
import { pages, sign, thingSvg } from "../core/pages.js";
import { NAMES, SIGNS } from "../core/things.js";
import { forPlayers, openLock, startHints, readGame, to64, from64 } from "../core/seal.js";
import { chatPrompt, changePrompt, fixPrompt } from "../core/prompt.js";
import { room, lamp, portrait, padlock, lockShape, burst, drawBoard, miniature, charsOf, thing, SERIF, rr } from "./scene.js";
import { wake, mute, isMuted, tape, tick as click, pop, wrong, paper as rustle, hush, fanfare, music } from "./sound.js";
import { copyNow, send, shelfOf, chatTrip } from "./trip.js";
import { EXAMPLES } from "./examples.js";

const PAGE = document.documentElement.cloneNode(true); PAGE.querySelectorAll("#host-game, #players-game").forEach((s) => s.remove()); // this page as it came, to make the players' page from
const $ = (id) => document.getElementById(id), canvas = $("stage"), x = canvas.getContext("2d"), online = location.protocol.startsWith("http"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
let current = null, proof = null, problems = [], failed = null, links = {}, film = null, map = null, look = null, run = null, game = null, time = 0;
// The lock on the wall: which one, where its wheels are, which are open, and since when.
const wall = { locks: [], codes: null, at: 0, pos: [], go: [], open: new Set(), since: new Map(), swing: 0, shake: 0, focus: -1, idle: 0 }, eye = [0, 0];

function toast(message) { $("toast").textContent = message; $("toast").classList.add("on"); clearTimeout(toast.timer); toast.timer = setTimeout(() => $("toast").classList.remove("on"), 3400); }
const copy = async (value, done) => toast((await copyNow(value)) ? done : "Your browser didn't allow copying."), kept = shelfOf("lockparlor");
const el = (tag, text, props = {}) => Object.assign(document.createElement(tag), { textContent: text, ...props });
function trouble(title, list, { fixable = true } = {}) { const again = /^That isn/.test(title); if (again) list = ["This looks like ordinary chat. If your AI asked you something, answer it there first. Then copy its whole answer and paste it here. If it only chatted, send my request again."]; $("fix").textContent = again ? "Copy my request again" : "Copy a fix request for my AI"; $("fix").dataset.again = again ? "1" : ""; problems = list; $("fix").hidden = !fixable; $("trouble").hidden = !list.length; $("trouble").querySelector("h3").textContent = title; $("trouble").querySelector("ul").replaceChildren(...list.map((p) => el("li", p))); }

// ---- the lock on the wall ----
const lockNow = () => wall.locks[wall.at], wrap = (v, n) => ((Math.round(v) % n) + n) % n;
function choose(i, { still = false } = {}) {
  wall.at = i; const l = lockNow(); wall.focus = -1; wall.shake = 0; wall.swing = wall.open.has(i) ? 1 : 0; const chars = charsOf(l), code = wall.codes?.[i];
  wall.go = wall.open.has(i) && code ? [...code].map((c) => chars.indexOf(c)) : Array.from({ length: l.size }, (_, k) => (k * 3 + i * 2) % chars.length); wall.pos = still || calm ? [...wall.go] : wall.go.map((v, k) => v + 5 + k * 2);
  $("locks").querySelectorAll("button").forEach((b, k) => { b.setAttribute("aria-pressed", String(k === i)); b.classList.toggle("open", wall.open.has(k)); }); $("code").value = ""; tips();
}
function hang(locks, codes, first = 0) { wall.locks = locks; wall.codes = codes; wall.open = new Set(); wall.since = new Map(); $("locks").replaceChildren(...locks.map((l, i) => { const b = el("button", "", { title: l.name, type: "button" }); b.innerHTML = sign(i); b.setAttribute("aria-label", `${l.name}, the ${SIGNS[i].name} lock`); b.onclick = () => { if (film) return; wake(); stopProof(); choose(i); }; return b; })); choose(first); }
function tips() {
  const l = lockNow(), done = wall.open.has(wall.at); $("ask").textContent = done ? `${l.name} is open` : `${l.name}: ${l.size} ${l.number ? "numbers" : "letters"}`; $("code").inputMode = l.number ? "numeric" : "text"; $("code").disabled = $("try").disabled = done; $("code").setAttribute("aria-label", `Code for ${l.name}`);
  if (game) { $("tip").textContent = ""; return; } $("tip").replaceChildren(...(done ? [`${l.name} is open.`] : innerWidth > 820 ? ["Turn the wheels to ", el("b", wall.codes[wall.at]), ` for ${l.name}`] : [`${l.name}: `, el("b", wall.codes[wall.at])]));
}
function spring(i) { wall.open.add(i); wall.since.set(i, time); wall.swing = 0; pop(); $("locks").children[i]?.classList.add("open"); tips(); }
const dialled = () => { const c = charsOf(lockNow()); return wall.go.map((v) => c[wrap(v, c.length)]).join(""); };
function turned() { if (!game && !run && !wall.open.has(wall.at) && dialled() === wall.codes[wall.at]) spring(wall.at); if (game) $("code").value = dialled(); }
const pad = $("wheels"); let grab = null;
pad.addEventListener("pointerdown", (e) => { if (film || run || wall.open.has(wall.at)) return; wake(); e.preventDefault(); const r = pad.getBoundingClientRect(), i = Math.min(wall.go.length - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * wall.go.length))); grab = { i, y: e.clientY, from: wall.pos[i], moved: false, up: e.clientY < r.top + r.height / 2 }; wall.focus = i; wall.idle = -1e9; pad.setPointerCapture(e.pointerId); });
pad.addEventListener("pointermove", (e) => { if (!grab) return; const d = e.clientY - grab.y; if (Math.abs(d) > 5) grab.moved = true; if (grab.moved) wall.go[grab.i] = wall.pos[grab.i] = grab.from - d / (pad.clientHeight * 0.36); });
for (const t of ["pointerup", "pointercancel"]) pad.addEventListener(t, () => { if (!grab) return; const i = grab.i; wall.go[i] = grab.moved ? Math.round(wall.pos[i]) : Math.round(grab.from) + (grab.up ? -1 : 1); grab = null; turned(); });
pad.addEventListener("wheel", (e) => { if (film || run || wall.open.has(wall.at)) return; e.preventDefault(); if (Math.abs(pad.sum = (pad.sum ?? 0) + e.deltaY) < 24) return; const r = pad.getBoundingClientRect(), i = Math.min(wall.go.length - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * wall.go.length))); wall.go[i] += Math.sign(pad.sum); pad.sum = 0; wall.idle = -1e9; turned(); }, { passive: false });
addEventListener("keydown", (e) => { // letters and numbers go straight to the lock when nothing else has the keyboard
  if (film || run || !wall.locks.length || !$("cover").hidden || e.metaKey || e.ctrlKey || e.altKey || /^(TEXTAREA|INPUT)$/.test(document.activeElement?.tagName) || wall.open.has(wall.at)) return; const chars = charsOf(lockNow()), k = chars.indexOf(e.key.toUpperCase()), n = wall.go.length;
  if (k >= 0) { wake(); wall.focus = wall.focus < 0 ? 0 : wall.focus; const now = wall.go[wall.focus], back = now - wrap(now, chars.length); wall.go[wall.focus] = back + k; wall.focus = (wall.focus + 1) % n; wall.idle = -1e9; turned(); }
  else if (e.key === "ArrowLeft" || e.key === "ArrowRight") { wall.focus = (Math.max(0, wall.focus) + (e.key === "ArrowRight" ? 1 : n - 1)) % n; e.preventDefault(); } else if ((e.key === "ArrowUp" || e.key === "ArrowDown") && wall.focus >= 0) { wall.go[wall.focus] += e.key === "ArrowDown" ? 1 : -1; wall.idle = -1e9; turned(); e.preventDefault(); }
});
addEventListener("pointermove", (e) => { const r = canvas.getBoundingClientRect(); eye[0] = e.clientX - r.left; eye[1] = e.clientY - r.top; });

// ---- where everything sits ----
function layout(W, H) {
  const wide = innerWidth > 820, left = wide && !game ? 372 : 0, w = W - left, mid = left + w / 2;
  if (game) { const top = Math.max(118, $("words").offsetTop + $("words").offsetHeight + 10), tabs = H - (wide ? 196 : 190), size = Math.min(w * (wide ? 0.42 : 0.74), (tabs - 14 - top) / 1.42, 420), cy = top + 0.93 * size + (tabs - 14 - top - 1.42 * size) / 2; return { left, w, mid, wide, floor: H - 86, lock: [mid, cy, size], tabs, type: H - 104, face: wide ? [mid - size * 1.02, cy - size * 0.2, size * 0.46] : null, lamp: wide ? [mid + size * 0.92, cy - size * 0.34, size * 0.42] : null }; }
  const top = Math.max(wide ? 112 : 96, $("words").offsetTop + $("words").offsetHeight + (wide ? 14 : 8)), bottom = H - (wide ? 158 : 146), tall = bottom - top, room = tall - 104, size = Math.min(w * (wide ? 0.4 : 0.59), room / 1.42, 400), cy = top + 0.93 * size + (room - 1.42 * size) / 2;
  return { left, w, mid, wide, floor: H - (wide ? 128 : 118), lock: [mid, cy, size], tabs: bottom - 90, tip: bottom - 30, face: wide ? [mid - size * 1.04, cy - size * 0.12, size * 0.5] : [44, cy - size * 0.42, 66], lamp: wide ? [mid + size * 0.9, cy - size * 0.3, size * 0.44] : [w - 62, cy - size * 0.5, 62], board: [left + (wide ? 34 : 8), top + (wide ? 4 : 8), left + w - (wide ? 34 : 8), bottom + 2] };
}
let boxes = "";
function arrange(l) { const s = lockShape(...l.lock, lockNow().size), css = [...s.wheels, l.tabs, l.tip, l.type, innerWidth].join(); if (css === boxes) return; boxes = css; Object.assign(pad.style, { left: `${s.wheels[0]}px`, top: `${s.wheels[1] - 8}px`, width: `${s.wheels[2]}px`, height: `${s.wheels[3] + 16}px` }); $("locks").style.top = `${l.tabs}px`; if (l.tip) $("tip").style.top = `${l.tip}px`; if (l.type) $("typing").style.top = `${l.type - 24}px`; }
const ease = (v) => { const u = Math.max(0, Math.min(1, v)); return 1 - (1 - u) ** 3; };
function paint(ctx, W, H, l, o) { // draws the whole parlor, on the stage or for the film
  room(ctx, W * o.k, H * o.k, { mood: o.mood, scale: o.k, time: o.time, floor: l.floor * o.k, light: (l.lamp ? [l.lamp[0] + l.lamp[2] * 0.3, l.lamp[1]] : [l.mid, 60]).map((v) => v * o.k), mid: [l.lock[0] * o.k, l.lock[1] * o.k], warm: o.warm }); ctx.setTransform(o.k, 0, 0, o.k, 0, 0);
  if (l.lamp) lamp(ctx, l.lamp[0], l.lamp[1], l.lamp[2]); if (l.face) portrait(ctx, o.portrait, ...l.face, { look: o.eye, time: o.time });
}
let last = 0;
function tick(now) {
  const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now; time += dt; if (film) film.tick(dt); else if (wall.locks.length) {
    const k = Math.min(2, devicePixelRatio || 1), W = canvas.clientWidth, H = canvas.clientHeight; if (canvas.width !== Math.round(W * k) || canvas.height !== Math.round(H * k)) { canvas.width = Math.round(W * k); canvas.height = Math.round(H * k); }
    const l = layout(W, H), i = wall.at, src = game ?? current, since = wall.since.has(i) ? time - wall.since.get(i) : null; arrange(l); wall.swing = wall.open.has(i) ? (since === null ? 1 : ease(since / 0.5)) : 0; wall.shake = Math.max(0, wall.shake - dt * 2.4);
    if (!game && !run && !calm && !wall.open.has(i)) { wall.idle += dt; if (wall.idle > 1.6) { wall.idle = 0; const q = Math.floor(Math.random() * wall.go.length); wall.go[q] += Math.random() < 0.5 ? 1 : -1; if (dialled() === wall.codes[i]) wall.go[q] += 1; } }
    wall.pos.forEach((p, q) => { if (grab?.i === q && grab.moved) { if (Math.round(p) !== wall["n" + q]) { click(q); wall["n" + q] = Math.round(p); } return; } const d = wall.go[q] - p, was = Math.round(p); wall.pos[q] = Math.abs(d) < 0.004 ? wall.go[q] : p + d * Math.min(1, dt * 9); if (Math.round(wall.pos[q]) !== was && wall.idle < 0) click(q); });
    paint(x, W, H, l, { k, mood: src.mood, portrait: src.portrait, time, eye, warm: run?.won ? 0.8 : wall.open.has(i) ? 0.5 : 0 });
    if (run) proofTick(dt, l); else { padlock(x, ...l.lock, lockNow(), { pos: wall.pos, open: wall.swing, shake: Math.sin(wall.shake * 40) * wall.shake * 14, focus: wall.open.has(i) ? -1 : wall.focus }); if (since !== null) burst(x, l.lock[0], l.lock[1], l.lock[2], since); }
    if (game) gameTick();
  }
  requestAnimationFrame(tick);
}

// ---- the proof, step by step ----
const PACE = 1.05;
function told(step) { // what the proof says at each step
  if (step.lock !== undefined) return `${current.locks[step.lock].name} opens with ${current.locks[step.lock].code}.`; const c = current.clues[step.clue], from = c.at.inside === null ? `Found ${c.at.place}` : c.at.place ? `The ${SIGNS[c.at.inside].name} envelope leads to it` : `From the ${SIGNS[c.at.inside].name} envelope`; return `${from}: "${c.name}" gives ${c.gives}.`;
}
function light(lit, n, map, t) { const s = map.steps[n]; for (const k of s.keys) lit.set(k, t); if (s.lock !== undefined) pop(); else rustle(n); }
$("go").onclick = () => { if (film || !map) return; wake(); if (run) { stopProof(); return; } if (scrollY) scrollTo({ top: 0, behavior: "smooth" }); run = { t: 0, n: 0, at: new Map(), won: false }; document.body.classList.add("proving"); $("go").textContent = "Back to the lock"; $("title").textContent = current.name; $("line").textContent = "Pink strings open a lock. Yellow strings come out of one."; };
function stopProof() { if (!run) return; run = null; music(null); document.body.classList.remove("proving"); words(); }
function proofTick(dt, l) {
  run.t += dt; if (run.n < map.steps.length && run.t > 1.9 + run.n * PACE) { light(run.at, run.n, map, run.t); $("line").textContent = told(map.steps[run.n]); run.n++; if (run.n === map.steps.length) run.end = run.t; }
  if (run.end && !run.won && run.t > run.end + 1.5) { run.won = true; fanfare(); $("line").textContent = `Proven. All ${current.locks.length} locks open, and every paper is needed.`; } music(run.end ? null : "tense", run.n / map.steps.length, 0.75);
  const lit = new Map([...run.at].map(([k, v]) => [k, run.t - v])); drawBoard(x, l.board, map, { ...look, unit: 1 }, lit, time); if (run.won) burst(x, (l.board[0] + l.board[2]) / 2, (l.board[1] + l.board[3]) / 2, Math.min(l.w, 620) * 0.5, run.t - run.end - 1.5);
}

// ---- opening a game as the host ----
function words() { if (!current) return; const bad = problems.length > 0; $("title").textContent = $("shelf").querySelector("[aria-current=true]:not([data-mine])") ? `Example: ${current.name}` : current.name; $("line").textContent = bad ? "Almost. Copy the fix request and paste it into your AI." : current.line; $("go").textContent = innerWidth > 820 ? "Watch it solve itself" : "Watch it solve"; $("go").hidden = bad; }
function open(input, { key = null, shared = false } = {}) {
  let recipe; try { recipe = parseRecipe(input); } catch (e) { if (!(e instanceof RecipeError)) console.error(e); failed = shared ? null : input; trouble(typeof input === "string" && !/\{\s*["\u201c\u201d]/.test(input) ? "That isn't a game yet" : "Your AI slipped up. Send it this:", e instanceof RecipeError ? e.problems : ["lockparlor couldn't read this. Ask your AI for a simpler game."], { fixable: !shared }); return false; }
  stopProof(); current = recipe; failed = null; proof = prove(recipe); trouble("This game can't be won yet", proof.problems); for (const b of $("shelf").children) b.setAttribute("aria-current", String(b.dataset.key === key));
  const locks = recipe.locks.map((l, i) => ({ name: l.name, size: l.code.length, number: /^\d/.test(l.code), sign: i })), codes = recipe.locks.map((l) => l.code); map = look = null; for (const b of ["print", "play", "players", "host", "film"]) $(b).disabled = !proof.works;
  if (proof.works) { const z = makePuzzles(recipe), cards = new Map(); z.forEach((q, i) => { cards.set(`c${i}`, miniature(q.marks)); if (q.tool) cards.set(`t${i}`, miniature(q.tool.marks, q.tool.tall)); }); map = board(recipe, proof); look = { cards, locks, codes, gives: recipe.clues.map((c) => c.gives) }; }
  hang(locks, codes); wall.idle = 0; words(); document.title = `${recipe.name}, a lockparlor game`; makeLinks();
  $("facts").replaceChildren(...(proof.works ? [el("b", `Proven: "${recipe.name}" can be won.`), document.createTextNode(` About ${proof.low} to ${proof.high} minutes, ${proof.word}. ${recipe.locks.length} locks, ${proof.papers} papers, ${pages(recipe).length} sheets. Print on one side only.`)] : [document.createTextNode("Fix the game first, then you can print it.")])); return true;
}
const mode = () => document.querySelector("[name=mode]:checked").value, ideas = { new: "A rainy Sunday for two kids who love pirates. We have a sofa, a piano and a very lazy dog called Biscuit.", change: "Make the dog the thief, and add one more lock" };
document.querySelectorAll("[name=mode]").forEach((r) => (r.onchange = () => { $("wish").placeholder = ideas[mode()]; })); $("wish").placeholder = ideas.new;
const travel = chatTrip({ shelf: kept, say: toast, request: () => mode() === "change" && current ? changePrompt($("wish").value, current) : chatPrompt($("wish").value), answer: async (t) => { $("answer").value = t; await readAnswer(); if (!$("trouble").hidden) $("trouble").scrollIntoView({ block: "center" }); } });
$("fix").onclick = () => travel.leave($("fix").dataset.again ? chatPrompt($("wish").value) : fixPrompt(problems, failed ?? current));
$("mine").onclick = () => $("panel").scrollIntoView({ behavior: calm ? "auto" : "smooth" });
let typing;
function readAnswer() { if (film) return; if (!$("answer").value.trim()) { trouble("", []); return; } if (travel.own($("answer").value)) return;
  if (open($("answer").value)) { travel.home(!problems.length); if (!problems.length) { kept.keep({ name: String(current?.name ?? current?.recipe?.name ?? document.title), text: $("answer").value }); showMine("mine0"); } history.replaceState(null, "", location.pathname + location.search); if (innerWidth <= 820 && !problems.length) scrollTo({ top: 0, behavior: "smooth" }); toast(problems.length ? "Almost. Copy the fix request for your AI." : "It's on the wall, and it can be won."); } }
$("answer").addEventListener("paste", () => setTimeout(readAnswer)); $("answer").addEventListener("input", (e) => { clearTimeout(typing); if (e.inputType !== "insertFromPaste") typing = setTimeout(readAnswer, 700); });
const SVG = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="${d}"/></svg>`, ON = SVG("M16.500 8.500a5 5 0 0 1 0 7M19 6a8.500 8.500 0 0 1 0 12"), OFF = SVG("m17 9 5 6m0-6-5 6");
$("sound").innerHTML = ON; $("sound").onclick = () => { const m = !isMuted(); if (!m) wake(); mute(m); $("sound").innerHTML = m ? OFF : ON; $("sound").setAttribute("aria-label", m ? "Turn the sound on" : "Turn the sound off"); };
$("print").onclick = () => { if (film || !proof?.works) return; $("paper").innerHTML = pages(current).join(""); print(); };

// ---- playing: the lock screen, which only knows what the players may know ----
const store = { key: () => `lockparlor:${game.name}:${game.locks.map((l) => l.box.slice(0, 10)).join("")}`, read() { try { return JSON.parse(localStorage.getItem(this.key())); } catch { return null; } }, write() { try { localStorage.setItem(this.key(), JSON.stringify({ ...live, used: live.used + (live.from ? Date.now() - live.from : 0) })); } catch { /* private window: the game works, it just can't be picked up again */ } }, clear() { try { localStorage.removeItem(this.key()); } catch { /* fine */ } } };
let live = null, found = [], misses = 0, sulk = 0, ending = "", guest = false;
const nice = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`, spent = () => (live.used + (live.from ? Date.now() - live.from : 0)) / 1000;
function card({ art = "", title, body = [], buttons = [] }) { $("cardart").innerHTML = art; $("cardart").hidden = !art; $("cardtitle").textContent = title; $("cardtext").replaceChildren(...body); $("cardrow").replaceChildren(...buttons.map(([text, go, cls = ""]) => el("button", text, { onclick: go, className: cls, type: "button" }))); $("cover").hidden = false; $("cover").scrollTop = 0; $("card").focus({ preventScroll: true }); }
const shut = () => { $("cover").hidden = true; }, face = () => `<svg viewBox="-54 -54 108 108">${thingSvg(game.portrait)}</svg>`;
function startGame(input, isGuest) {
  const g = readGame(input); if (!MOODS[g.mood] || !NAMES.includes(g.portrait)) throw new Error("bad"); stopProof(); game = g; guest = isGuest; found = startHints(game); ending = ""; misses = 0; document.body.classList.add("playing"); scrollTo(0, 0); $("bar").append($("sound")); $("title").textContent = game.name; document.title = game.name; boxes = "";
  hang(game.locks.map((l, i) => ({ ...l, sign: i })), game.locks.map(() => null)); live = null; const old = store.read();
  if (old && Array.isArray(old.codes) && old.codes.length && Number.isFinite(old.used)) card({ art: face(), title: game.name, body: [el("p", "You were in the middle of this game.")], buttons: [["Go on", () => { resume(old); }, "gold"], ["Start again", () => { store.clear(); letter(); }]] }); else letter();
}
function letter() { card({ art: face(), title: game.name, body: [el("p", game.story), el("p", `${game.hidden === 1 ? "There is a paper hidden" : `There are papers in ${game.hidden} hiding places`} around here. Look gently: nothing is high up, hot or plugged in. The envelopes on the table stay shut until their lock is open. You have ${game.minutes} minutes.`, { className: "small" })], buttons: [["Start the clock", () => { wake(); live = { codes: [], used: 0, from: Date.now(), hints: {} }; store.write(); shut(); pop(); }, "gold"], ...(guest ? [] : [["Back", leave]])] }); }
function resume(old) { wake(); live = { codes: [], used: Math.max(0, old.used), from: Date.now(), hints: old.hints ?? {} }; for (const [i, code] of old.codes) { const o = openLock(game, i, String(code)); if (o) { take(i, code, o); wall.open.add(i); } } shut(); store.write(); const left = game.locks.findIndex((_, i) => !wall.open.has(i)); if (left < 0) finale(); else choose(left); }
function take(i, code, o) { live.codes.push([i, code]); wall.codes[i] = code; found.push(...o.hints); if (o.ending) ending = o.ending; }
$("typing").onsubmit = (e) => { e.preventDefault(); if (game && live) attempt($("code").value.toUpperCase().normalize("NFD").replace(/[^A-Z0-9]/g, "")); };
$("code").oninput = () => { const chars = charsOf(lockNow()); [...$("code").value.toUpperCase()].filter((c) => chars.includes(c)).slice(0, wall.go.length).forEach((c, k) => { const now = wall.go[k]; wall.go[k] = now - wrap(now, chars.length) + chars.indexOf(c); }); wall.idle = -1e9; };
const NO = ["The lock says no.", "Not that one. Close? The lock won't say.", "Nothing. Somewhere, a mouse laughs.", "Still shut. Look again at the order."];
function attempt(code) {
  if (time < sulk) { toast(`The lock is sulking. Try again in ${Math.ceil(sulk - time)} seconds.`); return; } const l = lockNow(), i = wall.at; if (code.length !== l.size) { toast(`This lock wants ${l.size} ${l.number ? "numbers" : "letters"}.`); return; }
  const chars = charsOf(l); [...code].forEach((c, k) => { if (chars.includes(c)) wall.go[k] = wall.go[k] - wrap(wall.go[k], chars.length) + chars.indexOf(c); }); wall.idle = -1e9; const o = openLock(game, i, code);
  if (!o) { misses++; wall.shake = 1; wrong(); if (misses % 4 === 0) { sulk = time + 10; toast("Four wrong tries. The lock sulks for 10 seconds."); } else toast(NO[(misses - 1) % NO.length]); return; }
  misses = 0; take(i, code, o); spring(i); store.write(); $("code").blur(); setTimeout(() => { if (!game) return; const over = wall.open.size === game.locks.length, look = o.notes ?? []; card({ art: sign(i), title: `${l.name} is open`, body: [el("p", o.opens), ...(o.ending ? [] : [el("p", `Now open the ${SIGNS[i].name} envelope.${look.length ? ` And look here: ${look.join(", and ")}.` : ""}`, { className: "next" })])], buttons: [[over ? "What is in it?" : "On we go", () => { shut(); if (over) finale(); else choose(game.locks.findIndex((_, k) => !wall.open.has(k))); }, "gold"]] }); }, calm ? 100 : 1500);
}
function finale() { if (live.from) { live.used += Date.now() - live.from; live.from = null; } store.clear(); live.done = true; live.party = time; fanfare(); const s = spent(), left = game.minutes * 60 - s, helped = Object.values(live.hints).reduce((a, b) => a + b, 0); card({ art: face(), title: left >= 0 ? "You did it!" : "You did it, fashionably late!", body: [el("p", ending), el("p", `${nice(s)} minutes, ${helped === 0 ? "no hints at all" : helped === 1 ? "one hint" : `${helped} hints`}. ${left >= 0 ? `${nice(left)} to spare.` : "The clock gave up before you did."}`, { className: "next" })], buttons: [["Look at the open locks", shut, "gold"], ...(guest ? [["Play again", () => startGame(game, true)]] : [["Back to the host's page", leave]])] }); }
$("help").onclick = () => { // one step at a time, and only for papers the players can already have
  if (!live || live.done) return; const mine = found.filter((h) => h.lock === wall.at), l = lockNow(); if (wall.open.has(wall.at)) { toast(`${l.name} is already open.`); return; }
  if (!mine.length) { card({ art: sign(wall.at), title: l.name, body: [el("p", "You can't have the papers for this lock yet. Open another one first.")], buttons: [["All right", shut, "gold"]] }); return; }
  const list = el("ol", ""); const fill = () => list.replaceChildren(...mine.map((h) => { const key = `${h.lock}|${h.name}`, n = live.hints[key] ?? 0, li = el("li", ""); li.append(el("b", h.name), ...h.h.slice(0, n).map((t) => el("div", t))); if (n < h.h.length) li.append(el("button", ["Give us a nudge", "How does it work?", "Tell us how it starts"][n], { type: "button", onclick: () => { live.hints[key] = n + 1; store.write(); hush(); fill(); } })); return li; })); fill(); card({ art: sign(wall.at), title: `Hints: ${l.name}`, body: [list], buttons: [["Back to the lock", shut, "gold"]] });
};
$("pause").onclick = () => { if (!live || live.done) return; live.used += Date.now() - live.from; live.from = null; store.write(); music(null); let sure = false; const quit = el("button", "Leave the game", { type: "button", onclick: () => { if (!sure) { sure = true; quit.textContent = "Really? The host's page has the answers"; return; } leave(); } }); card({ art: face(), title: "The clock is stopped", body: [el("p", "Drink something. The locks will wait."), ...(guest ? [] : [quit])], buttons: [["Go on", () => { live.from = Date.now(); store.write(); shut(); }, "gold"]] }); };
function gameTick() { if (!live) { $("clock").textContent = nice(game.minutes * 60); return; } if (live.done) { if (live.party) burst(x, canvas.clientWidth / 2, canvas.clientHeight * 0.4, Math.min(canvas.clientWidth, 600) * 0.6, (time - live.party) % 3); music(time - live.party < 14 && time - live.party > 2.4 ? "happy" : null, 0, 0.7); return; } const left = game.minutes * 60 - spent(); $("clock").textContent = left >= 0 ? nice(left) : `+${nice(-left)}`; $("clock").classList.toggle("late", left < 300); if (live.from) music("tense", Math.max(0, Math.min(1, 1 - left / (game.minutes * 60))), 0.4); if (left < 0 && !live.late) { live.late = true; toast("Time is up, but nobody goes home. Keep going!"); } if (Math.floor(time) % 10 === 0 && gameTick.saved !== Math.floor(time)) { gameTick.saved = Math.floor(time); if (live.codes.length) store.write(); } }
function leave() { music(null); game = null; live = null; shut(); document.body.classList.remove("playing"); $("controls").append($("sound")); boxes = ""; history.replaceState(null, "", location.pathname + location.search); open(writeRecipe(current)); }
$("play").onclick = () => { if (film || !proof?.works) return; wake(); startGame(JSON.stringify(forPlayers(current)), false); };

// ---- links and files. Everything after the # stays in the browser, and the players' link has no answers in it ----
const squeeze = async (stream, bytes) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer()), pack = async (data) => to64(await squeeze(new CompressionStream("deflate-raw"), new TextEncoder().encode(JSON.stringify(data))));
async function unpack(s) { const reader = new Blob([from64(s)]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(), decoder = new TextDecoder(); let out = ""; for (let part; !(part = await reader.read()).done;) { out += decoder.decode(part.value, { stream: true }); if (out.length > 90000) { reader.cancel(); throw new Error("too long"); } } return out + decoder.decode(); }
// Made as soon as a game opens, because Safari only allows copying right at the click.
function makeLinks() { links = {}; if (!online || !proof.works) return; const r = current, base = `${location.origin}${location.pathname}`; pack(forPlayers(r)).then((z) => { if (r === current) links.play = `${base}#play=${z}`; }, () => {}); pack(writeRecipe(r)).then((z) => { if (r === current) links.host = `${base}#host=${z}`; }, () => {}); }
$("players").textContent = online ? "Copy the players' link" : "Save the players' page"; $("host").textContent = online ? "Copy the host's link" : "Copy it for another host";
function save(url, name) { const a = document.createElement("a"); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); }
const slug = (n) => n.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "game";
function playersFile() { const page = PAGE.cloneNode(true), app = page.querySelector("script[type=module]"), data = Object.assign(document.createElement("script"), { type: "application/json", id: "players-game", textContent: JSON.stringify(forPlayers(current)).replace(/</g, "\\u003c") }); app.textContent = app.textContent.replace(/^const EXAMPLES = .*$/m, "const EXAMPLES = {};"); app.before(data, "\n"); return `<!doctype html>\n${page.outerHTML}`; }
$("players").onclick = () => { if (links.play) copy(links.play, "Copied. Send it to the phone the players will use."); else if (proof?.works) { save(URL.createObjectURL(new Blob([playersFile()], { type: "text/html" })), `${slug(current.name)}-players.html`); toast("Saved. Send this file to the players' phone or laptop."); } };
$("host").onclick = () => { if (links.host) copy(links.host, "Copied. Careful, this one has all the answers."); else if (current) copy(JSON.stringify(writeRecipe(current), null, 2), "Copied. The other host can paste it into step 2."); };
const brokenLink = () => trouble("This link is broken", ["Part of the link is missing. Ask for it again, or start a new game."], { fixable: false });
async function fromLink() {
  const m = location.hash.match(/^#(play|host)=([\w-]+)$/); if (!m) return /^#(play|host)=/.test(location.hash) ? "broken" : null;
  try { if (m[2].length > 40000) throw new Error("too long"); const text = await unpack(m[2]); if (m[1] === "play") { startGame(text, true); return "ok"; } return open(JSON.parse(text), { shared: true }) ? "ok" : "broken"; } catch { return "broken"; }
}
addEventListener("hashchange", async () => { if ((await fromLink()) === "broken") brokenLink(); });

// ---- the video: a square film of a lock popping open and the proof, made right here in the browser ----
const kind = typeof MediaRecorder === "undefined" ? null : ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"].find((t) => MediaRecorder.isTypeSupported(t)); if (!kind || !canvas.captureStream) $("film").hidden = true;
function caption(c, text, y, size, color = "#fff", font = SERIF) { c.font = `800 ${size}px ${font}`; c.textAlign = "center"; c.textBaseline = "alphabetic"; const l = [""]; for (const w of text.split(" ")) { const t = `${l.at(-1)} ${w}`.trim(); if (c.measureText(t).width > 980 && l.at(-1)) l.push(w); else l[l.length - 1] = t; } c.save(); c.shadowColor = "rgba(0,0,0,.6)"; c.shadowBlur = 16; c.fillStyle = color; l.forEach((t, i) => c.fillText(t, 540, y + i * size * 1.15)); c.restore(); }
$("film").onclick = () => {
  if (film) { film.cancel(); return; } if (!map) return; wake(); stopProof(); const c = document.createElement("canvas"); c.width = c.height = 1080; const f = c.getContext("2d"), sound = tape(), chunks = [], recipe = current, m = map, lk = look, first = m.steps.find((s) => s.lock !== undefined).lock, lock = lk.locks[first], chars = charsOf(lock), goal = [...recipe.locks[first].code].map((ch) => chars.indexOf(ch));
  const rec = new MediaRecorder(new MediaStream([...c.captureStream(30).getVideoTracks(), ...sound.stream.getAudioTracks()]), { mimeType: kind, videoBitsPerSecond: 8e6 }); let dropped = false, t = 0, begun = false, popped = false, n = 0, won = false; const at = new Map(), BOARD = 3.9, STEP = Math.min(0.5, 3.8 / m.steps.length), END = BOARD + 0.5 + m.steps.length * STEP + 0.5, STOP = END + 4;
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  rec.onstop = () => { film = null; music(null); sound.stop(); $("film").textContent = "Save a video"; document.body.classList.remove("filming"); if (dropped) return; save(URL.createObjectURL(new Blob(chunks, { type: kind.split(";")[0] })), `${slug(recipe.name)}.${kind.includes("mp4") ? "mp4" : "webm"}`); toast("Your video is saved."); };
  const l = { floor: 860, lock: [540, 610, 470], mid: 540, face: [150, 430, 200], lamp: [900, 420, 190] }; let was = "";
  // The papers that look best from far away come first. Tools and grids are mostly white.
  const RANK = ["pieces", "maze", "count", "wheel", "fold", "symbols", "mirror", "window"], best = [...lk.cards.keys()].filter((q) => (q[0] === "t") === ["wheel", "symbols"].includes(recipe.clues[q.slice(1)].kind) && !(q[0] === "t" && recipe.clues[q.slice(1)].kind === "window")).sort((p, q) => RANK.indexOf(recipe.clues[p.slice(1)].kind) - RANK.indexOf(recipe.clues[q.slice(1)].kind));
  const sheet = (key, cx, cy, w, turn, k, rise = 260) => { if (k <= 0) return; const im = lk.cards.get(key), h = Math.min(190, (w * im.height) / im.width), z = Math.min(w / im.width, h / im.height); f.save(); f.translate(cx, cy + (1 - k) * rise); f.rotate(turn); f.globalAlpha = Math.min(1, k * 3); f.shadowColor = "rgba(0,0,0,.5)"; f.shadowBlur = 18; f.fillStyle = "#fff"; f.fillRect(-w / 2, -h / 2 - 6, w, h + 12); f.shadowColor = "transparent"; f.drawImage(im, (-im.width * z) / 2, (-im.height * z) / 2, im.width * z, im.height * z); f.restore(); };
  film = {
    cancel() { dropped = true; rec.stop(); toast("Filming stopped."); },
    tick(dt) {
      t += dt; const pos = goal.map((g, i) => { const k = Math.min(1, t / (1.1 + (i * 1.1) / goal.length)); return g - (1 - k) ** 2 * (13 + i * 4); }), key = pos.map(Math.round).join(); if (key !== was) { was = key; if (t < 2.4) click(2); } if (!popped && t > 2.5) { popped = true; pop(); }
      paint(f, 1080, 1080, t > END + 0.2 ? { ...l, face: null, lamp: null } : l, { k: 1, mood: recipe.mood, portrait: recipe.portrait, time: t, eye: t < 3.2 ? [540, 650] : [540 + Math.sin(t) * 400, 500], warm: t > END ? 0.9 : popped ? 0.55 : 0 });
      if (t < BOARD) { if (popped) best.slice(0, 5).forEach((key, i) => { const k = ease((t - 2.55 - i * 0.05) / 0.6), a = (i - 2) * 0.34; sheet(key, 540 + Math.sin(a) * 560 * k, 640 - Math.cos(a) * 330 * k, 300, a * 0.8 * k, k, -120); }); padlock(f, ...l.lock, lock, { pos, open: popped ? ease((t - 2.5) / 0.5) : 0 }); burst(f, 540, 560, 520, t - 2.5); caption(f, t < 2.5 ? "Ask any AI for an escape room in your own home" : recipe.name, 110, 56, t < 2.5 ? "#fff" : "#ffd86b"); }
      else if (t < END + 0.2) { while (n < m.steps.length && t > BOARD + 0.5 + n * STEP) { light(at, n, m, t); n++; } const k = ease((t - BOARD) / 0.5); f.save(); f.translate(0, (1 - k) * 900); drawBoard(f, [36, 205, 1044, 1040], m, { ...lk, unit: 1.9 }, new Map([...at].map(([q, v]) => [q, t - v])), t); f.restore(); caption(f, n === m.steps.length ? "Every lock opens." : "It plays itself first, to prove it can be won", 120, 50); }
      else { const e = t - END - 0.2; best.slice(0, 6).forEach((key, i) => sheet(key, 200 + (i % 3) * 340, 285 + Math.floor(i / 3) * 200, 318, ((i * 5) % 7) * 0.018 - 0.054, ease((e - i * 0.07) / 0.5))); padlock(f, 540, 790, 265, lock, { pos: goal, open: 1 }); burst(f, 540, 700, 480, e); caption(f, recipe.name, 118, 62, "#ffd86b"); }
      if (t > END + 0.4) { if (!won) { won = true; fanfare(); } const k = ease((t - END - 0.4) / 0.4); f.fillStyle = "#1c0610"; f.fillRect(0, 1080 - 130 * k, 1080, 130); if (k > 0.9) caption(f, "Ask any AI for yours, then print it: lockparlor", 1028, 32, "#ffd86b"); }
      music(t < END ? "tense" : t > END + 2.1 ? "happy" : null, Math.min(0.9, t / END), 1); if (!begun) { rec.start(500); begun = true; } $("film").textContent = `Stop filming (${Math.ceil(Math.max(0, STOP - t))} s)`; x.setTransform(1, 0, 0, 1, 0, 0); const s = Math.min(canvas.width, canvas.height); x.fillStyle = "#1c0610"; x.fillRect(0, 0, canvas.width, canvas.height); const off = innerWidth > 820 ? (372 * canvas.width) / canvas.clientWidth : 0, q = Math.min(s, canvas.width - off); x.drawImage(c, off + (canvas.width - off - q) / 2, (canvas.height - q) / 2, q, q); if (t > STOP && rec.state === "recording") rec.stop();
    },
  };
  document.body.classList.add("filming"); toast("Filming. Keep this page open.");
};

const FACES = { cheese: "🧀", dragon: "🎂", rain: "🦆", farewell: "🪴", ghost: "👻" };
// Your own come first. They are kept in this browser only.
function showMine(now = "") {
  $("shelf").querySelectorAll("[data-mine]").forEach((b) => b.remove()); $("forget").hidden = !kept.list().length && !kept.wish;
  const at = $("shelf").querySelector("button:not(#begin)"); if (now) for (const b of $("shelf").querySelectorAll("button")) b.setAttribute("aria-current", "false");
  kept.list().filter((o) => typeof o.text === "string" && typeof o.name === "string").forEach((o, i) => {
    const b = document.createElement("button"); b.dataset.key = b.dataset.mine = `mine${i}`; b.title = o.name; b.setAttribute("aria-label", o.name); b.append(Object.assign(document.createElement("span"), { textContent: "⭐" })); b.append(false ? o.name : Object.assign(document.createElement("small"), { textContent: o.name }));
    b.setAttribute("aria-current", String(b.dataset.key === now)); b.onclick = () => { if (film) return; history.replaceState(null, "", location.pathname + location.search); $("answer").value = ""; open(o.text, { key: b.dataset.key }); scrollTo({ top: 0 }); }; $("shelf").insertBefore(b, at);
  });
}
$("forget").onclick = () => { kept.clear(); try { for (const k of Object.keys(localStorage)) if (k.startsWith("lockparlor:")) localStorage.removeItem(k); } catch { /* nothing was kept */ } $("wish").value = ""; travel.home(); showMine(); travel.clean(); toast("Forgotten. Nothing of yours is kept here now."); };
for (const [key, r] of Object.entries(EXAMPLES)) { const b = el("button", FACES[key], { title: r.name, onclick: () => { if (film) return; history.replaceState(null, "", location.pathname + location.search); $("answer").value = ""; open(r, { key }); if (innerWidth <= 820) scrollTo({ top: 0, behavior: "smooth" }); } }); b.dataset.key = key; b.setAttribute("aria-label", r.name); $("shelf").append(b); }
showMine();
const given = $("host-game"), sealed = $("players-game"); // set when a page was saved with a game inside
let how = sealed ? null : await fromLink();
if (sealed) startGame(sealed.textContent, true); else if (how !== "ok") { if (!(given && open(given.textContent, { shared: true })) && Object.keys(EXAMPLES).length) open(...((k) => [EXAMPLES[k], { key: k }])(Object.keys(EXAMPLES)[0])); if (how === "broken") brokenLink(); }
requestAnimationFrame(tick);
window.lockparlor = { wall, get game() { return game; }, get run() { return run; }, get live() { return live; } };
