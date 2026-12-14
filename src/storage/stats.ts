import { ALL_PROGRESSIONS, TwoFiveOne } from '../theory/music';
import { QualityFilter, QuizConfig, TargetMode } from '../types/quiz';

export interface KeyStat {
  attempts: number;
  correct: number;
  totalResponseMs: number;
  lastPracticed: number;
}

export interface TwoFiveOrNotStats {
  attempts: number;
  correct: number;
  currentStreak: number;
  bestStreak: number;
}

export interface UserStats {
  version: 1;
  totalAttempts: number;
  totalCorrect: number;
  currentStreak: number;
  bestStreak: number;
  bestTimedScore60: number;
  bestTimedScore120: number;
  byKey: Record<string, KeyStat>; // keyed by TwoFiveOne.id e.g. "C-major"
  twoFiveOrNot: TwoFiveOrNotStats;
}

export interface UserPrefs {
  quiz: Partial<QuizConfig>;
  honMode: TargetMode;
  honQuality: QualityFilter;
}

const STORAGE_KEY = 'twofiveone_stats_v1';
const PREFS_KEY = 'twofiveone_prefs_v1';

export function createEmptyStats(): UserStats {
  return {
    version: 1,
    totalAttempts: 0,
    totalCorrect: 0,
    currentStreak: 0,
    bestStreak: 0,
    bestTimedScore60: 0,
    bestTimedScore120: 0,
    byKey: {},
    twoFiveOrNot: {
      attempts: 0,
      correct: 0,
      currentStreak: 0,
      bestStreak: 0,
    },
  };
}

export function loadStats(): UserStats {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyStats();
    const parsed = JSON.parse(raw) as Partial<UserStats>;
    if (parsed.version !== 1) return createEmptyStats();
    const empty = createEmptyStats();
    return {
      ...empty,
      ...parsed,
      byKey: parsed.byKey ?? {},
      twoFiveOrNot: {
        ...empty.twoFiveOrNot,
        ...(parsed.twoFiveOrNot ?? {}),
      },
    };
  } catch {
    return createEmptyStats();
  }
}

export function saveStats(stats: UserStats): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function loadPrefs(): UserPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { quiz: {}, honMode: 'chords', honQuality: 'both' };
    const parsed = JSON.parse(raw) as Partial<UserPrefs>;
    return {
      quiz: parsed.quiz ?? {},
      honMode: parsed.honMode === 'notes' ? 'notes' : 'chords',
      honQuality:
        parsed.honQuality === 'major' || parsed.honQuality === 'minor'
          ? parsed.honQuality
          : 'both',
    };
  } catch {
    return { quiz: {}, honMode: 'chords', honQuality: 'both' };
  }
}

export function savePrefs(prefs: UserPrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function recordAttempt(
  stats: UserStats,
  progressionId: string,
  isCorrect: boolean,
  responseMs: number
): UserStats {
  const prevKey: KeyStat = stats.byKey[progressionId] ?? {
    attempts: 0,
    correct: 0,
    totalResponseMs: 0,
    lastPracticed: 0,
  };

  const nextStreak = isCorrect ? stats.currentStreak + 1 : 0;
  const clampedMs = Math.min(Math.max(responseMs, 100), 60000);

  const next: UserStats = {
    ...stats,
    totalAttempts: stats.totalAttempts + 1,
    totalCorrect: stats.totalCorrect + (isCorrect ? 1 : 0),
    currentStreak: nextStreak,
    bestStreak: Math.max(stats.bestStreak, nextStreak),
    byKey: {
      ...stats.byKey,
      [progressionId]: {
        attempts: prevKey.attempts + 1,
        correct: prevKey.correct + (isCorrect ? 1 : 0),
        totalResponseMs: prevKey.totalResponseMs + clampedMs,
        lastPracticed: Date.now(),
      },
    },
  };

  saveStats(next);
  return next;
}

export function recordTwoFiveOrNotAttempt(stats: UserStats, isCorrect: boolean): UserStats {
  const prev = stats.twoFiveOrNot;
  const nextStreak = isCorrect ? prev.currentStreak + 1 : 0;
  const next: UserStats = {
    ...stats,
    twoFiveOrNot: {
      attempts: prev.attempts + 1,
      correct: prev.correct + (isCorrect ? 1 : 0),
      currentStreak: nextStreak,
      bestStreak: Math.max(prev.bestStreak, nextStreak),
    },
  };
  saveStats(next);
  return next;
}

export function recordTimedHighScore(
  stats: UserStats,
  durationSec: 60 | 120,
  score: number
): UserStats {
  const next: UserStats = {
    ...stats,
    bestTimedScore60:
      durationSec === 60 ? Math.max(stats.bestTimedScore60, score) : stats.bestTimedScore60,
    bestTimedScore120:
      durationSec === 120 ? Math.max(stats.bestTimedScore120, score) : stats.bestTimedScore120,
  };
  saveStats(next);
  return next;
}

export function clearStats(): UserStats {
  const empty = createEmptyStats();
  saveStats(empty);
  return empty;
}

/**
 * Returns a mastery score 0..100 for a progression, or null if never attempted.
 */
export function getKeyMastery(stats: UserStats, progressionId: string): number | null {
  const s = stats.byKey[progressionId];
  if (!s || s.attempts === 0) return null;
  return Math.round((s.correct / s.attempts) * 100);
}

/**
 * Returns the weakest progressions from a candidate pool, prioritizing:
 * 1) Keys with lowest accuracy (below 85%)
 * 2) Untested keys if few weak keys exist
 */
export function getWeakProgressions(
  stats: UserStats,
  pool: TwoFiveOne[] = ALL_PROGRESSIONS
): TwoFiveOne[] {
  const scored = pool.map((p) => {
    const s = stats.byKey[p.id];
    if (!s || s.attempts === 0) {
      return { p, priority: 0.55 };
    }
    const accuracy = s.correct / s.attempts;
    return { p, priority: accuracy };
  });

  scored.sort((a, b) => a.priority - b.priority);
  const weak = scored.filter((item) => item.priority < 0.85).map((item) => item.p);
  if (weak.length >= 3) return weak.slice(0, 8);
  return scored.slice(0, Math.min(6, scored.length)).map((item) => item.p);
}
