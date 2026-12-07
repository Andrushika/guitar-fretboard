import { useEffect, useRef, type ReactNode } from 'react';
import { Icon } from '../components/ui';
import type { DrillConfig } from '../learn/model';
import { letterToPc, mod12, noteName, walkFromLandmark, type Accidental } from '../music/notes';

export interface DrillResult {
  correct: boolean;
  ms: number;
  /** Short tag for the round summary, e.g. "⑥ 8 · C". */
  label: string;
}

export interface DrillProps {
  item: string;
  config: DrillConfig;
  orientation: 'horizontal' | 'vertical';
  onResult: (r: DrillResult) => void;
  onNext: () => void;
}

/** A–G = natural, Shift = sharp, Alt/Option = flat. Uses `code` so layouts and Option-symbols don't matter. */
export function noteFromKey(e: KeyboardEvent): number | null {
  if (e.ctrlKey || e.metaKey) return null;
  const m = /^Key([A-G])$/.exec(e.code);
  if (!m) return null;
  const base = letterToPc(m[1])!;
  if (e.shiftKey) return mod12(base + 1);
  if (e.altKey) return mod12(base - 1);
  return base;
}

export function useKeys(handler: (e: KeyboardEvent) => void) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      ref.current(e);
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);
}

/** Enter / Space moves on after a miss. */
export function useNextKey(active: boolean, onNext: () => void) {
  useKeys((e) => {
    if (active && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      onNext();
    }
  });
}

/** Runs `fn` after `ms` unless the component unmounts first. */
export function useLater() {
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  return (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };
}

export function DrillFrame(props: { prompt?: ReactNode; board: ReactNode; foot: ReactNode; vertical: boolean; answer: string }) {
  return (
    <div className={`drill-body ${props.vertical ? 'is-vertical' : 'is-horizontal'}`} data-answer={props.answer}>
      {props.prompt && <div className="drill-prompt">{props.prompt}</div>}
      <div className="drill-board">{props.board}</div>
      <div className="drill-foot">{props.foot}</div>
    </div>
  );
}

/** One line under the board: ✓ / ✗, the answer, and a Next button after a miss. */
export function Feedback(props: { state: 'idle' | 'correct' | 'wrong' | 'info'; children?: ReactNode; onNext?: () => void }) {
  if (props.state === 'idle') return <div className="feedback idle" />;
  return (
    <div className={`feedback ${props.state}`} role="status" aria-live="polite">
      <div className="feedback-text">
        {props.state !== 'info' && <Icon name={props.state === 'correct' ? 'check' : 'cross'} size={20} />}
        <div className="feedback-body">{props.children}</div>
      </div>
      {props.onNext && (
        <button type="button" className="btn primary next-btn" onClick={props.onNext} autoFocus aria-label="Next">
          <Icon name="next" />
        </button>
      )}
    </div>
  );
}

/** "E 0 → F 1 → G 3": the walk from the nearest open string or fret 12. */
/** "E0 → F1 ⟶ G3": the walk from the nearest open string or fret 12. One-fret steps (E–F, B–C) are drawn short. */
export function WalkHint(props: { string: number; fret: number; acc: Accidental; maxFret?: number }) {
  const steps = walkFromLandmark(props.string, props.fret, props.maxFret);
  return (
    <span className="walk" aria-label="Count from the nearest landmark">
      {steps.map((s, i) => (
        <span key={s.fret} className="walk-step">
          {i > 0 && <span className={`walk-gap ${Math.abs(s.fret - steps[i - 1].fret) === 1 ? 'half' : ''}`} aria-hidden />}
          <b>{noteName(s.pc, props.acc)}</b>
          <small>{s.fret}</small>
        </span>
      ))}
    </span>
  );
}

export const secs = (ms: number) => `${(ms / 1000).toFixed(1)}s`;

/** Big note / chord in the prompt area. */
export function Big({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="big">
      <span className="big-main">{children}</span>
      {sub && <span className="big-sub">{sub}</span>}
    </div>
  );
}
