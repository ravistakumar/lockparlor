// Every sound is made here from plain waves. There are no audio files.
let ctx = null, out = null, end = null, muted = false, band = null;
export const isMuted = () => muted;
export function mute(v) { muted = v; if (out) out.gain.value = v ? 0 : 1; }
export function wake() {
  if (!ctx) { ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = muted ? 0 : 1; const stop = ctx.createDynamicsCompressor(); stop.threshold.value = -10; stop.knee.value = 0; stop.ratio.value = 20; stop.attack.value = 0; stop.release.value = 0.08; end = ctx.createGain(); end.gain.value = 0.69; out.connect(stop).connect(end).connect(ctx.destination); band = ctx.createGain(); band.connect(out); }
  if (ctx.state === "suspended") ctx.resume();
}
export function tape() { // for the video. The hum is far too quiet to hear, but some recorders cut off a silent ending
  wake(); const d = ctx.createMediaStreamDestination(), hum = ctx.createOscillator(), g = ctx.createGain(); g.gain.value = 0.0001; hum.connect(g).connect(d); hum.start(); end.connect(d);
  return { stream: d.stream, stop: () => { hum.stop(); end.disconnect(d); } };
}
function tone(f, loud, long, { type = "sine", to = f, wait = 0, via = out } = {}) {
  const t = ctx.currentTime + wait, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + long * 0.8);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + long); o.connect(g).connect(via); o.start(t); o.stop(t + long);
}
let lastTick = 0;
export function tick(k = 0) { if (!ctx || ctx.currentTime - lastTick < 0.025) return; lastTick = ctx.currentTime; tone(1900 + k * 60, 0.13, 0.03, { type: "square", to: 900 }); tone(320, 0.18, 0.04, { type: "triangle" }); }
export function pop() { if (!ctx) return; tone(150, 0.5, 0.2, { to: 60 }); tone(900, 0.2, 0.09, { type: "square", to: 240 }); tone(2400, 0.12, 0.5, { wait: 0.03 }); [392, 523, 659, 784, 1047].forEach((f, i) => { tone(f, 0.17, 1.1, { type: "triangle", wait: 0.1 + i * 0.065 }); tone(f * 2, 0.06, 0.7, { wait: 0.1 + i * 0.065 }); }); }
export function wrong() { if (!ctx) return; tone(170, 0.45, 0.16, { type: "sawtooth", to: 120 }); tone(130, 0.45, 0.28, { type: "sawtooth", to: 80, wait: 0.15 }); }
export function paper(k = 0) { if (!ctx) return; const f = 523 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][k % 8] / 12); tone(f, 0.24, 0.6, { type: "triangle" }); tone(f * 2, 0.08, 0.4, { wait: 0.02 }); tone(1400, 0.06, 0.05, { type: "square", to: 600 }); }
export function hush() { if (ctx) tone(660, 0.2, 0.5, { to: 440 }); }
export function fanfare() { if (!ctx) return; [[523, 0], [523, 0.14], [523, 0.28], [698, 0.42], [659, 0.7], [698, 0.84], [784, 0.98], [1047, 1.26]].forEach(([f, w], i, l) => { const long = i === l.length - 1 ? 1.8 : 0.34; tone(f, 0.3, long, { type: "triangle", wait: w }); tone(f / 2, 0.2, long, { type: "triangle", wait: w }); tone(f * 1.26, 0.13, long, { wait: w }); }); [131, 175, 196, 262].forEach((f, i) => tone(f, 0.4, 0.6, { type: "triangle", wait: i * 0.42 })); }
// Tiptoe music. "tense" goes from 0 to 1 and makes it faster and busier; "happy" is for the end.
const SNEAK = [0, null, 7, null, 6, null, 3, null, 0, null, 8, 7, 6, null, 2, null], RUN = [0, 3, 7, 3, 6, 3, 8, 7, 0, 3, 10, 8, 7, 6, 3, 2], HAPPY = [12, 7, 4, 7, 14, 9, 5, 9, 16, 11, 7, 11, 19, 16, 12, 16];
let due = 0, beat = 0, was = null;
export function music(kind, tense = 0, loud = 1) {
  if (!ctx || !kind) { due = 0; was = null; return; } const t = ctx.currentTime; band.gain.value = loud;
  if (!due || due < t - 0.4 || was !== kind) { due = t + (was ? 0.12 : 0.05); beat = 0; was = kind; }
  while (due < t + 0.14) { const w = due - t, k = beat % 16, len = kind === "happy" ? 0.19 : 0.27 - tense * 0.1, base = kind === "happy" ? 261.6 : [220, 220, 174.6, 207.7][(beat >> 4) % 4], n = (kind === "happy" ? HAPPY : tense > 0.55 ? RUN : SNEAK)[k];
    if (n !== null) tone(base * 2 ** (n / 12), 0.2, 0.22, { type: "triangle", wait: w, via: band }); if (k % 4 === 0) tone((base / 2) * (k % 8 ? 0.749 : 1), 0.34, 0.42, { type: "triangle", wait: w, via: band }); if (kind !== "happy") tone(k % 4 === 2 ? 3100 : 4200, 0.035 + tense * 0.03, 0.03, { type: "square", wait: w, via: band }); if (tense > 0.8 && k % 8 < 2) tone(70, 0.5, 0.12, { to: 45, wait: w + (k % 8 ? -0.04 : 0), via: band }); beat++; due += len; }
}
