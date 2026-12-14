export type ProgressionQuality = 'major' | 'minor';

export type ChordQuality = 'maj7' | 'm7' | '7' | 'm7b5';

export type DegreeIndex = 0 | 1 | 2; // 0 = ii, 1 = V, 2 = I/i

export interface ChordSpec {
  degree: 'ii' | 'V' | 'I';
  roman: string;
  root: string;
  rootPc: number; // 0 = C, 1 = C#/Db, ..., 11 = B
  quality: ChordQuality;
  symbol: string; // e.g., "Dm7", "G7", "Cmaj7", "Dm7b5"
  displaySymbol: string; // Pretty symbol e.g., "Dø7" or "Cmaj7"
  pitchClasses: number[]; // [root, 3rd, 5th, 7th] mod 12
  noteNames: string[]; // Canonical note names for the chord tones
}

export interface TwoFiveOne {
  id: string; // e.g. "C-major" or "C#-minor"
  keyName: string; // e.g. "C", "Bb", "F#"
  keyPc: number;
  quality: ProgressionQuality;
  label: string; // e.g. "C Major", "F# Minor"
  accidentalGroup: 'natural' | 'flat' | 'sharp';
  isEasy: boolean;
  chords: [ChordSpec, ChordSpec, ChordSpec];
}

const NOTE_TO_PC: Record<string, number> = {
  C: 0,
  'B#': 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  Fb: 4,
  F: 5,
  'E#': 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
  Cb: 11,
};

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

const QUALITY_INTERVALS: Record<ChordQuality, number[]> = {
  maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  '7': [0, 4, 7, 10],
  m7b5: [0, 3, 6, 10],
};

function makeChord(
  degree: 'ii' | 'V' | 'I',
  roman: string,
  root: string,
  quality: ChordQuality,
  preferFlats: boolean
): ChordSpec {
  const rootPc = NOTE_TO_PC[root];
  const intervals = QUALITY_INTERVALS[quality];
  const pitchClasses = intervals.map((i) => (rootPc + i) % 12);
  const nameTable = preferFlats ? FLAT_NAMES : SHARP_NAMES;
  const noteNames = pitchClasses.map((pc, idx) => (idx === 0 ? root : nameTable[pc]));

  const symbol = `${root}${quality}`;
  const displaySymbol =
    quality === 'm7b5' ? `${root}ø7` : quality === 'maj7' ? `${root}maj7` : `${root}${quality}`;

  return {
    degree,
    roman,
    root,
    rootPc,
    quality,
    symbol,
    displaySymbol,
    pitchClasses,
    noteNames,
  };
}

interface KeyDef {
  keyName: string;
  iiRoot: string;
  vRoot: string;
  iRoot: string;
  preferFlats: boolean;
  accidentalGroup: 'natural' | 'flat' | 'sharp';
  isEasy: boolean;
}

// Circle of fifths order (C -> G -> D -> A -> E -> B -> Gb -> Db -> Ab -> Eb -> Bb -> F)
const MAJOR_KEY_DEFS: KeyDef[] = [
  { keyName: 'C', iiRoot: 'D', vRoot: 'G', iRoot: 'C', preferFlats: false, accidentalGroup: 'natural', isEasy: true },
  { keyName: 'G', iiRoot: 'A', vRoot: 'D', iRoot: 'G', preferFlats: false, accidentalGroup: 'sharp', isEasy: true },
  { keyName: 'D', iiRoot: 'E', vRoot: 'A', iRoot: 'D', preferFlats: false, accidentalGroup: 'sharp', isEasy: true },
  { keyName: 'A', iiRoot: 'B', vRoot: 'E', iRoot: 'A', preferFlats: false, accidentalGroup: 'sharp', isEasy: false },
  { keyName: 'E', iiRoot: 'F#', vRoot: 'B', iRoot: 'E', preferFlats: false, accidentalGroup: 'sharp', isEasy: false },
  { keyName: 'B', iiRoot: 'C#', vRoot: 'F#', iRoot: 'B', preferFlats: false, accidentalGroup: 'sharp', isEasy: false },
  { keyName: 'Gb', iiRoot: 'Ab', vRoot: 'Db', iRoot: 'Gb', preferFlats: true, accidentalGroup: 'flat', isEasy: false },
  { keyName: 'Db', iiRoot: 'Eb', vRoot: 'Ab', iRoot: 'Db', preferFlats: true, accidentalGroup: 'flat', isEasy: false },
  { keyName: 'Ab', iiRoot: 'Bb', vRoot: 'Eb', iRoot: 'Ab', preferFlats: true, accidentalGroup: 'flat', isEasy: false },
  { keyName: 'Eb', iiRoot: 'F', vRoot: 'Bb', iRoot: 'Eb', preferFlats: true, accidentalGroup: 'flat', isEasy: false },
  { keyName: 'Bb', iiRoot: 'C', vRoot: 'F', iRoot: 'Bb', preferFlats: true, accidentalGroup: 'flat', isEasy: true },
  { keyName: 'F', iiRoot: 'G', vRoot: 'C', iRoot: 'F', preferFlats: true, accidentalGroup: 'flat', isEasy: true },
];

