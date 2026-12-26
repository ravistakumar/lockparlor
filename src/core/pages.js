// Everything that comes out of the printer, as HTML with drawings in it. One <section> is one sheet.
import { KINDS } from "./kinds.js";
import { SIGNS, THINGS } from "./things.js";
import { makePuzzles, WIDE, TALL } from "./puzzles.js";
import { prove } from "./prove.js";
import { hints, paperLocks, hiddenAtStart, notesOf } from "./seal.js";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"), N = (v) => String(Math.round(v * 100) / 100);
export const thingSvg = (name) => THINGS[name].art.map((a) => `<path d="${a.d}" fill="${a.fill ?? "none"}"${a.line ? ` stroke="${a.line}" stroke-width="${a.w}"` : ""}/>`).join("");
function mark(m) {
  if (m.thing) return `<g transform="translate(${N(m.x)} ${N(m.y)}) rotate(${N(m.turn)}) scale(${N(m.r / 50)})">${thingSvg(m.thing)}</g>`;
  if (m.text) return `<text x="${N(m.x)}" y="${N(m.y)}" font-size="${m.size}"${m.end ? ' text-anchor="end"' : ""}>${esc(m.text)}</text>`;
  return `<path d="M${m.p.map(([x, y]) => `${N(x)} ${N(y)}`).join(" L")}${m.close ? " Z" : ""}" fill="${m.f ?? "none"}"${m.c ? ` stroke="${m.c}" stroke-width="${N(m.w)}"` : ""}${m.dash ? ` stroke-dasharray="${m.dash.join(" ")}"` : ""}/>`;
}
export function shapes(marks) {
  let out = "", inside = null; for (const m of marks) { const k = m.in ? m.in.map(N).join(" ") : null; if (k !== inside) { if (inside) out += "</svg>"; if (k) { const [x, y, w, h] = m.in.map(N); out += `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${k}">`; } inside = k; } out += mark(m); }
  return out + (inside ? "</svg>" : "");
}
export const drawing = (marks, tall = TALL) => `<svg class="art" viewBox="-1 -1 ${WIDE + 2} ${tall + 2}" stroke-linecap="round" stroke-linejoin="round">${shapes(marks)}</svg>`;
export const sign = (i, cls = "sign") => `<svg class="${cls}" viewBox="-52 -52 104 104"><path d="${SIGNS[i].d}" fill="${SIGNS[i].color}" stroke="#2a1420" stroke-width="5" stroke-linejoin="round"/></svg>`;

// Every paper to hide or to put in an envelope, with a number for the host.
export function papersOf(recipe) { const out = []; recipe.clues.forEach((c, i) => { out.push({ clue: i, tool: false, at: c.at, name: c.name }); if (c.tool) out.push({ clue: i, tool: true, at: c.tool, name: KINDS[c.kind].tool.replace(/^./, (x) => x.toUpperCase()) }); }); return out.map((p, k) => ({ ...p, no: k + 1 })); }

