import type { Score } from '../types';
import '../styles/ScoreDisplay.css';

interface Props {
  computedScore: Score;
  overrideScore: number | null;
  onOverrideChange: (score: number | null) => void;
  allowOverride: boolean;
}

export default function ScoreDisplay({
  computedScore,
  overrideScore,
  onOverrideChange,
  allowOverride,
}: Props) {
  const finalScore = overrideScore ?? computedScore.total;

  return (
    <div className="score-display">
      <h3>Score Calculation</h3>
      
      <div className="score-breakdown">
        <div className="breakdown-item">
          <span>Base Points:</span>
          <strong>{computedScore.basePoints}</strong>
        </div>
        <div className="breakdown-item">
          <span>Bonus Points:</span>
          <strong>{computedScore.bonusPoints}</strong>
        </div>
        <div className="breakdown-line"></div>
        <div className="breakdown-item total">
          <span>Computed Score:</span>
          <strong>{computedScore.total}</strong>
        </div>
      </div>

      {computedScore.breakdown && (
        <div className="score-explanation">
          <p className="small">{computedScore.breakdown}</p>
        </div>
      )}

      {allowOverride && (
        <div className="override-section">
          <label htmlFor="override-score">Override Score (optional):</label>
          <div className="override-input">
            <input
              id="override-score"
              type="number"
              value={overrideScore ?? ''}
              onChange={(e) => onOverrideChange(e.target.value ? parseInt(e.target.value, 10) : null)}
              placeholder="Leave empty to use computed score"
            />
            {overrideScore !== null && (
              <button onClick={() => onOverrideChange(null)} className="btn-clear">
                Clear Override
              </button>
            )}
          </div>
          <small className="hint">Use this if the rules don't match computed score or for special cases</small>
        </div>
      )}

      <div className="final-score">
        <p>Final Score: <strong className="large">{finalScore}</strong></p>
      </div>
    </div>
  );
}
