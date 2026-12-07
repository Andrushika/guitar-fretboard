import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react';
import { defaultScope, DRILL_TYPES, updateStat, type DrillType, type Scope, type StatTable } from './learn/model';
import type { Accidental } from './music/notes';

export interface Settings {
  /** Show page: note names on / off, sharps and flats on / off. */
  showNames: boolean;
  showAccidentals: boolean;
  /** Test page: last drill and range, so it opens where you left off. */
  testType: DrillType;
  testScope: Scope;
  accidental: Accidental;
  leftHanded: boolean;
  orientation: 'auto' | 'horizontal' | 'vertical';
  exploreFrets: number;
  sound: boolean;
  theme: 'system' | 'light' | 'dark';
  targetMs: number;
  roundLength: number;
}

export interface AppData {
  version: 1;
  settings: Settings;
  stats: Record<DrillType, StatTable>;
  /** Answers per local day, 'YYYY-MM-DD' → count. */
  days: Record<string, number>;
  /** Correct answers per local day, for the accuracy line. */
  daysOk: Record<string, number>;
}

const STORAGE_KEY = 'fretboard-memory:v1';

export const defaultSettings = (): Settings => ({
  showNames: true,
  showAccidentals: true,
  testType: 'name',
  testScope: defaultScope(),
  accidental: 'sharp',
  leftHanded: false,
  orientation: 'auto',
  exploreFrets: 15,
  sound: true,
  theme: 'system',
  targetMs: 2500,
  roundLength: 20,
});

const emptyStats = () => Object.fromEntries(DRILL_TYPES.map((t) => [t, {}])) as Record<DrillType, StatTable>;

export const freshData = (settings = defaultSettings()): AppData => ({
  version: 1,
  settings,
  stats: emptyStats(),
  days: {},
  daysOk: {},
});

/** Accepts anything and returns valid data, or null when it is not ours. */
export function sanitize(raw: unknown): AppData | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<AppData>;
  if (r.version !== 1 || typeof r.stats !== 'object' || !r.stats) return null;
  const base = freshData();
  const stats = emptyStats();
  for (const t of DRILL_TYPES) {
    const table = (r.stats as Record<string, unknown>)[t];
    if (!table || typeof table !== 'object') continue;
    for (const [k, v] of Object.entries(table as Record<string, unknown>)) {
      const s = v as Record<string, unknown>;
      if (s && ['n', 'ok', 'acc', 'time', 'last'].every((f) => typeof s[f] === 'number' && Number.isFinite(s[f])))
        stats[t][k] = { n: s.n as number, ok: s.ok as number, acc: s.acc as number, time: s.time as number, last: s.last as number };
    }
  }
  const numMap = (m: unknown) =>
    Object.fromEntries(Object.entries((m && typeof m === 'object' ? m : {}) as Record<string, unknown>).filter(([, v]) => typeof v === 'number')) as Record<
      string,
      number
    >;
  const savedSettings = (r.settings && typeof r.settings === 'object' ? r.settings : {}) as Record<string, unknown>;
  const settings = { ...base.settings };
  for (const k of Object.keys(settings) as (keyof Settings)[])
    if (typeof savedSettings[k] === typeof settings[k]) (settings as Record<string, unknown>)[k] = savedSettings[k];
  if (!DRILL_TYPES.includes(settings.testType)) settings.testType = base.settings.testType;
  settings.testScope = validScope(savedSettings.testScope) ?? base.settings.testScope;
  return {
    version: 1,
    settings,
    stats,
    days: numMap(r.days),
    daysOk: numMap(r.daysOk),
  };
}

function validScope(raw: unknown): Scope | null {
  const r = raw as Partial<Scope> | undefined;
  if (!r || !Array.isArray(r.strings) || typeof r.lo !== 'number' || typeof r.hi !== 'number' || typeof r.accidentals !== 'boolean') return null;
  const strings = r.strings.filter((n) => [1, 2, 3, 4, 5, 6].includes(n));
  if (!strings.length || r.lo < 0 || r.hi > 24 || r.lo >= r.hi) return null;
  return { strings, lo: r.lo, hi: r.hi, accidentals: r.accidentals };
}

function load(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return sanitize(JSON.parse(raw)) ?? freshData();
  } catch {
    /* private mode or corrupt data: start fresh */
  }
  return freshData();
}

export const dayKey = (t = Date.now()) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

type Action =
  | { type: 'settings'; patch: Partial<Settings> }
  | { type: 'record'; drill: DrillType; item: string; correct: boolean; ms: number; now: number }
  | { type: 'replace'; data: AppData }
  | { type: 'resetStats' };

function reducer(state: AppData, a: Action): AppData {
  switch (a.type) {
    case 'settings':
      return { ...state, settings: { ...state.settings, ...a.patch } };
    case 'record': {
      const table = state.stats[a.drill];
      const day = dayKey(a.now);
      return {
        ...state,
        stats: { ...state.stats, [a.drill]: { ...table, [a.item]: updateStat(table[a.item], a.correct, a.ms, a.now) } },
        days: { ...state.days, [day]: (state.days[day] ?? 0) + 1 },
        daysOk: { ...state.daysOk, [day]: (state.daysOk[day] ?? 0) + (a.correct ? 1 : 0) },
      };
    }
    case 'replace':
      return a.data;
    case 'resetStats':
      return freshData(state.settings);
  }
}

interface Ctx {
  data: AppData;
  settings: Settings;
  setSettings: (patch: Partial<Settings>) => void;
  record: (drill: DrillType, item: string, correct: boolean, ms: number) => void;
  replace: (data: AppData) => void;
  resetStats: () => void;
}

const StoreContext = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, dispatch] = useReducer(reducer, undefined, load);
  const saveTimer = useRef<number | undefined>(undefined);
  const dataRef = useRef(data);
  dataRef.current = data;

  useEffect(() => {
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch {
        /* storage full or blocked: keep working in memory */
      }
    }, 250);
  }, [data]);

  // Flush when the tab is hidden, so closing the app right after an answer keeps it.
  useEffect(() => {
    const flush = () => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(dataRef.current));
      } catch {
        /* ignore */
      }
    };
    const onVis = () => document.visibilityState === 'hidden' && flush();
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pagehide', flush);
    };
  }, []);

  const setSettings = useCallback((patch: Partial<Settings>) => dispatch({ type: 'settings', patch }), []);
  const record = useCallback(
    (drill: DrillType, item: string, correct: boolean, ms: number) => dispatch({ type: 'record', drill, item, correct, ms, now: Date.now() }),
    [],
  );
  const replace = useCallback((d: AppData) => dispatch({ type: 'replace', data: d }), []);
  const resetStats = useCallback(() => dispatch({ type: 'resetStats' }), []);

  const value = useMemo(
    () => ({ data, settings: data.settings, setSettings, record, replace, resetStats }),
    [data, setSettings, record, replace, resetStats],
  );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Ctx {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore outside StoreProvider');
  return ctx;
}
