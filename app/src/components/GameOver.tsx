import { useState, useEffect, useRef } from 'react';
import { useGameStore } from '../state/gameStore';
import { validateStability } from '../utils/scoring';
import { velocityCards, pressureCards, meshCards, extraCards, rewardCards } from '../data/cards';
import type { CompletedDiscretization, Card } from '../types';
import CardComponent from './CardComponent';
import { LogEntryRow } from './GameBoard';
import { withBase } from '../utils/assets';
import '../styles/GameOver.css';

function cardsForEntry(entry: CompletedDiscretization): Card[] {
  const { discretization: d } = entry;
  const cards: Card[] = [];

  const mesh = meshCards.find(c => c.discretization?.meshType === d.meshType && !c.id.includes('empty'));
  if (mesh) cards.push(mesh);

  const vel = velocityCards.find(c => c.discretization?.velocitySpace === d.velocitySpace);
  if (vel) cards.push(vel);

  const pres = pressureCards.find(c => c.discretization?.pressureSpace === d.pressureSpace);
  if (pres) cards.push(pres);

  for (const extra of d.extras) {
    const ec = extraCards.find(c => c.discretization?.extras?.includes(extra as never));
    if (ec) cards.push(ec);
  }

  const [, isOptimal, isRobust] = validateStability(d.velocitySpace, d.pressureSpace, d.extras, d.meshType);
  if (isOptimal) {
    const oc = rewardCards.find(c => c.id === 'oc');
    if (oc) cards.push(oc);
  }
  if (isRobust) {
    const pr = rewardCards.find(c => c.id === 'pr');
    if (pr) cards.push(pr);
  }

  return cards;
}

function imgFor(type: 'vel' | 'pres' | 'mesh' | 'extra', value: string): string | null {
  if (type === 'vel')   return velocityCards.find(c => c.discretization?.velocitySpace === value)?.imageUrl ?? null;
  if (type === 'pres')  return pressureCards.find(c => c.discretization?.pressureSpace === value)?.imageUrl ?? null;
  if (type === 'mesh')  return meshCards.find(c => c.discretization?.meshType === value && !c.id.includes('empty'))?.imageUrl ?? null;
  if (type === 'extra') return extraCards.find(c => c.discretization?.extras?.includes(value as never))?.imageUrl ?? null;
  return null;
}