const MINOR_KEY_DEFS: KeyDef[] = [
  { keyName: 'A', iiRoot: 'B', vRoot: 'E', iRoot: 'A', preferFlats: false, accidentalGroup: 'natural', isEasy: true },
  { keyName: 'E', iiRoot: 'F#', vRoot: 'B', iRoot: 'E', preferFlats: false, accidentalGroup: 'sharp', isEasy: true },
  { keyName: 'B', iiRoot: 'C#', vRoot: 'F#', iRoot: 'B', preferFlats: false, accidentalGroup: 'sharp', isEasy: false },
  { keyName: 'F#', iiRoot: 'G#', vRoot: 'C#', iRoot: 'F#', preferFlats: false, accidentalGroup: 'sharp', isEasy: false },
  { keyName: 'C#', iiRoot: 'D#', vRoot: 'G#', iRoot: 'C#', preferFlats: false, accidentalGroup: 'sharp', isEasy: false },
  { keyName: 'Ab', iiRoot: 'Bb', vRoot: 'Eb', iRoot: 'Ab', preferFlats: true, accidentalGroup: 'flat', isEasy: false },
  { keyName: 'Eb', iiRoot: 'F', vRoot: 'Bb', iRoot: 'Eb', preferFlats: true, accidentalGroup: 'flat', isEasy: false },
  { keyName: 'Bb', iiRoot: 'C', vRoot: 'F', iRoot: 'Bb', preferFlats: true, accidentalGroup: 'flat', isEasy: false },
  { keyName: 'F', iiRoot: 'G', vRoot: 'C', iRoot: 'F', preferFlats: true, accidentalGroup: 'flat', isEasy: false },
  { keyName: 'C', iiRoot: 'D', vRoot: 'G', iRoot: 'C', preferFlats: true, accidentalGroup: 'flat', isEasy: true },
  { keyName: 'G', iiRoot: 'A', vRoot: 'D', iRoot: 'G', preferFlats: true, accidentalGroup: 'flat', isEasy: true },
  { keyName: 'D', iiRoot: 'E', vRoot: 'A', iRoot: 'D', preferFlats: true, accidentalGroup: 'flat', isEasy: true },
];

export const MAJOR_PROGRESSIONS: TwoFiveOne[] = MAJOR_KEY_DEFS.map((k) => ({
  id: `${k.keyName}-major`,
  keyName: k.keyName,
  keyPc: NOTE_TO_PC[k.keyName],
  quality: 'major',
  label: `${k.keyName} Major`,
  accidentalGroup: k.accidentalGroup,
  isEasy: k.isEasy,
  chords: [
    makeChord('ii', 'ii7', k.iiRoot, 'm7', k.preferFlats),
    makeChord('V', 'V7', k.vRoot, '7', k.preferFlats),
    makeChord('I', 'Imaj7', k.iRoot, 'maj7', k.preferFlats),
  ],
}));

