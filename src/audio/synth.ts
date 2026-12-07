import { midiToFreq } from '../music/notes';

// Plucked-string sound with Karplus–Strong: a burst of noise fed through a delay line the
// length of one period, averaged a little each pass. Cheap enough to render on demand.

let ctx: AudioContext | null = null;
const cache = new Map<number, AudioBuffer>();

function context(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  // iOS: play even when the ring/silent switch is on silent (Safari 17+).
  const nav = navigator as Navigator & { audioSession?: { type: string } };
  if (nav.audioSession) nav.audioSession.type = 'playback';
  ctx = new Ctor();
  return ctx;
}

/** Call from a user gesture (tap/click/key) so mobile browsers allow sound. */
export function unlockAudio() {
  const c = context();
  if (c && c.state === 'suspended') void c.resume();
}

function render(c: AudioContext, midi: number): AudioBuffer {
  const hit = cache.get(midi);
  if (hit) return hit;
  const sr = c.sampleRate;
  const seconds = 1.6;
  const out = c.createBuffer(1, Math.floor(sr * seconds), sr);
  const data = out.getChannelData(0);
  const period = sr / midiToFreq(midi);
  const n = Math.max(2, Math.round(period));
  const line = new Float32Array(n);
  // Slightly low-passed noise sounds more like a pick than a hammer.
  let prev = 0;
  for (let i = 0; i < n; i++) {
    const v = Math.random() * 2 - 1;
    prev = prev * 0.5 + v * 0.5;
    line[i] = prev;
  }
  // Higher notes decay faster on a real guitar; keep low notes ringing.
  const decay = 0.996 - Math.min(0.006, (midi - 40) * 0.00012);
  let idx = 0;
  for (let i = 0; i < data.length; i++) {
    const cur = line[idx];
    const nextIdx = idx + 1 === n ? 0 : idx + 1;
    line[idx] = decay * 0.5 * (cur + line[nextIdx]);
    data[i] = cur;
    idx = nextIdx;
  }
  // Soft fade-out so the buffer end never clicks.
  const fade = Math.floor(sr * 0.08);
  for (let i = 0; i < fade; i++) data[data.length - 1 - i] *= i / fade;
  cache.set(midi, out);
  return out;
}

export function playNote(midi: number, when = 0, gain = 0.5) {
  const c = context();
  if (!c) return;
  if (c.state === 'suspended') void c.resume();
  const src = c.createBufferSource();
  src.buffer = render(c, midi);
  const g = c.createGain();
  g.gain.value = gain;
  src.connect(g).connect(c.destination);
  src.start(c.currentTime + when);
}

/** Strum low to high. */
export function playChord(midis: number[], spacing = 0.035) {
  [...midis].sort((a, b) => a - b).forEach((m, i) => playNote(m, i * spacing, 0.32));
}

export function playBuzz() {
  const c = context();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'square';
  o.frequency.value = 110;
  g.gain.setValueAtTime(0.06, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.18);
  o.connect(g).connect(c.destination);
  o.start();
  o.stop(c.currentTime + 0.2);
}
