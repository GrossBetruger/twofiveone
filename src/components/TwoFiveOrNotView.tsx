import React, { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Check, Flame, Play, ThumbsDown, ThumbsUp, X } from 'lucide-react';
import {
  generateTwoFiveOrNotQuestion,
  TwoFiveOrNotQuestion,
} from '../theory/twoFiveOrNot';
import { QualityFilter, TargetMode } from '../types/quiz';
import { synth } from '../audio/synth';
import { SheetStaff } from './SheetStaff';

interface TwoFiveOrNotViewProps {
  soundEnabled: boolean;
}

export const TwoFiveOrNotView: React.FC<TwoFiveOrNotViewProps> = ({ soundEnabled }) => {
  const [displayMode, setDisplayMode] = useState<TargetMode>('chords');
  const [quality, setQuality] = useState<QualityFilter>('both');
  const [question, setQuestion] = useState<TwoFiveOrNotQuestion>(() =>
    generateTwoFiveOrNotQuestion('both')
  );
  const [answer, setAnswer] = useState<{ guess: boolean; isCorrect: boolean } | null>(null);
  const [activeMeasure, setActiveMeasure] = useState<0 | 1 | null>(null);
  const [score, setScore] = useState({ correct: 0, total: 0, streak: 0 });

  const handlePlay = useCallback(
    (q: TwoFiveOrNotQuestion = question) => {
      if (!soundEnabled) return;
      synth.playSequence([q.chord1.allMidi, q.chord2.allMidi], 860, (idx) => {
        setActiveMeasure(idx === 0 || idx === 1 ? idx : null);
      });
    },
    [question, soundEnabled]
  );

  const nextCard = useCallback(
    (qualityOverride?: QualityFilter) => {
      synth.stopScheduled();
      setActiveMeasure(null);
      setAnswer(null);
      setQuestion(generateTwoFiveOrNotQuestion(qualityOverride ?? quality));
    },
    [quality]
  );

  const handleGuess = useCallback(
    (guessIsTwoFive: boolean) => {
      if (answer !== null) return;
      const isCorrect = guessIsTwoFive === question.isTwoFive;
      setAnswer({ guess: guessIsTwoFive, isCorrect });
      setScore((prev) => ({
        correct: prev.correct + (isCorrect ? 1 : 0),
        total: prev.total + 1,
        streak: isCorrect ? prev.streak + 1 : 0,
      }));
      if (soundEnabled) {
        synth.playFeedback(isCorrect);
      }
    },
    [answer, question.isTwoFive, soundEnabled]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key === ' ') {
        e.preventDefault();
        handlePlay();
        return;
      }

      if (answer === null) {
        if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'n') {
          e.preventDefault();
          handleGuess(false);
        } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'y') {
          e.preventDefault();
          handleGuess(true);
        }
      } else if (e.key === 'Enter' || e.key === 'ArrowRight') {
        e.preventDefault();
        nextCard();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [answer, handleGuess, handlePlay, nextCard]);

  return (
    <div className="quiz-layout">
      {/* Minimal Filter Bar */}
      <div className="toolbar">
        <div className="segmented">
          {(['chords', 'notes'] as TargetMode[]).map((m) => (
            <button
              key={m}
              type="button"
              className={displayMode === m ? 'active' : ''}
              onClick={() => {
                if (m !== displayMode) {
                  setDisplayMode(m);
                  nextCard();
                }
              }}
            >
              {m === 'chords' ? 'Chords' : 'Notes'}
            </button>
          ))}
        </div>

        <div className="segmented">
          {(['major', 'minor', 'both'] as QualityFilter[]).map((q) => (
            <button
              key={q}
              type="button"
              className={quality === q ? 'active' : ''}
              onClick={() => {
                setQuality(q);
                nextCard(q);
              }}
            >
              {q === 'major' ? 'Major' : q === 'minor' ? 'Minor' : 'Both'}
            </button>
          ))}
        </div>
      </div>

      {/* Main Hot-or-Not Card */}
      <section
        className={`quiz-card ${
          answer ? (answer.isCorrect ? 'state-correct' : 'state-wrong') : ''
        }`}
      >
        <div className="question-top">
          <div className="hon-meta">
            <span className="quality-pill">
              2-5 or Not · {displayMode === 'chords' ? 'Chords' : 'Notes'}
            </span>
            {score.total > 0 && (
              <span className="mono muted hon-score">
                {score.correct}/{score.total}
              </span>
            )}
            {score.streak >= 2 && (
              <span className="hon-streak mono">
                <Flame size={13} />
                {score.streak}
              </span>
            )}
          </div>

          <button
            type="button"
            className="btn-ghost btn-sm"
            onClick={() => handlePlay()}
            disabled={!soundEnabled}
            title="Hear the two chords (Space)"
          >
            <Play size={13} />
            <span>Hear</span>
          </button>
        </div>

        {displayMode === 'notes' ? (
          <SheetStaff
            chord1={question.chord1}
            chord2={question.chord2}
            activeMeasure={activeMeasure}
            revealSymbols={answer !== null}
          />
        ) : (
          <div className="hon-chart" aria-label="Two chord symbols">
            <div className={`hon-chord-box ${activeMeasure === 0 ? 'is-playing' : ''}`}>
              <span className="hon-chord-sym mono">{question.chord1.displaySymbol}</span>
            </div>
            <span className="hon-barline" aria-hidden="true" />
            <div className={`hon-chord-box ${activeMeasure === 1 ? 'is-playing' : ''}`}>
              <span className="hon-chord-sym mono">{question.chord2.displaySymbol}</span>
            </div>
          </div>
        )}

        {/* Binary Choice Buttons */}
        {answer === null ? (
          <div className="hon-actions">
            <button
              type="button"
              className="hon-btn hon-no"
              onClick={() => handleGuess(false)}
            >
              <ThumbsDown size={17} />
              <span>Not a 2-5</span>
              <kbd className="hon-kbd mono">←</kbd>
            </button>
            <button
              type="button"
              className="hon-btn hon-yes"
              onClick={() => handleGuess(true)}
            >
              <ThumbsUp size={17} />
              <span>2-5</span>
              <kbd className="hon-kbd mono">→</kbd>
            </button>
          </div>
        ) : (
          <div className={`feedback-banner ${answer.isCorrect ? 'correct' : 'wrong'}`}>
            <div className="feedback-left">
              <span className="feedback-icon">
                {answer.isCorrect ? <Check size={16} /> : <X size={16} />}
              </span>
              <div className="hon-explanation">
                <strong className="mono">
                  {question.chord1.displaySymbol} → {question.chord2.displaySymbol}
                </strong>
                <span className="muted"> · {question.explanation}</span>
              </div>
            </div>
            <button type="button" className="btn-primary btn-sm" onClick={() => nextCard()}>
              <span>Next</span>
              <ArrowRight size={14} />
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
