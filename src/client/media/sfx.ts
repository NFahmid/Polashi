import { getPrefs } from "./prefs";

/**
 * Small synthesised sound effects (Web Audio, no files).
 * Phones only allow audio after a tap, so `unlockAudio()` is called from the
 * first button press (Create / Join / any tap in the room).
 */
let ctx: AudioContext | null = null;

export function unlockAudio() {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
  } catch {
    ctx = null;
  }
}

export function audio(): AudioContext | null {
  if (!getPrefs().sound || !ctx || ctx.state !== "running") return null;
  return ctx;
}

function tone(c: AudioContext, freq: number, start: number, dur: number, type: OscillatorType, gain: number, endFreq?: number) {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, start + dur);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(gain, start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g).connect(c.destination);
  o.start(start);
  o.stop(start + dur + 0.05);
}

function noise(c: AudioContext, start: number, dur: number, gain: number, lowpass = 800) {
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = lowpass;
  const g = c.createGain();
  g.gain.value = gain;
  src.connect(f).connect(g).connect(c.destination);
  src.start(start);
}

export type Sfx =
  | "drum"
  | "flip"
  | "approve"
  | "reject"
  | "success"
  | "betrayal"
  | "heartbeat"
  | "turn"
  | "win"
  | "lose"
  | "tick";

export function play(name: Sfx) {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + 0.01;
  switch (name) {
    case "drum":
      tone(c, 110, t, 0.5, "sine", 0.9, 45);
      noise(c, t, 0.25, 0.25, 400);
      break;
    case "flip":
      noise(c, t, 0.06, 0.35, 3000);
      break;
    case "tick":
      tone(c, 1400, t, 0.05, "square", 0.08);
      break;
    case "approve":
      tone(c, 660, t, 0.25, "triangle", 0.25);
      tone(c, 990, t + 0.08, 0.35, "triangle", 0.2);
      break;
    case "reject":
      tone(c, 196, t, 0.4, "sawtooth", 0.12, 150);
      break;
    case "success":
      [523, 659, 784].forEach((f, i) => tone(c, f, t + i * 0.07, 0.6, "triangle", 0.22));
      break;
    case "betrayal":
      tone(c, 80, t, 0.9, "sine", 1, 38);
      noise(c, t, 0.5, 0.5, 600);
      tone(c, 233, t + 0.05, 0.8, "sawtooth", 0.08, 180);
      break;
    case "heartbeat":
      tone(c, 60, t, 0.18, "sine", 0.9, 45);
      tone(c, 60, t + 0.26, 0.22, "sine", 0.7, 42);
      break;
    case "turn":
      tone(c, 880, t, 0.18, "sine", 0.18);
      tone(c, 1320, t + 0.12, 0.3, "sine", 0.14);
      break;
    case "win":
      [392, 523, 659, 784, 1046].forEach((f, i) => tone(c, f, t + i * 0.11, 0.9, "triangle", 0.2));
      break;
    case "lose":
      [440, 392, 349, 262].forEach((f, i) => tone(c, f, t + i * 0.18, 0.9, "sawtooth", 0.07));
      break;
  }
}

/** The shared context, running or not (for decoding audio files ahead of time). */
export const audioContext = () => ctx;
