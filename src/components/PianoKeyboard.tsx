import React from 'react';
import { synth } from '../audio/synth';

interface PianoKeyDef {
  midi: number;
  pc: number;
  label: string;
  isBlack: boolean;
  whiteIndex: number; // position relative to white keys
}

const NOTE_LABELS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const BLACK_PCS = new Set([1, 3, 6, 8, 10]);

// Build 2 octaves: C3 (48) through B4 (71)
function buildKeys(startMidi = 48, numOctaves = 2): PianoKeyDef[] {
  const keys: PianoKeyDef[] = [];
  let whiteIdx = 0;
  for (let i = 0; i < numOctaves * 12; i++) {
    const midi = startMidi + i;
    const pc = midi % 12;
    const isBlack = BLACK_PCS.has(pc);
    keys.push({
      midi,
      pc,
      label: NOTE_LABELS[pc],
      isBlack,
      whiteIndex: isBlack ? whiteIdx - 1 : whiteIdx,
    });
    if (!isBlack) whiteIdx++;
  }
  return keys;
}

const KEYS = buildKeys(48, 2);
const WHITE_KEYS = KEYS.filter((k) => !k.isBlack);
const BLACK_KEYS = KEYS.filter((k) => k.isBlack);

export interface PianoKeyboardProps {
  selectedNotes?: number[];
  highlightNotes?: number[];
  wrongNotes?: number[];
  onKeyPress?: (midi: number, pc: number) => void;
  soundEnabled?: boolean;
  readonly?: boolean;
  compact?: boolean;
  showLabels?: boolean;
}

export const PianoKeyboard: React.FC<PianoKeyboardProps> = ({
  selectedNotes = [],
  highlightNotes = [],
  wrongNotes = [],
  onKeyPress,
  soundEnabled = true,
  readonly = false,
  compact = false,
  showLabels = true,
}) => {
  const selectedSet = new Set(selectedNotes);
  const highlightSet = new Set(highlightNotes);
  const wrongSet = new Set(wrongNotes);

  const handlePress = (key: PianoKeyDef) => {
    if (soundEnabled) {
      synth.playNote(key.midi, 0.9, 0.45);
    }
    if (!readonly && onKeyPress) {
      onKeyPress(key.midi, key.pc);
    }
  };

  const whiteCount = WHITE_KEYS.length; // 14

  return (
    <div
      className={`piano-wrap ${compact ? 'piano-compact' : ''} ${readonly ? 'piano-readonly' : ''}`}
      role="group"
      aria-label="Interactive Piano Keyboard"
    >
      <div className="piano-keys">
        {/* White keys */}
        {WHITE_KEYS.map((k) => {
          const isSelected = selectedSet.has(k.midi);
          const isHighlight = highlightSet.has(k.midi);
          const isWrong = wrongSet.has(k.midi);
          const classes = [
            'piano-key',
            'piano-white',
            isSelected ? 'is-selected' : '',
            isHighlight ? 'is-highlight' : '',
            isWrong ? 'is-wrong' : '',
          ]
            .filter(Boolean)
            .join(' ');

          return (
            <button
              key={k.midi}
              type="button"
              className={classes}
              onMouseDown={(e) => {
                e.preventDefault();
                handlePress(k);
              }}
              aria-label={`${k.label}${Math.floor(k.midi / 12) - 1}`}
            >
              {showLabels && (
                <span className="piano-key-label">
                  {k.label}
                  {k.pc === 0 ? <sub className="octave-num">{Math.floor(k.midi / 12) - 1}</sub> : null}
                </span>
              )}
            </button>
          );
        })}

        {/* Black keys positioned accurately over white key boundaries */}
        {BLACK_KEYS.map((k) => {
          const leftPercent = ((k.whiteIndex + 1) / whiteCount) * 100;
          const isSelected = selectedSet.has(k.midi);
          const isHighlight = highlightSet.has(k.midi);
          const isWrong = wrongSet.has(k.midi);
          const classes = [
            'piano-key',
            'piano-black',
            isSelected ? 'is-selected' : '',
            isHighlight ? 'is-highlight' : '',
            isWrong ? 'is-wrong' : '',
          ]
            .filter(Boolean)
            .join(' ');

          return (
            <button
              key={k.midi}
              type="button"
              className={classes}
              style={{ left: `${leftPercent}%` }}
              onMouseDown={(e) => {
                e.preventDefault();
                handlePress(k);
              }}
              aria-label={`${k.label}${Math.floor(k.midi / 12) - 1}`}
            >
              {showLabels && (isSelected || isHighlight || isWrong) && (
                <span className="piano-black-label">{k.label}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
