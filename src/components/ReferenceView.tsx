import React, { useState } from 'react';
import { Play, Volume2 } from 'lucide-react';
import {
  ChordSpec,
  getProgressionMidiVoicings,
  MAJOR_PROGRESSIONS,
  MINOR_PROGRESSIONS,
  ProgressionQuality,
  TwoFiveOne,
  VOICING_STYLES,
  VoicingStyle,
} from '../theory/music';
import { synth } from '../audio/synth';
import { PianoKeyboard } from './PianoKeyboard';

interface ReferenceViewProps {
  soundEnabled: boolean;
  voicing: VoicingStyle;
  onVoicingChange: (v: VoicingStyle) => void;
}

export const ReferenceView: React.FC<ReferenceViewProps> = ({
  soundEnabled,
  voicing,
  onVoicingChange,
}) => {
  const [quality, setQuality] = useState<ProgressionQuality>('major');
  const [activeProg, setActiveProg] = useState<TwoFiveOne>(MAJOR_PROGRESSIONS[0]);
  const [activeChordIdx, setActiveChordIdx] = useState<number>(0);
  const [playingIdx, setPlayingIdx] = useState<number | null>(null);

  const list = quality === 'major' ? MAJOR_PROGRESSIONS : MINOR_PROGRESSIONS;
  const activeChord: ChordSpec = activeProg.chords[activeChordIdx];
  const activeVoicings = getProgressionMidiVoicings(activeProg, voicing);
  const previewMidi = activeVoicings[activeChordIdx];

  const handlePlayProgression = (prog: TwoFiveOne, styleOverride?: VoicingStyle) => {
    setActiveProg(prog);
    const voicings = getProgressionMidiVoicings(prog, styleOverride ?? voicing);
    if (soundEnabled) {
      synth.playProgression(voicings, 760, (idx) => {
        setPlayingIdx(idx);
        if (idx !== null) {
          setActiveChordIdx(idx);
        }
      });
    } else {
      setActiveChordIdx(0);
    }
  };

  const handlePlaySingleChord = (prog: TwoFiveOne, chordIdx: number) => {
    synth.stopScheduled();
    setPlayingIdx(null);
    setActiveProg(prog);
    setActiveChordIdx(chordIdx);
    if (soundEnabled) {
      const voicings = getProgressionMidiVoicings(prog, voicing);
      synth.playChord(voicings[chordIdx], 1.3, 18);
    }
  };

  return (
    <div className="reference-layout">
      {/* Live Chord Inspector + Piano */}
      <section className="card-panel ref-inspector">
        <div className="ref-inspector-header">
          <div>
            <span className="muted">Chord Voicing Preview</span>
            <h2 className="mono">
              {activeChord.displaySymbol}{' '}
              <span className="muted" style={{ fontSize: '0.95rem', fontWeight: 500 }}>
                ({activeChord.roman}) — {activeChord.noteNames.join(' · ')}
              </span>
            </h2>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div className="segmented">
              {VOICING_STYLES.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  className={voicing === v.id ? 'active' : ''}
                  onClick={() => {
                    onVoicingChange(v.id);
                    handlePlayProgression(activeProg, v.id);
                  }}
                >
                  {v.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => soundEnabled && synth.playChord(previewMidi, 1.3, 18)}
              disabled={!soundEnabled}
            >
              <Volume2 size={14} />
              <span>Play</span>
            </button>
          </div>
        </div>
        <PianoKeyboard
          highlightNotes={previewMidi.map((n) => {
            let m = n;
            while (m < 48) m += 12;
            while (m > 71) m -= 12;
            return m;
          })}
          soundEnabled={soundEnabled}
          readonly
          compact
        />
      </section>

      {/* All 12 Keys Table */}
      <section className="card-panel">
        <div className="panel-header">
          <div>
            <h2>All 12 Keys — 2-5-1 Reference</h2>
            <p className="muted">
              Click any chord to inspect its voicing, or hit Play to hear the progression.
            </p>
          </div>
          <div className="segmented">
            <button
              type="button"
              className={quality === 'major' ? 'active' : ''}
              onClick={() => {
                setQuality('major');
                setActiveProg(MAJOR_PROGRESSIONS[0]);
                setActiveChordIdx(0);
              }}
            >
              Major
            </button>
            <button
              type="button"
              className={quality === 'minor' ? 'active' : ''}
              onClick={() => {
                setQuality('minor');
                setActiveProg(MINOR_PROGRESSIONS[0]);
                setActiveChordIdx(0);
              }}
            >
              Minor
            </button>
          </div>
        </div>

        <div className="ref-table-wrap">
          <table className="ref-table">
            <thead>
              <tr>
                <th>Key</th>
                <th>{quality === 'major' ? 'ii7' : 'iiø7'}</th>
                <th>V7</th>
                <th>{quality === 'major' ? 'Imaj7' : 'im7'}</th>
                <th className="col-action">Listen</th>
              </tr>
            </thead>
            <tbody>
              {list.map((prog) => {
                const isRowActive = activeProg.id === prog.id;
                return (
                  <tr key={prog.id} className={isRowActive ? 'is-active-row' : ''}>
                    <td className="ref-key-cell">{prog.label}</td>
                    {prog.chords.map((chord, idx) => {
                      const isChordSelected = isRowActive && activeChordIdx === idx;
                      const isPlaying = isRowActive && playingIdx === idx;
                      return (
                        <td key={chord.degree}>
                          <button
                            type="button"
                            className={`ref-chord-btn mono ${isChordSelected ? 'is-selected' : ''} ${
                              isPlaying ? 'is-playing' : ''
                            }`}
                            onClick={() => handlePlaySingleChord(prog, idx)}
                          >
                            <span className="ref-sym">{chord.displaySymbol}</span>
                            <span className="ref-notes">{chord.noteNames.join(' ')}</span>
                          </button>
                        </td>
                      );
                    })}
                    <td className="col-action">
                      <button
                        type="button"
                        className="btn-ghost btn-sm"
                        onClick={() => handlePlayProgression(prog)}
                        title={`Play ${prog.label} 2-5-1`}
                      >
                        <Play size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
