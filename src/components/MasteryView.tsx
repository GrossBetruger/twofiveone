import React, { useState } from 'react';
import { Flame, Target, Trophy, RotateCcw, Zap, Clock } from 'lucide-react';
import { MAJOR_PROGRESSIONS, MINOR_PROGRESSIONS, ProgressionQuality } from '../theory/music';
import { getKeyMastery, UserStats } from '../storage/stats';

interface MasteryViewProps {
  stats: UserStats;
  onDrillWeakKeys: (quality: ProgressionQuality | 'both') => void;
  onResetStats: () => void;
}

export const MasteryView: React.FC<MasteryViewProps> = ({
  stats,
  onDrillWeakKeys,
  onResetStats,
}) => {
  const [tab, setTab] = useState<ProgressionQuality>('major');
  const [confirmReset, setConfirmReset] = useState(false);

  const accuracy =
    stats.totalAttempts > 0 ? Math.round((stats.totalCorrect / stats.totalAttempts) * 100) : 0;
  const honAccuracy =
    stats.twoFiveOrNot.attempts > 0
      ? Math.round((stats.twoFiveOrNot.correct / stats.twoFiveOrNot.attempts) * 100)
      : 0;

  const list = tab === 'major' ? MAJOR_PROGRESSIONS : MINOR_PROGRESSIONS;

  const getMasteryTier = (pct: number | null): string => {
    if (pct === null) return 'tier-untested';
    if (pct >= 85) return 'tier-strong';
    if (pct >= 60) return 'tier-mid';
    return 'tier-weak';
  };

  return (
    <div className="mastery-layout">
      {/* Top KPI Cards */}
      <section className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">
            <Target size={15} className="accent-gold" />
            <span>2-5-1 Accuracy</span>
          </div>
          <div className="kpi-value mono">{stats.totalAttempts > 0 ? `${accuracy}%` : '—'}</div>
          <div className="kpi-sub muted">
            {stats.totalCorrect} / {stats.totalAttempts} answered
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <Trophy size={15} className="accent-gold" />
            <span>2-5 or Not</span>
          </div>
          <div className="kpi-value mono">
            {stats.twoFiveOrNot.attempts > 0 ? `${honAccuracy}%` : '—'}
          </div>
          <div className="kpi-sub muted">
            {stats.twoFiveOrNot.correct} / {stats.twoFiveOrNot.attempts} · Best streak{' '}
            {stats.twoFiveOrNot.bestStreak}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <Flame size={15} className="accent-gold" />
            <span>Best Streak</span>
          </div>
          <div className="kpi-value mono">{stats.bestStreak}</div>
          <div className="kpi-sub muted">
            60s Sprint: {stats.bestTimedScore60} pts
          </div>
        </div>

        <div className="kpi-card kpi-action">
          <div className="kpi-label">
            <Zap size={15} className="accent-gold" />
            <span>Targeted Practice</span>
          </div>
          <p className="kpi-sub muted">Focus automatically on your lowest-accuracy keys.</p>
          <button
            type="button"
            className="btn-primary btn-sm"
            onClick={() => onDrillWeakKeys(tab)}
          >
            Drill Weak {tab === 'major' ? 'Major' : 'Minor'} Keys
          </button>
        </div>
      </section>

      {/* Key Mastery Grid */}
      <section className="card-panel">
        <div className="panel-header">
          <div>
            <h2>Key Mastery — Circle of Fifths</h2>
            <p className="muted">
              Track your accuracy and response speed across all 12 keys (saved locally in your browser).
            </p>
          </div>
          <div className="panel-actions">
            <div className="segmented">
              <button
                type="button"
                className={tab === 'major' ? 'active' : ''}
                onClick={() => setTab('major')}
              >
                Major Keys
              </button>
              <button
                type="button"
                className={tab === 'minor' ? 'active' : ''}
                onClick={() => setTab('minor')}
              >
                Minor Keys
              </button>
            </div>
          </div>
        </div>

        <div className="mastery-grid">
          {list.map((prog) => {
            const mastery = getKeyMastery(stats, prog.id);
            const keyStat = stats.byKey[prog.id];
            const avgSec =
              keyStat && keyStat.attempts > 0
                ? (keyStat.totalResponseMs / keyStat.attempts / 1000).toFixed(1)
                : null;

            return (
              <div key={prog.id} className={`mastery-tile ${getMasteryTier(mastery)}`}>
                <div className="tile-top">
                  <span className="tile-key">{prog.label}</span>
                  <span className="tile-pct mono">
                    {mastery !== null ? `${mastery}%` : 'New'}
                  </span>
                </div>
                <div className="tile-chords mono">
                  {prog.chords.map((c) => c.displaySymbol).join(' · ')}
                </div>
                <div className="tile-bar-track">
                  <div
                    className="tile-bar-fill"
                    style={{ width: `${mastery ?? 0}%` }}
                  />
                </div>
                <div className="tile-meta muted">
                  <span>{keyStat ? `${keyStat.attempts} tries` : 'Not practiced'}</span>
                  {avgSec && (
                    <span className="tile-time">
                      <Clock size={11} /> {avgSec}s
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="panel-footer">
          <div className="legend">
            <span className="legend-item">
              <i className="dot tier-strong" /> Strong (85%+)
            </span>
            <span className="legend-item">
              <i className="dot tier-mid" /> Learning (60–84%)
            </span>
            <span className="legend-item">
              <i className="dot tier-weak" /> Needs work (&lt;60%)
            </span>
            <span className="legend-item">
              <i className="dot tier-untested" /> Untested
            </span>
          </div>

          {!confirmReset ? (
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => setConfirmReset(true)}
            >
              <RotateCcw size={13} />
              <span>Reset Stats</span>
            </button>
          ) : (
            <div className="confirm-reset">
              <span className="muted">Clear all local stats?</span>
              <button
                type="button"
                className="btn-danger btn-sm"
                onClick={() => {
                  onResetStats();
                  setConfirmReset(false);
                }}
              >
                Confirm Reset
              </button>
              <button
                type="button"
                className="btn-ghost btn-sm"
                onClick={() => setConfirmReset(false)}
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
