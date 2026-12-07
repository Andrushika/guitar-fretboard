import { useRef, useState, type ReactNode } from 'react';
import { Icon, Segmented, type IconName } from '../components/ui';
import { dayKey, sanitize, useStore } from '../store';

function Row({ icon, label, children }: { icon?: IconName; label: ReactNode; children: ReactNode }) {
  return (
    <div className="setting">
      <span className="setting-label">
        {icon && <Icon name={icon} size={20} />}
        {label}
      </span>
      {children}
    </div>
  );
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className={`switch ${checked ? 'on' : ''}`} onClick={() => onChange(!checked)}>
      <span />
    </button>
  );
}

export function SettingsView() {
  const { data, settings, setSettings, replace, resetStats } = useStore();
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const exportData = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `fretboard-${dayKey()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const importData = async (file: File | undefined) => {
    if (!file) return;
    try {
      const parsed = sanitize(JSON.parse(await file.text()));
      if (!parsed) throw new Error('not ours');
      replace(parsed);
      setMsg({ ok: true, text: 'Imported' });
    } catch {
      setMsg({ ok: false, text: "Can't read that file" });
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div className="page settings">
      <section className="card">
        <Row icon="notes" label="Names">
          <Segmented
            label="Sharps or flats"
            value={settings.accidental}
            onChange={(v) => setSettings({ accidental: v })}
            options={[
              { value: 'sharp', label: 'C♯' },
              { value: 'flat', label: 'D♭' },
              { value: 'both', label: 'C♯/D♭' },
            ]}
          />
        </Row>
        <Row icon="mirror" label="Left-handed">
          <Switch label="Left-handed" checked={settings.leftHanded} onChange={(v) => setSettings({ leftHanded: v })} />
        </Row>
        <Row icon="vertical" label="Neck">
          <Segmented
            label="Neck direction"
            value={settings.orientation}
            onChange={(v) => setSettings({ orientation: v })}
            options={[
              { value: 'auto', label: 'Auto' },
              { value: 'horizontal', label: <Icon name="horizontal" size={20} />, title: 'Horizontal' },
              { value: 'vertical', label: <Icon name="vertical" size={20} />, title: 'Vertical' },
            ]}
          />
        </Row>
        <Row icon="frets" label="Frets">
          <Segmented label="Frets shown" value={settings.exploreFrets} onChange={(v) => setSettings({ exploreFrets: v })} options={[12, 15, 19, 22, 24].map((n) => ({ value: n, label: String(n) }))} />
        </Row>
        <Row icon="auto" label="Theme">
          <Segmented
            label="Theme"
            value={settings.theme}
            onChange={(v) => setSettings({ theme: v })}
            options={[
              { value: 'system', label: 'Auto' },
              { value: 'light', label: <Icon name="sun" size={20} />, title: 'Light' },
              { value: 'dark', label: <Icon name="moon" size={20} />, title: 'Dark' },
            ]}
          />
        </Row>
      </section>

      <section className="card">
        <Row icon="timer" label="Speed">
          <Segmented
            label="Target answer time"
            value={settings.targetMs}
            onChange={(v) => setSettings({ targetMs: v })}
            options={[1500, 2500, 4000].map((ms) => ({ value: ms, label: `${ms / 1000}s` }))}
          />
        </Row>
        <Row icon="list" label="Round">
          <Segmented label="Questions per round" value={settings.roundLength} onChange={(v) => setSettings({ roundLength: v })} options={[10, 20, 40].map((n) => ({ value: n, label: String(n) }))} />
        </Row>
      </section>

      <section className="card">
        <div className="button-row">
          <button type="button" className="btn" onClick={exportData} title="Save your progress to a file">
            <Icon name="download" size={18} /> Export
          </button>
          <button type="button" className="btn" onClick={() => fileRef.current?.click()} title="Load progress from a file">
            <Icon name="upload" size={18} /> Import
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => importData(e.target.files?.[0])} />
          {!confirm ? (
            <button type="button" className="btn danger-outline" onClick={() => setConfirm(true)} title="Erase all progress">
              <Icon name="trash" size={18} /> Reset
            </button>
          ) : (
            <span className="confirm">
              <button
                type="button"
                className="btn danger"
                onClick={() => {
                  resetStats();
                  setConfirm(false);
                  setMsg({ ok: true, text: 'Progress erased' });
                }}
              >
                <Icon name="trash" size={18} /> Erase all?
              </button>
              <button type="button" className="btn ghost" onClick={() => setConfirm(false)} aria-label="Cancel">
                <Icon name="close" size={18} />
              </button>
            </span>
          )}
        </div>
        {msg && (
          <p className={`msg ${msg.ok ? 'ok-text' : 'bad'}`} role="status">
            {msg.text}
          </p>
        )}
      </section>
    </div>
  );
}
