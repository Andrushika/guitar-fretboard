import type { CSSProperties, ReactNode } from 'react';
import { isNatural, noteName, type Accidental } from '../music/notes';

export type IconName =
  | 'show'
  | 'test'
  | 'settings'
  | 'close'
  | 'play'
  | 'again'
  | 'next'
  | 'check'
  | 'cross'
  | 'download'
  | 'upload'
  | 'trash'
  | 'sun'
  | 'moon'
  | 'auto'
  | 'sound'
  | 'mirror'
  | 'horizontal'
  | 'vertical'
  | 'timer'
  | 'notes'
  | 'name'
  | 'find'
  | 'strings'
  | 'frets'
  | 'list'
  | 'mute';

export function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  const p = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  const dot = (cx: number, cy: number, r = 2.3) => <circle cx={cx} cy={cy} r={r} fill="currentColor" stroke="none" />;
  const strings = <path d="M3 7h18M3 12h18M3 17h18" opacity=".4" />;
  switch (name) {
    case 'show':
      return (
        <svg {...p}>
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case 'test':
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="8.5" />
          <circle cx="12" cy="12" r="4.5" />
          {dot(12, 12, 1.3)}
        </svg>
      );
    case 'settings':
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
        </svg>
      );
    case 'close':
    case 'cross':
      return (
        <svg {...p}>
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      );
    case 'play':
      return (
        <svg {...p}>
          <path d="M8 5l11 7-11 7z" fill="currentColor" />
        </svg>
      );
    case 'again':
      return (
        <svg {...p}>
          <path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" />
          <path d="M3.5 4v5h5" />
        </svg>
      );
    case 'next':
      return (
        <svg {...p}>
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      );
    case 'check':
      return (
        <svg {...p}>
          <path d="M5 12.5l4.5 4.5L19 7" />
        </svg>
      );
    case 'download':
      return (
        <svg {...p}>
          <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
        </svg>
      );
    case 'upload':
      return (
        <svg {...p}>
          <path d="M12 16V5M7 10l5-5 5 5M5 20h14" />
        </svg>
      );
    case 'trash':
      return (
        <svg {...p}>
          <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
        </svg>
      );
    case 'sun':
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      );
    case 'moon':
      return (
        <svg {...p}>
          <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
        </svg>
      );
    case 'auto':
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="8" />
          <path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" />
        </svg>
      );
    case 'sound':
      return (
        <svg {...p}>
          <path d="M4 9h4l5-4v14l-5-4H4z" />
          <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />
        </svg>
      );
    case 'mute':
      return (
        <svg {...p}>
          <path d="M4 9h4l5-4v14l-5-4H4z" />
          <path d="M16.5 9.5l5 5M21.5 9.5l-5 5" />
        </svg>
      );
    case 'mirror':
      return (
        <svg {...p}>
          <path d="M12 3v18" strokeDasharray="2 2.5" />
          <path d="M9 7l-5 5 5 5zM15 7l5 5-5 5z" />
        </svg>
      );
    case 'horizontal':
      return (
        <svg {...p}>
          <rect x="2.5" y="7" width="19" height="10" rx="1.5" />
          <path d="M7.5 7v10M12 7v10M16.5 7v10" opacity=".6" />
        </svg>
      );
    case 'vertical':
      return (
        <svg {...p}>
          <rect x="7" y="2.5" width="10" height="19" rx="1.5" />
          <path d="M7 7.5h10M7 12h10M7 16.5h10" opacity=".6" />
        </svg>
      );
    case 'timer':
      return (
        <svg {...p}>
          <circle cx="12" cy="13.5" r="7.5" />
          <path d="M12 9.5v4l2.5 2M9.5 2.5h5" />
        </svg>
      );
    case 'notes':
      return (
        <svg {...p}>
          <path d="M9 18V5.5l11-2.5v12.5" />
          <circle cx="6.5" cy="18" r="2.5" />
          <circle cx="17.5" cy="15.5" r="2.5" />
        </svg>
      );
    case 'name':
      return (
        <svg {...p}>
          {strings}
          <circle cx="12" cy="12" r="6" />
          <path d="M10.2 10.4a1.9 1.9 0 1 1 2.6 1.7c-.5.3-.8.6-.8 1.1M12 15.4v.1" />
        </svg>
      );
    case 'find':
      return (
        <svg {...p}>
          <path d="M3 17l3-10 3 10M4 13.5h4" />
          <path d="M12 12h5M15 9.5l2.5 2.5-2.5 2.5" />
          {dot(20.5, 12, 1.8)}
        </svg>
      );
    case 'strings':
      return (
        <svg {...p}>
          <path d="M3 5h18" strokeWidth={1.1} />
          <path d="M3 9.7h18" strokeWidth={1.4} />
          <path d="M3 14.3h18" strokeWidth={1.8} />
          <path d="M3 19h18" strokeWidth={2.3} />
        </svg>
      );
    case 'frets':
      return (
        <svg {...p}>
          <path d="M3.5 4v16" strokeWidth={2.8} />
          <path d="M9.5 4v16M15 4v16M20 4v16" />
        </svg>
      );
    case 'list':
      return (
        <svg {...p}>
          <path d="M9 6h11M9 12h11M9 18h11" />
          {dot(4.5, 6, 1.4)}
          {dot(4.5, 12, 1.4)}
          {dot(4.5, 18, 1.4)}
        </svg>
      );
  }
}

