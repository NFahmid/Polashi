// Synthesises the launch-video soundtrack (music + effects on one beat grid).
// Usage: node scripts/media/brag-music.mjs out.wav
// 120 bpm, D minor pentatonic. Every event time is a multiple of an 8th note from t=0.
import { writeFileSync } from "node:fs";

const SR = 48000, DUR = 45, BEAT = 0.5, E8 = BEAT / 2;
const N = SR * DUR;
const L = new Float32Array(N), R = new Float32Array(N);
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
let seed = 7;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;

function add(i, v, pan = 0) {
  if (i < 0 || i >= N) return;
  L[i] += v * Math.min(1, 1 - pan);
  R[i] += v * Math.min(1, 1 + pan);
}

/** Karplus–Strong pluck (sitar-ish when bright). */
function pluck(t, midi, gain, pan = 0, decay = 0.996, bright = 0.5) {
  const p = Math.round(SR / hz(midi));
  const buf = Float32Array.from({ length: p }, () => rnd());
  const start = Math.round(t * SR), len = SR * 2.5;
  for (let n = 0, k = 0; n < len; n++, k = (k + 1) % p) {
    const next = buf[(k + 1) % p];
    buf[k] = decay * (bright * buf[k] + (1 - bright) * next);
    const env = n < 48 ? n / 48 : 1;
    add(start + n, buf[k] * gain * env, pan);
  }
}

function kick(t, gain) {
  const s = Math.round(t * SR);
  let ph = 0;
  for (let n = 0; n < SR * 0.45; n++) {
    const x = n / SR;
    const f = 45 + 75 * Math.exp(-x * 28);
    ph += (2 * Math.PI * f) / SR;
    add(s + n, Math.sin(ph) * Math.exp(-x * 7) * gain);
  }
}

function noiseHit(t, dur, gain, { hp = 0, lp = 1, pan = 0, attack = 0.002 } = {}) {
  const s = Math.round(t * SR);
  let lo = 0, prev = 0, hiOut = 0;
  for (let n = 0; n < SR * dur; n++) {
    const x = n / SR;
    const w = rnd();
    lo += lp * (w - lo); // one-pole lowpass
    hiOut = hp ? hp * (hiOut + lo - prev) : lo; // one-pole highpass
    prev = lo;
    const env = Math.min(1, x / attack) * Math.exp(-x / (dur / 4));
    add(s + n, hiOut * env * gain, pan);
  }
}

/** Soft whoosh that swells into a cut at `cut`. */
function whoosh(cut, gain) {
  const len = 0.75, s = Math.round((cut - len) * SR);
  let lo = 0;
  for (let n = 0; n < SR * (len + 0.25); n++) {
    const x = n / SR;
    const up = x < len ? (x / len) ** 2 : Math.exp(-(x - len) * 14);
    const cutoff = 0.02 + 0.25 * Math.min(1, x / len);
    lo += cutoff * (rnd() - lo);
    add(s + n, lo * up * gain, Math.sin(x * 3) * 0.3);
  }
}

/** Tanpura-like drone: detuned saws through a lowpass, slow swell. */
function drone(t0, t1, notes, gain) {
  const phs = notes.map(() => 0);
  let lo = 0;
  for (let i = Math.round(t0 * SR); i < Math.round(t1 * SR); i++) {
    const x = i / SR;
    let v = 0;
    notes.forEach((m, j) => {
      phs[j] = (phs[j] + hz(m) * (1 + 0.0015 * Math.sin(x * 0.7 + j)) / SR) % 1;
      v += phs[j] * 2 - 1;
    });
    lo += 0.035 * (v / notes.length - lo);
    const env = Math.min(1, (x - t0) / 1.2) * Math.min(1, (t1 - x) / 1.5) * (0.85 + 0.15 * Math.sin(x * 2 * Math.PI / 2));
    add(i, lo * env * gain, 0);
  }
}

function bass(t, midi, dur, gain) {
  const s = Math.round(t * SR);
  let ph = 0;
  for (let n = 0; n < SR * dur; n++) {
    const x = n / SR;
    ph += hz(midi) / SR;
    const v = Math.sin(2 * Math.PI * ph) + 0.3 * Math.sin(4 * Math.PI * ph);
    add(s + n, v * gain * Math.min(1, x / 0.01) * Math.exp(-x * 2.2));
  }
}

// --- Arrangement (D minor pentatonic: D F G A C), 45 s, cuts at 4.5 8 13 18.5 24 30 35 40 ---
const D2 = 38, A2 = 45, D3 = 50, C3 = 48;
const CUTS = [4.5, 8, 13, 18.5, 24, 30, 35, 40];
drone(0, 35, [D2, A2, D3], 0.15);
drone(35, 40.2, [D2, A2, C3], 0.2); // darker for the twist
drone(40, 45, [D2, A2, D3], 0.16);

// Hook: slow plucks over the drone, like a storyteller's sarod.
[[0.5, 62], [1.0, 65], [1.5, 69], [2.0, 67], [2.5, 65], [3.0, 62], [3.5, 60], [4.0, 62]].forEach(([t, m]) => pluck(t, m, 0.2, 0.2, 0.995, 0.55));
CUTS.forEach((c) => whoosh(c, 0.16));

