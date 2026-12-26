// Keeps the answers away from the players. What waits behind a lock is scrambled with the code of that lock,
// so the players' page doesn't hold any code, and can only show the next part to someone who has it.
import { KINDS } from "./kinds.js";
import { prove } from "./prove.js";
import { spelled } from "./puzzles.js";
import { SIGNS } from "./things.js";
import { seeded } from "./random.js";

const K = [], START = []; { const root = (n, p) => { const r = n ** (1 / p); return Math.floor((r - Math.floor(r)) * 4294967296); }; for (let n = 2; K.length < 64; n++) { let prime = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) prime = false; if (prime) { if (START.length < 8) START.push(root(n, 2)); K.push(root(n, 3)); } } }
export function sha256(bytes) { // the standard hash, written out because browsers only lend theirs to https pages
  const n = bytes.length, size = ((n + 8) >> 6) + 1, w = new Uint32Array(64), h = Uint32Array.from(START), all = new Uint8Array(size * 64); all.set(bytes); all[n] = 128; new DataView(all.buffer).setUint32(size * 64 - 4, n * 8); const view = new DataView(all.buffer), rot = (x, k) => (x >>> k) | (x << (32 - k));
  for (let b = 0; b < size; b++) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(b * 64 + i * 4); for (let i = 16; i < 64; i++) { const p = w[i - 15], q = w[i - 2]; w[i] = w[i - 16] + (rot(p, 7) ^ rot(p, 18) ^ (p >>> 3)) + w[i - 7] + (rot(q, 17) ^ rot(q, 19) ^ (q >>> 10)); }
    let [a, c, d, e, f, g, i, j] = h; for (let t = 0; t < 64; t++) { const x = (j + (rot(f, 6) ^ rot(f, 11) ^ rot(f, 25)) + ((f & g) ^ (~f & i)) + K[t] + w[t]) | 0, y = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & c) ^ (a & d) ^ (c & d))) | 0; j = i; i = g; g = f; f = (e + x) | 0; e = d; d = c; c = a; a = (x + y) | 0; }
    [a, c, d, e, f, g, i, j].forEach((v, t) => { h[t] += v; });
  }
  const out = new Uint8Array(32); h.forEach((v, i) => new DataView(out.buffer).setUint32(i * 4, v)); return out;
}
const enc = new TextEncoder(), dec = new TextDecoder(), join = (...l) => { const o = new Uint8Array(l.reduce((a, x) => a + x.length, 0)); let at = 0; for (const x of l) { o.set(x, at); at += x.length; } return o; };
export const to64 = (b) => { let s = ""; for (const v of b) s += String.fromCharCode(v); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
export const from64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const ROUNDS = 12000; // slow on purpose, so that trying every code takes a while
function stretch(code, salt) { let k = sha256(enc.encode(`${salt}|${code}`)); for (let i = 0; i < ROUNDS; i++) k = sha256(k); return k; }
const mix = (key, bytes) => { const out = new Uint8Array(bytes.length); for (let i = 0, pad; i < bytes.length; i++) { if (i % 32 === 0) pad = sha256(join(key, enc.encode(`#${i / 32}`))); out[i] = bytes[i] ^ pad[i % 32]; } return out; };
export function seal(value, code, salt) { const key = stretch(code, salt), body = enc.encode(JSON.stringify(value)); return to64(join(sha256(join(key, body)).slice(0, 8), mix(key, body))); }
export function unseal(text, code, salt) { const b = from64(text), key = stretch(code, salt), body = mix(key, b.slice(8)), tag = sha256(join(key, body)); if (!b.slice(0, 8).every((v, i) => v === tag[i])) return null; return JSON.parse(dec.decode(body)); }

// Only hides something from a quick look. What it is mixed with is in the link too.
export const veil = (value, salt) => to64(mix(sha256(enc.encode(salt)), enc.encode(JSON.stringify(value))));
export const unveil = (text, salt) => JSON.parse(dec.decode(mix(sha256(enc.encode(salt)), from64(text))));

const place = (recipe, at) => (at.inside === null ? `hidden: ${at.place}` : at.place ? `hidden: ${at.place}. The ${SIGNS[at.inside].name} envelope says so` : `in the ${SIGNS[at.inside].name} envelope`);
// Three hints for each clue: what you need, how it works, and how it begins.
export function hints(recipe) {
  return recipe.clues.map((c) => {
    const k = KINDS[c.kind], same = c.tool && c.tool.place === c.at.place && c.tool.inside === c.at.inside, first = spelled(c.gives)[0], number = /^\d/.test(c.gives);
    return [`${c.hint ? `${c.hint} ` : ""}You need the paper "${c.name}" (${place(recipe, c.at)})${c.tool ? (same ? ` and the ${k.tool} that came with it` : ` and the ${k.tool} (${place(recipe, c.tool)})`) : ""}.`, k.method, `${number ? `The first number is ${c.gives[0]}` : `The first letter is ${first}`}.`];
  });
}
// What the players' page needs, and nothing that gives an answer away.
export function forPlayers(recipe) {
  const p = prove(recipe), all = hints(recipe), pack = (inside) => recipe.clues.map((c, i) => ({ c, i })).filter(({ c }) => c.at.inside === inside).map(({ c, i }) => ({ lock: c.lock, name: c.name, h: all[i] })), salt = `${recipe.name}|${recipe.locks.length}`, base = sha256(enc.encode(salt)), last = recipe.locks.length - 1;
  return { v: 1, name: recipe.name, line: recipe.line, age: recipe.age, mood: recipe.mood, portrait: recipe.portrait, minutes: p.minutes, story: recipe.story, hidden: hiddenAtStart(recipe),
    locks: recipe.locks.map((l, i) => ({ name: l.name, size: l.code.length, number: /^\d/.test(l.code), box: seal({ opens: l.opens, hints: pack(i), notes: notesOf(recipe, i), ...(i === last && { ending: recipe.ending }) }, l.code, `${salt}|${i}`) })), hints: to64(mix(base, enc.encode(JSON.stringify(pack(null))))) };
}
export const hiddenAtStart = (recipe) => { const at = new Set(recipe.clues.flatMap((c) => [c.at, c.tool]).filter((a) => a && a.inside === null).map((a) => a.place.toLowerCase())); return at.size; };
// Places in the home that the envelope of a lock tells you about.
export const notesOf = (recipe, i) => [...new Set(recipe.clues.flatMap((c) => [c.at, c.tool]).filter((a) => a && a.inside === i && a.place).map((a) => a.place))];
export const openLock = (game, i, code) => unseal(game.locks[i].box, code, `${game.name}|${game.locks.length}|${i}`);
export const startHints = (game) => JSON.parse(dec.decode(mix(sha256(enc.encode(`${game.name}|${game.locks.length}`)), from64(game.hints))));
const str = (v, max) => { if (typeof v !== "string" || v.length > max) throw new Error("bad"); return v; };
export function readGame(input) { // a link can be changed by anyone, so check every part
  const g = typeof input === "string" ? JSON.parse(input) : input; if (!g || g.v !== 1 || !Array.isArray(g.locks) || g.locks.length < 2 || g.locks.length > 6) throw new Error("bad");
  const n = (v, a, b) => { if (!Number.isInteger(v) || v < a || v > b) throw new Error("bad"); return v; };
  return { v: 1, name: str(g.name, 60), line: str(g.line, 200), age: str(g.age, 20), mood: str(g.mood, 20), portrait: str(g.portrait, 20), minutes: n(g.minutes, 1, 300), story: str(g.story, 900), hidden: n(g.hidden, 0, 40), hints: str(g.hints, 30000), locks: g.locks.map((l) => ({ name: str(l.name, 60), size: n(l.size, 3, 8), number: l.number === true, box: str(l.box, 30000) })) };
}

const RUDE = /FUK|FUC|KUN|KUT|DIK|DIC|TIT|SEX|NAZ|NIG|RAP|PED|POR|PIS|COK|COC|PUT|KAK|CAC|LUL|VAG|FAG|SLUT|GAS|DOM|FAT|BOB|PIP/; // these are for children too
// The paper lock: each number or letter of the code gives one letter of a password, and the password is printed on
// the envelope. Several codes give the same password on purpose, so nobody can work backwards from the envelope.
export function paperLocks(recipe) {
  const seen = new Set();
  return recipe.locks.map((l, i) => {
    const number = /^\d/.test(l.code), signs = number ? [..."0123456789"] : [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
    for (let go = 0; ; go++) {
      const r = seeded(`${recipe.name}|paper|${i}|${l.code}|${go}`), columns = [...l.code].map((_, k) => { const out = r.shuffle([...(k % 2 ? "AEIOU" : "BDFGKLMNPRSTVZ")]).slice(0, 5), mixd = r.shuffle(signs), groups = out.map((to) => ({ to, from: [] })); mixd.forEach((s, j) => groups[j % 5].from.push(s)); groups.forEach((g) => g.from.sort()); return groups.sort((a, b) => (a.from[0] < b.from[0] ? -1 : 1)); });
      const word = [...l.code].map((s, k) => columns[k].find((g) => g.from.includes(s)).to).join(""); if (seen.has(word) || RUDE.test(word)) continue; seen.add(word); return { word, columns };
    }
  });
}
