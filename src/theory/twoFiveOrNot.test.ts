import { describe, it, expect } from 'vitest';
import { buildNotatedChord, generateTwoFiveOrNotQuestion } from './twoFiveOrNot';

describe('Two-Five or Not generator & staff notation', () => {
  it('spells chord tones without double accidentals and in playable Grand Staff range', () => {
    const chords = [
      buildNotatedChord('D', 'm7'),
      buildNotatedChord('G', '7'),
      buildNotatedChord('F#', 'm7b5'),
      buildNotatedChord('Gb', 'maj7'),
      buildNotatedChord('Bb', 'm7'),
      buildNotatedChord('Eb', '7'),
    ];

    for (const c of chords) {
      expect(c.trebleNotes).toHaveLength(4);
      expect(c.bassNote.midi).toBeGreaterThanOrEqual(43);
      expect(c.bassNote.midi).toBeLessThanOrEqual(55);
      for (const n of c.trebleNotes) {
        expect(n.accidental).not.toBe('##');
        expect(n.accidental).not.toBe('bb');
        expect(n.midi).toBeGreaterThanOrEqual(58);
        expect(n.midi).toBeLessThanOrEqual(82);
      }
    }
  });

  it('generates valid true 2-5s and genuinely invalid non-2-5s', () => {
    let trueCount = 0;
    let falseCount = 0;

    for (let i = 0; i < 60; i++) {
      const q = generateTwoFiveOrNotQuestion('both');
      const rootDiff = ((q.chord2.rootPc - q.chord1.rootPc) % 12 + 12) % 12;
      const isActuallyTwoFive =
        rootDiff === 5 &&
        (q.chord1.quality === 'm7' || q.chord1.quality === 'm7b5') &&
        q.chord2.quality === '7';

      expect(isActuallyTwoFive).toBe(q.isTwoFive);
      if (q.isTwoFive) trueCount++;
      else falseCount++;
    }

    expect(trueCount).toBeGreaterThan(10);
    expect(falseCount).toBeGreaterThan(10);
  });

  it('keeps chord root accidentals consistent and avoids double accidentals', () => {
    for (let i = 0; i < 120; i++) {
      const q = generateTwoFiveOrNotQuestion('both');
      const roots = [q.chord1.root, q.chord2.root];
      const hasSharpRoot = roots.some((r) => r.includes('#'));
      const hasFlatRoot = roots.some((r) => r.includes('b'));
      expect(hasSharpRoot && hasFlatRoot).toBe(false);

      for (const c of [q.chord1, q.chord2]) {
        for (const n of [c.bassNote, ...c.trebleNotes]) {
          expect(n.accidental).not.toBe('##');
          expect(n.accidental).not.toBe('bb');
        }
      }
    }
  });
});
