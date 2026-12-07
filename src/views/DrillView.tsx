import { useCallback, useMemo, useRef, useState, type ReactElement } from 'react';
import { unlockAudio } from '../audio/synth';
import { Icon, Progress, SoundToggle } from '../components/ui';
import { secs, type DrillProps, type DrillResult } from '../drills/common';
import { FindDrill, NameDrill } from '../drills/NoteDrills';
import { itemsFor, Scheduler, TARGET_FACTOR, type DrillConfig, type DrillType } from '../learn/model';
import { useStore } from '../store';
import { DRILL_ICON } from './TestView';

const DRILLS: Record<DrillType, (p: DrillProps) => ReactElement> = { name: NameDrill, find: FindDrill };

interface Row extends DrillResult {
  item: string;
}

/** One round of questions, then a summary. */
export function DrillView(props: { config: DrillConfig; orientation: 'horizontal' | 'vertical'; onExit: () => void }) {
  const { config } = props;
  const { data, settings, setSettings, record } = useStore();
  const items = useMemo(() => itemsFor(config.type, config.scope), [config]);
  const statsRef = useRef(data.stats[config.type]);
  statsRef.current = data.stats[config.type];
  const target = settings.targetMs * TARGET_FACTOR[config.type];
  const scheduler = useMemo(() => new Scheduler(items, (k) => statsRef.current[k], target), [items, target]);
  const length = settings.roundLength;

  const [q, setQ] = useState(0);
  const qRef = useRef(0);
  const [turn, setTurn] = useState(0);
  const [item, setItem] = useState(() => scheduler.next());
  const [rows, setRows] = useState<Row[]>([]);
  const [finished, setFinished] = useState(false);
  const itemRef = useRef(item);
  itemRef.current = item;

  const onResult = useCallback(
    (r: DrillResult) => {
      const it = itemRef.current;
      record(config.type, it, r.correct, r.ms);
      scheduler.record(it, r.correct);
      setRows((prev) => [...prev, { ...r, item: it }]);
    },
    [config.type, record, scheduler],
  );

  const onNext = useCallback(() => {
    const cur = qRef.current;
    if (cur + 1 >= length) {
      setFinished(true);
      return;
    }
    qRef.current = cur + 1;
    setItem(scheduler.next());
    setQ(cur + 1);
    setTurn((x) => x + 1);
  }, [length, scheduler]);

  const restart = () => {
    qRef.current = 0;
    setRows([]);
    setFinished(false);
    setItem(scheduler.next());
    setQ(0);
    setTurn((x) => x + 1);
  };

  // Ending early still shows what you did; ending before any answer just leaves.
  const end = () => (rows.length ? setFinished(true) : props.onExit());

  if (finished) return <Summary rows={rows} target={target} onAgain={restart} onExit={props.onExit} />;

  const Drill = DRILLS[config.type];
  return (
    <div className="drill" data-type={config.type} data-item={item} onPointerDown={unlockAudio} onKeyDown={unlockAudio}>
      <header className="drill-head">
        <button type="button" className="icon-btn" onClick={end} aria-label="End round" title="End round">
          <Icon name="close" />
        </button>
        <span className="drill-icon">
          <Icon name={DRILL_ICON[config.type]} />
        </span>
        <div className="drill-progress">
          <Progress value={q / length} label={`${q} of ${length}`} />
        </div>
        <span className="drill-count">
          {Math.min(q + 1, length)}/{length}
        </span>
        <SoundToggle on={settings.sound} onChange={(v) => setSettings({ sound: v })} />
      </header>
      <Drill key={turn} item={item} config={config} orientation={props.orientation} onResult={onResult} onNext={onNext} />
    </div>
  );
}

function median(xs: number[]) {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

function Summary(props: { rows: Row[]; target: number; onAgain: () => void; onExit: () => void }) {
  const { rows } = props;
  const correct = rows.filter((r) => r.correct);
  const med = median(correct.map((r) => r.ms));
  const misses = [...new Set(rows.filter((r) => !r.correct).map((r) => r.label))];
  const slow = [...correct]
    .filter((r) => r.ms > props.target)
    .sort((a, b) => b.ms - a.ms)
    .slice(0, 3);

  return (
    <div className="drill summary">
      <div className="summary-card">
        <div className="stat-row">
          <div className="stat" title="Correct answers">
            <Icon name="check" />
            <span className="stat-value">
              {correct.length}/{rows.length}
            </span>
          </div>
          <div className="stat" title="Typical answer time">
            <Icon name="timer" />
            <span className="stat-value">{med ? secs(med) : '—'}</span>
          </div>
        </div>
        {(misses.length > 0 || slow.length > 0) && (
          <div className="chips" aria-label="To work on">
            {misses.map((m) => (
              <span key={m} className="chip bad">
                <Icon name="cross" size={14} /> {m}
              </span>
            ))}
            {slow.map((r, i) => (
              <span key={`s${i}`} className="chip slow">
                <Icon name="timer" size={14} /> {r.label}
              </span>
            ))}
          </div>
        )}
        <div className="summary-actions">
          <button type="button" className="btn primary" data-action="again" onClick={props.onAgain}>
            <Icon name="again" /> Again
          </button>
          <button type="button" className="btn ghost" data-action="done" onClick={props.onExit} aria-label="Done" title="Done">
            <Icon name="close" />
          </button>
        </div>
      </div>
    </div>
  );
}