export function pages(recipe) {
  const puzzles = makePuzzles(recipe), proof = prove(recipe), all = papersOf(recipe), locks = recipe.locks, paper = paperLocks(recipe), L = (i) => `${sign(i)}<b>${esc(locks[i].name)}</b>`, sheets = [], add = (cls, title, body) => sheets.push(`<section class="sheet ${cls}" data-title="${title}">${body}</section>`), foot = (t) => `<footer>${t}<span>lockparlor</span></footer>`;
  const halves = [], quarters = [];
  for (const p of all) {
    const c = recipe.clues[p.clue], z = puzzles[p.clue], k = KINDS[c.kind];
    if (p.tool) { halves.push(`<article class="half tool"><header><div><h2>${esc(p.name)}</h2><p>${esc(z.tool.how)}</p></div></header>${drawing(z.tool.marks, z.tool.tall)}<small>Paper ${p.no}</small></article>`); continue; }
    const mine = recipe.clues.filter((x) => x.lock === c.lock), before = mine.slice(0, mine.indexOf(c)).reduce((a, x) => a + x.gives.length, 0), slots = Array.from({ length: locks[c.lock].code.length }, (_, i) => `<i${i >= before && i < before + c.gives.length ? ' class="on"' : ""}></i>`).join("");
    halves.push(`<article class="half clue"><header>${sign(c.lock)}<div><h2>${esc(c.name)}</h2><p>${esc(c.story)}</p></div><div class="slots">${slots}</div></header>${drawing(z.marks)}<small>Paper ${p.no}</small>${recipe.age === "grown-ups" && !k.tool && c.kind !== "fold" ? "" : `<p class="how">${esc(k.how)}</p>`}</article>`);
  }
  locks.forEach((l, i) => { const end = i === locks.length - 1, look = notesOf(recipe, i); quarters.push(`<article class="quarter">${sign(i, "sign big")}<h2>${esc(l.name)}</h2><p>${esc(l.opens)}</p>${look.length ? `<p class="look">Now look here: <b>${look.map(esc).join("</b> and <b>")}</b>.</p>` : ""}${end ? `<hr><p>${esc(recipe.ending)}</p><h3>The end</h3>` : ""}</article>`); });
  const packets = locks.map((l, i) => `<article class="half packet"><div class="back"><p>${["Nothing to see here.", "Shaking it does not help.", "Peeking makes your ears grow.", "This side is the boring side.", "Still closed. Still smug.", "No, holding it up to the light is cheating."][i]}</p></div><div class="front">${sign(i, "sign big")}<h2>${esc(l.name)}</h2><p>Stay closed until this lock is open.</p><p class="word">Paper lock password<b>${paper[i].word}</b></p></div></article>`);
  const pack = (l, n, cls) => { for (let i = 0; i < l.length; i += n) add(cls, cls, l.slice(i, i + n).join("")); };

  const inside = (i) => all.filter((p) => p.at.inside === i && !p.at.place), hide = all.filter((p) => p.at.place), tag = (p) => `<b class="no">${p.no}</b> ${esc(p.name)}`, cuts = all.map((p) => (p.tool ? puzzles[p.clue].tool.prep && `Paper ${p.no}: ${puzzles[p.clue].tool.prep}` : recipe.clues[p.clue].kind === "pieces" && `Paper ${p.no}: cut its picture into pieces along the dashes, and keep the top strip with them in a clip.`)).filter(Boolean);
  add("plan", "Host's plan", `<p class="only">Only for the host. Players, look away!</p><h1>${esc(recipe.name)}</h1><p>About ${proof.low} to ${proof.high} minutes, ${proof.word}. ${locks.length} locks, ${all.length} papers. This plan has no codes in it. Those are on the very last sheet.</p>
<p class="need"><b>You need</b> scissors, tape, a clip and about half an hour. Print on one side of the paper only, or the backs give things away.</p>
<ol><li><b>Cut</b> along the dashed lines. Never cut a dotted line: that is a fold.<ul class="ticks"><li>Papers and envelopes: cut the sheets in half.</li><li>Notes with a sign: cut the sheet in four.</li>${cuts.map((c) => `<li>${esc(c)}</li>`).join("")}</ul></li>
<li><b>Fill the envelopes.</b> Fold each envelope on its dotted line and tape two sides. Fold every paper once more so that it slides in, then tape the envelope shut. Then lay all envelopes on a table where everyone can see them.
<table>${locks.map((l, i) => `<tr><td>${L(i)}</td><td>the note with the same sign${inside(i).map((p) => `, ${tag(p)}`).join("")}</td></tr>`).join("")}</table></li>
<li><b>Hide the rest.</b>${hide.some((p) => p.at.inside !== null) ? " Some are found later: a note in an envelope tells the players where to look." : ""}
<table>${hide.map((p) => `<tr><td>${tag(p)}</td><td>${esc(p.at.place)}${p.at.inside === null ? "" : ` <em>(the ${SIGNS[p.at.inside].name} envelope tells them)</em>`}</td></tr>`).join("")}</table></li>
<li><b>Start.</b> Read the letter aloud. Open the lock screen on a phone, a tablet or a laptop, or give the players the sheet called "Paper locks". You only need one of the two.</li>
<li><b>Help.</b> Stuck for five minutes? The lock screen has hints. Without a screen, read them from the hint sheet, one at a time.</li></ol>
<p class="safe"><b>Play it safe.</b> Nobody gets locked in: every real door stays open. Nothing is hidden high up, near plugs, heat, medicine, cleaning things or anything sharp. Tell the players that they never need to climb, unscrew or take anything apart. ${recipe.age === "kids" ? "A grown-up does the cutting and stays in the room." : ""}</p>${foot("Host's plan")}`);
  const n = hiddenAtStart(recipe);
  add("letter", "The letter", `<div class="frame"><svg class="face" viewBox="-54 -54 108 108">${thingSvg(recipe.portrait)}</svg><h1>${esc(recipe.name)}</h1><p class="lead">${esc(recipe.line)}</p><p class="story">${esc(recipe.story)}</p><h3>What to do</h3><ul><li><b>${n === 1 ? "One hiding place" : `${n} hiding places`}</b> around here ${n === 1 ? "has" : "have"} papers in ${n === 1 ? "it" : "them"} right now. Search gently. You never need to climb, or open anything with a plug, a flame or a warning on it.</li><li>The sign on a paper shows which lock it helps to open. The dark boxes show which part of the code it gives.</li><li>When a lock opens, open the envelope with the same sign. What you need next is in there.</li></ul><div class="signs">${locks.map((l, i) => `<span>${sign(i)}${esc(l.name)}<em>${"□".repeat(l.code.length)}</em></span>`).join("")}</div></div>${foot("The letter")}`);
  add(`paperlocks${locks.length < 5 ? " roomy" : ""}`, "Paper locks", `<h1>Paper locks</h1><p>For playing without a screen. Take your code. Look up its first number or letter in the first box, the second in the second box, and so on. Each one gives you a red letter. Do the red letters spell the password on the envelope with this sign? Then you may open it. If they don't, the code is wrong.</p>${locks.map((l, i) => `<div class="lock"><h2>${L(i)}</h2><div class="cols">${paper[i].columns.map((col, k) => `<table><caption>${k + 1}</caption>${col.map((g) => `<tr><td>${g.from.join(" ")}</td><td>${g.to}</td></tr>`).join("")}</table>`).join("")}</div></div>`).join("")}${foot("Paper locks")}`);
  pack(halves, 2, "cards"); pack(packets, 2, "cards packets"); pack(quarters, 4, "cards notes");
  const order = proof.works ? proof.order : locks.map((_, i) => i), help = hints(recipe), noOf = (i, t) => all.find((p) => p.clue === i && p.tool === t).no;
  add("hintsheet", "Hint sheet", `<p class="only">Only for the host. Read one at a time.</p><h1>Hints</h1><table><tr><th></th><th>1. A nudge</th><th>2. How it works</th><th>3. The start</th></tr>${order.flatMap((i) => recipe.clues.map((c, k) => (c.lock === i ? `<tr><td>${sign(i)}<b class="no">${noOf(k, false)}</b></td>${help[k].map((h) => `<td>${esc(h)}</td>`).join("")}</tr>` : ""))).join("")}</table>${foot("Hint sheet")}`);
  add("answers", "Answers", `<p class="only">Only for the host. Every answer is on this sheet.</p><h1>Answers</h1><p>In the order in which the locks can be opened:</p><table>${order.map((i) => `<tr><td>${L(i)}</td><td class="code">${locks[i].code}</td><td>${recipe.clues.map((c, k) => (c.lock === i ? `<div><b class="no">${noOf(k, false)}</b> ${esc(c.name)} (${KINDS[c.kind].title.toLowerCase()}) gives <b>${c.gives}</b>${c.tool ? `, with <b class="no">${noOf(k, true)}</b> the ${KINDS[c.kind].tool}` : ""}</div>` : "")).join("")}</td></tr>`).join("")}</table><p>lockparlor played this game from the first paper to the last lock. Every lock opens, every paper is needed, and nothing is locked behind itself.</p>${foot("Answers")}`);
  return sheets;
}
