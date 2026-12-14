import React from 'react';
import { Accidental, NotatedChord } from '../theory/twoFiveOrNot';
import { SpelledMelodyEvent } from '../theory/realbookSnippets';

interface LeadSheetStaffProps {
  chord1: NotatedChord;
  chord2: NotatedChord;
  melody1: SpelledMelodyEvent[];
  melody2: SpelledMelodyEvent[];
  activeMeasure?: 0 | 1 | null;
  showChords?: boolean;
  standardLabel?: string | null;
}

const LINE_GAP = 13;
const STEP_PX = LINE_GAP / 2; // 6.5px per diatonic step
// Treble staff: bottom line E4 (step 30) at y = 122, top line F5 (step 38) at y = 70
const TREBLE_BOTTOM_Y = 122;
const TREBLE_BOTTOM_STEP = 30; // E4
const MIDDLE_LINE_STEP = 34; // B4

function trebleY(step: number): number {
  return TREBLE_BOTTOM_Y - (step - TREBLE_BOTTOM_STEP) * STEP_PX;
}

function accidentalGlyph(acc: Accidental): string {
  if (acc === '#') return '♯';
  if (acc === 'b') return '♭';
  return '';
}

function getLedgerYs(step: number): number[] {
  const ys: number[] = [];
  if (step <= TREBLE_BOTTOM_STEP - 2) {
    for (let s = TREBLE_BOTTOM_STEP - 2; s >= step; s -= 2) {
      ys.push(trebleY(s));
    }
  } else if (step >= TREBLE_BOTTOM_STEP + 10) {
    for (let s = TREBLE_BOTTOM_STEP + 10; s <= step; s += 2) {
      ys.push(trebleY(s));
    }
  }
  return ys;
}

