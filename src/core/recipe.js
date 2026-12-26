// Reads what a chatbot wrote and turns it into a clean game, or a list of things to fix.
import { NAMES, many } from "./things.js";
import { plain } from "./font.js";
import { KINDS, KIND_NAMES } from "./kinds.js";
export class RecipeError extends Error { constructor(problems) { super(problems.join("\n")); this.problems = problems; } }
export const AGES = ["kids", "family", "grown-ups"];
export const MOODS = { wine: "#5b1230", forest: "#12453b", midnight: "#1c2458", seaside: "#0f5468", candy: "#a3265f", office: "#3e4657" };

// Every whole { ... } in the text, newest first: a copied chat starts with the request, and the example in it is not the answer.
// Small ones are left out, because an AI may quote a piece of its recipe afterwards. An object that never ends means the answer was cut off.
function objects(text) {
  const all = []; let start = -1, depth = 0, quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === "\\") i++; else if (c === '"') quoted = false; continue; }
    if (depth && c === '"') quoted = true;
    else if (c === "{") { if (depth || /^\{\s*["\u201c\u201d]/.test(text.slice(i, i + 80))) { if (!depth++) start = i; } }
    else if (c === "}" && depth && !--depth) all.push(text.slice(start, i + 1));
  }
  const keys = (t) => { try { return Object.keys(JSON.parse(t)); } catch { return []; } }, most = all.reduce((a, t) => (t.length > a.length ? t : a), ""), like = keys(most);
  return { whole: all.filter((t) => t.length > most.length * 0.3 || keys(t).filter((k) => like.includes(k)).length > 2).reverse(), cut: depth > 0 && all.length > 0 && text.length - start > 40 };
}
function readJson(input) {
  if (input && typeof input === "object") return input;
  const text = String(input ?? "");
  if (text.length > 200000) throw new RecipeError(["That is far too long to be an escape room."]);
  const { whole, cut } = objects(text), tries = [text, ...(cut ? [] : [...whole, ...[...text.matchAll(/```[a-z]*\s*([\s\S]*?)```/gi)].map((m) => m[1]).reverse(), text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)])];
  for (const t of tries) for (const fix of [(x) => x, (x) => x.replace(/,(\s*[}\]])/g, "$1"), (x) => x.replace(/[\u201c\u201d]/g, '"').replace(/,(\s*[}\]])/g, "$1")]) {
    try { const v = JSON.parse(fix(t.trim())); if (v && typeof v === "object") return v; } catch { /* try the next one */ }
  }
  throw new RecipeError([text.includes("{") ? "The answer is cut off or has a typing mistake in it. Ask your AI to send the whole recipe again as one JSON code block." : "There is no escape room in this text. Copy your AI's whole answer, with the part between { and }."]);
}
const words = (v, max) => { const t = typeof v === "string" || typeof v === "number" ? String(v).replace(/[\u0000-\u001f\u007f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim() : ""; return t.length <= max ? t : `${t.slice(0, max).replace(/\s\S*$/, "")}...`; };
const NUMBERS = ["ZERO", "ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN", "EIGHT", "NINE"];
const isNumber = (code) => /^[0-9]+$/.test(code);

// Nobody should have to touch these to win a game.
const DANGER = [[/\b(oven|stove|hob|cooker|toaster|kettle|microwave|grill|barbecue|bbq|fire ?place|chimney|boiler|radiator|heater)\b/i, "hot"], [/\b(sockets?|outlets?|plugs?|fuse ?box|breaker|extension lead|power strip|wires?|lamp|light ?bulb|electric\w*)\b/i, "electric"], [/\b(medicines?|medicine (cabinet|cupboard)|pills?|first[- ]aid|bleach|cleaning|cleaner|detergent|chemicals?|under the sink|poison|laundry pods?)\b/i, "poison"], [/\b(kni(fe|ves)|scissors|razors?|tool ?box|drill|saw|blades?)\b/i, "sharp"], [/\b(roof|balcony|ladder|attic|loft|on top of (the|a) (\w+ )?(wardrobe|cupboard|cabinet|bookcase|bookshelf|shelf|shelves|door)|window ?(sill|ledge)|out(side)? (of )?the window|top shelf|ceiling|banister|chandelier|stair ?case|pool(?! table)|pond|bathtub|garage|the car|street|trash|garbage|rubbish|toilet bowl|washing machine|dryer|freezer)\b/i, "risky"]];
const WHY = { hot: "it can burn someone", electric: "nobody should poke around near electricity", poison: "nobody should search near medicine or cleaning things", sharp: "there are sharp things there", risky: "someone could fall, get stuck or get dirty there" };
export function danger(place) { const hit = DANGER.find(([r]) => r.test(place)); return hit ? { word: place.match(hit[0])[0].toLowerCase(), why: WHY[hit[1]] } : null; }
const DARE = /\b(climb (up|on|onto|over|out)|stand on (a|the) (chair|table|stool)|light (a|the) (candle|match|fire)|unplug|switch off the (power|fuse)|(tie|lock) (him|her|them|someone|somebody|a player|the children|the kids) (up|in)|hold (your|their) breath|blindfold)\b/i;

export function parseRecipe(input) {
  const raw = readJson(input), problems = [], obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : null), say = (p) => problems.push(p);
  const one = (v, what, all, usual) => { if (v === undefined || v === null || v === "") return usual; const t = words(v, 30).toLowerCase(); if (all.includes(t)) return t; say(`${what} should be one of: ${all.join(", ")}.`); return usual; };
  const list = (key, least, most, what) => { const l = raw[key]; if (!Array.isArray(l) || !l.length) { say(`The recipe needs "${key}", a list of ${what}.`); return []; } if (l.length < least) say(`"${key}" needs at least ${least}.`); if (l.length > most) say(`"${key}" can hold at most ${most}.`); return l.slice(0, most); };
  const recipe = { name: words(raw.name, 40) || "The locked parlor", line: words(raw.line, 110), age: one(raw.age, '"age"', AGES, "family"), mood: one(raw.mood, '"mood"', Object.keys(MOODS), "wine"), portrait: one(raw.portrait, '"portrait"', NAMES, "cat"), minutes: null, story: words(raw.story, 700), ending: words(raw.ending, 500), locks: [], clues: [] };
  if (!recipe.story) say('The recipe needs a "story": what the players are told at the start.');
  if (!recipe.ending) say('The recipe needs an "ending": what happens when the last lock opens.');
  if (raw.minutes !== undefined && raw.minutes !== null) { const n = Number(raw.minutes); if (Number.isFinite(n) && n >= 5 && n <= 180) recipe.minutes = Math.round(n); else say('"minutes" should be a number from 5 to 180.'); }
  const ids = new Map(), find = (v) => ids.get(words(v, 60).toLowerCase());
  list("locks", 2, 6, "locks in the order you imagine them, the final one last").forEach((l, i) => {
    const o = obj(l); if (!o) { say(`Lock ${i + 1} should look like { "id": "chest", "name": "The old chest", "code": "4271", "opens": "..." }.`); return; }
    const name = words(o.name, 34) || `Lock ${i + 1}`, code = plain(o.code).replace(/ /g, ""), w = `Lock "${name}"`;
    if (!code) say(`${w} needs a "code": 3 to 8 numbers or letters.`);
    else if (!/^([0-9]+|[A-Z]+)$/.test(code)) say(`${w}: the code "${code}" mixes letters and numbers. Use only one of the two.`);
    else if (code.length < 3 || code.length > 8) say(`${w}: the code "${code}" should be 3 to 8 long.`);
    for (const k of [o.id, o.name]) { const key = words(k, 60).toLowerCase(); if (!key) continue; if (ids.has(key) && ids.get(key) !== i) say(`Two locks are both called "${words(k, 60)}".`); else ids.set(key, i); }
    recipe.locks.push({ name, code, opens: words(o.opens, 320) });
  });
  const where = (o, a, b, w, what) => { // a place in the home, inside the envelope of a lock, or a place that an envelope tells you about
    const place = words(o[a], 60), inside = o[b] === undefined || o[b] === null || o[b] === "" ? null : find(o[b]);
    if (inside === undefined) say(`${w}: "${b}" is "${words(o[b], 40)}", but there is no lock with that id.`);
    if (place) { const bad = danger(place); if (bad) say(`${w} is hidden "${place}". Choose a safer place, because ${bad.why}.`); }
    return !place && inside === null ? null : { place, inside: inside ?? null, what };
  };
  list("clues", 2, 14, "clues").forEach((c, i) => {
    const o = obj(c); if (!o) { say(`Clue ${i + 1} should look like { "name": "Torn note", "puzzle": "mirror", "lock": "chest", "place": "under the sofa cushion" }.`); return; }
    const name = words(o.name, 34) || `Clue ${i + 1}`, w = `Clue "${name}"`, kind = one(o.puzzle ?? o.kind, `${w}: "puzzle"`, KIND_NAMES, undefined), lock = find(o.lock);
    if (o.puzzle === undefined && o.kind === undefined) say(`${w} needs a "puzzle": ${KIND_NAMES.join(", ")}.`);
    if (lock === undefined) say(o.lock === undefined ? `${w} needs a "lock": the id of the lock it helps to open.` : `${w} is for the lock "${words(o.lock, 40)}", but there is no lock with that id.`);
    const at = where(o, "place", "in", w, "clue"); if (!at) say(`${w} needs a "place" to hide it in the home, or "in" with the id of the lock whose envelope holds it.`);
    const clue = { name, kind: kind ?? "maze", lock: lock ?? 0, gives: plain(o.gives).replace(/ /g, ""), at: at ?? { place: "", inside: null }, story: words(o.story, 170), says: plain(o.says), hint: words(o.hint, 160), things: [] };
    if (KINDS[clue.kind].tool) clue.tool = where(o, "tool_place", "tool_in", `${w}: the ${KINDS[clue.kind].tool}`, "tool") ?? { ...clue.at };
    else if (o.tool_place || o.tool_in) say(`${w}: a ${clue.kind} puzzle has no second part, so leave out "tool_place" and "tool_in".`);
    if (Array.isArray(o.things)) for (const t of o.things.slice(0, 8)) { const n = words(t, 20).toLowerCase(), k = NAMES.includes(n) ? n : NAMES.find((x) => many(x) === n || `${x}s` === n); if (!k) say(`${w}: there is no drawing of "${n}". Choose from: ${NAMES.join(", ")}.`); else if (!clue.things.includes(k)) clue.things.push(k); }
    recipe.clues.push(clue);
  });
  // A lock with one clue gets the whole code from it. With more clues, each one gives its own part, in order.
  if (!problems.length) recipe.locks.forEach((l, i) => { const mine = recipe.clues.filter((c) => c.lock === i); if (mine.length === 1 && !mine[0].gives) mine[0].gives = l.code; });
  for (const c of recipe.clues) {
    const w = `Clue "${c.name}"`, k = KINDS[c.kind], number = isNumber(c.gives);
    if (!c.gives) continue;
    if (k.digits && !number) say(`${w}: a ${c.kind} puzzle can only give numbers, not "${c.gives}". Use a code of numbers or another puzzle.`);
    if (c.kind === "count" && c.gives.includes("0")) say(`${w}: people can't count to 0 in a picture. Use a code without a 0.`);
    const most = number ? k.most[0] : k.most[1]; if (c.gives.length > most && most) say(`${w}: a ${c.kind} puzzle can give at most ${most} ${number ? "numbers" : "letters"}, but "${c.gives}" has ${c.gives.length}. Share the code between two clues with "gives".`);
    if (c.kind === "mirror" && !number && /^[AHIMOTUVWXY]+$/.test(c.gives) && c.gives !== [...c.gives].reverse().join("")) say(`${w}: "${c.gives}" has two readings. All its letters look the same in a mirror, so people could read it backwards as "${[...c.gives].reverse().join("")}". Use another puzzle or another word.`);
    if (k.says) { if (c.says.length > k.says) say(`${w}: "says" can be at most ${k.says} letters, or it won't fit.`); if (/[0-9]/.test(c.says) || c.says.split(" ").some((x) => NUMBERS.includes(x))) say(`${w}: "says" has a number in it, and people could take that for the code. Leave numbers out.`); if (!number && c.says.split(" ").includes(c.gives)) c.says = ""; }
    else c.says = "";
    if (recipe.age === "kids" && c.kind === "wheel") say(`${w}: the wheel is too hard for most children of 6 to 9. Use symbols instead.`);
  }
  for (const [what, t] of [["The story", recipe.story], ...recipe.locks.map((l) => [`Lock "${l.name}"`, l.opens]), ...recipe.clues.flatMap((c) => [[`Clue "${c.name}"`, c.story], [`Clue "${c.name}"`, c.hint]])]) { const m = t.match(DARE); if (m) say(`${what} says "${m[0]}". Keep it safe: leave that out.`); }
  if (problems.length) throw new RecipeError([...new Set(problems)].slice(0, 12));
  return recipe;
}
// The same game as an AI would write it, for "Change this one" and for the host's link.
export function writeRecipe(r) {
  const id = (i) => `lock${i + 1}`, spot = (at, a, b) => ({ ...(at.place && { [a]: at.place }), ...(at.inside !== null && { [b]: id(at.inside) }) });
  return { name: r.name, line: r.line, age: r.age, mood: r.mood, portrait: r.portrait, ...(r.minutes && { minutes: r.minutes }), story: r.story, ending: r.ending, locks: r.locks.map((l, i) => ({ id: id(i), name: l.name, code: l.code, opens: l.opens })), clues: r.clues.map((c) => ({ name: c.name, puzzle: c.kind, lock: id(c.lock), gives: c.gives, ...spot(c.at, "place", "in"), ...(c.tool && JSON.stringify([c.tool.place, c.tool.inside]) !== JSON.stringify([c.at.place, c.at.inside]) && spot(c.tool, "tool_place", "tool_in")), ...(c.story && { story: c.story }), ...(c.says && { says: c.says }), ...(c.hint && { hint: c.hint }), ...(c.things.length && { things: c.things }) })) };
}
