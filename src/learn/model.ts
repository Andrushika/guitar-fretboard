import { ALL_PCS, fretsOf, NATURAL_PCS, pcAt } from '../music/notes';

/** name: see a fret, say the note. find: see a note and a string, find the fret. */
export type DrillType = 'name' | 'find';
export const DRILL_TYPES: DrillType[] = ['name', 'find'];

/** What a test covers: which strings, which frets, and whether sharps/flats are in. */
export interface Scope {
  /** 1 = high E … 6 = low E. */
  strings: number[];
  lo: number;
  hi: number;
  accidentals: boolean;
}

export interface DrillConfig {
  type: DrillType;
  scope: Scope;
}

export interface ItemStat {
  /** Attempts. */
  n: number;
  /** Correct attempts. */
  ok: number;
  /** Recent accuracy, exponentially weighted (0–1). */
  acc: number;
  /** Recent response time of correct answers in ms, exponentially weighted. 0 = none yet. */
  time: number;
  /** Last attempt, epoch ms. */
  last: number;
}

export type StatTable = Record<string, ItemStat>;

export const defaultScope = (over: Partial<Scope> = {}): Scope => ({ strings: [6, 5, 4, 3, 2, 1], lo: 0, hi: 12, accidentals: false, ...over });

const pcsFor = (scope: Scope) => (scope.accidentals ? ALL_PCS : NATURAL_PCS);

export const cellKey = (string: number, fret: number) => `${string}:${fret}`;
export const parseCell = (key: string) => {
  const [s, f] = key.split(':').map(Number);
  return { string: s, fret: f };
};

/** Every question a test range can ask. name: one per fret; find: one per (string, note). */
export function itemsFor(type: DrillType, scope: Scope): string[] {
  const pcs = pcsFor(scope);
  const out: string[] = [];
  for (const s of scope.strings) {
    if (type === 'name') {
      for (let f = scope.lo; f <= scope.hi; f++) if (pcs.includes(pcAt(s, f))) out.push(cellKey(s, f));
    } else {
      for (const pc of pcs) if (fretsOf(pc, s, scope.lo, scope.hi).length) out.push(`${s}:${pc}`);
    }
  }
  return out;
}

// ---- stats & mastery -------------------------------------------------------

const ALPHA = 0.35;
export const MAX_MS = 15000;

export function updateStat(prev: ItemStat | undefined, correct: boolean, ms: number, now: number): ItemStat {
  const hit = correct ? 1 : 0;
  const t = Math.min(ms, MAX_MS);
  return {
    n: (prev?.n ?? 0) + 1,
    ok: (prev?.ok ?? 0) + hit,
    acc: prev ? prev.acc * (1 - ALPHA) + hit * ALPHA : hit,
    time: correct ? (prev?.time ? prev.time * (1 - ALPHA) + t * ALPHA : t) : (prev?.time ?? 0),
    last: now,
  };
}

/** How long a fluent answer takes for each drill, as a multiple of the user's target. */
export const TARGET_FACTOR: Record<DrillType, number> = {
  name: 1,
  find: 1.3,
};

/** By number of correct answers: one lucky guess is not knowledge; three is. */
const CONFIDENCE = [0, 0.5, 0.7, 1];

/**
 * 0 = unknown, 1 = fluent. Combines recent accuracy, speed against the target, and
 * confidence (you need three correct answers before an item can count as learned).
 */
export function mastery(s: ItemStat | undefined, targetMs: number, now = Date.now()): number {
  if (!s || s.n === 0) return 0;
  const confidence = CONFIDENCE[Math.min(s.ok, 3)];
  const speed = s.time ? clamp(1 - (0.35 * (s.time - targetMs)) / targetMs, 0.3, 1) : 0.3;
  // Memory fades: after 3 days untouched, lose 1.5% a day (floor 60%), so spots you
  // have not seen in a while turn red again on the map and come up more often.
  const days = (now - s.last) / 86_400_000;
  const retention = days <= 3 ? 1 : Math.max(0.6, 1 - (days - 3) * 0.015);
  return s.acc * speed * confidence * retention;
}

// ---- scheduler -------------------------------------------------------------

interface Relearn {
  key: string;
  due: number;
  stage: 1 | 2;
}

/**
 * Picks the next item. Weak, slow, unseen and long-unseen items come up more often;
 * a missed item comes back after two other questions, then once more a few questions later.
 */
export class Scheduler {
  private q = 0;
  private recent: string[] = [];
  private relearn: Relearn[] = [];

  constructor(
    private items: string[],
    private stat: (key: string) => ItemStat | undefined,
    private targetMs: number,
    private rand: () => number = Math.random,
    private now: () => number = Date.now,
  ) {}

  get size() {
    return this.items.length;
  }

  next(): string {
    this.q++;
    const avoid = this.items.length > 3 ? 2 : this.items.length > 1 ? 1 : 0;
    const blocked = new Set(this.recent.slice(-avoid));
    const due = this.relearn.find((r) => r.due <= this.q && !blocked.has(r.key));
    let pick: string;
    if (due) {
      pick = due.key;
    } else {
      const pool = this.items.filter((k) => !blocked.has(k));
      const weights = pool.map((k) => this.weight(k));
      const total = weights.reduce((a, b) => a + b, 0);
      let r = this.rand() * total;
      pick = pool[pool.length - 1];
      for (let i = 0; i < pool.length; i++) {
        r -= weights[i];
        if (r <= 0) {
          pick = pool[i];
          break;
        }
      }
    }
    this.recent.push(pick);
    if (this.recent.length > 4) this.recent.shift();
    return pick;
  }

  record(key: string, correct: boolean) {
    const idx = this.relearn.findIndex((r) => r.key === key && r.due <= this.q);
    const pending = idx >= 0 ? this.relearn.splice(idx, 1)[0] : undefined;
    if (!correct) {
      this.relearn = this.relearn.filter((r) => r.key !== key);
      this.relearn.push({ key, due: this.q + 3, stage: 1 });
    } else if (pending?.stage === 1) {
      this.relearn.push({ key, due: this.q + 7, stage: 2 });
    }
  }

  weight(key: string): number {
    const s = this.stat(key);
    if (!s || s.n === 0) return 4;
    const m = mastery(s, this.targetMs, this.now());
    const hours = (this.now() - s.last) / 3_600_000;
    return (0.3 + 3 * (1 - m)) * (1 + Math.min(1, hours / 48) * 0.5);
  }
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