export const LeadSheetStaff: React.FC<LeadSheetStaffProps> = ({
  chord1,
  chord2,
  melody1,
  melody2,
  activeMeasure = null,
  showChords = true,
  standardLabel = null,
}) => {
  const staffLeft = 24;
  const staffRight = 556;
  const midBarX = 324;

  const lineYs = [0, 1, 2, 3, 4].map((i) => TREBLE_BOTTOM_Y - i * LINE_GAP);

  const measures: {
    chord: NotatedChord;
    melody: SpelledMelodyEvent[];
    startX: number;
    endX: number;
  }[] = [
    { chord: chord1, melody: melody1, startX: 112, endX: midBarX - 18 },
    { chord: chord2, melody: melody2, startX: midBarX + 26, endX: staffRight - 24 },
  ];

  return (
    <div className="sheet-wrap lead-sheet-wrap">
      {standardLabel && <div className="lead-sheet-caption">{standardLabel}</div>}
      <svg
        viewBox="0 0 580 166"
        className="sheet-svg lead-sheet-svg"
        role="img"
        aria-label="Two-bar jazz lead sheet excerpt"
      >
        {/* Active measure highlight */}
        {activeMeasure !== null && (
          <rect
            x={activeMeasure === 0 ? 96 : midBarX + 4}
            y={20}
            width={activeMeasure === 0 ? midBarX - 100 : staffRight - midBarX - 12}
            height={128}
            rx={10}
            fill="rgba(232, 184, 91, 0.08)"
          />
        )}

        {/* Staff 5 lines */}
        {lineYs.map((y) => (
          <line
            key={y}
            x1={staffLeft}
            y1={y}
            x2={staffRight}
            y2={y}
            stroke="rgba(255,255,255,0.22)"
            strokeWidth={1}
          />
        ))}

        {/* Left barline */}
        <line
          x1={staffLeft}
          y1={lineYs[4]}
          x2={staffLeft}
          y2={lineYs[0]}
          stroke="rgba(255,255,255,0.4)"
          strokeWidth={1.5}
        />

        {/* Mid barline */}
        <line
          x1={midBarX}
          y1={lineYs[4]}
          x2={midBarX}
          y2={lineYs[0]}
          stroke="rgba(255,255,255,0.32)"
          strokeWidth={1.3}
        />

        {/* Final double barline */}
        <line
          x1={staffRight - 6}
          y1={lineYs[4]}
          x2={staffRight - 6}
          y2={lineYs[0]}
          stroke="rgba(255,255,255,0.32)"
          strokeWidth={1.2}
        />
        <line
          x1={staffRight}
          y1={lineYs[4]}
          x2={staffRight}
          y2={lineYs[0]}
          stroke="rgba(255,255,255,0.58)"
          strokeWidth={3}
        />

        {/* Treble Clef */}
        <text
          x={34}
          y={121}
          fontSize={68}
          fill="rgba(255,255,255,0.8)"
          className="clef-glyph"
        >
          𝄞
        </text>

        {/* 4/4 Time Signature */}
        <text
          x={78}
          y={94}
          fontSize={22}
          fontWeight={700}
          fill="rgba(255,255,255,0.65)"
          textAnchor="middle"
          className="mono"
        >
          4
        </text>
        <text
          x={78}
          y={119}
          fontSize={22}
          fontWeight={700}
          fill="rgba(255,255,255,0.65)"
          textAnchor="middle"
          className="mono"
        >
          4
        </text>

        {/* Measures */}
        {measures.map((m, mIdx) => {
          const isPlaying = activeMeasure === mIdx;
          const noteColor = isPlaying ? '#e8b85b' : '#f3f4f6';
          const chordColor = isPlaying ? '#e8b85b' : '#f3f4f6';
          const width = m.endX - m.startX;

          let beatCursor = 0;

          return (
            <g key={mIdx}>
              {/* Chord symbol above beat 1 */}
              {showChords && (
                <text
                  x={m.startX - 4}
                  y={42}
                  fontSize={22}
                  fontWeight={700}
                  fill={chordColor}
                  className="mono"
                >
                  {m.chord.displaySymbol}
                </text>
              )}

              {/* Melody notes */}
              {m.melody.map((ev, nIdx) => {
                const beatPos = beatCursor;
                beatCursor += ev.beats;

                if (!ev.spelled) return null;

                const x = m.startX + (beatPos / 4) * width + 10;
                const y = trebleY(ev.spelled.diatonicStep);
                const ledgers = getLedgerYs(ev.spelled.diatonicStep);
                const isHollow = ev.beats >= 2;
                const isWhole = ev.beats >= 4;
                const isDotted = ev.beats === 1.5 || ev.beats === 3;
                const isEighth = ev.beats === 0.5;
                const stemUp = ev.spelled.diatonicStep < MIDDLE_LINE_STEP;
                const stemX = stemUp ? x + 5.8 : x - 5.8;
                const stemY2 = stemUp ? y - 34 : y + 34;

                return (
                  <g key={`${mIdx}-${nIdx}`}>
                    {/* Ledger lines */}
                    {ledgers.map((ly) => (
                      <line
                        key={ly}
                        x1={x - 11}
                        y1={ly}
                        x2={x + 11}
                        y2={ly}
                        stroke="rgba(255,255,255,0.4)"
                        strokeWidth={1.1}
                      />
                    ))}

                    {/* Accidental */}
                    {ev.spelled.accidental && (
                      <text
                        x={x - 15}
                        y={y + 6}
                        fontSize={18}
                        fill={noteColor}
                        textAnchor="middle"
                      >
                        {accidentalGlyph(ev.spelled.accidental)}
                      </text>
                    )}

                    {/* Notehead */}
                    <ellipse
                      cx={x}
                      cy={y}
                      rx={6.4}
                      ry={4.6}
                      transform={`rotate(-18 ${x} ${y})`}
                      fill={isHollow ? '#0e1015' : noteColor}
                      stroke={noteColor}
                      strokeWidth={isHollow ? 2.1 : 1}
                    />

                    {/* Augmentation dot */}
                    {isDotted && (
                      <circle cx={x + 11.5} cy={y - 1.5} r={2.2} fill={noteColor} />
                    )}

                    {/* Stem */}
                    {!isWhole && (
                      <line
                        x1={stemX}
                        y1={y}
                        x2={stemX}
                        y2={stemY2}
                        stroke={noteColor}
                        strokeWidth={1.6}
                      />
                    )}

                    {/* Eighth note flag */}
                    {isEighth && (
                      <path
                        d={
                          stemUp
                            ? `M ${stemX} ${stemY2} C ${stemX + 8} ${stemY2 + 6}, ${stemX + 11} ${stemY2 + 15}, ${stemX + 4} ${stemY2 + 22}`
                            : `M ${stemX} ${stemY2} C ${stemX + 8} ${stemY2 - 6}, ${stemX + 11} ${stemY2 - 15}, ${stemX + 4} ${stemY2 - 22}`
                        }
                        fill="none"
                        stroke={noteColor}
                        strokeWidth={1.8}
                        strokeLinecap="round"
                      />
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
    </div>
  );
};
