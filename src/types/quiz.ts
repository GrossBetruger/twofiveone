import { DegreeIndex, TwoFiveOne, VoicingStyle } from '../theory/music';

export type TargetMode = 'chords' | 'notes';
export type InputMode = 'type' | 'piano' | 'choice';
export type QualityFilter = 'major' | 'minor' | 'both';
export type ScopeMode = 'full' | 'single';
export type KeyFilter = 'all' | 'easy' | 'flat' | 'sharp' | 'weak';
export type DrillMode = 'practice' | 'timed60' | 'timed120';

export interface QuizConfig {
  target: TargetMode;
  input: InputMode;
  quality: QualityFilter;
  scope: ScopeMode;
  keyFilter: KeyFilter;
  drill: DrillMode;
  voicing: VoicingStyle;
  soundEnabled: boolean;
  autoPlayOnCorrect: boolean;
}

export interface QuizQuestion {
  id: number;
  progression: TwoFiveOne;
  degreeIndex: DegreeIndex | null; // null when scope === 'full'
  choices: { label: string; isCorrect: boolean }[];
  startedAt: number;
}

export interface TimedSummary {
  durationSec: 60 | 120;
  score: number;
  correct: number;
  attempts: number;
  bestCombo: number;
  isNewRecord: boolean;
}
