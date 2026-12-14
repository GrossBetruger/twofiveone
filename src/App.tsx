import React, { useCallback, useEffect, useState } from 'react';
import { Flame, Volume2, VolumeX } from 'lucide-react';
import { ProgressionQuality } from './theory/music';
import {
  clearStats,
  loadPrefs,
  loadStats,
  recordAttempt,
  recordTimedHighScore,
  recordTwoFiveOrNotAttempt,
  savePrefs,
  UserStats,
} from './storage/stats';
import { QualityFilter, QuizConfig, TargetMode } from './types/quiz';
import { QuizSession } from './components/QuizSession';
import { TwoFiveOrNotView } from './components/TwoFiveOrNotView';
import { MasteryView } from './components/MasteryView';
import { ReferenceView } from './components/ReferenceView';

type AppTab = 'practice' | 'twofiveornot' | 'mastery' | 'reference';

const DEFAULT_CONFIG: QuizConfig = {
  target: 'chords',
  input: 'type',
  quality: 'major',
  scope: 'full',
  keyFilter: 'all',
  drill: 'practice',
  voicing: 'typeA',
  soundEnabled: true,
  autoPlayOnCorrect: true,
};

export const App: React.FC = () => {
  const [tab, setTab] = useState<AppTab>('practice');
  const [initialPrefs] = useState(() => loadPrefs());

  const [config, setConfig] = useState<QuizConfig>(() => ({
    ...DEFAULT_CONFIG,
    ...initialPrefs.quiz,
    drill: 'practice', // Always start in practice mode on fresh page load
  }));
  const [honMode, setHonMode] = useState<TargetMode>(initialPrefs.honMode);
  const [honQuality, setHonQuality] = useState<QualityFilter>(initialPrefs.honQuality);
  const [stats, setStats] = useState<UserStats>(() => loadStats());

  // Persist user preferences in browser localStorage
  useEffect(() => {
    savePrefs({
      quiz: {
        target: config.target,
        input: config.input,
        quality: config.quality,
        scope: config.scope,
        keyFilter: config.keyFilter,
        voicing: config.voicing,
        soundEnabled: config.soundEnabled,
        autoPlayOnCorrect: config.autoPlayOnCorrect,
      },
      honMode,
      honQuality,
    });
  }, [config, honMode, honQuality]);

  const handleConfigChange = useCallback((patch: Partial<QuizConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleRecordAttempt = useCallback(
    (progressionId: string, isCorrect: boolean, responseMs: number) => {
      setStats((prev) => recordAttempt(prev, progressionId, isCorrect, responseMs));
    },
    []
  );

  const handleRecordTwoFiveOrNot = useCallback((isCorrect: boolean) => {
    setStats((prev) => recordTwoFiveOrNotAttempt(prev, isCorrect));
  }, []);

  const handleRecordTimedScore = useCallback((durationSec: 60 | 120, score: number) => {
    setStats((prev) => recordTimedHighScore(prev, durationSec, score));
  }, []);

  const handleDrillWeakKeys = useCallback((quality: ProgressionQuality | 'both') => {
    setConfig((prev) => ({
      ...prev,
      quality,
      keyFilter: 'weak',
      drill: 'practice',
    }));
    setTab('practice');
  }, []);

  const handleResetStats = useCallback(() => {
    setStats(clearStats());
  }, []);

  return (
    <div className="app-shell">
      <header className="topbar">
        <button type="button" className="brand" onClick={() => setTab('practice')}>
          <span className="brand-mark mono">ii–V–I</span>
          <span className="brand-name">TwoFiveOne</span>
        </button>

        <nav className="nav-tabs" aria-label="Main Navigation">
          {(
            [
              { id: 'practice', label: 'Practice' },
              { id: 'twofiveornot', label: '2-5 or Not' },
              { id: 'mastery', label: 'Mastery' },
              { id: 'reference', label: 'Reference' },
            ] as { id: AppTab; label: string }[]
          ).map(({ id, label }) => (
            <button
              key={id}
              type="button"
              className={`nav-tab ${tab === id ? 'active' : ''}`}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="topbar-right">
          {stats.currentStreak > 0 && (
            <div className="streak-pill" title={`Best streak: ${stats.bestStreak}`}>
              <Flame size={14} className="accent-gold" />
              <span className="mono">{stats.currentStreak}</span>
            </div>
          )}
          <button
            type="button"
            className="icon-btn"
            onClick={() => handleConfigChange({ soundEnabled: !config.soundEnabled })}
            aria-label={config.soundEnabled ? 'Mute audio' : 'Enable audio'}
            title={config.soundEnabled ? 'Audio On' : 'Audio Muted'}
          >
            {config.soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>
        </div>
      </header>

      <main className="main-content">
        {tab === 'practice' && (
          <QuizSession
            config={config}
            onConfigChange={handleConfigChange}
            stats={stats}
            onRecordAttempt={handleRecordAttempt}
            onRecordTimedScore={handleRecordTimedScore}
          />
        )}

        {tab === 'twofiveornot' && (
          <TwoFiveOrNotView
            soundEnabled={config.soundEnabled}
            displayMode={honMode}
            quality={honQuality}
            onDisplayModeChange={setHonMode}
            onQualityChange={setHonQuality}
            stats={stats.twoFiveOrNot}
            onRecordAttempt={handleRecordTwoFiveOrNot}
          />
        )}

        {tab === 'mastery' && (
          <MasteryView
            stats={stats}
            onDrillWeakKeys={handleDrillWeakKeys}
            onResetStats={handleResetStats}
          />
        )}

        {tab === 'reference' && (
          <ReferenceView
            soundEnabled={config.soundEnabled}
            voicing={config.voicing}
            onVoicingChange={(voicing) => handleConfigChange({ voicing })}
          />
        )}
      </main>
    </div>
  );
};

export default App;
