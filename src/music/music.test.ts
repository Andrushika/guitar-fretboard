import { describe, expect, it } from 'vitest';
import { fretsOf, midiAt, noteLabel, noteName, pcAt, walkFromLandmark } from './notes';

describe('notes', () => {
  it('knows standard tuning', () => {
    expect([6, 5, 4, 3, 2, 1].map((s) => noteName(pcAt(s, 0)))).toEqual(['E', 'A', 'D', 'G', 'B', 'E']);
    expect(midiAt(6, 0)).toBe(40);
    expect(midiAt(1, 0)).toBe(64);
  });

  it('names the natural notes on the low E string', () => {
    const naturals = [0, 1, 3, 5, 7, 8, 10, 12].map((f) => noteName(pcAt(6, f)));
    expect(naturals).toEqual(['E', 'F', 'G', 'A', 'B', 'C', 'D', 'E']);
  });

  it('labels accidentals per preference', () => {
    expect(noteLabel(1, 'sharp')).toBe('C♯');
    expect(noteLabel(1, 'flat')).toBe('D♭');
    expect(noteLabel(1, 'both')).toBe('C♯/D♭');
    expect(noteLabel(0, 'both')).toBe('C');
  });

  it('finds every fret of a note on a string', () => {
    expect(fretsOf(5, 6, 0, 15)).toEqual([1, 13]); // F on low E
    expect(fretsOf(4, 1, 0, 12)).toEqual([0, 12]);
  });

  it('walks to a fret from the nearest landmark', () => {
    expect(walkFromLandmark(6, 3).map((s) => s.fret)).toEqual([0, 1, 3]);
    // Fret 8 is closer to 12: E(12) D(10) C(8).
    expect(walkFromLandmark(6, 8).map((s) => s.fret)).toEqual([12, 10, 8]);
    expect(walkFromLandmark(6, 13).map((s) => s.fret)).toEqual([12, 13]);
    // Accidentals end the walk on the target itself.
    expect(walkFromLandmark(5, 1).map((s) => [s.fret, noteName(s.pc)])).toEqual([
      [0, 'A'],
      [1, 'A♯'],
    ]);
  });
});
