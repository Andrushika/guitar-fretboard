// Pitch classes: C = 0 … B = 11. Strings are numbered like guitarists do: 1 = high E, 6 = low E.

export type PitchClass = number;
export type Accidental = 'sharp' | 'flat' | 'both';

export const STRINGS = [6, 5, 4, 3, 2, 1] as const;

/** MIDI note of each open string in standard tuning, keyed by string number. */
export const OPEN_MIDI: Record<number, number> = { 6: 40, 5: 45, 4: 50, 3: 55, 2: 59, 1: 64 };

export const NATURAL_PCS: PitchClass[] = [0, 2, 4, 5, 7, 9, 11];
export const ALL_PCS: PitchClass[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

const SHARP_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const FLAT_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const LETTER_PC: Record<string, PitchClass> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export const mod12 = (n: number) => ((n % 12) + 12) % 12;

export function midiAt(string: number, fret: number): number {
  return OPEN_MIDI[string] + fret;
}

export function pcAt(string: number, fret: number): PitchClass {
  return mod12(midiAt(string, fret));
}

export function isNatural(pc: PitchClass): boolean {
  return NATURAL_PCS.includes(mod12(pc));
}

/** Short name for a fretboard dot. `both` falls back to sharps here; dots are too small for two names. */
export function noteName(pc: PitchClass, acc: Accidental = 'sharp'): string {
  const p = mod12(pc);
  return acc === 'flat' ? FLAT_NAMES[p] : SHARP_NAMES[p];
}

/** Full name for buttons and prompts: `both` gives "C♯/D♭". */
export function noteLabel(pc: PitchClass, acc: Accidental = 'sharp'): string {
  const p = mod12(pc);
  if (isNatural(p) || acc !== 'both') return noteName(p, acc);
  return `${SHARP_NAMES[p]}/${FLAT_NAMES[p]}`;
}

export function letterToPc(letter: string): PitchClass | undefined {
  return LETTER_PC[letter.toUpperCase()];
}

/** Every fret on `string` within [lo, hi] that sounds pitch class `pc`. */
export function fretsOf(pc: PitchClass, string: number, lo: number, hi: number): number[] {
  const frets: number[] = [];
  for (let f = lo; f <= hi; f++) if (pcAt(string, f) === mod12(pc)) frets.push(f);
  return frets;
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function freqToMidi(freq: number): number {
  return 69 + 12 * Math.log2(freq / 440);
}

/** Scientific pitch name, e.g. 40 → "E2". */
export function midiName(midi: number, acc: Accidental = 'sharp'): string {
  return `${noteName(mod12(midi), acc)}${Math.floor(midi / 12) - 1}`;
}

const INTERVAL_NAMES = ['R', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'];
export function intervalName(root: PitchClass, pc: PitchClass): string {
  return INTERVAL_NAMES[mod12(pc - root)];
}

/**
 * How to reach a fret from the nearest landmark you already know (the open string or fret 12),
 * walking the natural notes. This is the "first principles" route: alphabet + E–F/B–C half steps.
 * Returns e.g. [{fret:0,pc:4},{fret:1,pc:5},{fret:3,pc:7}] for string 6 fret 3.
 */
export function walkFromLandmark(string: number, fret: number, maxFret = 24): { fret: number; pc: PitchClass }[] {
  const base = fret >= 12 ? 12 : 0;
  const up = fret - base;
  // Walk down from the next octave landmark when that is shorter (and on screen).
  const downBase = base + 12;
  const fromBelow = up <= 12 - up || downBase > maxFret;
  const steps: { fret: number; pc: PitchClass }[] = [];
  if (fromBelow) {
    for (let f = base; f <= fret; f++) {
      const pc = pcAt(string, f);
      if (f === base || f === fret || isNatural(pc)) steps.push({ fret: f, pc });
    }
  } else {
    for (let f = downBase; f >= fret; f--) {
      const pc = pcAt(string, f);
      if (f === downBase || f === fret || isNatural(pc)) steps.push({ fret: f, pc });
    }
  }
  return steps;
}
