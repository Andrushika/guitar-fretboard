import { describe, expect, it } from 'vitest';
import { defaultScope, itemsFor, mastery, Scheduler, updateStat, type ItemStat } from './model';

const seq = (values: number[]) => {
  let i = 0;
  return () => values[i++ % values.length];
};
const learned = (ms = 1000) => updateStat(updateStat(updateStat(undefined, true, ms, 0), true, ms, 0), true, ms, 0);

describe('test range', () => {
  it('lists the natural notes of one string', () => {
    expect(itemsFor('name', defaultScope({ strings: [6] }))).toEqual(['6:0', '6:1', '6:3', '6:5', '6:7', '6:8', '6:10', '6:12']);
  });

  it('respects the fret range', () => {
    expect(itemsFor('name', defaultScope({ strings: [5], lo: 5, hi: 8 }))).toEqual(['5:5', '5:7', '5:8']);
  });

  it('counts the whole neck', () => {
    expect(itemsFor('name', defaultScope({ accidentals: true }))).toHaveLength(6 * 13);
    expect(itemsFor('find', defaultScope({ accidentals: true }))).toHaveLength(6 * 12);
  });

  it('only asks to find notes that exist in range', () => {
    // String 1, frets 0–3: E F F♯ G.
    expect(itemsFor('find', defaultScope({ strings: [1], lo: 0, hi: 3 }))).toEqual(['1:4', '1:5', '1:7']);
  });
});

describe('stats', () => {
  it('needs three correct answers before a spot counts as learned', () => {
    let s: ItemStat | undefined;
    const levels: number[] = [];
    for (let i = 0; i < 3; i++) {
      s = updateStat(s, true, 1000, 0);
      levels.push(mastery(s, 2500, 0));
    }
    expect(levels[0]).toBeLessThan(0.8);
    expect(levels[1]).toBeLessThan(levels[2]);
    expect(levels[2]).toBe(1);
  });

  it('penalises slow answers', () => {
    expect(mastery(learned(7000), 2500, 0)).toBeLessThan(mastery(learned(1000), 2500, 0));
  });

  it('fades after two weeks without practice', () => {
    expect(mastery(learned(), 2500, 2 * 86_400_000)).toBe(1);
    expect(mastery(learned(), 2500, 17 * 86_400_000)).toBeLessThan(0.8);
    expect(mastery(learned(), 2500, 365 * 86_400_000)).toBeCloseTo(0.6);
  });
});

describe('scheduler', () => {
  it('brings a missed item back after two other questions', () => {
    const s = new Scheduler(['a', 'b', 'c', 'd', 'e'], () => undefined, 2500, seq([0.01, 0.3, 0.5, 0.7, 0.9]));
    const first = s.next();
    s.record(first, false);
    const following = [s.next(), s.next(), s.next()];
    expect(following.slice(0, 2)).not.toContain(first);
    expect(following[2]).toBe(first);
  });

  it('never repeats the previous item when there is a choice', () => {
    const s = new Scheduler(['a', 'b'], () => undefined, 2500);
    let prev = s.next();
    for (let i = 0; i < 50; i++) {
      const cur = s.next();
      expect(cur).not.toBe(prev);
      prev = cur;
    }
  });

  it('favours weak items over learned ones', () => {
    const bad = updateStat(updateStat(undefined, false, 9000, 0), false, 9000, 0);
    const s = new Scheduler(['good', 'bad'], (k) => (k === 'good' ? learned(800) : bad), 2500, Math.random, () => 0);
    expect(s.weight('bad')).toBeGreaterThan(s.weight('good') * 5);
  });
});