export function Segmented<T extends string | number>(props: {
  value: T;
  options: { value: T; label: ReactNode; title?: string }[];
  onChange: (v: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div className={`segmented ${props.className ?? ''}`} role="radiogroup" aria-label={props.label}>
      {props.options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={o.value === props.value}
          aria-label={o.title}
          title={o.title}
          className={o.value === props.value ? 'on' : ''}
          onClick={() => props.onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Progress({ value, label }: { value: number; label?: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className="progress-fill" style={{ width: `${pct}%` }} />
    </div>
  );
}

export type PadState = 'correct' | 'wrong' | 'answer' | 'on';

/** Twelve notes laid out like a piano octave: naturals below, sharps/flats in the gaps above. */
export function NotePad(props: {
  naturalOnly: boolean;
  accidental: Accidental;
  onPick: (pc: number) => void;
  states?: Partial<Record<number, PadState>>;
  disabled?: boolean;
  compact?: boolean;
}) {
  const naturals = [0, 2, 4, 5, 7, 9, 11];
  const blacks: { pc: number; col: number }[] = [
    { pc: 1, col: 2 },
    { pc: 3, col: 4 },
    { pc: 6, col: 8 },
    { pc: 8, col: 10 },
    { pc: 10, col: 12 },
  ];
  const btn = (pc: number, style: CSSProperties, cls: string) => {
    const st = props.states?.[pc];
    const label =
      !isNatural(pc) && props.accidental === 'both' ? (
        <>
          <span>{noteName(pc, 'sharp')}</span>
          <span>{noteName(pc, 'flat')}</span>
        </>
      ) : (
        noteName(pc, props.accidental)
      );
    return (
      <button
        key={pc}
        type="button"
        className={`pad-key ${cls} ${st ? `st-${st}` : ''}`}
        data-pc={pc}
        style={style}
        disabled={props.disabled}
        aria-pressed={st === 'on' ? true : undefined}
        onClick={() => props.onPick(pc)}
      >
        {label}
      </button>
    );
  };
  return (
    <div className={`notepad ${props.naturalOnly ? 'naturals' : ''} ${props.compact ? 'compact' : ''}`}>
      {!props.naturalOnly && blacks.map((b) => btn(b.pc, { gridColumn: `${b.col} / span 2`, gridRow: 1 }, 'black'))}
      {naturals.map((pc, i) => btn(pc, { gridColumn: `${i * 2 + 1} / span 2`, gridRow: props.naturalOnly ? 1 : 2 }, 'white'))}
    </div>
  );
}

/** Guitar notation writes strings as circled numbers. */
export const circled = (n: number) => '①②③④⑤⑥'[n - 1] ?? String(n);

/** A labelled on/off switch that looks like a chip with a tick box. */
export function Check(props: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode; title?: string }) {
  return (
    <button type="button" role="checkbox" aria-checked={props.checked} title={props.title} className={`check-chip ${props.checked ? 'on' : ''}`} onClick={() => props.onChange(!props.checked)}>
      <span className="check-box" aria-hidden>
        {props.checked && <Icon name="check" size={14} />}
      </span>
      {props.children}
    </button>
  );
}

/** Sound on/off, the same everywhere. */
export function SoundToggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" className={`icon-btn sound-btn ${on ? '' : 'off'}`} aria-pressed={on} aria-label="Sound" title={on ? 'Sound on' : 'Sound off'} onClick={() => onChange(!on)}>
      <Icon name={on ? 'sound' : 'mute'} />
    </button>
  );
}
