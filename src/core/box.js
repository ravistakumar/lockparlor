// A message for one friend, behind one to four locks. Every lock has a puzzle that can be solved with one finger,
// and each lock holds the next puzzle. The last one holds the message.
import { MOODS } from "./recipe.js";
import { NAMES, many } from "./things.js";
import { plain } from "./font.js";
import { seeded } from "./random.js";
import { onePuzzle } from "./puzzles.js";
import { seal, unseal, veil, unveil } from "./seal.js";

export const SORTS = {
  maze: { icon: "🌀", name: "Maze", say: "Find the way through. Take the letters on your way." },
  pieces: { icon: "🧩", name: "Jigsaw", say: "Tap two pieces to swap them." },
  count: { icon: "🔎", name: "Find them", say: "" },
  mirror: { icon: "🔮", name: "Magic glass", say: "Move the magic glass over it." },
  fold: { icon: "📄", name: "Folded word", say: "Pull the bottom up until it fits." },
};
export const MOST = { to: 20, by: 20, note: 200, ask: 80, answer: 12, locks: 3 };
export const NOTHING = "You got in! I knew you could.";
const WORDS = "CAKE FROG KITE DUCK LAMP BIRD FISH PLUM JUMP SOCK BEAR PEAR LEMON TIGER ROBOT PIZZA GHOST CLOUD".split(" ");
const neat = (v, most) => [...String(v ?? "").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]+/g, " ").replace(/ +/g, " ").trim()].slice(0, most).join("").trim();
// What a friend types and what the lock knows are compared without spaces, accents and small letters.
export const bare = (v) => plain(v).replace(/ /g, "");
// A lock has only numbers or only letters on its wheels.
export function answerProblem(v) { const a = bare(v); if (!a) return "Write the answer too."; if (/\d/.test(a) && /[A-Z]/.test(a)) return "Use only letters, or only numbers."; return a.length < 2 ? "Make the answer a little longer." : a.length > 8 ? "Make the answer 8 letters or shorter." : ""; }

// The puzzles of a message in order, each with its code. The same choices always give the same puzzles.
export function plan({ to = "", by = "", note = "", kinds = [], ask = "", answer = "", mood = "wine", portrait = "cat", seed = "a" }) {
  const r = seeded(`${seed}|box`), words = r.shuffle(WORDS), steps = kinds.filter((k) => SORTS[k]).slice(0, MOST.locks).map((kind, i) => ({ kind, seed: `${seed}|${i}`, gives: kind === "count" ? r.shuffle(["2", "3", "4", "5"]).slice(0, 3).join("") : words[i] }));
  if (neat(ask, MOST.ask) && !answerProblem(answer)) steps.unshift({ kind: "ask", ask: neat(ask, MOST.ask), seed: `${seed}|q`, gives: bare(answer) });
  if (!steps.length) steps.push({ kind: "maze", seed: `${seed}|0`, gives: words[0] });
  return { to: neat(to, MOST.to), by: neat(by, MOST.by), note: neat(note, MOST.note) || NOTHING, mood: MOODS[mood] ? mood : "wine", portrait: NAMES.includes(portrait) ? portrait : "cat", steps };
}
const wheels = (s) => ({ size: s.gives.length, number: /^\d/.test(s.gives) });
// A question never carries its answer, only the first letter for the hint. A drawn puzzle has to carry its word, or nobody could draw it.
const carried = (s) => (s.kind === "ask" ? { kind: "ask", ask: s.ask, hint: s.gives[0] } : { kind: s.kind, seed: s.seed, gives: s.gives });
// Every lock needs its own code and all the codes before it, so nobody gets past a question by guessing what comes later.
const chain = (codes) => codes.join("|");
// The salt is new every time. Mixing two versions of a message with the same one would give both away.
export function lockUp(p, salt = freshSeed(16)) {
  const n = p.steps.length, codes = p.steps.map((s) => s.gives); return { v: 2, to: p.to, by: p.by, mood: p.mood, portrait: p.portrait, salt, first: veil(carried(p.steps[0]), salt),
    locks: p.steps.map((s, i) => ({ ...wheels(s), box: seal(i === n - 1 ? { note: p.note } : { next: carried(p.steps[i + 1]) }, chain(codes.slice(0, i + 1)), `${salt}|${i}`) })) };
}
const bad = () => { throw new Error("bad"); }, str = (v, most, least = 0) => (typeof v === "string" && v.length <= most && v.length >= least ? v : bad());
function readStep(s) { // a link can be changed by anyone, so check every part
  if (!s || typeof s !== "object") bad(); if (s.kind === "ask") return { kind: "ask", ask: neat(str(s.ask, 200, 1), MOST.ask), hint: /^[A-Z0-9]$/.test(s.hint) ? s.hint : "" };
  if (!Object.hasOwn(SORTS, s.kind) || typeof s.gives !== "string" || !(s.kind === "count" ? /^[1-9]{2,4}$/ : /^[A-Z]{3,6}$/).test(s.gives)) bad(); return { kind: s.kind, seed: str(s.seed, 60), gives: s.gives };
}
export function readBox(input) {
  const g = typeof input === "string" ? JSON.parse(input) : input; if (!g || g.v !== 2 || !Array.isArray(g.locks) || !g.locks.length || g.locks.length > MOST.locks + 1 || !Object.hasOwn(MOODS, g.mood) || !NAMES.includes(g.portrait)) bad();
  const locks = g.locks.map((l) => (l && Number.isInteger(l.size) && l.size > 1 && l.size < 9 ? { size: l.size, number: l.number === true, box: str(l.box, 4000, 8) } : bad())), box = { v: 2, to: neat(str(g.to, 60), MOST.to), by: neat(str(g.by, 60), MOST.by), mood: g.mood, portrait: g.portrait, salt: str(g.salt, 60, 1), first: str(g.first, 1000, 4), locks };
  firstStep(box); return box;
}
export const firstStep = (g) => readStep(unveil(g.first, g.salt));
// The right code gives the next puzzle, or at the end the message. Any other code gives nothing.
// "codes" are the codes of all locks so far, with the one for lock i at the end.
export function openBox(g, i, codes) { const o = codes.length !== i + 1 ? null : unseal(g.locks[i].box, chain(codes), `${g.salt}|${i}`); return !o ? null : i === g.locks.length - 1 ? { note: neat(str(o.note, 900), MOST.note) || NOTHING } : { next: readStep(o.next) }; }
// The small signs that help with folding and sticking are only there on paper.
const bareOf = (l) => l.filter((m) => !m.sign);
export const drawn = (s) => { const z = onePuzzle(s.kind, s.gives, s.seed); z.marks = bareOf(z.marks); z.tiles?.forEach((t) => { t.marks = bareOf(t.marks); }); return z; };
export const task = (s) => { if (s.kind === "ask") return s.ask; if (s.kind !== "count") return SORTS[s.kind].say; const l = drawn(s).asked.map(many); return `Tap all the ${l.slice(0, -1).join(", ")} and ${l.at(-1)}.`; };
export const freshSeed = (n = 6) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (v) => (v % 36).toString(36)).join("");
