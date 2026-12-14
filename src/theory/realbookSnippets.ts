import { ChordQuality, ProgressionQuality } from './music';
import { Accidental, buildNotatedChord, NotatedChord, NoteLetter, SpelledNote } from './twoFiveOrNot';

export interface MelodyEvent {
  note: string | null; // e.g. "C5", "Bb4", "F#4", or null for rest
  beats: number; // 0.5 (eighth), 1 (quarter), 1.5 (dotted quarter), 2 (half), 3 (dotted half), 4 (whole)
}

export interface RealBookSnippet {
  id: string;
  standard: string;
  bars: string;
  isTwoFive: boolean;
  quality: ProgressionQuality;
  chord1: NotatedChord;
  chord2: NotatedChord;
  melody1: SpelledMelodyEvent[];
  melody2: SpelledMelodyEvent[];
  explanation: string;
}

export interface SpelledMelodyEvent {
  spelled: SpelledNote | null;
  beats: number;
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

function parseSpelledNote(str: string): SpelledNote {
  const match = str.match(/^([A-G])(#|b)?(\d)$/);
  if (!match) {
    throw new Error(`Invalid note spelling: ${str}`);
  }
  const letter = match[1] as NoteLetter;
  const accidental = (match[2] ?? '') as Accidental;
  const octave = Number(match[3]);
  const offset = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0;
  const midi = (octave + 1) * 12 + NATURAL_PC[letter] + offset;
  const diatonicStep = octave * 7 + LETTERS.indexOf(letter);
  return { letter, accidental, octave, midi, diatonicStep };
}

function spellMelody(events: MelodyEvent[]): SpelledMelodyEvent[] {
  return events.map((ev) => ({
    spelled: ev.note ? parseSpelledNote(ev.note) : null,
    beats: ev.beats,
  }));
}

interface RawSnippetDef {
  id: string;
  standard: string;
  bars: string;
  isTwoFive: boolean;
  quality: ProgressionQuality;
  c1: [string, ChordQuality];
  c2: [string, ChordQuality];
  m1: MelodyEvent[];
  m2: MelodyEvent[];
  explanation: string;
}

const RAW_SNIPPETS: RawSnippetDef[] = [
  // === MAJOR 2-5s ===
  {
    id: 'autumn-leaves-1-2',
    standard: 'Autumn Leaves',
    bars: 'Bars 1–2',
    isTwoFive: true,
    quality: 'major',
    c1: ['C', 'm7'],
    c2: ['F', '7'],
    m1: [
      { note: 'Eb5', beats: 2 },
      { note: 'D5', beats: 1 },
      { note: 'C5', beats: 1 },
    ],
    m2: [
      { note: 'A4', beats: 1.5 },
      { note: 'C5', beats: 0.5 },
      { note: 'Eb5', beats: 2 },
    ],
    explanation: 'Major ii7–V7 in Bb Major',
  },
  {
    id: 'blue-bossa-9-10',
    standard: 'Blue Bossa',
    bars: 'Bars 9–10',
    isTwoFive: true,
    quality: 'major',
    c1: ['Eb', 'm7'],
    c2: ['Ab', '7'],
    m1: [
      { note: 'Db5', beats: 1 },
      { note: 'Bb4', beats: 1 },
      { note: 'Gb4', beats: 1 },
      { note: 'Bb4', beats: 1 },
    ],
    m2: [
      { note: 'C5', beats: 2 },
      { note: 'Bb4', beats: 1 },
      { note: 'Ab4', beats: 1 },
    ],
    explanation: 'Major ii7–V7 in Db Major',
  },
  {
    id: 'tune-up-1-2',
    standard: 'Tune Up',
    bars: 'Bars 1–2',
    isTwoFive: true,
    quality: 'major',
    c1: ['E', 'm7'],
    c2: ['A', '7'],
    m1: [
      { note: 'B4', beats: 1.5 },
      { note: 'D5', beats: 0.5 },
      { note: 'G4', beats: 2 },
    ],
    m2: [
      { note: 'G4', beats: 1 },
      { note: 'C#5', beats: 1 },
      { note: 'B4', beats: 1 },
      { note: 'A4', beats: 1 },
    ],
    explanation: 'Major ii7–V7 in D Major',
  },
  {
    id: 'tune-up-5-6',
    standard: 'Tune Up',
    bars: 'Bars 5–6',
    isTwoFive: true,
    quality: 'major',
    c1: ['D', 'm7'],
    c2: ['G', '7'],
    m1: [
      { note: 'A4', beats: 1.5 },
      { note: 'C5', beats: 0.5 },
      { note: 'F4', beats: 2 },
    ],
    m2: [
      { note: 'F4', beats: 1 },
      { note: 'B4', beats: 1 },
      { note: 'A4', beats: 1 },
      { note: 'G4', beats: 1 },
    ],
    explanation: 'Major ii7–V7 in C Major',
  },
  {
    id: 'attya-2-3',
    standard: 'All the Things You Are',
    bars: 'Bars 2–3',
    isTwoFive: true,
    quality: 'major',
    c1: ['Bb', 'm7'],
    c2: ['Eb', '7'],
    m1: [
      { note: 'Db5', beats: 3 },
      { note: 'C5', beats: 1 },
    ],
    m2: [
      { note: 'Bb4', beats: 1 },
      { note: 'G4', beats: 1 },
      { note: 'Db5', beats: 2 },
    ],
    explanation: 'Major ii7–V7 in Ab Major',
  },
  {
    id: 'satin-doll-1-2',
    standard: 'Satin Doll',
    bars: 'Bars 1–2',
    isTwoFive: true,
    quality: 'major',
    c1: ['D', 'm7'],
    c2: ['G', '7'],
    m1: [
      { note: 'A4', beats: 1 },
      { note: 'F4', beats: 1 },
      { note: 'A4', beats: 1 },
      { note: 'C5', beats: 1 },
    ],
    m2: [
      { note: 'B4', beats: 2 },
      { note: 'G4', beats: 2 },
    ],
    explanation: 'Major ii7–V7 in C Major',
  },
  {
    id: 'satin-doll-3-4',
    standard: 'Satin Doll',
    bars: 'Bars 3–4',
    isTwoFive: true,
    quality: 'major',
    c1: ['E', 'm7'],
    c2: ['A', '7'],
    m1: [
      { note: 'B4', beats: 1 },
      { note: 'G4', beats: 1 },
      { note: 'B4', beats: 1 },
      { note: 'D5', beats: 1 },
    ],
    m2: [
      { note: 'C#5', beats: 2 },
      { note: 'A4', beats: 2 },
    ],
    explanation: 'Major ii7–V7 in D Major',
  },
  {
    id: 'stella-3-4',
    standard: 'Stella by Starlight',
    bars: 'Bars 3–4',
    isTwoFive: true,
    quality: 'major',
    c1: ['C', 'm7'],
    c2: ['F', '7'],
    m1: [
      { note: 'G4', beats: 1 },
      { note: 'Bb4', beats: 1 },
      { note: 'D5', beats: 2 },
    ],
    m2: [
      { note: 'C5', beats: 1.5 },
      { note: 'A4', beats: 0.5 },
      { note: 'Eb5', beats: 2 },
    ],
    explanation: 'Major ii7–V7 in Bb Major',
  },
  {
    id: 'misty-3-4',
    standard: 'Misty',
    bars: 'Bars 3–4',
    isTwoFive: true,
    quality: 'major',
    c1: ['Bb', 'm7'],
    c2: ['Eb', '7'],
    m1: [
      { note: 'F4', beats: 0.5 },
      { note: 'Ab4', beats: 0.5 },
      { note: 'Db5', beats: 1 },
      { note: 'C5', beats: 2 },
    ],
    m2: [
      { note: 'Bb4', beats: 1 },
      { note: 'G4', beats: 1 },
      { note: 'Db5', beats: 2 },
    ],
    explanation: 'Major ii7–V7 in Ab Major',
  },
  {
    id: 'take-a-train-5-6',
    standard: 'Take the "A" Train',
    bars: 'Bars 5–6',
    isTwoFive: true,
    quality: 'major',
    c1: ['D', 'm7'],
    c2: ['G', '7'],
    m1: [
      { note: 'F4', beats: 1 },
      { note: 'A4', beats: 1 },
      { note: 'C5', beats: 1 },
      { note: 'E5', beats: 1 },
    ],
    m2: [
      { note: 'D5', beats: 1.5 },
      { note: 'B4', beats: 0.5 },
      { note: 'F4', beats: 2 },
    ],
    explanation: 'Major ii7–V7 in C Major',
  },
  {
    id: 'solar-5-6',
    standard: 'Solar',
    bars: 'Bars 5–6',
    isTwoFive: true,
    quality: 'major',
    c1: ['G', 'm7'],
    c2: ['C', '7'],
    m1: [
      { note: 'Bb4', beats: 1 },
      { note: 'D5', beats: 1 },
      { note: 'F5', beats: 2 },
    ],
    m2: [
      { note: 'E5', beats: 1 },
      { note: 'D5', beats: 1 },
      { note: 'Bb4', beats: 2 },
    ],
    explanation: 'Major ii7–V7 in F Major',
  },
  {
    id: 'another-you-9-10',
    standard: 'There Will Never Be Another You',
    bars: 'Bars 9–10',
    isTwoFive: true,
    quality: 'major',
    c1: ['F', 'm7'],
    c2: ['Bb', '7'],
    m1: [
      { note: 'Ab4', beats: 1 },
      { note: 'C5', beats: 1 },
      { note: 'Eb5', beats: 2 },
    ],
    m2: [
      { note: 'D5', beats: 2 },
      { note: 'Ab4', beats: 2 },
    ],
    explanation: 'Major ii7–V7 in Eb Major',
  },
  {
    id: 'miss-jones-13-14',
    standard: 'Have You Met Miss Jones',
    bars: 'Bars 13–14',
    isTwoFive: true,
    quality: 'major',
    c1: ['A', 'm7'],
    c2: ['D', '7'],
    m1: [
      { note: 'C5', beats: 1.5 },
      { note: 'E5', beats: 0.5 },
      { note: 'G5', beats: 2 },
    ],
    m2: [
      { note: 'F#5', beats: 1 },
      { note: 'D5', beats: 1 },
      { note: 'C5', beats: 2 },
    ],
    explanation: 'Major ii7–V7 in G Major',
  },

  // === MINOR 2-5s ===
  {
    id: 'autumn-leaves-5-6',
    standard: 'Autumn Leaves',
    bars: 'Bars 5–6',
    isTwoFive: true,
    quality: 'minor',
    c1: ['A', 'm7b5'],
    c2: ['D', '7'],
    m1: [
      { note: 'C5', beats: 2 },
      { note: 'Eb5', beats: 1 },
      { note: 'G4', beats: 1 },
    ],
    m2: [
      { note: 'F#4', beats: 1.5 },
      { note: 'A4', beats: 0.5 },
      { note: 'C5', beats: 2 },
    ],
    explanation: 'Minor iiø7–V7 in G Minor',
  },
  {
    id: 'blue-bossa-5-6',
    standard: 'Blue Bossa',
    bars: 'Bars 5–6',
    isTwoFive: true,
    quality: 'minor',
    c1: ['D', 'm7b5'],
    c2: ['G', '7'],
    m1: [
      { note: 'F5', beats: 1.5 },
      { note: 'Eb5', beats: 0.5 },
      { note: 'C5', beats: 1 },
      { note: 'Ab4', beats: 1 },
    ],
    m2: [
      { note: 'B4', beats: 2 },
      { note: 'D5', beats: 1 },
      { note: 'F5', beats: 1 },
    ],
    explanation: 'Minor iiø7–V7 in C Minor',
  },
  {
    id: 'stella-1-2',
    standard: 'Stella by Starlight',
    bars: 'Bars 1–2',
    isTwoFive: true,
    quality: 'minor',
    c1: ['E', 'm7b5'],
    c2: ['A', '7'],
    m1: [
      { note: 'Bb4', beats: 2 },
      { note: 'G4', beats: 1 },
      { note: 'D5', beats: 1 },
    ],
    m2: [
      { note: 'C#5', beats: 2 },
      { note: 'G4', beats: 2 },
    ],
    explanation: 'Minor iiø7–V7 in D Minor',
  },
  {
    id: 'beautiful-love-1-2',
    standard: 'Beautiful Love',
    bars: 'Bars 1–2',
    isTwoFive: true,
    quality: 'minor',
    c1: ['E', 'm7b5'],
    c2: ['A', '7'],
    m1: [
      { note: 'G4', beats: 1 },
      { note: 'Bb4', beats: 1 },
      { note: 'D5', beats: 2 },
    ],
    m2: [
      { note: 'C#5', beats: 1.5 },
      { note: 'A4', beats: 0.5 },
      { note: 'G4', beats: 2 },
    ],
    explanation: 'Minor iiø7–V7 in D Minor',
  },
  {
    id: 'softly-13-14',
    standard: 'Softly, as in a Morning Sunrise',
    bars: 'Bars 13–14',
    isTwoFive: true,
    quality: 'minor',
    c1: ['D', 'm7b5'],
    c2: ['G', '7'],
    m1: [
      { note: 'Ab4', beats: 1 },
      { note: 'C5', beats: 1 },
      { note: 'F5', beats: 2 },
    ],
    m2: [
      { note: 'D5', beats: 1 },
      { note: 'B4', beats: 1 },
      { note: 'G4', beats: 2 },
    ],
    explanation: 'Minor iiø7–V7 in C Minor',
  },
  {
    id: 'summertime-13-14',
    standard: 'Summertime',
    bars: 'Bars 13–14',
    isTwoFive: true,
    quality: 'minor',
    c1: ['B', 'm7b5'],
    c2: ['E', '7'],
    m1: [
      { note: 'F4', beats: 1 },
      { note: 'A4', beats: 1 },
      { note: 'D5', beats: 2 },
    ],
    m2: [
      { note: 'B4', beats: 1.5 },
      { note: 'G#4', beats: 0.5 },
      { note: 'D5', beats: 2 },
    ],
    explanation: 'Minor iiø7–V7 in A Minor',
  },
  {
    id: 'fsharp-minor-bop',
    standard: 'Minor Blues Turnaround',
    bars: 'Bars 9–10',
    isTwoFive: true,
    quality: 'minor',
    c1: ['G#', 'm7b5'],
    c2: ['C#', '7'],
    m1: [
      { note: 'B4', beats: 1 },
      { note: 'D5', beats: 1 },
      { note: 'F#5', beats: 2 },
    ],
    m2: [
      { note: 'E#5', beats: 1.5 },
      { note: 'C#5', beats: 0.5 },
      { note: 'B4', beats: 2 },
    ],
    explanation: 'Minor iiø7–V7 in F# Minor',
  },

  // === REAL BOOK "NOT A 2-5" SNIPPETS ===
  {
    id: 'fly-me-1-2',
    standard: 'Fly Me to the Moon',
    bars: 'Bars 1–2',
    isTwoFive: false,
    quality: 'major',
    c1: ['A', 'm7'],
    c2: ['D', 'm7'],
    m1: [
      { note: 'C5', beats: 1 },
      { note: 'B4', beats: 1 },
      { note: 'A4', beats: 1 },
      { note: 'G4', beats: 1 },
    ],
    m2: [
      { note: 'F4', beats: 2 },
      { note: 'A4', beats: 1 },
      { note: 'C5', beats: 1 },
    ],
    explanation: 'vi7 → ii7 in C Major (second chord is Dm7, not D7)',
  },
  {
    id: 'attya-1-2',
    standard: 'All the Things You Are',
    bars: 'Bars 1–2',
    isTwoFive: false,
    quality: 'major',
    c1: ['F', 'm7'],
    c2: ['Bb', 'm7'],
    m1: [
      { note: 'Ab4', beats: 3 },
      { note: 'C5', beats: 1 },
    ],
    m2: [
      { note: 'Db5', beats: 2 },
      { note: 'F4', beats: 2 },
    ],
    explanation: 'vi7 → ii7 in Ab Major (both are minor 7)',
  },
  {
    id: 'blue-bossa-1-2',
    standard: 'Blue Bossa',
    bars: 'Bars 1–2',
    isTwoFive: false,
    quality: 'minor',
    c1: ['C', 'm7'],
    c2: ['F', 'm7'],
    m1: [
      { note: 'G4', beats: 1.5 },
      { note: 'Eb5', beats: 0.5 },
      { note: 'D5', beats: 1 },
      { note: 'C5', beats: 1 },
    ],
    m2: [
      { note: 'Ab4', beats: 2 },
      { note: 'C5', beats: 2 },
    ],
    explanation: 'i7 → iv7 in C Minor (both are minor 7)',
  },
  {
    id: 'all-of-me-1-2',
    standard: 'All of Me',
    bars: 'Bars 1–2',
    isTwoFive: false,
    quality: 'major',
    c1: ['C', 'maj7'],
    c2: ['E', '7'],
    m1: [
      { note: 'C5', beats: 1.5 },
      { note: 'G4', beats: 0.5 },
      { note: 'E4', beats: 2 },
    ],
    m2: [
      { note: 'G#4', beats: 2 },
      { note: 'B4', beats: 1 },
      { note: 'D5', beats: 1 },
    ],
    explanation: 'Imaj7 → III7 in C Major (not a ii–V)',
  },
  {
    id: 'all-of-me-5-6',
    standard: 'All of Me',
    bars: 'Bars 5–6',
    isTwoFive: false,
    quality: 'major',
    c1: ['E', '7'],
    c2: ['A', '7'],
    m1: [
      { note: 'B4', beats: 1 },
      { note: 'G#4', beats: 1 },
      { note: 'D5', beats: 2 },
    ],
    m2: [
      { note: 'C#5', beats: 2 },
      { note: 'G4', beats: 2 },
    ],
    explanation: 'III7 → VI7 secondary dominants (first chord is E7, not Em7)',
  },
  {
    id: 'take-a-train-1-2',
    standard: 'Take the "A" Train',
    bars: 'Bars 1–2',
    isTwoFive: false,
    quality: 'major',
    c1: ['C', 'maj7'],
    c2: ['D', '7'],
    m1: [
      { note: 'G4', beats: 2 },
      { note: 'E5', beats: 2 },
    ],
    m2: [
      { note: 'F#4', beats: 1 },
      { note: 'A4', beats: 1 },
      { note: 'C5', beats: 2 },
    ],
    explanation: 'Imaj7 → II7 (roots move up a whole step, not a 4th)',
  },
  {
    id: 'green-dolphin-1-2',
    standard: 'On Green Dolphin Street',
    bars: 'Bars 1–2',
    isTwoFive: false,
    quality: 'major',
    c1: ['Eb', 'maj7'],
    c2: ['Eb', 'm7'],
    m1: [
      { note: 'G4', beats: 1 },
      { note: 'Bb4', beats: 1 },
      { note: 'D5', beats: 2 },
    ],
    m2: [
      { note: 'Gb4', beats: 1 },
      { note: 'Bb4', beats: 1 },
      { note: 'Db5', beats: 2 },
    ],
    explanation: 'Parallel major-to-minor shift (same root Eb)',
  },
  {
    id: 'so-what-16-17',
    standard: 'So What',
    bars: 'Bars 16–17',
    isTwoFive: false,
    quality: 'minor',
    c1: ['D', 'm7'],
    c2: ['Eb', 'm7'],
    m1: [
      { note: 'A4', beats: 1 },
      { note: 'C5', beats: 1 },
      { note: 'F4', beats: 2 },
    ],
    m2: [
      { note: 'Bb4', beats: 1 },
      { note: 'Db5', beats: 1 },
      { note: 'Gb4', beats: 2 },
    ],
    explanation: 'Modal half-step shift (Dm7 → Ebm7)',
  },
  {
    id: 'autumn-leaves-3-4',
    standard: 'Autumn Leaves',
    bars: 'Bars 3–4',
    isTwoFive: false,
    quality: 'major',
    c1: ['Bb', 'maj7'],
    c2: ['Eb', 'maj7'],
    m1: [
      { note: 'D5', beats: 2 },
      { note: 'A4', beats: 2 },
    ],
    m2: [
      { note: 'G4', beats: 1.5 },
      { note: 'Bb4', beats: 0.5 },
      { note: 'D5', beats: 2 },
    ],
    explanation: 'Imaj7 → IVmaj7 in Bb Major (both are major 7)',
  },
  {
    id: 'misty-1-2',
    standard: 'Misty',
    bars: 'Bars 1–2',
    isTwoFive: false,
    quality: 'major',
    c1: ['Eb', 'maj7'],
    c2: ['Bb', 'm7'],
    m1: [
      { note: 'Bb4', beats: 2 },
      { note: 'G4', beats: 2 },
    ],
    m2: [
      { note: 'Db5', beats: 1.5 },
      { note: 'Ab4', beats: 0.5 },
      { note: 'F4', beats: 2 },
    ],
    explanation: 'Imaj7 → vm7 (starts on major 7, ends on minor 7)',
  },
  {
    id: 'ipanema-1-2',
    standard: 'The Girl from Ipanema',
    bars: 'Bars 1–2',
    isTwoFive: false,
    quality: 'major',
    c1: ['F', 'maj7'],
    c2: ['G', '7'],
    m1: [
      { note: 'G4', beats: 1 },
      { note: 'E4', beats: 1 },
      { note: 'G4', beats: 1 },
      { note: 'E4', beats: 1 },
    ],
    m2: [
      { note: 'F4', beats: 1 },
      { note: 'D4', beats: 1 },
      { note: 'B4', beats: 2 },
    ],
    explanation: 'Imaj7 → II7 (first chord is Fmaj7, not Dm7)',
  },
  {
    id: 'rhythm-changes-1-2',
    standard: 'Rhythm Changes',
    bars: 'Bars 1–2',
    isTwoFive: false,
    quality: 'major',
    c1: ['Bb', 'maj7'],
    c2: ['G', '7'],
    m1: [
      { note: 'D5', beats: 1 },
      { note: 'F5', beats: 1 },
      { note: 'Bb4', beats: 2 },
    ],
    m2: [
      { note: 'B4', beats: 1 },
      { note: 'D5', beats: 1 },
      { note: 'F5', beats: 2 },
    ],
    explanation: 'Imaj7 → VI7 turnaround (roots move down a m3)',
  },
  {
    id: 'black-orpheus-1-2',
    standard: 'Black Orpheus',
    bars: 'Bars 1–2',
    isTwoFive: false,
    quality: 'minor',
    c1: ['A', 'm7'],
    c2: ['B', 'm7b5'],
    m1: [
      { note: 'E5', beats: 2 },
      { note: 'C5', beats: 1 },
      { note: 'A4', beats: 1 },
    ],
    m2: [
      { note: 'D5', beats: 2 },
      { note: 'F4', beats: 2 },
    ],
    explanation: 'im7 → iiø7 in A Minor (leads into iiø7, not iiø7 → V7)',
  },
  {
    id: 'solar-1-2',
    standard: 'Solar',
    bars: 'Bars 1–2',
    isTwoFive: false,
    quality: 'minor',
    c1: ['C', 'm7'],
    c2: ['G', 'm7'],
    m1: [
      { note: 'G4', beats: 1 },
      { note: 'Bb4', beats: 1 },
      { note: 'Eb5', beats: 2 },
    ],
    m2: [
      { note: 'D5', beats: 2 },
      { note: 'Bb4', beats: 2 },
    ],
    explanation: 'im7 → vm7 (both minor 7, roots move up a 5th)',
  },
  {
    id: 'stella-7-8',
    standard: 'Stella by Starlight',
    bars: 'Bars 7–8',
    isTwoFive: false,
    quality: 'major',
    c1: ['Eb', 'maj7'],
    c2: ['Ab', '7'],
    m1: [
      { note: 'G4', beats: 1 },
      { note: 'Bb4', beats: 1 },
      { note: 'D5', beats: 2 },
    ],
    m2: [
      { note: 'C5', beats: 2 },
      { note: 'Gb4', beats: 2 },
    ],
    explanation: 'IVmaj7 → bVII7 backdoor dominant (first chord is maj7, not m7)',
  },
];

export const REALBOOK_SNIPPETS: RealBookSnippet[] = RAW_SNIPPETS.map((raw) => {
  const c1 = buildNotatedChord(raw.c1[0], raw.c1[1]);
  const avg1 = c1.trebleNotes.reduce((s, n) => s + n.midi, 0) / c1.trebleNotes.length;
  const c2 = buildNotatedChord(raw.c2[0], raw.c2[1], avg1);
  return {
    id: raw.id,
    standard: raw.standard,
    bars: raw.bars,
    isTwoFive: raw.isTwoFive,
    quality: raw.quality,
    chord1: c1,
    chord2: c2,
    melody1: spellMelody(raw.m1),
    melody2: spellMelody(raw.m2),
    explanation: raw.explanation,
  };
});

export function pickRandomRealBookSnippet(
  qualityFilter: 'major' | 'minor' | 'both' = 'both',
  excludeId?: string
): RealBookSnippet {
  // Aim for a balanced 50/50 split of 2-5 vs Not a 2-5
  const wantTwoFive = Math.random() < 0.5;
  let pool = REALBOOK_SNIPPETS.filter((s) => s.isTwoFive === wantTwoFive);

  if (qualityFilter !== 'both') {
    const filtered = pool.filter((s) => s.quality === qualityFilter);
    if (filtered.length > 0) pool = filtered;
  }

  if (excludeId && pool.length > 1) {
    pool = pool.filter((s) => s.id !== excludeId);
  }

  return pool[Math.floor(Math.random() * pool.length)];
}
