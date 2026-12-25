// Letters drawn as single lines on a grid four wide and six high (y goes down). The puzzles use these and
// not the fonts of the computer, so they print the same everywhere and the tests can read them back.
const G = {
  A: "M0 6 L2 0 L4 6 M.75 4 H3.25", B: "M0 0 V6 H2.3 C4.6 6 4.6 2.9 2.3 2.9 H0 M2.1 2.9 C4 2.9 4 0 2.1 0 H0", C: "M4 1.1 C2.6 -1 0 -.1 0 3 C0 6.1 2.6 7 4 4.9", D: "M0 0 V6 H1.6 C4.8 6 4.8 0 1.6 0 H0",
  E: "M3.6 0 H0 V6 H3.6 M0 2.9 H3", F: "M3.6 0 H0 V6 M0 2.9 H3", G: "M3.9 1.1 C2.6 -1 0 -.1 0 3 C0 6.1 4 7.2 4 3.3 H2.4", H: "M0 0 V6 M4 0 V6 M0 3 H4", I: "M2 0 V6 M1 0 H3 M1 6 H3", J: "M3.4 0 V4.2 C3.4 6.6 .4 6.6 .4 4.4 M2.2 0 H3.4",
  K: "M0 0 V6 M3.8 0 L0 3.6 M1.4 2.3 L4 6", L: "M0 0 V6 H3.6", M: "M0 6 V0 L2 3.4 L4 0 V6", N: "M0 6 V0 L4 6 V0", O: "M2 0 C4.7 0 4.7 6 2 6 C-.7 6 -.7 0 2 0", P: "M0 6 V0 H2.3 C4.6 0 4.6 3.4 2.3 3.4 H0",
  Q: "M2 0 C4.7 0 4.7 6 2 6 C-.7 6 -.7 0 2 0 M2.5 4.3 L4.1 6.3", R: "M0 6 V0 H2.3 C4.6 0 4.6 3.3 2.3 3.3 H0 M1.9 3.3 L4 6", S: "M3.7 1 C2.9 -.5 .3 -.3 .3 1.5 C.3 3.5 3.9 2.6 3.9 4.6 C3.9 6.5 .9 6.5 .1 4.9", T: "M2 0 V6 M0 0 H4",
  U: "M0 0 V3.8 C0 6.7 4 6.7 4 3.8 V0", V: "M0 0 L2 6 L4 0", W: "M0 0 L.9 6 L2 2.2 L3.1 6 L4 0", X: "M0 0 L4 6 M4 0 L0 6", Y: "M0 0 L2 3.1 L4 0 M2 3.1 V6", Z: "M0 0 H4 L0 6 H4",
  0: "M2 0 C4.3 0 4.3 6 2 6 C-.3 6 -.3 0 2 0", 1: "M.9 1.2 L2.2 0 V6 M1 6 H3.4", 2: "M.3 1.4 C.6 -.4 3.8 -.5 3.7 1.7 C3.6 3.3 1 4.4 .3 6 H3.9", 3: "M.4 .9 C1.4 -.6 3.7 -.2 3.6 1.5 C3.5 2.8 2.4 2.9 1.6 2.9 C2.6 2.9 3.9 3.1 3.9 4.4 C3.9 6.5 1.1 6.6 .2 5",
  4: "M3 6 V0 L.1 4.2 H4", 5: "M3.6 0 H.8 L.5 2.7 C1.6 1.9 3.9 2.1 3.9 4 C3.9 6.4 1.1 6.6 .2 5.1", 6: "M3.4 .5 C1.6 -.6 .2 1.6 .2 3.9 C.2 6.7 3.9 6.7 3.9 4.1 C3.9 1.8 .6 1.7 .3 3.8", 7: "M.2 0 H3.9 L1.5 6",
  8: "M2 2.8 C-.2 2.8 .1 0 2 0 C3.9 0 4.2 2.8 2 2.8 C-.6 2.8 -.6 6 2 6 C4.6 6 4.6 2.8 2 2.8", 9: "M.6 5.5 C2.4 6.6 3.8 4.4 3.8 2.1 C3.8 -.7 .1 -.7 .1 1.9 C.1 4.2 3.4 4.3 3.7 2.2",
  "!": "M2 0 V3.9 M2 6 V6", "?": "M.3 1.4 C.6 -.4 3.8 -.5 3.7 1.7 C3.6 3 2 3 2 4.2 M2 6 V6", "-": "M.8 3 H3.2", ".": "M2 6 V6", ",": "M2 5.8 L1.5 7", "'": "M2 0 V1.3", ":": "M2 1.8 V1.8 M2 5 V5", "&": "M4 6 L1 2 C0 .4 3 -.8 3 1.2 C3 2.6 0 2.8 0 4.5 C0 6.6 3.4 6.6 4 3.6",
};
export const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
// Turns a path of M, L, H, V, C and Z into lists of points.
export function flatten(d, steps = 18) {
  const out = [], t = d.match(/[MLHVCZ]|-?(?:\d+\.?\d*|\.\d+)/g); let line = null, x = 0, y = 0, cmd = "", i = 0; const n = () => Number(t[i++]);
  while (i < t.length) {
    if (/[A-Z]/.test(t[i])) cmd = t[i++];
    if (cmd === "M") { x = n(); y = n(); line = [[x, y]]; out.push(line); cmd = "L"; }
    else if (cmd === "L") { x = n(); y = n(); line.push([x, y]); } else if (cmd === "H") { x = n(); line.push([x, y]); } else if (cmd === "V") { y = n(); line.push([x, y]); }
    else if (cmd === "C") { const p = [x, y, n(), n(), n(), n(), n(), n()]; for (let k = 1; k <= steps; k++) { const u = k / steps, v = 1 - u, w = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u]; line.push([0, 1].map((a) => w[0] * p[a] + w[1] * p[2 + a] + w[2] * p[4 + a] + w[3] * p[6 + a])); } [x, y] = [p[6], p[7]]; }
    else if (cmd === "Z") line.push([...line[0]]);
  }
  return out;
}
const flat = {}, thin = new Set(["I", "1", "!", ".", ",", "'", ":"]);
export const glyph = (ch) => (flat[ch] ??= G[ch] ? flatten(G[ch]) : []);
// One letter whose middle is at x, y, as lists of points.
export const letter = (ch, x, y, tall) => glyph(ch).map((l) => l.map(([a, b]) => [x + ((a - 2) * tall) / 6, y + ((b - 3) * tall) / 6]));
const step = (ch) => (ch === " " ? 3 : thin.has(ch) ? 4 : 5.8);
export const wordWidth = (text, tall) => ([...text].reduce((a, c) => a + step(c), 0) * tall) / 6;
// A whole line of text around its middle (or from its left end).
export function wordLines(text, x, y, tall, fromLeft = false) {
  let at = fromLeft ? x : x - wordWidth(text, tall) / 2; const out = [];
  for (const c of text) { const w = (step(c) * tall) / 6; for (const l of letter(c, at + w / 2, y, tall)) out.push(l); at += w; }
  return out;
}
export const plain = (v) => String(v ?? "").toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Z0-9 ]+/g, " ").replace(/ +/g, " ").trim();
