import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Lightbulb,
  ArrowRight,
  RotateCcw,
  Timer,
  Flame,
  Check,
  X,
  SlidersHorizontal,
} from 'lucide-react';
import {
  ALL_PROGRESSIONS,
  checkChordAnswer,
  checkNoteAnswer,
  checkPianoChord,
  DegreeIndex,
  generateProgressionChoices,
  generateSingleChordChoices,
  getChordMidiNotes,
  getProgressionMidiVoicings,
  pcToNoteName,
  TwoFiveOne,
  VOICING_STYLES,
  VoicingStyle,
} from '../theory/music';
import { synth } from '../audio/synth';
import { getWeakProgressions, UserStats } from '../storage/stats';
import {
  DrillMode,
  InputMode,
  KeyFilter,
  QualityFilter,
  QuizConfig,
  QuizQuestion,
  ScopeMode,
  TargetMode,
  TimedSummary,
} from '../types/quiz';
import { PianoKeyboard } from './PianoKeyboard';

interface QuizSessionProps {
  config: QuizConfig;
  onConfigChange: (patch: Partial<QuizConfig>) => void;
  stats: UserStats;
  onRecordAttempt: (progressionId: string, isCorrect: boolean, responseMs: number) => void;
  onRecordTimedScore: (durationSec: 60 | 120, score: number) => void;
}

interface FeedbackState {
  status: 'idle' | 'correct' | 'wrong';
  slotResults?: boolean[];
  chosenIndex?: number;
}

