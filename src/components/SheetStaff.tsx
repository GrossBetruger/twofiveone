import React from 'react';
import { Accidental, NotatedChord, SpelledNote } from '../theory/twoFiveOrNot';

interface SheetStaffProps {
  chord1: NotatedChord;
  chord2: NotatedChord;
  activeMeasure?: 0 | 1 | null;
  revealSymbols?: boolean;
}

const LINE_GAP = 12;
const STEP_PX = LINE_GAP / 2; // 6px per diatonic step

// Treble staff: bottom line E4 (step 30) at y = 106, top line F5 (step 38) at y = 58
const TREBLE_BOTTOM_Y = 106;
const TREBLE_BOTTOM_STEP = 30; // E4

// Bass staff: bottom line G2 (step 18) at y = 198, top line A3 (step 26) at y = 150
const BASS_BOTTOM_Y = 198;
const BASS_BOTTOM_STEP = 18; // G2

function trebleY(step: number): number {
  return TREBLE_BOTTOM_Y - (step - TREBLE_BOTTOM_STEP) * STEP_PX;
}

function bassY(step: number): number {
  return BASS_BOTTOM_Y - (step - BASS_BOTTOM_STEP) * STEP_PX;
}

function accidentalGlyph(acc: Accidental): string {
  if (acc === '#') return '♯';
  if (acc === 'b') return '♭';
  if (acc === '##') return '𝄪';
  if (acc === 'bb') return '𝄫';
  return '';
}

interface PositionedNote {
  note: SpelledNote;
  x: number;
  y: number;
  accX?: number;
}

function layoutChordColumn(
  notes: SpelledNote[],
  baseX: number,
  yFn: (step: number) => number
): PositionedNote[] {
  const sorted = [...notes].sort((a, b) => a.diatonicStep - b.diatonicStep);
  const positioned: PositionedNote[] = [];

  // Offset upper note of any diatonic 2nd to the right (standard engraving)
  let lastShifted = false;
  for (let i = 0; i < sorted.length; i++) {
    const n = sorted[i];
    const isSecondAbovePrev: boolean =
      i > 0 && n.diatonicStep - sorted[i - 1].diatonicStep === 1 && !lastShifted;
    const x = isSecondAbovePrev ? baseX + 13 : baseX;
    lastShifted = isSecondAbovePrev;
    positioned.push({ note: n, x, y: yFn(n.diatonicStep) });
  }

  // Place accidentals without vertical overlap (top-down column assignment)
  const accColumns: number[][] = []; // each column stores y positions already used
  for (let i = positioned.length - 1; i >= 0; i--) {
    const p = positioned[i];
    if (!p.note.accidental) continue;

    let colIdx = 0;
    while (
      accColumns[colIdx] &&
      accColumns[colIdx].some((usedY) => Math.abs(usedY - p.y) < 18)
    ) {
      colIdx++;
    }
    if (!accColumns[colIdx]) accColumns[colIdx] = [];
    accColumns[colIdx].push(p.y);
    p.accX = baseX - 18 - colIdx * 12;
  }

  return positioned;
}

function getLedgerLineYs(
  notes: SpelledNote[],
  minStaffStep: number,
  maxStaffStep: number,
  yFn: (step: number) => number
): number[] {
  const steps = new Set<number>();
  for (const n of notes) {
    if (n.diatonicStep < minStaffStep - 1) {
      for (let s = minStaffStep - 2; s >= n.diatonicStep; s -= 2) {
        steps.add(s);
      }
    } else if (n.diatonicStep > maxStaffStep + 1) {
      for (let s = maxStaffStep + 2; s <= n.diatonicStep; s += 2) {
        steps.add(s);
      }
    }
  }
  return Array.from(steps).map(yFn);
}

const NoteHead: React.FC<{ x: number; y: number; color: string }> = ({ x, y, color }) => (
  <g transform={`translate(${x}, ${y})`}>
    {/* Crisp whole-note oval */}
    <ellipse cx={0} cy={0} rx={7.2} ry={5.1} fill="none" stroke={color} strokeWidth={2.1} />
    <ellipse
      cx={0}
      cy={0}
      rx={4.1}
      ry={2.8}
      fill="none"
      stroke={color}
      strokeWidth={1.1}
      transform="rotate(-22)"
    />
  </g>
);

