import { useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react';

export type MarkerKind = 'target' | 'correct' | 'wrong' | 'focus' | 'note' | 'soft' | 'hint' | 'heat';

export interface Marker {
  string: number;
  fret: number;
  label?: string;
  kind?: MarkerKind;
  /** Custom colours for heat maps. */
  fill?: string;
  ink?: string;
  pulse?: boolean;
  /** Drawn smaller, e.g. sharps and flats next to the natural notes. */
  small?: boolean;
}

export interface FretboardProps {
  lo: number;
  hi: number;
  markers?: Marker[];
  /** Strings drawn at full strength; the rest fade. Default: all. */
  activeStrings?: number[];
  /** Strings that accept taps. Default: all when onTap is set. */
  tapStrings?: number[];
  onTap?: (string: number, fret: number) => void;
  orientation: 'horizontal' | 'vertical';
  leftHanded?: boolean;
  /** Vertical only: squeeze rows to fit the parent's height (used in drills). */
  fit?: boolean;
  label?: string;
}

const INLAYS = [3, 5, 7, 9, 15, 17, 19, 21];
const DOUBLE = [12, 24];
const STRING_WIDTH: Record<number, number> = { 6: 2.6, 5: 2.2, 4: 1.8, 3: 1.4, 2: 1.1, 1: 0.9 };

function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

export function Fretboard(props: FretboardProps) {
  const { lo, hi, markers = [], orientation, leftHanded = false, fit = false, onTap } = props;
  const [wrapRef, size] = useSize<HTMLDivElement>();
  const vertical = orientation === 'vertical';
  // Squeeze to the parent's height on vertical necks, and on short screens (phones held sideways).
  const fitHeight = fit && (vertical || window.innerHeight < 520);

  const geo = useMemo(() => {
    const W = Math.max(size.w, 200);
    const H = size.h;
    const frets: number[] = [];
    for (let f = lo; f <= hi; f++) frets.push(f);
    // Mild taper so the neck reads like a guitar without making high frets hard to tap.
    const weights = frets.map((f) => (f === 0 ? 0.78 : Math.pow(0.975, f - 1)));
    const wsum = weights.reduce((a, b) => a + b, 0);

    let gap: number; // distance between strings
    let unit: number; // length per weight along the neck
    let alongStart: number;
    let acrossStart: number;
    let width: number;
    let height: number;

    if (!vertical) {
      const padL = 14;
      const padR = 14;
      const length = W - padL - padR;
      unit = length / wsum;
      gap = Math.min(58, Math.max(26, W / 22));
      const top = 10;
      const bottom = 24;
      if (fitHeight && H > 0) gap = Math.max(20, Math.min(gap, (H - top - bottom) / 6));
      else gap = Math.min(gap, Math.max(22, (window.innerHeight * 0.4) / 6));
      alongStart = padL;
      acrossStart = top;
      width = W;
      height = top + gap * 6 + bottom;
    } else {
      const left = 28;
      const right = 12;
      const across = W - left - right;
      gap = Math.min(64, across / 6);
      const extra = across - gap * 6;
      acrossStart = left + extra / 2;
      const top = 8;
      const bottom = 10;
      const minCell = 30;
      let cell = Math.max(36, Math.min(58, gap * 0.95));
      if (fitHeight && H > 0) cell = Math.max(minCell, (H - top - bottom) / wsum);
      unit = cell;
      alongStart = top;
      width = W;
      height = top + unit * wsum + bottom;
    }

    const start: Record<number, number> = {};
    const end: Record<number, number> = {};
    let pos = alongStart;
    frets.forEach((f, i) => {
      start[f] = pos;
      pos += weights[i] * unit;
      end[f] = pos;
    });
    const boardStart = lo === 0 ? end[0] : start[lo];
    const boardEnd = end[hi];

    // Across index: 0 = first drawn string. Horizontal draws string 1 on top; vertical draws string 6 on the left.
    const acrossIndex = (s: number) => {
      const i = vertical ? 6 - s : s - 1;
      return vertical && leftHanded ? 5 - i : i;
    };
    const acrossOf = (s: number) => acrossStart + acrossIndex(s) * gap + gap / 2;
    const mirrorAlong = !vertical && leftHanded;
    const alongXY = (a: number) => (mirrorAlong ? width - a : a);
    /** Neck coordinates → SVG x/y. */
    const xy = (along: number, across: number): [number, number] => (vertical ? [across, along] : [alongXY(along), across]);
    const cellMid = (f: number) => (start[f] + end[f]) / 2;
    const cellLen = (f: number) => end[f] - start[f];
    const minCellLen = Math.min(...frets.map(cellLen));
    const radius = Math.max(9, Math.min(18, Math.min(minCellLen, gap) * 0.36));

    return { width, height, gap, start, end, boardStart, boardEnd, acrossStart, acrossOf, xy, cellMid, cellLen, radius, frets, vertical };
  }, [size.w, size.h, lo, hi, vertical, leftHanded, fitHeight]);

  const { width, height, gap, start, end, boardStart, boardEnd, acrossStart, acrossOf, xy, cellMid, radius, frets } = geo;
  const busyFrets = new Set(markers.map((m) => m.fret));
  const acrossEnd = acrossStart + gap * 6;
  const active = props.activeStrings ?? [1, 2, 3, 4, 5, 6];
  const tapStrings = props.tapStrings ?? [1, 2, 3, 4, 5, 6];

  const rect = (a0: number, a1: number, c0: number, c1: number) => {
    const [x0, y0] = xy(a0, c0);
    const [x1, y1] = xy(a1, c1);
    return { x: Math.min(x0, x1), y: Math.min(y0, y1), width: Math.abs(x1 - x0), height: Math.abs(y1 - y0) };
  };
  const line = (a0: number, c0: number, a1: number, c1: number) => {
    const [x1, y1] = xy(a0, c0);
    const [x2, y2] = xy(a1, c1);
    return { x1, y1, x2, y2 };
  };

  const hit = (e: PointerEvent<SVGSVGElement>) => {
    if (!onTap) return;
    const box = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - box.left;
    const py = e.clientY - box.top;
    let along = geo.vertical ? py : px;
    const across = geo.vertical ? px : py;
    if (!geo.vertical && leftHanded) along = width - along;
    const idx = Math.round((across - acrossStart - gap / 2) / gap);
    if (idx < -0.5 || idx > 5.5 || across < acrossStart - gap * 0.5 || across > acrossEnd + gap * 0.5) return;
    const clampedIdx = Math.max(0, Math.min(5, idx));
    let s: number;
    if (geo.vertical) {
      const i = leftHanded ? 5 - clampedIdx : clampedIdx;
      s = 6 - i;
    } else s = clampedIdx + 1;
    const f = frets.find((fr) => along >= start[fr] && along < end[fr]);
    if (f === undefined || !tapStrings.includes(s)) return;
    e.preventDefault();
    onTap(s, f);
  };

  const numberAt = (f: number) => {
    const [x, y] = geo.vertical ? [acrossStart - 14, cellMid(f)] : xy(cellMid(f), acrossEnd + 15);
    return { x, y };
  };

  return (
    <div ref={wrapRef} className={`fb-wrap ${geo.vertical ? 'fb-vertical' : 'fb-horizontal'} ${fitHeight ? 'fb-fit' : ''}`}>
      {size.w > 0 && (
        <svg
          className={`fretboard ${onTap ? 'tappable' : ''}`}
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={props.label}
          onPointerDown={hit}
        >
          {/* Neck */}
          <rect className="fb-neck" {...rect(boardStart, boardEnd, acrossStart, acrossEnd)} rx={3} />

          {/* Inlays */}
          {frets
            .filter((f) => INLAYS.includes(f) && !busyFrets.has(f))
            .map((f) => {
              const [x, y] = xy(cellMid(f), acrossStart + gap * 3);
              return <circle key={`in${f}`} className="fb-inlay" cx={x} cy={y} r={Math.min(gap, geo.cellLen(f)) * 0.14} />;
            })}
          {frets
            .filter((f) => DOUBLE.includes(f) && !busyFrets.has(f))
            .flatMap((f) =>
              [2, 4].map((k) => {
                const [x, y] = xy(cellMid(f), acrossStart + gap * k);
                return <circle key={`in${f}-${k}`} className="fb-inlay" cx={x} cy={y} r={Math.min(gap, geo.cellLen(f)) * 0.14} />;
              }),
            )}

          {/* Frets and nut */}
          {frets
            .filter((f) => f >= 1)
            .map((f) => (
              <line key={`fr${f}`} className="fb-fret" {...line(end[f], acrossStart, end[f], acrossEnd)} />
            ))}
          {lo === 0 ? (
            <line className="fb-nut" {...line(boardStart, acrossStart - 1, boardStart, acrossEnd + 1)} />
          ) : (
            <line className="fb-fret" {...line(boardStart, acrossStart, boardStart, acrossEnd)} />
          )}

          {/* Strings */}
          {[1, 2, 3, 4, 5, 6].map((s) => (
            <line
              key={`s${s}`}
              className={`fb-string ${active.includes(s) ? '' : 'inactive'}`}
              strokeWidth={STRING_WIDTH[s]}
              {...line(lo === 0 ? start[0] + 4 : boardStart, acrossOf(s), boardEnd, acrossOf(s))}
            />
          ))}

          {/* Fret numbers */}
          {frets.map((f) => {
            const p = numberAt(f);
            const strong = INLAYS.includes(f) || DOUBLE.includes(f) || f === 0;
            return (
              <text key={`n${f}`} className={`fb-num ${strong ? 'strong' : ''}`} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central">
                {f}
              </text>
            );
          })}

          {/* Cell anchors: invisible, let tests and tools address a fret by data-cell="string:fret". */}
          {onTap &&
            tapStrings.flatMap((s) =>
              frets.map((f) => {
                const r = rect(start[f], end[f], acrossOf(s) - gap / 2, acrossOf(s) + gap / 2);
                return <rect key={`c${s}-${f}`} className="fb-cell" data-cell={`${s}:${f}`} {...r} />;
              }),
            )}

          {/* Markers */}
          {markers
            .filter((m) => m.fret >= lo && m.fret <= hi)
            .map((m) => {
              const [x, y] = xy(cellMid(m.fret), acrossOf(m.string));
              const r = m.small ? radius * 0.72 : radius;
              const label = m.label ?? '';
              const fontSize = label.length > 2 ? r * 0.72 : r * 0.95;
              return (
                <g
                  key={`m${m.string}-${m.fret}-${m.kind}`}
                  className={`fb-marker k-${m.kind ?? 'note'} ${m.pulse ? 'pulse' : ''}`}
                  data-cell={`${m.string}:${m.fret}`}
                  data-kind={m.kind ?? 'note'}
                >
                  <circle cx={x} cy={y} r={r} style={m.fill ? { fill: m.fill } : undefined} />
                  {label && (
                    <text x={x} y={y} fontSize={fontSize} textAnchor="middle" dominantBaseline="central" style={m.ink ? { fill: m.ink } : undefined}>
                      {label}
                    </text>
                  )}
                </g>
              );
            })}
        </svg>
      )}
    </div>
  );
}
