import {
  ChordQuality,
  MAJOR_PROGRESSIONS,
  MINOR_PROGRESSIONS,
  ProgressionQuality,
} from './music';

export type NoteLetter = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';
export type Accidental = '' | '#' | 'b' | '##' | 'bb';

export interface SpelledNote {
  letter: NoteLetter;
  accidental: Accidental;
  octave: number;
  midi: number;
  diatonicStep: number; // C0 = 0, D0 = 1, ..., C4 = 28, E4 = 30, etc.
}

export interface NotatedChord {
  root: string;
  rootPc: number;
  quality: ChordQuality;
  displaySymbol: string;
  bassNote: SpelledNote; // Left hand root (bass clef)
  trebleNotes: SpelledNote[]; // Right hand stacked tones (treble clef)
  allMidi: number[];
}

export interface TwoFiveOrNotQuestion {
  id: number;
  chord1: NotatedChord;
  chord2: NotatedChord;
  isTwoFive: boolean;
  quality: ProgressionQuality;
  explanation: string;
}

const LETTERS: NoteLetter[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NATURAL_PC: Record<NoteLetter, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

const QUALITY_INTERVALS: Record<ChordQuality, number[]> = {
  maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  '7': [0, 4, 7, 10],
  m7b5: [0, 3, 6, 10],
};

// Clean root spellings per pitch class & quality to avoid double accidentals on the staff
const CLEAN_ROOT_BY_PC: Record<number, { flat: string; sharp: string }> = {
  0: { flat: 'C', sharp: 'C' },
  1: { flat: 'Db', sharp: 'C#' },
  2: { flat: 'D', sharp: 'D' },
  3: { flat: 'Eb', sharp: 'D#' },
  4: { flat: 'E', sharp: 'E' },
  5: { flat: 'F', sharp: 'F' },
  6: { flat: 'Gb', sharp: 'F#' },
  7: { flat: 'G', sharp: 'G' },
  8: { flat: 'Ab', sharp: 'G#' },
  9: { flat: 'A', sharp: 'A' },
  10: { flat: 'Bb', sharp: 'A#' },
  11: { flat: 'B', sharp: 'B' },
};

function parseRootSpelling(root: string): { letter: NoteLetter; accidental: Accidental; pc: number } {
  const letter = root[0].toUpperCase() as NoteLetter;
  const accidental = (root.slice(1) || '') as Accidental;
  const offset =
    accidental === '#' ? 1 : accidental === 'b' ? -1 : accidental === '##' ? 2 : accidental === 'bb' ? -2 : 0;
  const pc = (((NATURAL_PC[letter] + offset) % 12) + 12) % 12;
  return { letter, accidental, pc };
}

function makeSpelledNote(letter: NoteLetter, accidental: Accidental, octave: number): SpelledNote {
  const letterIdx = LETTERS.indexOf(letter);
  const offset =
    accidental === '#' ? 1 : accidental === 'b' ? -1 : accidental === '##' ? 2 : accidental === 'bb' ? -2 : 0;
  const midi = (octave + 1) * 12 + NATURAL_PC[letter] + offset;
  const diatonicStep = octave * 7 + letterIdx;
  return { letter, accidental, octave, midi, diatonicStep };
}

function spellFromLetterAndPc(letter: NoteLetter, targetPc: number, targetMidi: number): SpelledNote {
  const nat = NATURAL_PC[letter];
  let diff = ((targetPc - nat) % 12 + 12) % 12;
  if (diff > 6) diff -= 12; // -5..+6 -> -2..+2 for valid chord tones

  const accidental: Accidental =
    diff === 1 ? '#' : diff === -1 ? 'b' : diff === 2 ? '##' : diff === -2 ? 'bb' : '';

  // Determine octave so midi matches targetMidi
  const octave = Math.round((targetMidi - (NATURAL_PC[letter] + diff)) / 12) - 1;
  return makeSpelledNote(letter, accidental, octave);
}

/**
 * Build a properly spelled Grand-Staff chord (bass root + close treble voicing around C4-F5).
 * Preserves the exact root spelling (sharp or flat) so two chords in the same excerpt
 * stay consistent with the key's accidental side — just like real sheet music.
 */
export function buildNotatedChord(
  root: string,
  quality: ChordQuality,
  prevTrebleAvgMidi?: number
): NotatedChord {
  const { letter: rootLetter, accidental: rootAcc, pc: rootPc } = parseRootSpelling(root);
  const rootLetterIdx = LETTERS.indexOf(rootLetter);

  // Bass note in comfortable Bass Clef range: G2 (43) .. F#3 (54)
  let bassOctave = 2;
  let bass = makeSpelledNote(rootLetter, rootAcc, bassOctave);
  if (bass.midi < 43) {
    bassOctave = 3;
    bass = makeSpelledNote(rootLetter, rootAcc, bassOctave);
  }

  const intervals = QUALITY_INTERVALS[quality];
  const degreeOffsets = [0, 2, 4, 6]; // root, 3rd, 5th, 7th letter steps

  // Build candidate inversions in treble clef (starting from root position, 1st, 2nd, 3rd inversion)
  // Pick the inversion whose treble notes sit cleanly in C4..G5 (60..79) and closest to prevTrebleAvgMidi
  const targetCenter = prevTrebleAvgMidi ?? 66; // F#4
  let bestTreble: SpelledNote[] = [];
  let bestScore = Infinity;

  for (let inv = 0; inv < 4; inv++) {
    // Reorder chord tones starting at inversion index `inv`
    const ordered = [0, 1, 2, 3].map((k) => (inv + k) % 4);
    for (const startOctave of [3, 4]) {
      const notes: SpelledNote[] = [];
      let prevMidi = -1;

      for (const toneIdx of ordered) {
        const letter = LETTERS[(rootLetterIdx + degreeOffsets[toneIdx]) % 7];
        const tonePc = (rootPc + intervals[toneIdx]) % 12;
        let midi = (startOctave + 1) * 12 + tonePc;
        if (prevMidi === -1) {
          // Place lowest treble tone near C4..B4
          while (midi < 58) midi += 12;
          while (midi > 71) midi -= 12;
        } else {
          while (midi <= prevMidi) midi += 12;
        }
        prevMidi = midi;
        notes.push(spellFromLetterAndPc(letter, tonePc, midi));
      }

      const avg = notes.reduce((s, n) => s + n.midi, 0) / notes.length;
      const minM = notes[0].midi;
      const maxM = notes[notes.length - 1].midi;
      // Penalize going too low (below C4=60) or too high (above A5=81)
      let penalty = Math.abs(avg - targetCenter);
      if (minM < 60) penalty += (60 - minM) * 3;
      if (maxM > 79) penalty += (maxM - 79) * 3;

      if (penalty < bestScore) {
        bestScore = penalty;
        bestTreble = notes;
      }
    }
  }

  const displaySymbol =
    quality === 'm7b5' ? `${root}ø7` : quality === 'maj7' ? `${root}maj7` : `${root}${quality}`;

  return {
    root,
    rootPc,
    quality,
    displaySymbol,
    bassNote: bass,
    trebleNotes: bestTreble,
    allMidi: [bass.midi, ...bestTreble.map((n) => n.midi)],
  };
}

let nextQuestionId = 1;

export function generateTwoFiveOrNotQuestion(
  qualityFilter: 'major' | 'minor' | 'both' = 'both'
): TwoFiveOrNotQuestion {
  const pool =
    qualityFilter === 'major'
      ? MAJOR_PROGRESSIONS
      : qualityFilter === 'minor'
        ? MINOR_PROGRESSIONS
        : [...MAJOR_PROGRESSIONS, ...MINOR_PROGRESSIONS];

  const base = pool[Math.floor(Math.random() * pool.length)];
  const [ii, v] = base.chords;
  const isTwoFive = Math.random() < 0.5;

  if (isTwoFive) {
    const c1 = buildNotatedChord(ii.root, ii.quality);
    const avg1 = c1.trebleNotes.reduce((s, n) => s + n.midi, 0) / c1.trebleNotes.length;
    const c2 = buildNotatedChord(v.root, v.quality, avg1);

    return {
      id: nextQuestionId++,
      chord1: c1,
      chord2: c2,
      isTwoFive: true,
      quality: base.quality,
      explanation: `${base.quality === 'major' ? 'Major' : 'Minor'} ${ii.roman}–${v.roman} in ${base.label}`,
    };
  }

  // Generate a realistic musical distractor ("Not a 2-5")
  const trapType = Math.floor(Math.random() * 5);
  // Keep both chords on the same accidental side (# or b) as the key
  const preferFlats =
    base.accidentalGroup === 'flat' ||
    (base.accidentalGroup === 'natural' && Math.random() < 0.5);
  const pickRootName = (pc: number) => {
    const n = ((pc % 12) + 12) % 12;
    return preferFlats ? CLEAN_ROOT_BY_PC[n].flat : CLEAN_ROOT_BY_PC[n].sharp;
  };

  const hasDoubleAcc = (chord: NotatedChord) =>
    chord.bassNote.accidental === '##' ||
    chord.bassNote.accidental === 'bb' ||
    chord.trebleNotes.some((n) => n.accidental === '##' || n.accidental === 'bb');

  let c1: NotatedChord;
  let c2: NotatedChord;
  let explanation: string;

  if (trapType === 0 || trapType === 4) {
    // Wrong root movement (e.g., up a 5th instead of up a 4th, or up a 2nd/3rd/tritone)
    const wrongIntervals = [7, 2, 3, 6, 10, 1].sort(() => Math.random() - 0.5);
    c1 = buildNotatedChord(ii.root, ii.quality);
    const avg1 = c1.trebleNotes.reduce((s, n) => s + n.midi, 0) / c1.trebleNotes.length;
    // Pick the first interval whose chord stays clean (no double-sharps / double-flats)
    let picked = buildNotatedChord(pickRootName(ii.rootPc + wrongIntervals[0]), '7', avg1);
    for (const interval of wrongIntervals) {
      const candidate = buildNotatedChord(pickRootName(ii.rootPc + interval), '7', avg1);
      if (!hasDoubleAcc(candidate)) {
        picked = candidate;
        break;
      }
    }
    c2 = picked;
    explanation = `Roots move ${c1.root} → ${c2.root} (not up a 4th / down a 5th)`;
  } else if (trapType === 1) {
    // Wrong first chord quality (dominant 7 or maj7 instead of m7 / ø7)
    const wrongQ: ChordQuality = Math.random() < 0.5 ? '7' : 'maj7';
    const candidate1 = buildNotatedChord(ii.root, wrongQ);
    if (!hasDoubleAcc(candidate1)) {
      c1 = candidate1;
      const avg1 = c1.trebleNotes.reduce((s, n) => s + n.midi, 0) / c1.trebleNotes.length;
      c2 = buildNotatedChord(v.root, '7', avg1);
      explanation = `${c1.displaySymbol} is ${wrongQ === '7' ? 'dominant' : 'major 7'}, not ${ii.roman}`;
    } else {
      // Fallback for sharp roots like D# where D#7/D#maj7 has double sharps: make V minor 7 instead
      c1 = buildNotatedChord(ii.root, ii.quality);
      const avg1 = c1.trebleNotes.reduce((s, n) => s + n.midi, 0) / c1.trebleNotes.length;
      c2 = buildNotatedChord(v.root, 'm7', avg1);
      explanation = `${c2.displaySymbol} is minor 7, not V7`;
    }
  } else if (trapType === 2) {
    // Wrong second chord quality (e.g., m7 or maj7 instead of dominant 7)
    const wrongQ: ChordQuality = Math.random() < 0.5 ? 'm7' : 'maj7';
    c1 = buildNotatedChord(ii.root, ii.quality);
    const avg1 = c1.trebleNotes.reduce((s, n) => s + n.midi, 0) / c1.trebleNotes.length;
    const candidate2 = buildNotatedChord(v.root, wrongQ, avg1);
    c2 = hasDoubleAcc(candidate2) ? buildNotatedChord(v.root, 'm7', avg1) : candidate2;
    explanation = `${c2.displaySymbol} is ${c2.quality === 'm7' ? 'minor 7' : 'major 7'}, not V7`;
  } else {
    // Reversed: V7 -> ii7
    c1 = buildNotatedChord(v.root, v.quality);
    const avg1 = c1.trebleNotes.reduce((s, n) => s + n.midi, 0) / c1.trebleNotes.length;
    c2 = buildNotatedChord(ii.root, ii.quality, avg1);
    explanation = `Reversed order (${v.roman} → ${ii.roman}, not ${ii.roman} → ${v.roman})`;
  }

  return {
    id: nextQuestionId++,
    chord1: c1,
    chord2: c2,
    isTwoFive: false,
    quality: base.quality,
    explanation,
  };
}
