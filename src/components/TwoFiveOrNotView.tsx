import React, { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Check, Flame, Play, ThumbsDown, ThumbsUp, X } from 'lucide-react';
import {
  generateTwoFiveOrNotQuestion,
  TwoFiveOrNotQuestion,
} from '../theory/twoFiveOrNot';
import {
  pickRandomRealBookSnippet,
  RealBookSnippet,
} from '../theory/realbookSnippets';
import { QualityFilter, TargetMode } from '../types/quiz';
import { synth } from '../audio/synth';
import { SheetStaff } from './SheetStaff';
import { LeadSheetStaff } from './LeadSheetStaff';

interface TwoFiveOrNotViewProps {
  soundEnabled: boolean;
}

export const TwoFiveOrNotView: React.FC<TwoFiveOrNotViewProps> = ({ soundEnabled }) => {
  const [displayMode, setDisplayMode] = useState<TargetMode>('chords');
  const [quality, setQuality] = useState<QualityFilter>('both');

  // Chords mode = Real Book lead sheet snippets; Notes mode = Grand Staff chord sight-reading
  const [snippet, setSnippet] = useState<RealBookSnippet>(() =>
    pickRandomRealBookSnippet('both')
  );
  const [staffQuestion, setStaffQuestion] = useState<TwoFiveOrNotQuestion>(() =>
    generateTwoFiveOrNotQuestion('both')
  );

  const [answer, setAnswer] = useState<{ guess: boolean; isCorrect: boolean } | null>(null);
  const [activeMeasure, setActiveMeasure] = useState<0 | 1 | null>(null);
  const [score, setScore] = useState({ correct: 0, total: 0, streak: 0 });

  const currentIsTwoFive =
    displayMode === 'chords' ? snippet.isTwoFive : staffQuestion.isTwoFive;
  const currentChord1 =
    displayMode === 'chords' ? snippet.chord1 : staffQuestion.chord1;
  const currentChord2 =
    displayMode === 'chords' ? snippet.chord2 : staffQuestion.chord2;
  const currentExplanation =
    displayMode === 'chords' ? snippet.explanation : staffQuestion.explanation;

  const handlePlay = useCallback(() => {
    if (!soundEnabled) return;
    if (displayMode === 'chords') {
      synth.playLeadSheet(
        snippet.chord1.allMidi,
        snippet.chord2.allMidi,
        snippet.melody1.map((e) => ({ midi: e.spelled?.midi ?? null, beats: e.beats })),
        snippet.melody2.map((e) => ({ midi: e.spelled?.midi ?? null, beats: e.beats })),
        132,
        setActiveMeasure
      );
    } else {
      synth.playSequence(
        [staffQuestion.chord1.allMidi, staffQuestion.chord2.allMidi],
        860,
        (idx) => {
          setActiveMeasure(idx === 0 || idx === 1 ? idx : null);
        }
      );
    }
  }, [displayMode, snippet, staffQuestion, soundEnabled]);

  const nextCard = useCallback(
    (modeOverride?: TargetMode, qualityOverride?: QualityFilter) => {
      const m = modeOverride ?? displayMode;
      const q = qualityOverride ?? quality;
      synth.stopScheduled();
      setActiveMeasure(null);
      setAnswer(null);
      if (m === 'chords') {
        setSnippet((prev) => pickRandomRealBookSnippet(q, prev.id));
      } else {
        setStaffQuestion(generateTwoFiveOrNotQuestion(q));
      }
    },
    [displayMode, quality]
  );

  const handleGuess = useCallback(
    (guessIsTwoFive: boolean) => {
      if (answer !== null) return;
      const isCorrect = guessIsTwoFive === currentIsTwoFive;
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
    [answer, currentIsTwoFive, soundEnabled]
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
                  nextCard(m, quality);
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
                nextCard(displayMode, q);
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
              2-5 or Not · {displayMode === 'chords' ? 'Real Book' : 'Notes'}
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
            onClick={handlePlay}
            disabled={!soundEnabled}
            title="Hear excerpt (Space)"
          >
            <Play size={13} />
            <span>Hear</span>
          </button>
        </div>

        {displayMode === 'chords' ? (
          <LeadSheetStaff
            chord1={snippet.chord1}
            chord2={snippet.chord2}
            melody1={snippet.melody1}
            melody2={snippet.melody2}
            activeMeasure={activeMeasure}
            showChords
            standardLabel={answer ? `${snippet.standard} · ${snippet.bars}` : null}
          />
        ) : (
          <SheetStaff
            chord1={staffQuestion.chord1}
            chord2={staffQuestion.chord2}
            activeMeasure={activeMeasure}
            revealSymbols={answer !== null}
          />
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
                  {currentChord1.displaySymbol} → {currentChord2.displaySymbol}
                </strong>
                <span className="muted"> · {currentExplanation}</span>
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
