import { useState } from 'react';
import { playNote, unlockAudio } from '../audio/synth';
import { Fretboard, type Marker } from '../components/Fretboard';
import { Check, SoundToggle } from '../components/ui';
import { isNatural, midiAt, noteName, pcAt } from '../music/notes';
import { useStore } from '../store';

/**
 * The whole neck with every note name. Turn names off to quiz yourself: tapping a fret then shows
 * just that one. Turn sharps and flats off to see only the seven natural notes.
 */
export function ShowView({ orientation }: { orientation: 'horizontal' | 'vertical' }) {
  const { settings, setSettings } = useStore();
  const [tapped, setTapped] = useState<{ string: number; fret: number } | null>(null);
  const { showNames, showAccidentals, accidental } = settings;
  const hi = settings.exploreFrets;

  const markers: Marker[] = [];
  for (const s of [1, 2, 3, 4, 5, 6])
    for (let f = 0; f <= hi; f++) {
      const pc = pcAt(s, f);
      const label = noteName(pc, accidental);
      const natural = isNatural(pc);
      if (tapped?.string === s && tapped.fret === f) markers.push({ string: s, fret: f, kind: 'focus', label });
      else if (showNames && (natural || showAccidentals)) markers.push({ string: s, fret: f, kind: natural ? 'note' : 'soft', label, small: !natural });
    }

  return (
    <div className="page show" onPointerDown={unlockAudio}>
      <div className="toolbar-row">
        <Check checked={showNames} onChange={(v) => setSettings({ showNames: v })} title="Show note names">
          Notes
        </Check>
        <Check checked={showAccidentals} onChange={(v) => setSettings({ showAccidentals: v })} title="Show sharps and flats">
          ♯♭
        </Check>
        <SoundToggle on={settings.sound} onChange={(v) => setSettings({ sound: v })} />
      </div>
      <div className="board-card">
        <Fretboard
          lo={0}
          hi={hi}
          orientation={orientation}
          leftHanded={settings.leftHanded}
          markers={markers}
          onTap={(s, f) => {
            setTapped(tapped?.string === s && tapped.fret === f ? null : { string: s, fret: f });
            if (settings.sound) playNote(midiAt(s, f));
          }}
          label="Fretboard"
        />
      </div>
    </div>
  );
}
