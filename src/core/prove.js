// Plays the whole game the way careful players would: take everything that can be found, open whatever can be
// opened, and look again. Nothing is taken on trust, and whatever goes wrong is explained.
import { KINDS } from "./kinds.js";
import { makePuzzles } from "./puzzles.js";
const quote = (l) => l.map((x) => `"${x}"`).join(l.length === 2 ? " and " : ", ");

// Which locks have to be open before each thing can be in your hands.
export const papers = (recipe) => recipe.clues.flatMap((c, i) => [{ clue: i, tool: false, at: c.at }, ...(c.tool ? [{ clue: i, tool: true, at: c.tool }] : [])]);
export function play({ locks, clues }) {
  const opened = [], found = new Set(), rounds = [], all = papers({ clues }), key = (p) => `${p.clue}${p.tool ? "t" : ""}`;
  for (;;) {
    const got = all.filter((p) => !found.has(key(p)) && (p.at.inside === null || opened.includes(p.at.inside))); got.forEach((p) => found.add(key(p)));
    const solved = (i) => found.has(`${i}`) && (!clues[i].tool || found.has(`${i}t`));
    const now = locks.map((_, i) => i).filter((i) => { const mine = clues.map((c, k) => k).filter((k) => clues[k].lock === i); return !opened.includes(i) && mine.length > 0 && mine.every(solved) && mine.map((k) => clues[k].gives).join("") === locks[i].code; });
    if (!got.length && !now.length) break; rounds.push({ found: got, open: now }); opened.push(...now);
  }
  return { opened, rounds, found };
}