export const SheetStaff: React.FC<SheetStaffProps> = ({
  chord1,
  chord2,
  activeMeasure = null,
  revealSymbols = false,
}) => {
  const staffLeft = 36;
  const staffRight = 492;
  const midBarX = 290;
  const chordXs: [number, number] = [192, 390];
  const chords: [NotatedChord, NotatedChord] = [chord1, chord2];

  const trebleLineYs = [0, 1, 2, 3, 4].map((i) => TREBLE_BOTTOM_Y - i * LINE_GAP);
  const bassLineYs = [0, 1, 2, 3, 4].map((i) => BASS_BOTTOM_Y - i * LINE_GAP);

  return (
    <div className="sheet-wrap">
      <svg
        viewBox="0 0 520 232"
        className="sheet-svg"
        role="img"
        aria-label="Two chords displayed on a grand staff"
      >
        {/* Subtle active measure highlight */}
        {activeMeasure !== null && (
          <rect
            x={activeMeasure === 0 ? 112 : midBarX + 4}
            y={38}
            width={activeMeasure === 0 ? midBarX - 116 : staffRight - midBarX - 12}
            height={178}
            rx={10}
            fill="rgba(232, 184, 91, 0.08)"
          />
        )}

        {/* Grand Staff Left Barline & Brace */}
        <line
          x1={staffLeft}
          y1={trebleLineYs[4]}
          x2={staffLeft}
          y2={bassLineYs[0]}
          stroke="rgba(255,255,255,0.38)"
          strokeWidth={1.5}
        />
        <path
          d={`M ${staffLeft - 4} ${trebleLineYs[4]} C ${staffLeft - 17} ${trebleLineYs[4] + 24}, ${staffLeft - 8} 118, ${staffLeft - 18} 128 C ${staffLeft - 8} 138, ${staffLeft - 17} ${bassLineYs[0] - 24}, ${staffLeft - 4} ${bassLineYs[0]}`}
          fill="none"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth={2}
          strokeLinecap="round"
        />

        {/* Treble 5 lines */}
        {trebleLineYs.map((y) => (
          <line
            key={`t-${y}`}
            x1={staffLeft}
            y1={y}
            x2={staffRight}
            y2={y}
            stroke="rgba(255,255,255,0.22)"
            strokeWidth={1}
          />
        ))}

        {/* Bass 5 lines */}
        {bassLineYs.map((y) => (
          <line
            key={`b-${y}`}
            x1={staffLeft}
            y1={y}
            x2={staffRight}
            y2={y}
            stroke="rgba(255,255,255,0.22)"
            strokeWidth={1}
          />
        ))}

        {/* Mid measure barline */}
        <line
          x1={midBarX}
          y1={trebleLineYs[4]}
          x2={midBarX}
          y2={bassLineYs[0]}
          stroke="rgba(255,255,255,0.28)"
          strokeWidth={1.2}
        />

        {/* Final double barline */}
        <line
          x1={staffRight - 6}
          y1={trebleLineYs[4]}
          x2={staffRight - 6}
          y2={bassLineYs[0]}
          stroke="rgba(255,255,255,0.3)"
          strokeWidth={1.2}
        />
        <line
          x1={staffRight}
          y1={trebleLineYs[4]}
          x2={staffRight}
          y2={bassLineYs[0]}
          stroke="rgba(255,255,255,0.55)"
          strokeWidth={3}
        />

        {/* Treble & Bass Clef Glyphs */}
        <text
          x={50}
          y={104}
          fontSize={64}
          fill="rgba(255,255,255,0.78)"
          className="clef-glyph"
        >
          𝄞
        </text>
        <text
          x={50}
          y={192}
          fontSize={46}
          fill="rgba(255,255,255,0.78)"
          className="clef-glyph"
        >
          𝄢
        </text>

        {/* Render Chords 1 and 2 */}
        {chords.map((chord, mIdx) => {
          const cx = chordXs[mIdx];
          const isPlaying = activeMeasure === mIdx;
          const color = isPlaying ? '#e8b85b' : '#f3f4f6';

          const treblePositioned = layoutChordColumn(chord.trebleNotes, cx, trebleY);
          const bassPositioned = layoutChordColumn([chord.bassNote], cx, bassY);

          const trebleLedgers = getLedgerLineYs(
            chord.trebleNotes,
            TREBLE_BOTTOM_STEP,
            TREBLE_BOTTOM_STEP + 8,
            trebleY
          );
          const bassLedgers = getLedgerLineYs(
            [chord.bassNote],
            BASS_BOTTOM_STEP,
            BASS_BOTTOM_STEP + 8,
            bassY
          );

          return (
            <g key={mIdx}>
              {/* Revealed Chord Symbol above staff */}
              {revealSymbols && (
                <text
                  x={cx}
                  y={28}
                  textAnchor="middle"
                  fontSize={16}
                  fontWeight={700}
                  fill={isPlaying ? '#e8b85b' : '#f3f4f6'}
                  className="mono"
                >
                  {chord.displaySymbol}
                </text>
              )}

              {/* Treble Ledger Lines */}
              {trebleLedgers.map((ly) => (
                <line
                  key={`tl-${mIdx}-${ly}`}
                  x1={cx - 13}
                  y1={ly}
                  x2={cx + 15}
                  y2={ly}
                  stroke="rgba(255,255,255,0.38)"
                  strokeWidth={1.1}
                />
              ))}

              {/* Bass Ledger Lines */}
              {bassLedgers.map((ly) => (
                <line
                  key={`bl-${mIdx}-${ly}`}
                  x1={cx - 13}
                  y1={ly}
                  x2={cx + 13}
                  y2={ly}
                  stroke="rgba(255,255,255,0.38)"
                  strokeWidth={1.1}
                />
              ))}

              {/* Treble Notes & Accidentals */}
              {treblePositioned.map((p, idx) => (
                <g key={`tn-${mIdx}-${idx}`}>
                  {p.note.accidental && p.accX !== undefined && (
                    <text
                      x={p.accX}
                      y={p.y + 6}
                      fontSize={18}
                      fill={color}
                      textAnchor="middle"
                    >
                      {accidentalGlyph(p.note.accidental)}
                    </text>
                  )}
                  <NoteHead x={p.x} y={p.y} color={color} />
                </g>
              ))}

              {/* Bass Note & Accidental */}
              {bassPositioned.map((p, idx) => (
                <g key={`bn-${mIdx}-${idx}`}>
                  {p.note.accidental && p.accX !== undefined && (
                    <text
                      x={p.accX}
                      y={p.y + 6}
                      fontSize={18}
                      fill={color}
                      textAnchor="middle"
                    >
                      {accidentalGlyph(p.note.accidental)}
                    </text>
                  )}
                  <NoteHead x={p.x} y={p.y} color={color} />
                </g>
              ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
};
