import { audio, audioContext } from "./sfx";
import type { Line } from "./narration";

/**
 * Plays narration through the same AudioContext as the sound effects, so it is
 * unlocked by the first tap and muted by the same switch.
 */
const buffers = new Map<string, Promise<AudioBuffer | null>>();
let current: AudioBufferSourceNode | null = null;
let token = 0;

const url = (id: string) => `/voice/${id}.mp3`;

function load(id: string): Promise<AudioBuffer | null> {
  let p = buffers.get(id);
  const c = audioContext();
  if (!p && c) {
    p = fetch(url(id))
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((b) => (b ? c.decodeAudioData(b) : null))
      .catch(() => null);
    buffers.set(id, p);
  }
  return p ?? Promise.resolve(null);
}

export function preloadVoice(lines: Line[]) {
  for (const l of lines) void load(l.id);
}

/** Rough reading time, used when a line has no audio (muted, or not recorded). */
export const readingMs = (l: Line) => 900 + l.text.split(/\s+/).length * 380;

export function stopSpeaking() {
  token++;
  try {
    current?.stop();
  } catch {
    // already stopped
  }
  current = null;
}

/**
 * Speaks a line. Resolves when it has finished (or, with no sound, after the
 * time it would take to read), with how long it took in ms.
 */
export async function speak(line: Line): Promise<void> {
  stopSpeaking();
  const mine = token;
  const c = audio();
  const buf = c ? await load(line.id) : null;
  if (mine !== token) return;
  if (!c || !buf) {
    await new Promise((r) => setTimeout(r, readingMs(line)));
    return;
  }
  await new Promise<void>((resolve) => {
    const src = c.createBufferSource();
    src.buffer = buf;
    src.connect(c.destination);
    src.onended = () => resolve();
    current = src;
    src.start();
  });
}

/** Speaks after a delay, unless something else is spoken first. Returns a cancel function. */
export function speakAt(line: Line, delayMs: number): () => void {
  const mine = token;
  const t = setTimeout(() => {
    if (mine === token) void speak(line);
  }, delayMs);
  return () => clearTimeout(t);
}
