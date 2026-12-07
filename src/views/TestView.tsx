import { Fretboard, type Marker } from '../components/Fretboard';
import { Check, Icon, Segmented, SoundToggle, type IconName } from '../components/ui';
import { cellKey, itemsFor, mastery, TARGET_FACTOR, type DrillConfig, type DrillType, type ItemStat, type Scope } from '../learn/model';
import { isNatural, noteName, pcAt } from '../music/notes';
import { useStore } from '../store';

export const DRILL_ICON: Record<DrillType, IconName> = { name: 'name', find: 'find' };
const FRETS = Array.from({ length: 25 }, (_, i) => i);

/** Bad → good in the app's own colours; neutral when never practised. */
function heat(m: number | null) {
  if (m === null) return { fill: 'var(--heat-none)', ink: 'var(--heat-none-ink)' };
  return { fill: `color-mix(in oklch, var(--good) ${Math.round(m * 100)}%, var(--bad))`, ink: '#fff' };
}

/** Pick what to be tested on (strings, frets, sharps/flats), see how well you know it, start. */
export function TestView({ orientation, onStart }: { orientation: 'horizontal' | 'vertical'; onStart: (c: DrillConfig) => void }) {
  const { data, settings, setSettings } = useStore();
  const type = settings.testType;
  const scope = settings.testScope;
  const setScope = (patch: Partial<Scope>) => setSettings({ testScope: { ...scope, ...patch } });
  const table = data.stats[type];
  const target = settings.targetMs * TARGET_FACTOR[type];

  const toggleString = (n: number) => {
    const has = scope.strings.includes(n);
    if (has && scope.strings.length === 1) return;
    setScope({ strings: has ? scope.strings.filter((x) => x !== n) : [...scope.strings, n].sort((a, b) => b - a) });
  };

  // The test range on the neck, coloured by how well you know each spot.
  const statAt = (s: number, f: number): ItemStat | undefined => (type === 'name' ? table[cellKey(s, f)] : table[`${s}:${pcAt(s, f)}`]);
  const markers: Marker[] = [];
  for (const s of scope.strings)
    for (let f = scope.lo; f <= scope.hi; f++) {
      const pc = pcAt(s, f);
      if (!scope.accidentals && !isNatural(pc)) continue;
      const st = statAt(s, f);
      const { fill, ink } = heat(st ? mastery(st, target) : null);
      markers.push({ string: s, fret: f, kind: 'heat', fill, ink, label: noteName(pc, settings.accidental) });
    }

  return (
    <div className="page test">
      <Segmented
        label="Drill"
        className="mode-tabs"
        value={type}
        onChange={(v) => setSettings({ testType: v })}
        options={[
          { value: 'name', label: <><Icon name="name" size={20} /> Name</>, title: 'See a fret, name the note' },
          { value: 'find', label: <><Icon name="find" size={20} /> Find</>, title: 'See a note, find the fret' },
        ]}
      />

      <div className="toolbar-row">
        <span className="labelled" title="Strings">
          <Icon name="strings" size={20} />
          <span className="segmented strings" role="group" aria-label="Strings">
            {[6, 5, 4, 3, 2, 1].map((n) => (
              <button key={n} type="button" className={scope.strings.includes(n) ? 'on' : ''} aria-pressed={scope.strings.includes(n)} title={`String ${n}`} onClick={() => toggleString(n)}>
                {n}
              </button>
            ))}
          </span>
        </span>
        <span className="labelled" title="Frets">
          <Icon name="frets" size={20} />
          <span className="fret-range">
            <select aria-label="From fret" value={scope.lo} onChange={(e) => setScope({ lo: Math.min(Number(e.target.value), scope.hi - 1) })}>
              {FRETS.slice(0, 24).map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
            <span aria-hidden>–</span>
            <select aria-label="To fret" value={scope.hi} onChange={(e) => setScope({ hi: Math.max(Number(e.target.value), scope.lo + 1) })}>
              {FRETS.slice(1).map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </span>
        </span>
        <Check checked={scope.accidentals} onChange={(v) => setScope({ accidentals: v })} title="Include sharps and flats">
          ♯♭
        </Check>
        <SoundToggle on={settings.sound} onChange={(v) => setSettings({ sound: v })} />
      </div>

      <div className="board-card">
        <Fretboard
          lo={0}
          hi={Math.max(12, scope.hi)}
          orientation={orientation}
          leftHanded={settings.leftHanded}
          activeStrings={scope.strings}
          markers={markers}
          onTap={(s) => toggleString(s)}
          label="Test range. Green: you know it. Red: shaky. Grey: not tested yet. Tap a string to add or drop it."
        />
        <div className="heat-legend" aria-hidden>
          <span style={{ background: 'var(--heat-none)' }} /> new
          <span style={{ background: heat(0).fill }} /> shaky
          <span style={{ background: heat(1).fill }} /> solid
        </div>
      </div>

      <div className="start-bar">
        <span />
        <button type="button" className="btn primary start-btn" disabled={!itemsFor(type, scope).length} onClick={() => onStart({ type, scope })}>
          <Icon name="play" /> Start
        </button>
      </div>
    </div>
  );
}
