import { describe, it, expect } from 'vitest';
import {
  MAJOR_PROGRESSIONS,
  MINOR_PROGRESSIONS,
  parseNoteToPc,
  parseChordSymbol,
  checkChordAnswer,
  checkNoteAnswer,
  checkPianoChord,
  generateProgressionChoices,
  generateSingleChordChoices,
  getProgressionMidiVoicings,
} from './music';

describe('TwoFiveOne music theory engine', () => {
  it('defines all 12 major and 12 minor progressions with accurate 2-5-1 intervals', () => {
    expect(MAJOR_PROGRESSIONS).toHaveLength(12);
    expect(MINOR_PROGRESSIONS).toHaveLength(12);

    // Every progression should have ii = key+2, V = key+7, I = key+0
    for (const p of [...MAJOR_PROGRESSIONS, ...MINOR_PROGRESSIONS]) {
      const [ii, v, i] = p.chords;
      expect(ii.rootPc).toBe((p.keyPc + 2) % 12);
      expect(v.rootPc).toBe((p.keyPc + 7) % 12);
      expect(i.rootPc).toBe(p.keyPc);
    }
  });

  it('parses note names including enharmonics and unicode accidentals', () => {
    expect(parseNoteToPc('C')).toBe(0);
    expect(parseNoteToPc('B#')).toBe(0);
    expect(parseNoteToPc('C#')).toBe(1);
    expect(parseNoteToPc('Db')).toBe(1);
    expect(parseNoteToPc('D♭')).toBe(1);
    expect(parseNoteToPc('f♯')).toBe(6);
    expect(parseNoteToPc('Gb')).toBe(6);
    expect(parseNoteToPc('Bb')).toBe(10);
    expect(parseNoteToPc('invalid')).toBeNull();
  });

  it('parses flexible chord notations accurately', () => {
    expect(parseChordSymbol('Dm7')).toEqual({ rootPc: 2, quality: 'm7' });
    expect(parseChordSymbol('D-7')).toEqual({ rootPc: 2, quality: 'm7' });
    expect(parseChordSymbol('Dmin7')).toEqual({ rootPc: 2, quality: 'm7' });
    expect(parseChordSymbol('Cmaj7')).toEqual({ rootPc: 0, quality: 'maj7' });
    expect(parseChordSymbol('CM7')).toEqual({ rootPc: 0, quality: 'maj7' });
    expect(parseChordSymbol('CΔ7')).toEqual({ rootPc: 0, quality: 'maj7' });
    expect(parseChordSymbol('G7')).toEqual({ rootPc: 7, quality: '7' });
    expect(parseChordSymbol('G7b9')).toEqual({ rootPc: 7, quality: '7' });
    expect(parseChordSymbol('G7alt')).toEqual({ rootPc: 7, quality: '7' });
    expect(parseChordSymbol('Dm7b5')).toEqual({ rootPc: 2, quality: 'm7b5' });
    expect(parseChordSymbol('Dø7')).toEqual({ rootPc: 2, quality: 'm7b5' });
    expect(parseChordSymbol('D-7(b5)')).toEqual({ rootPc: 2, quality: 'm7b5' });
  });

  it('validates enharmonic chord and note answers', () => {
    const gbMajor = MAJOR_PROGRESSIONS.find((p) => p.keyName === 'Gb')!;
    expect(checkChordAnswer('Abm7', gbMajor.chords[0])).toBe(true);
    expect(checkChordAnswer('G#m7', gbMajor.chords[0])).toBe(true);
    expect(checkChordAnswer('C#7', gbMajor.chords[1])).toBe(true);
    expect(checkChordAnswer('F#maj7', gbMajor.chords[2])).toBe(true);
    expect(checkChordAnswer('F#m7', gbMajor.chords[2])).toBe(false);

    expect(checkNoteAnswer('F#', gbMajor.chords[2])).toBe(true);
    expect(checkNoteAnswer('Gb', gbMajor.chords[2])).toBe(true);
    expect(checkNoteAnswer('G', gbMajor.chords[2])).toBe(false);
  });

  it('checks piano chord pitch classes across any octave', () => {
    const cMajor = MAJOR_PROGRESSIONS.find((p) => p.keyName === 'C')!;
    const dm7 = cMajor.chords[0]; // D, F, A, C
    expect(checkPianoChord([50, 53, 57, 60], dm7)).toBe(true);
    expect(checkPianoChord([62, 53, 69, 48], dm7)).toBe(true); // inversion/spread
    expect(checkPianoChord([50, 54, 57, 60], dm7)).toBe(false); // F# instead of F
    expect(checkPianoChord([50, 53, 57], dm7)).toBe(false); // missing 7th
  });

  it('generates 4 unique multiple choice options with exactly 1 correct answer', () => {
    for (const p of [MAJOR_PROGRESSIONS[0], MINOR_PROGRESSIONS[3]]) {
      const fullOpts = generateProgressionChoices(p, 'chords');
      expect(fullOpts).toHaveLength(4);
      expect(fullOpts.filter((o) => o.isCorrect)).toHaveLength(1);
      expect(new Set(fullOpts.map((o) => o.label)).size).toBe(4);

      const singleOpts = generateSingleChordChoices(p, 1, 'notes');
      expect(singleOpts).toHaveLength(4);
      expect(singleOpts.filter((o) => o.isCorrect)).toHaveLength(1);
      expect(new Set(singleOpts.map((o) => o.label)).size).toBe(4);
    }
  });

  it('produces smooth, minimal-motion voice-led MIDI voicings for all styles and keys', () => {
    const styles = ['typeA', 'typeB', 'shell', 'close'] as const;
    for (const style of styles) {
      for (const p of [...MAJOR_PROGRESSIONS, ...MINOR_PROGRESSIONS]) {
        const voicings = getProgressionMidiVoicings(p, style);
        expect(voicings).toHaveLength(3);

        // Bass stays in warm low register, RH stays strictly above bass
        for (const [bass, ...rh] of voicings) {
          expect(bass).toBeGreaterThanOrEqual(38);
          expect(bass).toBeLessThanOrEqual(52);
          for (const note of rh) {
            expect(note).toBeGreaterThan(bass);
            expect(note).toBeLessThanOrEqual(84);
          }
        }

        // Right-hand voice leading: every voice moves by at most 2 semitones between chords!
        const rh0 = voicings[0].slice(1);
        const rh1 = voicings[1].slice(1);
        const rh2 = voicings[2].slice(1);
        for (let i = 0; i < rh0.length; i++) {
          expect(Math.abs(rh1[i] - rh0[i])).toBeLessThanOrEqual(2);
          expect(Math.abs(rh2[i] - rh1[i])).toBeLessThanOrEqual(2);
        }
      }
    }
  });
});
