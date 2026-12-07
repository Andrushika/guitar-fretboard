import { useMemo, useRef, useState } from 'react';
import { playBuzz, playNote } from '../audio/synth';
import { Fretboard, type Marker } from '../components/Fretboard';
import { circled, NotePad, type PadState } from '../components/ui';
import { parseCell } from '../learn/model';
import { fretsOf, midiAt, noteLabel, noteName, pcAt, walkFromLandmark } from '../music/notes';
import { useStore } from '../store';
import { Big, DrillFrame, Feedback, noteFromKey, secs, useKeys, useLater, useNextKey, WalkHint, type DrillProps } from './common';

// ---------------------------------------------------------------------------
// Name: a dot appears, pick its name.
// ---------------------------------------------------------------------------

export function NameDrill({ item, config, orientation, onResult, onNext }: DrillProps) {
  const { settings } = useStore();
  const { string, fret } = parseCell(item);
  const pc = pcAt(string, fret);
  const scope = config.scope;
  const acc = settings.accidental;
  const t0 = useRef(performance.now());
  const later = useLater();
  const [answer, setAnswer] = useState<{ pick: number; correct: boolean; ms: number } | null>(null);

  const pick = (p: number) => {
    if (answer) return;
    const ms = performance.now() - t0.current;
    const correct = p === pc;
    setAnswer({ pick: p, correct, ms });
    onResult({ correct, ms, label: `${circled(string)} ${fret} · ${noteLabel(pc, acc)}` });
    if (settings.sound) playNote(midiAt(string, fret));
    if (correct) later(onNext, 650);
  };

  useNextKey(!!answer && !answer.correct, onNext);
  useKeys((e) => {
    const p = noteFromKey(e);
    if (p !== null) {
      e.preventDefault();
      pick(p);
    }
  });

  const markers: Marker[] = [];
  if (answer && !answer.correct)
    for (const s of walkFromLandmark(string, fret)) if (s.fret !== fret) markers.push({ string, fret: s.fret, kind: 'hint', label: noteName(s.pc, acc) });
  markers.push({ string, fret, kind: answer ? 'correct' : 'target', label: answer ? noteName(pc, acc) : '?', pulse: !answer });

  const states: Partial<Record<number, PadState>> = {};
  if (answer) {
    states[pc] = answer.correct ? 'correct' : 'answer';
    if (!answer.correct) states[answer.pick] = 'wrong';
  }

  return (
    <DrillFrame
      vertical={orientation === 'vertical'}
      answer={String(pc)}
      board={<Fretboard lo={scope.lo} hi={scope.hi} orientation={orientation} leftHanded={settings.leftHanded} fit activeStrings={scope.strings} markers={markers} />}
      foot={
        <>
          <Feedback state={!answer ? 'idle' : answer.correct ? 'correct' : 'wrong'} onNext={answer && !answer.correct ? onNext : undefined}>
            {answer?.correct ? secs(answer.ms) : answer ? <WalkHint string={string} fret={fret} acc={acc} /> : null}
          </Feedback>
          <NotePad naturalOnly={!scope.accidentals} accidental={acc} onPick={pick} states={states} disabled={!!answer} />
        </>
      }
    />
  );
}

// ---------------------------------------------------------------------------
// Find: a note and a string, tap the fret.
// ---------------------------------------------------------------------------

export function FindDrill({ item, config, orientation, onResult, onNext }: DrillProps) {
  const { settings } = useStore();
  const [s, pcStr] = item.split(':');
  const string = Number(s);
  const pc = Number(pcStr);
  const scope = config.scope;
  const acc = settings.accidental;
  const valid = useMemo(() => fretsOf(pc, string, scope.lo, scope.hi), [pc, string, scope.lo, scope.hi]);
  const t0 = useRef(performance.now());
  const later = useLater();
  const answered = useRef(false);
  const [answer, setAnswer] = useState<{ fret: number; correct: boolean; ms: number } | null>(null);

  const finish = (fret: number, correct: boolean) => {
    if (answered.current) return;
    answered.current = true;
    const ms = performance.now() - t0.current;
    setAnswer({ fret, correct, ms });
    onResult({ correct, ms, label: `${noteLabel(pc, acc)} ${circled(string)}` });
    if (settings.sound) {
      playNote(midiAt(string, fret));
      if (!correct) playBuzz();
    }
    if (correct) later(onNext, 650);
  };

  useNextKey(!!answer && !answer.correct, onNext);

  const markers: Marker[] = [];
  if (answer && !answer.correct)
    for (const st of walkFromLandmark(string, valid[0])) if (!valid.includes(st.fret)) markers.push({ string, fret: st.fret, kind: 'hint', label: noteName(st.pc, acc) });
  if (answer) {
    for (const f of valid) markers.push({ string, fret: f, kind: 'correct', label: noteName(pc, acc) });
    if (!answer.correct) markers.push({ string, fret: answer.fret, kind: 'wrong', label: noteName(pcAt(string, answer.fret), acc) });
  }

  return (
    <DrillFrame
      vertical={orientation === 'vertical'}
      answer={valid.map((f) => `${string}:${f}`).join(',')}
      prompt={
        <Big
          sub={
            <span className="string-badge" title={`String ${string}`}>
              {string}
            </span>
          }
        >
          {noteLabel(pc, acc)}
        </Big>
      }
      board={
        <Fretboard
          lo={scope.lo}
          hi={scope.hi}
          orientation={orientation}
          leftHanded={settings.leftHanded}
          fit
          activeStrings={[string]}
          tapStrings={answer ? [] : [string]}
          onTap={(_s, f) => finish(f, valid.includes(f))}
          markers={markers}
        />
      }
      foot={
        <Feedback state={!answer ? 'idle' : answer.correct ? 'correct' : 'wrong'} onNext={answer && !answer.correct ? onNext : undefined}>
          {answer?.correct ? secs(answer.ms) : answer ? <WalkHint string={string} fret={valid[0]} acc={acc} /> : null}
        </Feedback>
      }
    />
  );
}