export default function GameOver() {
  const game = useGameStore((state) => state.game);
  const resetGame = useGameStore((state) => state.resetGame);
  const startGame = useGameStore((state) => state.startGame);

  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [hoverImg, setHoverImg] = useState<string | null>(null);
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number } | null>(null);
  const [restartCountdown, setRestartCountdown] = useState(60);
  const [countdownActive, setCountdownActive] = useState(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!game || !countdownActive) return;
    intervalRef.current = setInterval(() => {
      setRestartCountdown(prev => {
        if (prev <= 1) {
          clearInterval(intervalRef.current!);
          startGame(game.config);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [countdownActive, game]);

  const stopCountdown = () => {
    setCountdownActive(false);
    if (intervalRef.current) clearInterval(intervalRef.current);
  };

  if (!game) return <div>Loading...</div>;

  const teamScore = game.teamScore;

  const toggleExpand = (i: number) =>
    setExpanded(prev => { const s = new Set(prev); s.has(i) ? s.delete(i) : s.add(i); return s; });

  const onHover = (img: string | null) => (e: React.MouseEvent) => {
    setHoverImg(img);
    setHoverPos(img ? { x: e.clientX, y: e.clientY } : null);
  };
  const onMove = (e: React.MouseEvent) => {
    if (hoverImg) setHoverPos({ x: e.clientX, y: e.clientY });
  };
  const onLeave = () => { setHoverImg(null); setHoverPos(null); };

  return (
    <div className="game-over" onMouseMove={onMove}>
      {/* Cursor-following card preview */}
      {hoverImg && hoverPos && (
        <div style={{
          position: 'fixed',
          left: Math.min(hoverPos.x + 20, window.innerWidth - 180),
          top: Math.max(8, Math.min(hoverPos.y - 100, window.innerHeight - 280)),
          width: 160,
          zIndex: 10001,
          pointerEvents: 'none',
          borderRadius: 10,
          boxShadow: '0 8px 32px rgba(0,0,0,0.55)',
        }}>
          <img src={withBase(hoverImg)} alt="" style={{ width: '100%', borderRadius: 10, display: 'block' }} />
        </div>
      )}

      <div className="game-over-header">
        <div>
          <h1>Game Over!</h1>
          <p className="team-result">Team Score: <strong>{teamScore}</strong></p>
        </div>
        <div className="game-over-restart">
          {countdownActive && (
            <div className="restart-countdown">
              <div className="restart-countdown-bar">
                <div
                  className="restart-countdown-fill"
                  style={{ width: `${(restartCountdown / 60) * 100}%` }}
                />
              </div>
              <span className="restart-countdown-text">
                Restarting same setup in {restartCountdown}s…
              </span>
              <button className="btn-more-time" onClick={stopCountdown}>
                ⏸ More time
              </button>
            </div>
          )}
          <button onClick={() => { stopCountdown(); startGame(game.config); }} className="btn-primary btn-same-setup">
            ↺ Same setup
          </button>
          <button onClick={() => { stopCountdown(); resetGame(); }} className="btn-primary btn-new-setup">
            ⇤ New setup
          </button>
        </div>
      </div>

      <div className="game-over-columns">
        {/* Left: stats */}
        <div className="game-stats">
          <h3>Statistics</h3>
          <div className="stats-grid">
            <div className="stat">
              <span>Total Turns</span>
              <strong>{game.turn}</strong>
            </div>
            <div className="stat">
              <span>Completed Stacks</span>
              <strong>{game.history.length}</strong>
            </div>
            <div className="stat">
              <span>Players</span>
              <strong>{game.players.length}</strong>
            </div>
            <div className="stat">
              <span>Active Stacks</span>
              <strong>{game.stacks.length}</strong>
            </div>
          </div>
        </div>

        {/* Right: history */}
        {game.history.length > 0 && (
          <div className="game-history">
            <h3>Completed Discretizations</h3>
            <div className="history-list">
              {game.history.map((entry, i) => {
                const isOpen = expanded.has(i);
                const { discretization: d } = entry;
                const cards = isOpen ? cardsForEntry(entry) : [];
                const [, isOptimal, isRobust] = validateStability(d.velocitySpace, d.pressureSpace, d.extras, d.meshType);

                return (
                  <div key={i} className={`history-entry${isOpen ? ' history-entry--open' : ''}`}>
                    {/* Summary row — always visible */}
                    <div className="history-summary" onClick={() => toggleExpand(i)}>
                      <div className="history-disc">
                        <span
                          className="history-vel"
                          onMouseEnter={hoverImg !== null || d.velocitySpace ? onHover(imgFor('vel', d.velocitySpace ?? '')) : undefined}
                          onMouseLeave={onLeave}
                        >{d.velocitySpace ?? '—'}</span>
                        <span className="history-sep">+</span>
                        <span
                          className="history-pres"
                          onMouseEnter={onHover(imgFor('pres', d.pressureSpace ?? ''))}
                          onMouseLeave={onLeave}
                        >{d.pressureSpace ?? '—'}</span>
                        {d.extras.map(ex => (
                          <span
                            key={ex}
                            className="history-extras"
                            onMouseEnter={onHover(imgFor('extra', ex))}
                            onMouseLeave={onLeave}
                          >+{ex}</span>
                        ))}
                        <span
                          className="history-mesh"
                          onMouseEnter={onHover(imgFor('mesh', d.meshType ?? ''))}
                          onMouseLeave={onLeave}
                        >on {d.meshType}</span>
                        {isOptimal && (
                          <span
                            className="history-badge badge-oc"
                            onMouseEnter={onHover(rewardCards.find(c => c.id === 'oc')?.imageUrl ?? null)}
                            onMouseLeave={onLeave}
                          >OC</span>
                        )}
                        {isRobust && (
                          <span
                            className="history-badge badge-pr"
                            onMouseEnter={onHover(rewardCards.find(c => c.id === 'pr')?.imageUrl ?? null)}
                            onMouseLeave={onLeave}
                          >PR</span>
                        )}
                      </div>
                      <div className="history-right">
                        <span className="history-score">+{entry.score.total} pts</span>
                        <span className="history-toggle">{isOpen ? '▲' : '▼'}</span>
                      </div>
                    </div>

                    {/* Expanded card display */}
                    {isOpen && (
                      <div className="history-cards">
                        {cards.map(card => (
                          <CardComponent
                            key={card.id}
                            card={card}
                            selected={false}
                            showPoints={false}
                            enableZoom
                            cropCard
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Full game log */}
      {(game.log ?? []).length > 0 && (
        <div className="gameover-log">
          <h3>Game Log</h3>
          <ul className="game-log-list gameover-log-list">
            {[...(game.log ?? [])].reverse().map((entry) => (
              <LogEntryRow key={entry.id} entry={entry} />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