export const MINOR_PROGRESSIONS: TwoFiveOne[] = MINOR_KEY_DEFS.map((k) => ({
  id: `${k.keyName}-minor`,
  keyName: k.keyName,
  keyPc: NOTE_TO_PC[k.keyName],
  quality: 'minor',
  label: `${k.keyName} Minor`,
  accidentalGroup: k.accidentalGroup,
  isEasy: k.isEasy,
  chords: [
    makeChord('ii', 'iiø7', k.iiRoot, 'm7b5', k.preferFlats),
    makeChord('V', 'V7', k.vRoot, '7', k.preferFlats),
    makeChord('I', 'im7', k.iRoot, 'm7', k.preferFlats),
  ],
}));

export const ALL_PROGRESSIONS: TwoFiveOne[] = [...MAJOR_PROGRESSIONS, ...MINOR_PROGRESSIONS];

export function pcToNoteName(pc: number, preferFlats = true): string {
  const normalized = ((pc % 12) + 12) % 12;
  return preferFlats ? FLAT_NAMES[normalized] : SHARP_NAMES[normalized];
}

/**
 * Parse a note name (e.g. "C", "Db", "F#", "bb", "B♭", "C♯") into pitch class 0-11.
 */
export function parseNoteToPc(input: string): number | null {
  const cleaned = input
    .trim()
    .replace(/♭/g, 'b')
    .replace(/♯/g, '#');
  const match = cleaned.match(/^([A-Ga-g])([#b]?)$/);
  if (!match) return null;
  const key = match[1].toUpperCase() + match[2];
  return key in NOTE_TO_PC ? NOTE_TO_PC[key] : null;
}

export interface ParsedChord {
  rootPc: number;
  quality: ChordQuality;
}

/**
 * Parse a chord symbol into root pitch class + normalized quality.
 * Supports common jazz/pop notation:
 * - Major 7: Cmaj7, CM7, CΔ7, CΔ, C^7, Cmaj
 * - Minor 7: Dm7, Dmin7, D-7, Dm, Dmin
 * - Dominant 7: G7, Gdom7, G7b9, G7#9, G7alt, G9, G13
 * - Half-diminished: Dm7b5, Dø7, Dø, D-7b5, Dmin7b5, Dhalfdim7, Dm7(b5)
 */
export function parseChordSymbol(input: string): ParsedChord | null {
  const cleaned = input
    .trim()
    .replace(/♭/g, 'b')
    .replace(/♯/g, '#')
    .replace(/\s+/g, '');

  const match = cleaned.match(/^([A-Ga-g])([#b]?)(.*)$/);
  if (!match) return null;

  const rootStr = match[1].toUpperCase() + match[2];
  if (!(rootStr in NOTE_TO_PC)) return null;
  const rootPc = NOTE_TO_PC[rootStr];
  const suffix = match[3];
  const lower = suffix.toLowerCase();

  // Half-diminished (m7b5 / ø7)
  if (
    lower === 'm7b5' ||
    lower === 'min7b5' ||
    lower === '-7b5' ||
    lower === 'm7(b5)' ||
    lower === 'min7(b5)' ||
    lower === '-7(b5)' ||
    lower === 'm7-5' ||
    lower === 'ø' ||
    lower === 'ø7' ||
    lower === 'o7' || // lenient for keyboard users who type o7 for ø7
    lower === 'halfdim' ||
    lower === 'halfdim7'
  ) {
    return { rootPc, quality: 'm7b5' };
  }

  // Major 7 (check uppercase M7 BEFORE lowercase m7!)
  if (
    suffix === 'M7' ||
    suffix === 'M' ||
    suffix === 'Δ' ||
    suffix === 'Δ7' ||
    suffix === '^7' ||
    suffix === '^' ||
    lower === 'maj7' ||
    lower === 'maj' ||
    lower === 'maj9' ||
    lower === 'major7'
  ) {
    return { rootPc, quality: 'maj7' };
  }

  // Minor 7
  if (
    lower === 'm7' ||
    lower === 'min7' ||
    lower === '-7' ||
    lower === 'm' ||
    lower === 'min' ||
    lower === '-' ||
    lower === 'm9' ||
    lower === 'minor7'
  ) {
    return { rootPc, quality: 'm7' };
  }

  // Dominant 7 (including common jazz alterations for V7)
  if (
    lower === '7' ||
    lower === 'dom7' ||
    lower === '7b9' ||
    lower === '7(b9)' ||
    lower === '7#9' ||
    lower === '7#5' ||
    lower === '7b13' ||
    lower === '7alt' ||
    lower === '9' ||
    lower === '13'
  ) {
    return { rootPc, quality: '7' };
  }

  return null;
}

export function checkChordAnswer(input: string, expected: ChordSpec): boolean {
  const parsed = parseChordSymbol(input);
  if (!parsed) return false;
  return parsed.rootPc === expected.rootPc && parsed.quality === expected.quality;
}

export function checkNoteAnswer(input: string, expected: ChordSpec): boolean {
  const pc = parseNoteToPc(input);
  if (pc === null) return false;
  return pc === expected.rootPc;
}

/**
 * Check whether a set of selected piano MIDI notes matches the pitch classes of a chord.
 */
export function checkPianoChord(selectedMidiNotes: number[], expected: ChordSpec): boolean {
  const selectedPcs = new Set(selectedMidiNotes.map((n) => ((n % 12) + 12) % 12));
  if (selectedPcs.size !== expected.pitchClasses.length) return false;
  return expected.pitchClasses.every((pc) => selectedPcs.has(pc));
}

export type VoicingStyle = 'typeA' | 'typeB' | 'shell' | 'close';

export const VOICING_STYLES: { id: VoicingStyle; label: string }[] = [
  { id: 'typeA', label: 'Type A' },
  { id: 'typeB', label: 'Type B' },
  { id: 'shell', label: 'Shell' },
  { id: 'close', label: 'Close' },
];

/**
 * Generate a warm, musical MIDI voicing in the C3-C5 register (MIDI 48-72)
 * for a single chord, with bass root + upper structure.
 */
export function getChordMidiNotes(chord: ChordSpec, baseOctaveMidi = 48): number[] {
  const rootMidi = baseOctaveMidi + chord.rootPc;
  const intervals = QUALITY_INTERVALS[chord.quality];
  return intervals.map((interval) => rootMidi + interval);
}

/**
 * Pick a smooth left-hand bass line for ii -> V -> I staying in a warm piano
 * bass register (MIDI 38..52, D2..E3) using 4th/5th motion.
 */
function buildBassLine(iiPc: number, vPc: number, iPc: number): [number, number, number] {
  // Start ii bass in [41..52] (F2..E3)
  let iiBass = 48 + iiPc;
  while (iiBass > 52) iiBass -= 12;
  while (iiBass < 41) iiBass += 12;

  const moveClosest = (from: number, targetPc: number): number => {
    // Prefer moving down a 5th (-7) or up a 4th (+5) while staying in [38..52]
    const downFifth = from - 7;
    const upFourth = from + 5;
    if (((downFifth % 12) + 12) % 12 === targetPc && downFifth >= 38) {
      return downFifth;
    }
    if (((upFourth % 12) + 12) % 12 === targetPc && upFourth <= 52) {
      return upFourth;
    }
    let note = 48 + targetPc;
    while (note > 52) note -= 12;
    while (note < 38) note += 12;
    return note;
  };

  const vBass = moveClosest(iiBass, vPc);
  const iBass = moveClosest(vBass, iPc);
  return [iiBass, vBass, iBass];
}

/**
 * Generate authentic, voice-led jazz piano MIDI voicings for a 2-5-1 progression
 * with minimal voice movement between chords.
 *
 * Right-hand offsets are defined relative to the `ii` root pitch class so the
 * voice leading is guaranteed to be identical and minimal in every key:
 * - typeA: Bill Evans Type A (3-5-7-9 -> 7-9-3-13 -> 3-5-7-9); only 1 semitone moves ii->V!
 * - typeB: Bill Evans Type B (7-9-3-5 -> 3-13-7-9 -> 7-9-3-5); only 1 semitone moves ii->V!
 * - shell: Minimalist guide-tone shells (3-7 -> 7-3 -> 3-7) over bass.
 * - close: Pure 1-3-5-7 chord tones with smooth inversional voice leading.
 */
export function getProgressionMidiVoicings(
  prog: TwoFiveOne,
  style: VoicingStyle = 'typeA'
): [number[], number[], number[]] {
  const [ii, v, i] = prog.chords;
  const [iiBass, vBass, iBass] = buildBassLine(ii.rootPc, v.rootPc, i.rootPc);

  // Right-hand intervals relative to `ii` root (so voice leading is exact in all 12 keys)
  let rhOffsets: [number[], number[], number[]];

  if (prog.quality === 'major') {
    switch (style) {
      case 'typeA':
        // Dm9 [F A C E] -> G13 [F A B E] -> Cmaj9 [E G B D]
        rhOffsets = [
          [3, 7, 10, 14],
          [3, 7, 9, 14],
          [2, 5, 9, 12],
        ];
        break;
      case 'typeB':
        // Dm9 [C E F A] -> G13 [B E F A] -> Cmaj9 [B D E G]
        rhOffsets = [
          [10, 14, 15, 19],
          [9, 14, 15, 19],
          [9, 12, 14, 17],
        ];
        break;
      case 'shell':
        // Dm7 [F C] -> G7 [F B] -> Cmaj7 [E B]
        rhOffsets = [
          [3, 10],
          [3, 9],
          [2, 9],
        ];
        break;
      case 'close':
        // Dm7 [D F A C] -> G7 [D F G B] -> Cmaj7 [C E G B]
        rhOffsets = [
          [0, 3, 7, 10],
          [0, 3, 5, 9],
          [-2, 2, 5, 9],
        ];
        break;
    }
  } else {
    switch (style) {
      case 'typeA':
        // Dm7b5 [F Ab C D] -> G7b9b13 [F Ab B Eb] -> Cm9 [Eb G Bb D]
        rhOffsets = [
          [3, 6, 10, 12],
          [3, 6, 9, 13],
          [1, 5, 8, 12],
        ];
        break;
      case 'typeB':
        // Dm7b5 [C D F Ab] -> G7b9b13 [B Eb F Ab] -> Cm9 [Bb D Eb G]
        rhOffsets = [
          [10, 12, 15, 18],
          [9, 13, 15, 18],
          [8, 12, 13, 17],
        ];
        break;
      case 'shell':
        // Dm7b5 [F Ab C] -> G7b9 [F Ab B] -> Cm7 [Eb G Bb]
        rhOffsets = [
          [3, 6, 10],
          [3, 6, 9],
          [1, 5, 8],
        ];
        break;
      case 'close':
        // Dm7b5 [D F Ab C] -> G7 [D F G B] -> Cm7 [C Eb G Bb]
        rhOffsets = [
          [0, 3, 6, 10],
          [0, 3, 5, 9],
          [-2, 1, 5, 8],
        ];
        break;
    }
  }

  // Anchor right-hand voicing comfortably in middle register (center around C4=60..E4=64)
  // while staying strictly above the highest bass note.
  let rhAnchor = 48 + ii.rootPc;
  const maxBass = Math.max(iiBass, vBass, iBass);
  const allMinOffset = Math.min(...rhOffsets.flat());
  const allMaxOffset = Math.max(...rhOffsets.flat());
  const midOffset = (allMinOffset + allMaxOffset) / 2;

  while (rhAnchor + midOffset < 60) rhAnchor += 12;
  while (rhAnchor + midOffset > 71) rhAnchor -= 12;
  if (rhAnchor + allMinOffset <= maxBass + 2) {
    rhAnchor += 12;
  }

  const basses = [iiBass, vBass, iBass];
  return [0, 1, 2].map((idx) => [
    basses[idx],
    ...rhOffsets[idx].map((off) => rhAnchor + off),
  ]) as [number[], number[], number[]];
}

/**
 * Generate 4 multiple-choice options for a full 2-5-1 (either chord symbols or root notes).
 */
export function generateProgressionChoices(
  target: TwoFiveOne,
  mode: 'chords' | 'notes'
): { label: string; isCorrect: boolean }[] {
  const formatProg = (p: TwoFiveOne) =>
    mode === 'chords'
      ? p.chords.map((c) => c.displaySymbol).join('  →  ')
      : p.chords.map((c) => c.root).join('  →  ');

  const correctLabel = formatProg(target);
  const distractors = new Set<string>();

  // 1. Parallel quality (Major <-> Minor of same key) if mode is chords
  if (mode === 'chords') {
    const parallel = ALL_PROGRESSIONS.find(
      (p) => p.keyPc === target.keyPc && p.quality !== target.quality
    );
    if (parallel) distractors.add(formatProg(parallel));
  }

  // 2. Neighboring keys on the Circle of Fifths (common mistakes: off by a 4th or 5th!)
  const sameQualityPool = target.quality === 'major' ? MAJOR_PROGRESSIONS : MINOR_PROGRESSIONS;
  const idx = sameQualityPool.findIndex((p) => p.id === target.id);
  const nearbyIndices = [
    (idx + 1) % sameQualityPool.length,
    (idx + sameQualityPool.length - 1) % sameQualityPool.length,
    (idx + 2) % sameQualityPool.length,
    (idx + sameQualityPool.length - 2) % sameQualityPool.length,
  ];

  for (const ni of nearbyIndices) {
    if (distractors.size >= 3) break;
    const candidate = formatProg(sameQualityPool[ni]);
    if (candidate !== correctLabel) {
      distractors.add(candidate);
    }
  }

  // Fallback random keys if needed
  for (const p of sameQualityPool) {
    if (distractors.size >= 3) break;
    const candidate = formatProg(p);
    if (candidate !== correctLabel) {
      distractors.add(candidate);
    }
  }

  const options = [
    { label: correctLabel, isCorrect: true },
    ...Array.from(distractors)
      .slice(0, 3)
      .map((label) => ({ label, isCorrect: false })),
  ];

  return shuffle(options);
}

/**
 * Generate 4 multiple-choice options for a single degree (ii, V, or I).
 */
export function generateSingleChordChoices(
  target: TwoFiveOne,
  degreeIndex: DegreeIndex,
  mode: 'chords' | 'notes'
): { label: string; isCorrect: boolean }[] {
  const expected = target.chords[degreeIndex];
  const correctLabel = mode === 'chords' ? expected.displaySymbol : expected.root;
  const distractors = new Set<string>();

  const preferFlats = target.accidentalGroup === 'flat';

  if (mode === 'chords') {
    // Same root, wrong quality
    const altQualities: ChordQuality[] = ['maj7', 'm7', '7', 'm7b5'].filter(
      (q) => q !== expected.quality
    ) as ChordQuality[];
    const altQ = altQualities[Math.floor(Math.random() * altQualities.length)];
    const altSymbol = altQ === 'm7b5' ? `${expected.root}ø7` : `${expected.root}${altQ}`;
    distractors.add(altSymbol);

    // Other chords in the same progression or adjacent semitones/fifths
    const offsets = [2, 5, 7, 10, 1, 11];
    for (const off of shuffle(offsets)) {
      if (distractors.size >= 3) break;
      const rootName = pcToNoteName(expected.rootPc + off, preferFlats);
      const sym =
        expected.quality === 'm7b5'
          ? `${rootName}ø7`
          : `${rootName}${expected.quality}`;
      if (sym !== correctLabel) distractors.add(sym);
    }
  } else {
    // Note mode: nearby notes & other degrees
    const offsets = [2, 5, 7, 10, 1, 11, 3, 4];
    for (const off of shuffle(offsets)) {
      if (distractors.size >= 3) break;
      const rootName = pcToNoteName(expected.rootPc + off, preferFlats);
      if (rootName !== correctLabel) distractors.add(rootName);
    }
  }

  const options = [
    { label: correctLabel, isCorrect: true },
    ...Array.from(distractors)
      .slice(0, 3)
      .map((label) => ({ label, isCorrect: false })),
  ];

  return shuffle(options);
}

export function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