// Groove through the five steps (4.5–35), resting one beat before the Betrayal.
const rest = (t) => t >= 26.25 && t < 26.75;
for (let t = 4.5; t < 35; t += BEAT) if (!rest(t)) kick(t, t < 8 ? 0.25 : 0.36);
for (let t = 8; t < 35; t += E8) if (!rest(t)) noiseHit(t, 0.06, t % BEAT === 0 ? 0.045 : 0.075, { hp: 0.9, lp: 0.9, pan: 0.35 });
for (let t = 9; t < 35; t += 2 * BEAT) if (!rest(t) && !(t > 26 && t < 27.5)) noiseHit(t, 0.18, 0.16, { lp: 0.35, pan: -0.15 });
const roots = [D2, D2, 41, 36, D2, D2, 43, A2];
for (let b = 0, t = 8; t < 35; b++, t += 2) bass(t, roots[b % roots.length], 1.8, 0.2);

// Melody: 8th-note plucks, sparser in the reveal, silent around the Betrayal.
const phrase = [74, 72, 69, 72, 74, 77, 74, 72, 69, 67, 69, 72, 69, 67, 65, 67];
for (let k = 0, t = 4.5; t < 35; t += E8, k++) {
  if (t >= 26.0 && t < 27.25) continue;
  if (k % 2 === 1 && t < 8) continue;
  pluck(t, phrase[k % phrase.length], 0.13, k % 2 ? 0.35 : -0.35, 0.994, 0.6);
}

// Step 1: a tap, then a rising note as each friend joins.
pluck(9.0, 86, 0.1, 0.4, 0.99, 0.85);
[0, 1, 2, 3, 4].forEach((n) => pluck(10.25 + n * BEAT, [74, 77, 79, 81, 84][n], 0.12, 0.4, 0.993, 0.7));
// Step 2: the card turns.
[0, 1, 2, 3].forEach((n) => pluck(16.75 + n * E8 / 2, [62, 65, 69, 74][n], 0.16, -0.2, 0.996, 0.5));
// Step 3: two taps, six votes (up = yes, down = no), then "Approved".
[19.75, 20.25].forEach((t) => pluck(t, 86, 0.1, 0.4, 0.99, 0.85));
[true, true, false, true, true, false].forEach((yes, i) => pluck(21.0 + i * 0.25, yes ? 81 : 69, 0.11, i % 2 ? 0.3 : -0.3, 0.99, 0.8));
[62, 69, 74].forEach((m, i) => pluck(22.75 + i * 0.03, m, 0.14, 0, 0.997, 0.5));
// Step 4: Success tick, held breath, Betrayal boom.
pluck(25.5, 81, 0.14, 0.1, 0.99, 0.8);
kick(26.75, 0.9);
bass(26.75, 26, 1.6, 0.34);
noiseHit(26.75, 0.9, 0.12, { lp: 0.08, attack: 0.005 });
// Step 5: a chapter result on each beat: Nawab high, Company low.
["f", "m", "f", "m", "f"].forEach((w, i) => pluck(30.5 + i * BEAT, w === "f" ? 79 : 65, 0.13, 0, 0.993, 0.7));
[62, 66, 69, 74].forEach((m, i) => pluck(33.0 + i * 0.03, m, 0.12, 0, 0.997, 0.5));

// Twist: half-time heartbeat kicks and a low, slow line.
for (let t = 35; t < 40; t += 2 * BEAT) { kick(t, 0.5); kick(t + 0.25, 0.3); }
[[35.5, 62], [36.5, 60], [37.5, 57], [38.5, 60], [39.5, 62]].forEach(([t, m]) => pluck(t, m, 0.16, -0.2, 0.996, 0.45));

// Outro: warm chord, light groove, last chord.
kick(40, 0.6);
[50, 57, 62, 65, 69].forEach((m, i) => pluck(40 + i * 0.02, m, 0.14, (i - 2) * 0.2, 0.998, 0.45));
for (let t = 40.5; t < 44; t += BEAT) kick(t, 0.22);
for (let t = 40; t < 44; t += E8) noiseHit(t, 0.05, 0.05, { hp: 0.9, lp: 0.9, pan: 0.35 });
[[41, 74], [41.5, 72], [42, 69], [42.5, 72], [43, 74]].forEach(([t, m]) => pluck(t, m, 0.11, 0.25, 0.996, 0.55));
[50, 57, 62, 69, 74].forEach((m, i) => pluck(44 + i * 0.02, m, 0.12, (i - 2) * 0.2, 0.998, 0.4));

// --- Master: gentle soft clip, normalise to -1 dBFS, short fade out ---
let peak = 0;
for (let i = 0; i < N; i++) {
  const fade = Math.min(1, (N - i) / (SR * 0.8));
  L[i] = Math.tanh(L[i] * 1.2) * fade;
  R[i] = Math.tanh(R[i] * 1.2) * fade;
  peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
}
const g = 0.89 / peak;
const out = Buffer.alloc(44 + N * 4);
out.write("RIFF", 0); out.writeUInt32LE(36 + N * 4, 4); out.write("WAVE", 8);
out.write("fmt ", 12); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(2, 22);
out.writeUInt32LE(SR, 24); out.writeUInt32LE(SR * 4, 28); out.writeUInt16LE(4, 32); out.writeUInt16LE(16, 34);
out.write("data", 36); out.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  out.writeInt16LE(Math.round(L[i] * g * 32767), 44 + i * 4);
  out.writeInt16LE(Math.round(R[i] * g * 32767), 46 + i * 4);
}
writeFileSync(process.argv[2], out);
console.log("wrote", process.argv[2]);
