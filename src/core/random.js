// The same words always give the same numbers, so a game prints the same way every time.
export function seeded(words) {
  let h = 2166136261;
  for (const c of String(words)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  const next = () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const upTo = (n) => Math.floor(next() * n);
  const shuffle = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = upTo(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return { next, upTo, shuffle, pick: (list) => list[upTo(list.length)], between: (a, b) => a + next() * (b - a) };
}
