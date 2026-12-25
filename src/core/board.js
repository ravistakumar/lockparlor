// The proof as a map: which paper leads to which lock, laid out in the order in which things can happen.
import { KINDS } from "./kinds.js";

// Every paper and lock gets a column (when it can be reached) and a place in that column.
export function board(recipe, proof) {
  const nodes = [], links = [], columns = [], add = (n) => { nodes.push(n); (columns[n.col] ??= []).push(n); return n; }, byKey = new Map();
  proof.rounds.forEach((round, k) => {
    for (const p of round.found) { const c = recipe.clues[p.clue], n = add({ key: `${p.tool ? "t" : "c"}${p.clue}`, type: p.tool ? "tool" : "clue", clue: p.clue, lock: c.lock, col: k * 2, label: p.tool ? KINDS[c.kind].tool[0].toUpperCase() + KINDS[c.kind].tool.slice(1) : c.name }); byKey.set(n.key, n); }
    for (const i of round.open) byKey.set(`l${i}`, add({ key: `l${i}`, type: "lock", lock: i, col: k * 2 + 1, label: recipe.locks[i].name }));
  });
  const used = columns.filter(Boolean); used.forEach((l, x) => l.forEach((n, y) => { n.col = x; n.row = y; n.of = l.length; }));
  // Put each thing near the middle of what it is tied to, so that the strings cross less.
  for (const n of nodes) { if (n.type !== "lock") { links.push([n.key, n.type === "tool" ? `c${n.clue}` : `l${n.lock}`, "for"]); const at = n.type === "tool" ? recipe.clues[n.clue].tool : recipe.clues[n.clue].at; if (at.inside !== null) links.push([`l${at.inside}`, n.key, "in"]); } }
  for (let go = 0; go < 6; go++) for (const l of used) { const want = new Map(l.map((n) => { const near = links.filter((e) => e[0] === n.key || e[1] === n.key).map((e) => byKey.get(e[0] === n.key ? e[1] : e[0])).map((m) => (m.row + 0.5) / m.of); return [n, near.length ? near.reduce((a, b) => a + b, 0) / near.length : (n.row + 0.5) / n.of]; })); l.sort((a, b) => want.get(a) - want.get(b)); l.forEach((n, y) => { n.row = y; }); }
  // The order in which the film of the proof lights things up.
  const steps = []; for (const round of proof.rounds) for (const i of round.open) { recipe.clues.forEach((c, k) => { if (c.lock === i) steps.push({ keys: [`c${k}`, ...(c.tool ? [`t${k}`] : [])], clue: k }); }); steps.push({ keys: [`l${i}`], lock: i }); }
  return { nodes, links, columns: used.length, tallest: Math.max(...used.map((l) => l.length)), steps };
}
// Where things sit in a box of w by h: columns side by side, or from top to bottom on a narrow screen.
export function place(b, w, h, most = 150) {
  const down = h > w * 1.15, at = new Map(), long = down ? h : w, wide = down ? w : h, lockCol = Array.from({ length: b.columns }, (_, c) => b.nodes.find((n) => n.col === c).type === "lock"), share = lockCol.map((l) => (down && l ? 1.2 : 1)), sum = share.reduce((p, q) => p + q, 0), mid = (c) => ((share.slice(0, c).reduce((p, q) => p + q, 0) + share[c] / 2) / sum) * long;
  for (const n of b.nodes) { const u = mid(n.col), v = ((n.row + 0.5) / n.of) * wide; at.set(n.key, down ? [v, u] : [u, v + ((n.col % 4) - 1.5) * Math.min(8, wide * 0.012)]); }
  const size = Math.min((long / sum) * (down ? 1.03 : 0.9), (wide / b.tallest) * (down ? 0.86 : 0.72), most); return { at, size, down };
}
