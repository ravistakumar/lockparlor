// Joins the source modules into one HTML file that works offline, and refreshes the agent skill.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GUIDE, EXAMPLE } from "../src/core/prompt.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const ORDER = ["cheese", "dragon", "rain", "farewell", "ghost"];
const virtual = { "src/web/examples.js": `export const EXAMPLES = {${ORDER.filter((k) => fs.existsSync(path.join(root, `examples/${k}.json`))).map((k) => `${JSON.stringify(k)}: ${JSON.stringify(JSON.parse(read(`examples/${k}.json`)))}`).join(", ")}};` };

// Every module becomes a function that returns its exports, so names never clash.
function bundle(entry) {
  const ids = new Map(), out = [];
  const visit = (file) => {
    if (ids.has(file)) return ids.get(file);
    const id = `m${ids.size}`; ids.set(file, id);
    const names = [];
    let code = (virtual[file] ?? read(file)).replace(/^import\s*\{([^}]*)\}\s*from\s*"([^"]+)";?[ \t]*$/gm, (_, list, from) =>
      `const {${list.replace(/\s+as\s+/g, ": ")}} = ${visit(path.posix.join(path.posix.dirname(file), from))};`);
    if (/^import /m.test(code)) throw new Error(`unsupported import in ${file}`);
    code = code.replace(/^export\s+(const|let|class|async function|function\*?)\s+([\w$]+)/gm, (_, kind, name) => { names.push(name); return `${kind} ${name}`; });
    if (/^export\s+let /m.test(virtual[file] ?? read(file))) throw new Error(`"export let" would be frozen at its first value in ${file}`);
    if (/^export /m.test(code) || /^(const|let) [\w$]+ = [^;{(\n]*, [\w$]+ = /m.test(code.split("\n").filter((l) => names.some((n) => l.startsWith(`const ${n} =`))).join("\n"))) throw new Error(`unsupported export in ${file}`);
    out.push(`// ${file}\nconst ${id} = await (async () => {\n${code}\nreturn { ${names.join(", ")} };\n})();`);
    return id;
  };
  visit(entry);
  return out.join("\n");
}

const script = bundle("src/web/app.js").replace(/<\/script/gi, "<\\/script");
const html = read("src/web/index.html").replace("/*STYLE*/", () => read("src/web/style.css") + read("src/web/print.css")).replace("/*SCRIPT*/", () => script);
const skill = `---
name: lockparlor
description: Write a printable escape room to play at home, with puzzles that are always correct and a game that is proven solvable. Use when someone asks for an escape room, a puzzle hunt, a treasure hunt with codes, a mystery game for a birthday, a family afternoon, a date night or an office farewell.
license: MIT
---

# lockparlor

You write the story, the locks and the hiding places in a JSON recipe. The lockparlor program makes every puzzle from the codes, plays the whole game to prove that it can be won, and makes the pages to print and play. Don't write ciphers, mazes or riddles with codes yourself.

## Steps

1. Ask who plays, how old they are and what their home is like, unless you already know.
2. Write the recipe to a file such as \`game.json\`, following the guide below.
3. Run \`node <lockparlor folder>/bin/lockparlor.mjs make game.json --picture\`. The lockparlor folder is two levels above this file.
4. If it lists problems, fix the recipe and run it again.
5. With \`--picture\` it also saves a PNG map of the game with every puzzle. Look at it if you can.
6. Give the host the first HTML page (it has the answers, and prints everything), and tell them that the page ending in \`-players.html\` is the lock screen for the players. Don't show codes to anyone who wants to play.

## Recipe guide

${GUIDE}

## Example

\`\`\`json
${EXAMPLE}
\`\`\`
`;
const front = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>lockparlor: an escape room in your own home</title>
<meta property="og:title" content="An escape room in your own home, proven solvable">
<meta property="og:description" content="Ask any AI for one, print it, hide it, play it. Free, works with any chatbot.">
<meta property="og:type" content="website">
<meta property="og:image" content="https://ravistakumar.github.io/lockparlor/docs/page.png">
<meta name="twitter:card" content="summary_large_image">
<script>location.replace("lockparlor.html" + location.hash)</script>
<a href="lockparlor.html">Open lockparlor</a>
</html>
`;
const files = { "lockparlor.html": html, "index.html": front, "skills/lockparlor/SKILL.md": skill };
let stale = 0;
for (const [f, body] of Object.entries(files)) {
  const old = fs.existsSync(path.join(root, f)) ? read(f) : null;
  if (process.argv.includes("--check")) { if (old !== body) { console.error(`${f} is out of date. Run: npm run build`); stale = 1; } }
  else { fs.writeFileSync(path.join(root, f), body); console.log(`${f}  ${(body.length / 1024).toFixed(0)} KB`); }
}
process.exitCode = stale;
