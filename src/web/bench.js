// "Lock a message": who it is for, the message, the puzzles in front of it, a question of your own, and the room.
import { SORTS, MOST, answerProblem, freshSeed } from "../core/box.js";
import { MOODS } from "../core/recipe.js";
import { thingSvg } from "../core/pages.js";
const TABS = { who: ["👤", "Who"], note: ["✉️", "Message"], locks: ["🧩", "Puzzles"], ask: ["❓", "Question"], room: ["🖼️", "Room"] }, FACES = ["cat", "mouse", "ghost", "fish", "duck", "cheese", "crown"];
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

export function lockRoom({ box, show }) {
  const blank = () => ({ to: "", by: "", note: "", kinds: ["maze", "pieces"], ask: "", answer: "", mood: "wine", portrait: "cat", seed: freshSeed() }); let d = blank(), tab = "who", last = "maze";
  const put = () => show(d, tab, last), change = (next) => { d = { ...d, ...next }; put(); };
  const field = (label, key, hold, more = {}) => { const long = key === "note", f = el(long ? "textarea" : "input", { ...(long ? { rows: 2 } : { type: "text" }), maxLength: MOST[key], value: d[key], placeholder: hold, autocomplete: "off", enterKeyHint: "done", oninput: () => { change({ [key]: f.value }); more.then?.(); }, onkeydown: (e) => { if (e.key === "Enter") { e.preventDefault(); f.blur(); } } }); f.setAttribute("aria-label", label); return f; };
  const pick = (on, label, act, ...kids) => { const b = el("button", { type: "button", className: "pick", title: label, onclick: () => { act(); draw(); } }, ...kids); b.setAttribute("aria-label", label); b.setAttribute("aria-pressed", String(on)); return b; };
  const toggle = (k) => { const on = d.kinds.includes(k); last = k; if (on && d.kinds.length === 1 && !d.ask.trim()) { put(); return; } change({ kinds: on ? d.kinds.filter((x) => x !== k) : [...d.kinds, k].slice(-MOST.locks) }); };
  const rows = {
    who: () => [el("div", { className: "row who" }, el("label", {}, "For", field("Who is it for?", "to", "Maya")), el("label", {}, "from", field("Who is it from?", "by", "you")))],
    note: () => [field("Your message", "note", "Your present is in the washing machine."), el("div", { className: "row ideas" }, ...["Will you come to my party?", "I love you.", "It was me. Sorry!"].map((t) => pick(d.note === t, t, () => change({ note: t }), t)))],
    locks: () => [el("div", { className: "row kinds" }, ...Object.entries(SORTS).map(([k, s]) => { const i = d.kinds.indexOf(k); return pick(i >= 0, s.name, () => toggle(k), el("span", { textContent: s.icon }), s.name, ...(i >= 0 ? [el("i", { textContent: i + 1 })] : [])); }))],
    ask: () => { const why = el("p", { className: "why" }), say = () => { why.textContent = d.ask.trim() ? answerProblem(d.answer) || "They get this one first." : "Then write the answer here."; }; say(); return [field("Your question", "ask", "What did we eat on our first trip?", { then: say }), el("div", { className: "row answer" }, field("The answer", "answer", "Answer", { then: say }), why)]; },
    room: () => [el("div", { className: "row faces" }, ...FACES.map((f) => { const b = pick(d.portrait === f, f, () => change({ portrait: f })); b.innerHTML = `<svg viewBox="-54 -54 108 108">${thingSvg(f)}</svg>`; return b; })), el("div", { className: "row moods" }, ...Object.entries(MOODS).map(([k, c]) => { const b = pick(d.mood === k, k, () => change({ mood: k })); b.style.setProperty("--wall", c); return b; }))],
  };
  function draw() {
    const tabs = el("div", { className: "tabs" }); tabs.setAttribute("role", "tablist");
    for (const [k, [icon, name]] of Object.entries(TABS)) { const b = el("button", { type: "button", onclick: () => { tab = k; put(); draw(); } }, el("span", { textContent: icon }), name); b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(tab === k)); tabs.append(b); }
    box.replaceChildren(tabs, el("div", { className: `tray at-${tab}` }, ...rows[tab]()));
  }
  const order = Object.keys(TABS);
  return {
    // Every step leads on to the next one, so nobody misses a part.
    next() { const to = order[order.indexOf(tab) + 1]; if (!to) return false; tab = to; put(); draw(); return true; }, get last() { return tab === "room"; },
    start(old) { d = old ? { ...blank(), ...old } : blank(); tab = "who"; last = d.kinds[0] ?? "maze"; box.hidden = false; draw(); put(); },
    done() { box.hidden = true; return { ...d }; }, leave() { box.hidden = true; },
  };
}