export function prove(recipe) {
  const { locks, clues } = recipe, problems = [], say = (p) => problems.push(p), last = locks.length - 1, L = (i) => locks[i].name;
  locks.forEach((l, i) => {
    const mine = clues.filter((c) => c.lock === i);
    if (!mine.length) say(`Lock "${l.name}" can never be opened, because no clue is for it. Add a clue with "lock" set to its id.`);
    else if (mine.length > 1 && mine.some((c) => !c.gives)) say(`Lock "${l.name}" has ${mine.length} clues, so each needs "gives": its own part of the code "${l.code}", in order.`);
    else if (mine.map((c) => c.gives).join("") !== l.code) say(`Lock "${l.name}" has the code "${l.code}", but its ${mine.length === 1 ? "clue gives" : "clues together give"} "${mine.map((c) => c.gives).join("")}".`);
    const twin = locks.findIndex((o, k) => k < i && o.code === l.code); if (twin >= 0) say(`Locks "${L(twin)}" and "${l.name}" have the same code. Give each lock its own.`);
    if (i !== last && !clues.some((c) => c.at.inside === i || c.tool?.inside === i)) say(`Nothing is waiting behind lock "${l.name}", so nobody needs to open it. Put a clue or a tool "in" it, or take the lock out.`);
  });
  clues.forEach((c) => { if ([c.at.inside, c.tool?.inside].includes(last)) say(`"${c.name}" is locked behind the final lock "${L(last)}", when the game is already over. Put it somewhere earlier.`); });
  for (const k of ["wheel", "symbols", "window"]) if (clues.filter((c) => c.kind === k).length > 1) say(`There is more than one ${k} puzzle, and people would mix up their ${KINDS[k].tool}s. Use each of wheel, symbols and window once at most.`);
  // Two things in one place are fine when they are found at the same moment. Otherwise the second is found too early.
  const hidden = papers(recipe).filter((p) => p.at.place), spots = new Map(); for (const p of hidden) { const k = p.at.place.toLowerCase().replace(/\b(the|a|an|your|our)\b/g, "").replace(/\W+/g, " ").trim(), o = spots.get(k); if (o && o.at.inside !== p.at.inside) say(`"${clues[o.clue].name}" and "${clues[p.clue].name}" are both hidden "${p.at.place}", so one would be found too early. Use two different places.`); spots.set(k, p); }
  const { opened, rounds, found } = play(recipe);
  if (!problems.length && opened.length < locks.length) {
    const stuck = locks.map((_, i) => i).filter((i) => !opened.includes(i)), waits = (i) => [...new Set(papers(recipe).filter((p) => clues[p.clue].lock === i && !found.has(`${p.clue}${p.tool ? "t" : ""}`)).map((p) => p.at.inside))];
    const path = [stuck[0]]; while (!path.slice(0, -1).includes(path.at(-1))) path.push(waits(path.at(-1))[0]); const loop = path.slice(path.indexOf(path.at(-1)));
    say(`The game gets stuck in a circle: ${loop.slice(1).map((b, i) => `opening "${L(loop[i])}" needs something that is locked behind "${L(b)}"`).join(", and ")}. Hide one of these things in the home instead, with "place".`);
    if (!opened.length && !rounds.some((r) => r.found.length)) say("Nothing can be found at the start. At least one clue needs a \"place\" and no \"in\".");
  }
  // No text may give away the code of a lock that could still be closed when people read it.
  const order = opened, before = (i) => { const need = new Set(), dig = (k) => { for (const c of clues.filter((x) => x.lock === k)) for (const at of [c.at, c.tool]) if (at && at.inside !== null && !need.has(at.inside)) { need.add(at.inside); dig(at.inside); } }; dig(i); need.add(i); return need; };
  if (!problems.length) {
    const read = (what, text, open) => locks.forEach((l, i) => { if (!open.has(i) && new RegExp(`(^|[^\\p{L}\\p{N}])${l.code}([^\\p{L}\\p{N}]|$)`, "iu").test(text.normalize("NFD").replace(/[\u0300-\u036f]/g, ""))) say(`${what} gives away the code "${l.code}" of lock "${l.name}". Write it another way.`); });
    read("The name or the line", `${recipe.name} | ${recipe.line}`, new Set()); read("The story", recipe.story, new Set()); locks.forEach((l, i) => { read(`The name of lock "${l.name}"`, l.name, new Set()); if (i !== last) read(`What "${l.name}" says when it opens`, l.opens, before(i)); });
    clues.forEach((c) => read(`Clue "${c.name}"`, `${c.name} | ${c.story} | ${c.hint} | ${c.says} | ${c.at.place} | ${c.tool?.place ?? ""}`, c.at.inside === null ? new Set() : before(c.at.inside)));
  }
  if (problems.length) return { works: false, problems: [...new Set(problems)].slice(0, 10) };
  try { makePuzzles(recipe); } catch (e) { return { works: false, problems: ["One of the messages is too long to print. Make \"says\" shorter."] }; }
  const g = guess(recipe); if (recipe.minutes && recipe.minutes < g.low * 0.7) return { works: false, problems: [`${recipe.minutes} minutes is too short: most people will need about ${g.low} to ${g.high}. Set "minutes" to ${g.minutes}, or leave it out.`] };
  return { works: true, problems: [], order, rounds, ...g, minutes: recipe.minutes ?? g.minutes, papers: papers(recipe).length };
}

// How long it takes and how hard it is. A careful guess from what each puzzle usually takes, not a measurement.
export function guess({ age, locks, clues }) {
  const lv = ["kids", "family", "grown-ups"].indexOf(age), at = papers({ clues }), t = 3 + clues.reduce((a, c) => a + KINDS[c.kind].time[lv] + 0.8, 0) + locks.length * 0.8 + at.filter((p) => p.at.place).length * 1.6, low = Math.max(5, Math.round((t * 0.8) / 5) * 5), high = Math.max(low + 5, Math.round((t * 1.35) / 5) * 5);
  const far = clues.filter((c) => c.tool && (c.tool.place !== c.at.place || c.tool.inside !== c.at.inside)).length, hard = clues.reduce((a, c) => a + KINDS[c.kind].hard, 0) / clues.length + far * 0.35 + locks.length * 0.15 + (lv === 2 ? 0.6 : 0);
  const keys = Math.max(1, Math.min(5, Math.round(hard))); return { low, high, minutes: Math.ceil((t * 1.35) / 5) * 5, keys, word: ["", "gentle", "easy", "tricky", "hard", "fiendish"][keys] };
}