export const QuizSession: React.FC<QuizSessionProps> = ({
  config,
  onConfigChange,
  stats,
  onRecordAttempt,
  onRecordTimedScore,
}) => {
  const questionCounter = useRef(1);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [showFilters, setShowFilters] = useState(false);

  const pool = useMemo<TwoFiveOne[]>(() => {
    let list = ALL_PROGRESSIONS;
    if (config.quality !== 'both') {
      list = list.filter((p) => p.quality === config.quality);
    }
    if (config.keyFilter === 'easy') {
      list = list.filter((p) => p.isEasy);
    } else if (config.keyFilter === 'flat') {
      list = list.filter((p) => p.accidentalGroup === 'flat');
    } else if (config.keyFilter === 'sharp') {
      list = list.filter((p) => p.accidentalGroup === 'sharp');
    } else if (config.keyFilter === 'weak') {
      list = getWeakProgressions(stats, list);
    }
    return list.length > 0 ? list : ALL_PROGRESSIONS;
  }, [config.quality, config.keyFilter, stats]);

  const makeQuestion = useCallback(
    (prevId?: string): QuizQuestion => {
      const candidates =
        pool.length > 1 && prevId ? pool.filter((p) => p.id !== prevId) : pool;
      const progression = candidates[Math.floor(Math.random() * candidates.length)];
      const degreeIndex: DegreeIndex | null =
        config.scope === 'single' ? (Math.floor(Math.random() * 3) as DegreeIndex) : null;
      const choices =
        degreeIndex === null
          ? generateProgressionChoices(progression, config.target)
          : generateSingleChordChoices(progression, degreeIndex, config.target);

      return {
        id: questionCounter.current++,
        progression,
        degreeIndex,
        choices,
        startedAt: Date.now(),
      };
    },
    [pool, config.scope, config.target]
  );

  const [question, setQuestion] = useState<QuizQuestion>(() => makeQuestion());
  const [typedValues, setTypedValues] = useState<[string, string, string]>(['', '', '']);
  const [singleTyped, setSingleTyped] = useState('');
  const [feedback, setFeedback] = useState<FeedbackState>({ status: 'idle' });
  const [showHint, setShowHint] = useState(false);
  const [playingChordIdx, setPlayingChordIdx] = useState<number | null>(null);

  // Piano mode state
  const [pianoActiveStep, setPianoActiveStep] = useState<DegreeIndex>(0);
  const [pianoSelectedNotes, setPianoSelectedNotes] = useState<number[]>([]);
  const [pianoNoteSlots, setPianoNoteSlots] = useState<(number | null)[]>([null, null, null]);
  const [pianoChordStepFeedback, setPianoChordStepFeedback] = useState<'idle' | 'wrong'>('idle');

  // Timed sprint state
  const isTimedMode = config.drill !== 'practice';
  const timedDurationSec: 60 | 120 = config.drill === 'timed120' ? 120 : 60;
  const [timedActive, setTimedActive] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number>(timedDurationSec);
  const [timedScore, setTimedScore] = useState(0);
  const [timedCombo, setTimedCombo] = useState(0);
  const [timedBestCombo, setTimedBestCombo] = useState(0);
  const [timedCorrect, setTimedCorrect] = useState(0);
  const [timedAttempts, setTimedAttempts] = useState(0);
  const [timedSummary, setTimedSummary] = useState<TimedSummary | null>(null);

  const autoAdvanceTimer = useRef<number | null>(null);

  const resetInputsForQuestion = useCallback(
    (nextQ: QuizQuestion) => {
      setTypedValues(['', '', '']);
      setSingleTyped('');
      setFeedback({ status: 'idle' });
      setShowHint(false);
      setPianoSelectedNotes([]);
      setPianoNoteSlots([null, null, null]);
      setPianoChordStepFeedback('idle');
      setPianoActiveStep(nextQ.degreeIndex ?? 0);
      synth.stopScheduled();
      setPlayingChordIdx(null);

      if (config.input === 'type') {
        window.setTimeout(() => {
          inputRefs.current[0]?.focus();
        }, 30);
      }
    },
    [config.input]
  );

  const nextQuestion = useCallback(() => {
    if (autoAdvanceTimer.current) {
      window.clearTimeout(autoAdvanceTimer.current);
      autoAdvanceTimer.current = null;
    }
    const nextQ = makeQuestion(question.progression.id);
    setQuestion(nextQ);
    resetInputsForQuestion(nextQ);
  }, [makeQuestion, question.progression.id, resetInputsForQuestion]);

  useEffect(() => {
    if (autoAdvanceTimer.current) {
      window.clearTimeout(autoAdvanceTimer.current);
      autoAdvanceTimer.current = null;
    }
    setTimedActive(false);
    setTimedSummary(null);
    setTimeLeft(config.drill === 'timed120' ? 120 : 60);
    const nextQ = makeQuestion();
    setQuestion(nextQ);
    resetInputsForQuestion(nextQ);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.quality, config.scope, config.target, config.keyFilter, config.input, config.drill]);

  useEffect(() => {
    if (!timedActive) return;
    if (timeLeft <= 0) {
      setTimedActive(false);
      const prevBest =
        timedDurationSec === 60 ? stats.bestTimedScore60 : stats.bestTimedScore120;
      const isNewRecord = timedScore > prevBest && timedScore > 0;
      onRecordTimedScore(timedDurationSec, timedScore);
      setTimedSummary({
        durationSec: timedDurationSec,
        score: timedScore,
        correct: timedCorrect,
        attempts: timedAttempts,
        bestCombo: timedBestCombo,
        isNewRecord,
      });
      return;
    }

    const id = window.setInterval(() => {
      setTimeLeft((t) => Math.max(0, t - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [
    timedActive,
    timeLeft,
    timedDurationSec,
    timedScore,
    timedCorrect,
    timedAttempts,
    timedBestCombo,
    stats.bestTimedScore60,
    stats.bestTimedScore120,
    onRecordTimedScore,
  ]);

  const startTimedSprint = () => {
    setTimedSummary(null);
    setTimedScore(0);
    setTimedCombo(0);
    setTimedBestCombo(0);
    setTimedCorrect(0);
    setTimedAttempts(0);
    setTimeLeft(timedDurationSec);
    setTimedActive(true);
    const q = makeQuestion();
    setQuestion(q);
    resetInputsForQuestion(q);
  };

  const finishQuestion = useCallback(
    (isCorrect: boolean, extraFeedback?: Partial<FeedbackState>) => {
      const responseMs = Date.now() - question.startedAt;
      onRecordAttempt(question.progression.id, isCorrect, responseMs);
      setFeedback({ status: isCorrect ? 'correct' : 'wrong', ...extraFeedback });

      if (config.soundEnabled) {
        if (isTimedMode) {
          synth.playFeedback(isCorrect);
        } else if (isCorrect && config.autoPlayOnCorrect) {
          const voicings = getProgressionMidiVoicings(question.progression, config.voicing);
          synth.playProgression(voicings, 580, setPlayingChordIdx);
        } else {
          synth.playFeedback(isCorrect);
        }
      }

      if (isTimedMode && timedActive) {
        setTimedAttempts((a) => a + 1);
        if (isCorrect) {
          const nextCombo = timedCombo + 1;
          const multiplier = Math.min(4, 1 + Math.floor(nextCombo / 3));
          const points = (config.scope === 'full' ? 150 : 100) * multiplier;
          setTimedCorrect((c) => c + 1);
          setTimedCombo(nextCombo);
          setTimedBestCombo((b) => Math.max(b, nextCombo));
          setTimedScore((s) => s + points);
        } else {
          setTimedCombo(0);
        }

        autoAdvanceTimer.current = window.setTimeout(() => {
          nextQuestion();
        }, isCorrect ? 500 : 1000);
      }
    },
    [
      question,
      onRecordAttempt,
      config.soundEnabled,
      config.autoPlayOnCorrect,
      config.voicing,
      config.scope,
      isTimedMode,
      timedActive,
      timedCombo,
      nextQuestion,
    ]
  );

  const handlePlayProgression = (voicingOverride?: VoicingStyle) => {
    if (!config.soundEnabled) return;
    const voicings = getProgressionMidiVoicings(
      question.progression,
      voicingOverride ?? config.voicing
    );
    synth.playProgression(voicings, 760, setPlayingChordIdx);
  };

  const handleCycleVoicing = () => {
    const idx = VOICING_STYLES.findIndex((v) => v.id === config.voicing);
    const next = VOICING_STYLES[(idx + 1) % VOICING_STYLES.length].id;
    onConfigChange({ voicing: next });
    if (config.soundEnabled) {
      handlePlayProgression(next);
    }
  };

  const handleTypeSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (feedback.status !== 'idle') {
      if (!isTimedMode) nextQuestion();
      return;
    }
    if (isTimedMode && !timedActive) return;

    const checker = config.target === 'chords' ? checkChordAnswer : checkNoteAnswer;

    if (question.degreeIndex !== null) {
      if (!singleTyped.trim()) return;
      const expected = question.progression.chords[question.degreeIndex];
      finishQuestion(checker(singleTyped, expected));
    } else {
      if (typedValues.every((v) => !v.trim())) return;
      const results = question.progression.chords.map((chord, idx) =>
        checker(typedValues[idx], chord)
      );
      finishQuestion(results.every(Boolean), { slotResults: results });
    }
  };

  const handleSlotChange = (idx: number, raw: string) => {
    if (feedback.status !== 'idle') return;
    const parts = raw.trim().split(/[\s,\-→]+/).filter(Boolean);
    if (parts.length > 1 && idx === 0) {
      const next: [string, string, string] = [
        parts[0] ?? '',
        parts[1] ?? '',
        parts[2] ?? '',
      ];
      setTypedValues(next);
      inputRefs.current[Math.min(2, parts.length - 1)]?.focus();
      return;
    }

    if (raw.endsWith(' ') && raw.trim().length > 0 && idx < 2) {
      const next = [...typedValues] as [string, string, string];
      next[idx] = raw.trim();
      setTypedValues(next);
      inputRefs.current[idx + 1]?.focus();
      return;
    }

    const next = [...typedValues] as [string, string, string];
    next[idx] = raw;
    setTypedValues(next);
  };

  const handleSlotKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && typedValues[idx] === '' && idx > 0) {
      e.preventDefault();
      inputRefs.current[idx - 1]?.focus();
    }
  };

  const handleChoiceSelect = useCallback(
    (choiceIdx: number) => {
      if (feedback.status !== 'idle') return;
      if (isTimedMode && !timedActive) return;
      const choice = question.choices[choiceIdx];
      if (!choice) return;
      finishQuestion(choice.isCorrect, { chosenIndex: choiceIdx });
    },
    [feedback.status, isTimedMode, timedActive, question.choices, finishQuestion]
  );

  const handlePianoKeyPress = (midi: number, pc: number) => {
    if (feedback.status !== 'idle') return;
    if (isTimedMode && !timedActive) return;

    if (config.target === 'notes') {
      if (question.degreeIndex !== null) {
        const expected = question.progression.chords[question.degreeIndex];
        setPianoSelectedNotes([midi]);
        finishQuestion(pc === expected.rootPc);
      } else {
        const nextSlots = [...pianoNoteSlots];
        const emptyIdx = nextSlots.findIndex((s) => s === null);
        if (emptyIdx === -1) return;
        nextSlots[emptyIdx] = midi;
        setPianoNoteSlots(nextSlots);
        setPianoSelectedNotes(nextSlots.filter((n): n is number => n !== null));

        if (emptyIdx === 2) {
          const results = question.progression.chords.map(
            (chord, i) => ((nextSlots[i]! % 12) + 12) % 12 === chord.rootPc
          );
          finishQuestion(results.every(Boolean), { slotResults: results });
        }
      }
    } else {
      setPianoChordStepFeedback('idle');
      setPianoSelectedNotes((prev) =>
        prev.includes(midi) ? prev.filter((n) => n !== midi) : [...prev, midi]
      );
    }
  };

  const handlePianoChordCheck = () => {
    if (feedback.status !== 'idle') return;
    const expectedChord = question.progression.chords[pianoActiveStep];
    const ok = checkPianoChord(pianoSelectedNotes, expectedChord);

    if (question.degreeIndex !== null) {
      finishQuestion(ok);
      return;
    }

    if (ok) {
      if (config.soundEnabled) synth.playChord(pianoSelectedNotes, 0.9, 16);
      if (pianoActiveStep < 2) {
        setPianoActiveStep((s) => (s + 1) as DegreeIndex);
        setPianoSelectedNotes([]);
        setPianoChordStepFeedback('idle');
      } else {
        finishQuestion(true, { slotResults: [true, true, true] });
      }
    } else {
      setPianoChordStepFeedback('wrong');
      if (config.soundEnabled) synth.playFeedback(false);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (config.input === 'choice' && feedback.status === 'idle') {
        if (['1', '2', '3', '4'].includes(e.key)) {
          e.preventDefault();
          handleChoiceSelect(Number(e.key) - 1);
        }
      } else if (e.key === 'Enter' && feedback.status !== 'idle' && !isTimedMode) {
        e.preventDefault();
        nextQuestion();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [config.input, feedback.status, isTimedMode, handleChoiceSelect, nextQuestion]);

  const pianoAnswerHighlight = useMemo(() => {
    if (feedback.status === 'idle') return [];
    const targetChord =
      question.degreeIndex !== null
        ? question.progression.chords[question.degreeIndex]
        : question.progression.chords[pianoActiveStep];
    if (config.target === 'notes') {
      return question.degreeIndex !== null
        ? [48 + targetChord.rootPc]
        : question.progression.chords.map((c) => 48 + c.rootPc);
    }
    return getChordMidiNotes(targetChord, 48);
  }, [feedback.status, question, pianoActiveStep, config.target]);

  const activeChordForPiano = question.progression.chords[pianoActiveStep];
  const hasActiveFilter =
    config.keyFilter !== 'all' || config.scope !== 'full' || config.drill !== 'practice';

  return (
    <div className="quiz-layout">
      {/* Lean Primary Controls */}
      <div className="toolbar">
        <div className="segmented">
          {(['chords', 'notes'] as TargetMode[]).map((t) => (
            <button
              key={t}
              type="button"
              className={config.target === t ? 'active' : ''}
              onClick={() => onConfigChange({ target: t })}
            >
              {t === 'chords' ? 'Chords' : 'Notes'}
            </button>
          ))}
        </div>

        <div className="segmented">
          {(['major', 'minor', 'both'] as QualityFilter[]).map((q) => (
            <button
              key={q}
              type="button"
              className={config.quality === q ? 'active' : ''}
              onClick={() => onConfigChange({ quality: q })}
            >
              {q === 'major' ? 'Major' : q === 'minor' ? 'Minor' : 'Both'}
            </button>
          ))}
        </div>

        <div className="segmented">
          {(['type', 'piano', 'choice'] as InputMode[]).map((m) => (
            <button
              key={m}
              type="button"
              className={config.input === m ? 'active' : ''}
              onClick={() => onConfigChange({ input: m })}
            >
              {m === 'type' ? 'Type' : m === 'piano' ? 'Piano' : 'Choice'}
            </button>
          ))}
        </div>

        <button
          type="button"
          className={`btn-ghost btn-sm filter-toggle ${showFilters || hasActiveFilter ? 'is-active' : ''}`}
          onClick={() => setShowFilters((s) => !s)}
        >
          <SlidersHorizontal size={14} />
          <span>Options</span>
        </button>
      </div>

      {/* Collapsible Secondary Options */}
      {showFilters && (
        <div className="options-drawer">
          <div className="option-item">
            <span className="option-label">Keys</span>
            <select
              className="config-select"
              value={config.keyFilter}
              onChange={(e) => onConfigChange({ keyFilter: e.target.value as KeyFilter })}
            >
              <option value="all">All 12 Keys</option>
              <option value="easy">Easy (C, F, G, Bb, D)</option>
              <option value="flat">Flat Keys</option>
              <option value="sharp">Sharp Keys</option>
              <option value="weak">Weakest Keys</option>
            </select>
          </div>

          <div className="option-item">
            <span className="option-label">Scope</span>
            <div className="segmented">
              {(['full', 'single'] as ScopeMode[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  className={config.scope === s ? 'active' : ''}
                  onClick={() => onConfigChange({ scope: s })}
                >
                  {s === 'full' ? 'Full 2-5-1' : 'Single'}
                </button>
              ))}
            </div>
          </div>

          <div className="option-item">
            <span className="option-label">Timer</span>
            <div className="segmented">
              {(
                [
                  { id: 'practice', label: 'Off' },
                  { id: 'timed60', label: '60s' },
                  { id: 'timed120', label: '120s' },
                ] as { id: DrillMode; label: string }[]
              ).map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  className={config.drill === id ? 'active' : ''}
                  onClick={() => onConfigChange({ drill: id })}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Timed Sprint HUD */}
      {isTimedMode && timedActive && (
        <div className="timed-hud">
          <div className="timed-hud-top">
            <div className="timed-stat">
              <Timer size={15} className="accent-gold" />
              <span className={`mono timed-clock ${timeLeft <= 10 ? 'urgent' : ''}`}>
                {timeLeft}s
              </span>
            </div>
            <div className="timed-stat">
              <span className="mono">{timedScore}</span>
              <span className="muted">pts</span>
            </div>
            <div className="timed-stat">
              <Flame size={15} className={timedCombo >= 3 ? 'accent-gold' : 'muted'} />
              <span className="mono">x{Math.min(4, 1 + Math.floor(timedCombo / 3))}</span>
            </div>
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => setTimedActive(false)}
            >
              Stop
            </button>
          </div>
          <div className="timed-progress-track">
            <div
              className="timed-progress-fill"
              style={{ width: `${(timeLeft / timedDurationSec) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Timed Sprint Ready */}
      {isTimedMode && !timedActive && !timedSummary && (
        <section className="quiz-card sprint-gate">
          <span className="eyebrow">{timedDurationSec}-Second Speed Drill</span>
          <h2>Ready?</h2>
          <p className="muted">
            Personal best:{' '}
            <strong className="mono">
              {timedDurationSec === 60 ? stats.bestTimedScore60 : stats.bestTimedScore120} pts
            </strong>
          </p>
          <button type="button" className="btn-primary" onClick={startTimedSprint}>
            <Play size={15} />
            <span>Start Sprint</span>
          </button>
        </section>
      )}

      {/* Timed Sprint Summary */}
      {isTimedMode && !timedActive && timedSummary && (
        <section className="quiz-card sprint-gate">
          <span className="eyebrow">
            {timedSummary.isNewRecord ? 'New Personal Best' : 'Time Up'}
          </span>
          <h2 className="mono sprint-final-score">{timedSummary.score} pts</h2>
          <div className="sprint-summary-grid">
            <div className="summary-pill">
              <span className="muted">Correct</span>
              <strong className="mono">
                {timedSummary.correct}/{timedSummary.attempts}
              </strong>
            </div>
            <div className="summary-pill">
              <span className="muted">Accuracy</span>
              <strong className="mono">
                {timedSummary.attempts > 0
                  ? Math.round((timedSummary.correct / timedSummary.attempts) * 100)
                  : 0}
                %
              </strong>
            </div>
            <div className="summary-pill">
              <span className="muted">Streak</span>
              <strong className="mono">{timedSummary.bestCombo}</strong>
            </div>
          </div>
          <div className="sprint-actions">
            <button type="button" className="btn-primary" onClick={startTimedSprint}>
              <RotateCcw size={14} />
              <span>Again</span>
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => onConfigChange({ drill: 'practice' })}
            >
              Practice Mode
            </button>
          </div>
        </section>
      )}

      {/* Main Focal Question Card */}
      {(!isTimedMode || timedActive) && (
        <section
          className={`quiz-card ${
            feedback.status === 'correct'
              ? 'state-correct'
              : feedback.status === 'wrong'
                ? 'state-wrong'
                : ''
          }`}
        >
          <div className="question-top">
            <span className={`quality-pill ${question.progression.quality}`}>
              {question.progression.quality === 'major' ? 'Major' : 'Minor'} ·{' '}
              {config.target === 'chords' ? 'Chords' : 'Notes'}
            </span>
            <div className="question-tools">
              <button
                type="button"
                className="btn-ghost btn-sm"
                onClick={handleCycleVoicing}
                title="Switch voicing permutation (Type A / Type B / Shell / Close)"
              >
                <span className="mono">
                  {VOICING_STYLES.find((v) => v.id === config.voicing)?.label}
                </span>
              </button>
              <button
                type="button"
                className="btn-ghost btn-sm"
                onClick={() => handlePlayProgression()}
                disabled={!config.soundEnabled}
                title="Hear 2-5-1"
              >
                <Play size={13} />
                <span>Hear</span>
              </button>
              {!isTimedMode && feedback.status === 'idle' && (
                <button
                  type="button"
                  className={`btn-ghost btn-sm ${showHint ? 'is-active' : ''}`}
                  onClick={() => setShowHint((h) => !h)}
                >
                  <Lightbulb size={13} />
                  <span>Hint</span>
                </button>
              )}
            </div>
          </div>

          <div className="key-hero">
            <h1 className="key-title">{question.progression.label}</h1>
            <div className="roman-strip">
              {question.progression.chords.map((chord, idx) => {
                const isTarget =
                  question.degreeIndex === null || question.degreeIndex === idx;
                const isPianoCurrent =
                  config.input === 'piano' &&
                  config.target === 'chords' &&
                  question.degreeIndex === null &&
                  pianoActiveStep === idx &&
                  feedback.status === 'idle';
                const isPianoCompleted =
                  config.input === 'piano' &&
                  config.target === 'chords' &&
                  question.degreeIndex === null &&
                  idx < pianoActiveStep;
                const isPlaying = playingChordIdx === idx;

                return (
                  <React.Fragment key={chord.degree}>
                    <div
                      className={`roman-pill ${isTarget ? 'is-target' : 'is-dim'} ${
                        isPianoCurrent ? 'is-current' : ''
                      } ${isPianoCompleted ? 'is-done' : ''} ${isPlaying ? 'is-playing' : ''}`}
                    >
                      <span className="roman-label mono">
                        {config.target === 'chords' ? chord.roman : ['2', '5', '1'][idx]}
                      </span>
                      {(feedback.status !== 'idle' || isPianoCompleted) && (
                        <span className="roman-answer mono">
                          {config.target === 'chords' ? chord.displaySymbol : chord.root}
                        </span>
                      )}
                    </div>
                    {idx < 2 && <span className="roman-arrow">→</span>}
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          {showHint && feedback.status === 'idle' && (
            <div className="hint-banner">
              {question.degreeIndex !== null ? (
                <>
                  Root: <strong className="mono">{question.progression.chords[question.degreeIndex].root}</strong>
                  {config.target === 'chords' && config.input === 'piano' && (
                    <>
                      {' · '}
                      <span className="mono">
                        {question.progression.chords[question.degreeIndex].noteNames.join(' ')}
                      </span>
                    </>
                  )}
                </>
              ) : (
                <>
                  Roots:{' '}
                  <strong className="mono">
                    {question.progression.chords.map((c) => c.root).join(' → ')}
                  </strong>
                </>
              )}
            </div>
          )}

          {/* TYPE INPUT */}
          {config.input === 'type' && (
            <form className="type-form" onSubmit={handleTypeSubmit}>
              {question.degreeIndex === null ? (
                <div className="slot-inputs">
                  {question.progression.chords.map((chord, idx) => {
                    const slotStatus =
                      feedback.status === 'idle'
                        ? ''
                        : feedback.slotResults?.[idx]
                          ? 'slot-ok'
                          : 'slot-err';
                    return (
                      <div key={chord.degree} className="slot-field">
                        <input
                          id={`slot-${idx}`}
                          ref={(el) => {
                            inputRefs.current[idx] = el;
                          }}
                          type="text"
                          autoComplete="off"
                          autoCapitalize="off"
                          spellCheck={false}
                          className={`chord-input mono ${slotStatus}`}
                          placeholder={
                            config.target === 'chords'
                              ? chord.roman
                              : `${['2', '5', '1'][idx]} note`
                          }
                          value={typedValues[idx]}
                          onChange={(e) => handleSlotChange(idx, e.target.value)}
                          onKeyDown={(e) => handleSlotKeyDown(idx, e)}
                          readOnly={feedback.status !== 'idle'}
                        />
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="single-slot-wrap">
                  <input
                    ref={(el) => {
                      inputRefs.current[0] = el;
                    }}
                    type="text"
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    className={`chord-input chord-input-lg mono ${
                      feedback.status === 'correct'
                        ? 'slot-ok'
                        : feedback.status === 'wrong'
                          ? 'slot-err'
                          : ''
                    }`}
                    placeholder={
                      config.target === 'chords'
                        ? question.progression.chords[question.degreeIndex].roman
                        : `${['2', '5', '1'][question.degreeIndex]} note`
                    }
                    value={singleTyped}
                    onChange={(e) => setSingleTyped(e.target.value)}
                    readOnly={feedback.status !== 'idle'}
                  />
                </div>
              )}

              <div className="form-actions">
                {feedback.status === 'idle' ? (
                  <button type="submit" className="btn-primary">
                    Check
                  </button>
                ) : (
                  !isTimedMode && (
                    <button type="submit" className="btn-primary">
                      <span>Next</span>
                      <ArrowRight size={15} />
                    </button>
                  )
                )}
              </div>
            </form>
          )}

          {/* CHOICE INPUT */}
          {config.input === 'choice' && (
            <div className="choices-grid">
              {question.choices.map((choice, idx) => {
                let stateClass = '';
                if (feedback.status !== 'idle') {
                  if (choice.isCorrect) stateClass = 'choice-correct';
                  else if (feedback.chosenIndex === idx) stateClass = 'choice-wrong';
                }
                return (
                  <button
                    key={choice.label}
                    type="button"
                    className={`choice-btn ${stateClass}`}
                    onClick={() => handleChoiceSelect(idx)}
                    disabled={feedback.status !== 'idle'}
                  >
                    <span className="choice-key mono">{idx + 1}</span>
                    <span className="choice-text mono">{choice.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* PIANO INPUT */}
          {config.input === 'piano' && (
            <div className="piano-section">
              <div className="piano-prompt-bar">
                {config.target === 'chords' ? (
                  <span className="muted">
                    Build <strong className="mono accent-gold">{activeChordForPiano.roman}</strong>
                    {pianoSelectedNotes.length > 0 && (
                      <>
                        {' · '}
                        <span className="mono">
                          {pianoSelectedNotes
                            .slice()
                            .sort((a, b) => a - b)
                            .map((m) =>
                              pcToNoteName(m % 12, question.progression.accidentalGroup === 'flat')
                            )
                            .join(' ')}
                        </span>
                      </>
                    )}
                  </span>
                ) : question.degreeIndex === null ? (
                  <span className="muted">
                    {['ii', 'V', 'I'].map((deg, idx) => (
                      <span key={deg} className="piano-slot-chip mono">
                        {deg}:{' '}
                        {pianoNoteSlots[idx] !== null
                          ? pcToNoteName(
                              pianoNoteSlots[idx]! % 12,
                              question.progression.accidentalGroup === 'flat'
                            )
                          : '—'}
                      </span>
                    ))}
                  </span>
                ) : (
                  <span className="muted">
                    Tap root of{' '}
                    <strong className="mono accent-gold">
                      {question.progression.chords[question.degreeIndex].roman}
                    </strong>
                  </span>
                )}

                {feedback.status === 'idle' && (
                  <div className="piano-actions">
                    {pianoSelectedNotes.length > 0 && (
                      <button
                        type="button"
                        className="btn-ghost btn-sm"
                        onClick={() => {
                          setPianoSelectedNotes([]);
                          setPianoNoteSlots([null, null, null]);
                          setPianoChordStepFeedback('idle');
                        }}
                      >
                        Clear
                      </button>
                    )}
                    {config.target === 'chords' && (
                      <button
                        type="button"
                        className="btn-primary btn-sm"
                        onClick={handlePianoChordCheck}
                        disabled={pianoSelectedNotes.length === 0}
                      >
                        Check {activeChordForPiano.roman}
                      </button>
                    )}
                  </div>
                )}
              </div>

              {pianoChordStepFeedback === 'wrong' && feedback.status === 'idle' && (
                <div className="piano-inline-err">
                  Not quite — adjust your notes for <strong className="mono">{activeChordForPiano.roman}</strong>.
                </div>
              )}

              <PianoKeyboard
                selectedNotes={feedback.status === 'idle' ? pianoSelectedNotes : []}
                highlightNotes={pianoAnswerHighlight}
                wrongNotes={feedback.status === 'wrong' ? pianoSelectedNotes : []}
                onKeyPress={handlePianoKeyPress}
                soundEnabled={config.soundEnabled}
                readonly={feedback.status !== 'idle'}
              />
            </div>
          )}

          {/* Feedback Strip */}
          {feedback.status !== 'idle' && (
            <div className={`feedback-banner ${feedback.status}`}>
              <div className="feedback-left">
                <span className="feedback-icon">
                  {feedback.status === 'correct' ? <Check size={16} /> : <X size={16} />}
                </span>
                <div className="feedback-chords mono">
                  {question.progression.chords.map((c, idx) => (
                    <span key={c.degree}>
                      <strong>{config.target === 'chords' ? c.displaySymbol : c.root}</strong>
                      {idx < 2 ? ' → ' : ''}
                    </span>
                  ))}
                </div>
              </div>
              {!isTimedMode && config.input !== 'type' && (
                <button type="button" className="btn-primary btn-sm" onClick={nextQuestion}>
                  <span>Next</span>
                  <ArrowRight size={14} />
                </button>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
