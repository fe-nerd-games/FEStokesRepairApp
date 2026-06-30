import { useState, useEffect, useRef, useLayoutEffect } from 'react';
import { useGameStore } from '../state/gameStore';
import { computeScore, isValidDiscretization, validateStability, getStabilizationBonus, getCardPoints } from '../utils/scoring';
import { computeAITurn } from '../utils/ai';
import { meshCards } from '../data/cards';
import type { Card, LogEntry } from '../types';
import StackDisplay from './StackDisplay';
import PlayerHand from './PlayerHand';
import TableSidebar from './TableSidebar';
import CardComponent from './CardComponent';
import AIRulesModal from './AIRulesModal';
import { withBase } from '../utils/assets';
import '../styles/GameBoard.css';

const CARD_BACK = withBase('/cards_png_mini_first/std/titlebackcard.png');

// ── Dark mode hook ────────────────────────────────────────────────
function useDarkMode(): [boolean, () => void] {
  const [dark, setDark] = useState(() => localStorage.getItem('theme') === 'dark');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    localStorage.setItem('theme', dark ? 'dark' : 'light');
  }, [dark]);

  return [dark, () => setDark(d => !d)];
}

// ── Flying card overlay ───────────────────────────────────────────
interface FlyingCardState {
  card: Card;
  srcRect: DOMRect;
  destRect: DOMRect;
}

/** A card face flying from srcRect to destRect, then fading out. */
function FlyingCard({ card, srcRect, destRect, onComplete }: FlyingCardState & { onComplete: () => void }) {
  const [go, setGo] = useState(false);

  useLayoutEffect(() => {
    // Double rAF: first frame paints the card at srcRect, second triggers the transition
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setGo(true)));
    const done = setTimeout(onComplete, 480);
    return () => { cancelAnimationFrame(id); clearTimeout(done); };
  }, []);

  const tx = destRect.left - srcRect.left;
  const ty = destRect.top  - srcRect.top;
  const sc = destRect.width / srcRect.width;

  return (
    <div style={{
      position: 'fixed',
      left: srcRect.left, top: srcRect.top,
      width: srcRect.width, height: srcRect.height,
      zIndex: 9999, pointerEvents: 'none',
      transformOrigin: 'top left',
      filter: 'drop-shadow(0 10px 28px rgba(0,0,0,0.38))',
      willChange: 'transform, opacity',
      transition: go ? 'transform 0.42s cubic-bezier(0.2,0,0,1.15), opacity 0.28s ease 0.18s' : 'none',
      transform: go ? `translate(${tx}px,${ty}px) scale(${sc})` : 'none',
      opacity: go ? 0 : 1,
    }}>
      <CardComponent card={card} selected={false} />
    </div>
  );
}

/** A card-back flying from deck to hand, representing the draw animation. */
function FlyingCardBack({ srcRect, destRect, onComplete }: { srcRect: DOMRect; destRect: DOMRect; onComplete: () => void }) {
  const [go, setGo] = useState(false);

  useLayoutEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setGo(true)));
    const done = setTimeout(onComplete, 420);
    return () => { cancelAnimationFrame(id); clearTimeout(done); };
  }, []);

  const tx = destRect.left - srcRect.left;
  const ty = destRect.top  - srcRect.top;
  const sc = destRect.width / srcRect.width;

  return (
    <div style={{
      position: 'fixed',
      left: srcRect.left, top: srcRect.top,
      width: srcRect.width, height: srcRect.height,
      zIndex: 9990, pointerEvents: 'none',
      transformOrigin: 'top left',
      willChange: 'transform, opacity',
      transition: go ? 'transform 0.38s cubic-bezier(0.2,0,0,1.1), opacity 0.25s ease 0.15s' : 'none',
      transform: go ? `translate(${tx}px,${ty}px) scale(${sc})` : 'none',
      opacity: go ? 0 : 0.88,
    }}>
      <img src={CARD_BACK} alt="" style={{ width: '100%', borderRadius: '0.5rem', display: 'block' }} />
    </div>
  );
}

// ── Other players bar ─────────────────────────────────────────────
function OtherPlayersBar({ players, currentIdx }: { players: { id: number; name: string; isComputer: boolean; hand: Card[] }[]; currentIdx: number }) {
  const others = players.filter((_, i) => i !== currentIdx);
  if (others.length === 0) return null;

  return (
    <div className="other-players-bar">
      {others.map(player => (
        <div key={player.id} className="other-player-section">
          <div className="other-player-name">
            {player.isComputer ? '🤖' : '👤'} {player.name}
            <span className="hand-count">({player.hand.length})</span>
          </div>
          <div className="other-player-cards">
            {player.hand.map((_, i) => (
              <div key={i} className="card-back-mini">
                <img src={CARD_BACK} alt="card" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Log entry row (shared between GameBoard panel and GameOver) ────
export function LogEntryRow({ entry }: { entry: LogEntry }) {
  const typeClass = `log-type-${entry.type}`;
  return (
    <li className={`game-log-entry ${typeClass}`}>
      <span className="log-turn">T{entry.turn}</span>
      {entry.cardImageUrl && (
        <img src={withBase(entry.cardImageUrl)} alt={entry.cardName ?? ''} className="log-card-thumb" />
      )}
      <span className="log-msg">{entry.message}</span>
      {(entry.stackVelocity || entry.stackPressure) && (
        <span className="log-stack-comp">
          [{entry.stackVelocity ?? '—'}+{entry.stackPressure ?? '—'}
          {entry.stackExtras && entry.stackExtras.length > 0 ? ` +${entry.stackExtras.join('+')}` : ''}
          {entry.stackMesh ? ` on ${entry.stackMesh}` : ''}]
        </span>
      )}
      {entry.score !== undefined && (
        <span className="log-score">+{entry.score} pts</span>
      )}
    </li>
  );
}

// ── GameBoard ─────────────────────────────────────────────────────
export default function GameBoard() {
  const game = useGameStore((state) => state.game);
  const playCard = useGameStore((state) => state.playCard);
  const discardCard = useGameStore((state) => state.discardCard);
  const closeStack = useGameStore((state) => state.closeStack);
  const nextTurn = useGameStore((state) => state.nextTurn);
  const resetGame = useGameStore((state) => state.resetGame);
  const startGame = useGameStore((state) => state.startGame);
  const addLogEntry = useGameStore((state) => state.addLogEntry);
  const hasPlayedCardThisTurn = useGameStore((state) => state.hasPlayedCardThisTurn());

  const [dark, toggleDark] = useDarkMode();
  const [showAIRules, setShowAIRules] = useState(false);

  // Close-stack modal
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [closeStackConfirm, setCloseStackConfirm] = useState<string | null>(null);
  const [isStable, setIsStable] = useState(false);
  const [isOptimalConvergent, setIsOptimalConvergent] = useState(false);
  const [isPressureRobust, setIsPressureRobust] = useState(false);
  const [autoAssessment, setAutoAssessment] = useState<[boolean, boolean, boolean] | null>(null);
  const [hoverCardImg, setHoverCardImg] = useState<string | null>(null);
  const [hoverCardPos, setHoverCardPos] = useState<{ x: number; y: number } | null>(null);

  // CPU cooldown countdown
  const [countdown, setCountdown] = useState<number | null>(null);
  const [modalInteracted, setModalInteracted] = useState(false);
  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Points label toggle + crop toggle
  const [showPointsLabels, setShowPointsLabels] = useState(true);
  const [cropCards, setCropCards] = useState(false);

  // Success animation
  const [successAnim, setSuccessAnim] = useState<{ score: number } | null>(null);

  // Log
  const [showLog, setShowLog] = useState(false);

  // Animation state
  const [flyingCard, setFlyingCard] = useState<FlyingCardState | null>(null);
  const [drawCard, setDrawCard] = useState<{ srcRect: DOMRect; destRect: DOMRect } | null>(null);
  const [leavingCardId, setLeavingCardId] = useState<string | null>(null);
  const [arrivedCardId, setArrivedCardId] = useState<string | null>(null);
  const [discardAnimKey, setDiscardAnimKey] = useState(0);

  // Initial deal animation — fires on new game ID
  const [dealSequence, setDealSequence] = useState(0);
  const prevGameIdRef = useRef<string | null>(null);


  // CPU player
  const aiActing = useRef(false);
  const aiPendingAfterClose = useRef(false);
  const aiRejectedStackIds = useRef<Set<string>>(new Set());
  const aiTurnKeyRef = useRef<string>('');
  const [aiContinueTrigger, setAiContinueTrigger] = useState(0);
  const [aiStatus, setAiStatus] = useState<string | null>(null);

  // ── New game / deal animation ──────────────────────────────────
  useEffect(() => {
    if (!game) return;
    if (game.gameId !== prevGameIdRef.current) {
      prevGameIdRef.current = game.gameId;
      setDealSequence(s => s + 1);
    }
  }, [game?.gameId]);


  // ── CPU close cooldown ─────────────────────────────────────────
  useEffect(() => {
    if (!closeStackConfirm || !aiPendingAfterClose.current || modalInteracted) return;
    const cooldown = game?.config?.cpuCooldown ?? -1; // default: manual only for old saves
    if (cooldown === -1) return; // ∞ — manual only, no timer

    if (cooldown === 0) {
      // Instant: auto-accept without showing any countdown
      handleConfirmCloseStack(closeStackConfirm);
      return;
    }

    setCountdown(cooldown);
    countdownIntervalRef.current = setInterval(() => {
      setCountdown(prev => (prev !== null && prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => { if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current); };
  }, [closeStackConfirm, modalInteracted]);

  // Auto-accept when countdown hits zero
  useEffect(() => {
    if (countdown === 0 && closeStackConfirm && aiPendingAfterClose.current) {
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
      setCountdown(null);
      handleConfirmCloseStack(closeStackConfirm);
    }
  }, [countdown]);

  // ── CPU automation ─────────────────────────────────────────────
  useEffect(() => {
    if (!game || game.status !== 'in_progress') return;
    const currentPlayer = game.players[game.currentPlayerIdx];
    if (!currentPlayer?.isComputer) return;
    if (aiActing.current) return;

    // Clear rejected stacks when a genuinely new turn starts (different player or turn number).
    const turnKey = `${game.turn}-${game.currentPlayerIdx}`;
    if (turnKey !== aiTurnKeyRef.current) {
      aiRejectedStackIds.current = new Set();
      aiTurnKeyRef.current = turnKey;
    }

    aiActing.current = true;
    const actions = computeAITurn(game, aiRejectedStackIds.current);
    const timers: ReturnType<typeof setTimeout>[] = [];
    const stepDelay = game.config.cpuDelay ?? 700;
    let delay = stepDelay;

    for (const action of actions) {
      const captured = action;

      if (captured.type === 'closeStack') {
        // Pause CPU and ask human player(s) to verify the stability assessment
        timers.push(setTimeout(() => {
          const stackIdx = game.stacks.findIndex(s => s.id === captured.stackId) + 1;
          setAiStatus(`⚠️ CPU proposes closing Stack ${stackIdx} — please verify`);
          addLogEntry({ type: 'note', playerName: currentPlayer.name, message: `${currentPlayer.name} proposes closing Stack ${stackIdx}` });
          aiPendingAfterClose.current = true;
          handleCloseStack(captured.stackId);
          // Remaining actions (play/discard/endTurn) are skipped; human confirmation triggers nextTurn.
        }, delay));
        break; // Do not schedule further actions — human confirmation resumes the turn
      }

      timers.push(setTimeout(() => {
        switch (captured.type) {
          case 'playCard': {
            const card = currentPlayer.hand.find(c => c.id === captured.cardId);
            const stackIdx = game.stacks.findIndex(s => s.id === captured.stackId) + 1;
            setAiStatus(`Playing ${card?.name ?? 'card'} on Stack ${stackIdx}…`);
            setArrivedCardId(captured.cardId);
            setTimeout(() => setArrivedCardId(null), 600);
            setDiscardAnimKey(k => k + 1);
            playCard(captured.cardId, captured.stackId);
            break;
          }
          case 'discard': {
            const card = currentPlayer.hand.find(c => c.id === captured.cardId);
            setAiStatus(`Discarding ${card?.name ?? 'card'}…`);
            setDiscardAnimKey(k => k + 1);
            discardCard(captured.cardId);
            break;
          }
          case 'endTurn':
            setAiStatus(null);
            aiActing.current = false;
            nextTurn();
            break;
        }
      }, delay));
      delay += stepDelay;
    }

    return () => {
      timers.forEach(clearTimeout);
      aiActing.current = false;
      aiPendingAfterClose.current = false;
      setAiStatus(null);
    };
  }, [game?.currentPlayerIdx, game?.turn, game?.status, aiContinueTrigger]);

  if (!game || !game.stacks || game.stacks.length === 0) {
    return <div className="game-board">Game not initialized properly. Try refreshing the page.</div>;
  }

  const currentPlayer = game.players[game.currentPlayerIdx];
  if (!currentPlayer) {
    return <div className="game-board">Player data missing. Try refreshing.</div>;
  }

  const teamScore = game.teamScore;
  const playerColors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#f9ca24', '#6c5ce7', '#a29bfe'];
  const currentPlayerColor = playerColors[game.currentPlayerIdx % playerColors.length];
  const isCpuTurn = currentPlayer.isComputer;

  // ── Action handlers ────────────────────────────────────────────
  const handlePlayCard = (cardId: string, stackId: string) => {
    const card = game.players[game.currentPlayerIdx].hand.find(c => c.id === cardId);

    // Capture src (card in hand) and dest (stack) before state update
    const cardEl  = document.querySelector<HTMLElement>(`[data-card-id="${cardId}"]`);
    const stackEl = document.querySelector<HTMLElement>(`[data-stack-id="${stackId}"]`);
    if (card && cardEl) {
      const srcRect  = cardEl.getBoundingClientRect();
      const destRect = stackEl
        ? stackEl.getBoundingClientRect()
        : new DOMRect(srcRect.left, Math.max(srcRect.top - 280, 10), srcRect.width, srcRect.height);
      setFlyingCard({ card, srcRect, destRect });
    }

    // Draw animation: card-back flies from deck to hand
    const deckEl = document.querySelector<HTMLElement>('.deck-stack');
    const handEl = document.querySelector<HTMLElement>('.hand-cards');
    if (deckEl && handEl && game.deck.length > 0) {
      const deckRect = deckEl.getBoundingClientRect();
      const handRect = handEl.getBoundingClientRect();
      const drawDest = new DOMRect(
        Math.min(handRect.right - 130, handRect.left + handRect.width * 0.8),
        handRect.top + 8,
        120, 180,
      );
      setTimeout(() => setDrawCard({ srcRect: deckRect, destRect: drawDest }), 80);
    }

    setLeavingCardId(cardId);
    playCard(cardId, stackId);
    setSelectedCardId(null);

    setArrivedCardId(cardId);
    setTimeout(() => {
      setArrivedCardId(null);
      setLeavingCardId(null);
    }, 600);
  };

  const handleDiscardCard = (cardId: string) => {
    const card = game.players[game.currentPlayerIdx].hand.find(c => c.id === cardId);

    const cardEl = document.querySelector<HTMLElement>(`[data-card-id="${cardId}"]`);
    const discardEl = document.querySelector<HTMLElement>('.discard-stack');
    if (card && cardEl) {
      const srcRect = cardEl.getBoundingClientRect();
      const destRect = discardEl
        ? discardEl.getBoundingClientRect()
        : new DOMRect(window.innerWidth - 200, 300, 82, 123);
      setFlyingCard({ card, srcRect, destRect });
    }

    setLeavingCardId(cardId);
    discardCard(cardId);
    setSelectedCardId(null);
    setDiscardAnimKey(k => k + 1);

    setTimeout(() => setLeavingCardId(null), 500);
  };

  const handleCloseStack = (stackId: string) => {
    const stack = game.stacks.find(s => s.id === stackId);
    const assessment = validateStability(
      stack?.velocitySpace ?? null,
      stack?.pressureSpace ?? null,
      stack?.extras ?? [],
      stack?.meshType ?? 'unstructured',
    );
    setAutoAssessment(assessment);
    setIsStable(assessment[0]);
    setIsOptimalConvergent(assessment[1]);
    setIsPressureRobust(assessment[2]);
    setCloseStackConfirm(stackId);
  };

  const handleConfirmCloseStack = (stackId: string) => {
    const stack = game.stacks.find(s => s.id === stackId);
    if (stack) {
      const disc = { velocitySpace: stack.velocitySpace, pressureSpace: stack.pressureSpace, meshType: stack.meshType, extras: stack.extras };
      if (isValidDiscretization(disc) && isStable) {
        const cardPts = getCardPoints(stack.velocitySpace, stack.pressureSpace, stack.meshType);
        let sc = cardPts.total;
        if (isOptimalConvergent) sc += 2;
        if (isPressureRobust) sc += 2;
        sc += getStabilizationBonus(stack.extras);
        setSuccessAnim({ score: sc });
        setTimeout(() => setSuccessAnim(null), 1800);
      }
    }
    closeStack(stackId, isStable, isOptimalConvergent && isStable, isPressureRobust && isStable);
    setCloseStackConfirm(null);
    setAutoAssessment(null);
    setIsStable(false);
    setIsOptimalConvergent(false);
    setIsPressureRobust(false);
    setCountdown(null);
    setModalInteracted(false);
    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);

    // If this close was proposed by the CPU, let the CPU continue its turn
    // (play a card + end turn) rather than jumping straight to nextTurn().
    if (aiPendingAfterClose.current) {
      aiPendingAfterClose.current = false;
      aiActing.current = false;
      setAiStatus(null);
      setTimeout(() => setAiContinueTrigger(t => t + 1), 400);
    }
  };

  const handleRejectCloseStack = () => {
    const rejectedStackId = closeStackConfirm;
    setCloseStackConfirm(null);
    setAutoAssessment(null);
    setIsStable(false);
    setIsOptimalConvergent(false);
    setIsPressureRobust(false);
    setCountdown(null);
    setModalInteracted(false);
    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    // If CPU proposed this close, remember the rejection and let CPU continue its turn.
    if (aiPendingAfterClose.current) {
      if (rejectedStackId) aiRejectedStackIds.current.add(rejectedStackId);
      aiPendingAfterClose.current = false;
      aiActing.current = false;
      setAiStatus(null);
      setTimeout(() => setAiContinueTrigger(t => t + 1), 400);
    }
  };

  const handleNextTurn = () => {
    nextTurn();
    setSelectedCardId(null);
  };

  // ── Score previews ─────────────────────────────────────────────
  const stackScores = game.stacks.map((stack) => {
    const isValid = isValidDiscretization({ velocitySpace: stack.velocitySpace, pressureSpace: stack.pressureSpace, meshType: stack.meshType, extras: stack.extras });
    return isValid ? computeScore({ velocitySpace: stack.velocitySpace, pressureSpace: stack.pressureSpace, meshType: stack.meshType, extras: stack.extras }) : null;
  });

  return (
    <div className="game-board">
      {/* ── Header ── */}
      <div className="game-header">
        <div className="player-section">
          <div className="player-indicator" style={{ borderLeftColor: currentPlayerColor }}>
            <h2>{currentPlayer.name}{currentPlayer.isComputer ? ' 🤖' : ''}</h2>
            {currentPlayer.isComputer
              ? <p className="current-player-badge cpu-badge">🤖 {aiStatus ?? 'Thinking…'}</p>
              : <p className="current-player-badge">🎮 Your Turn</p>
            }
          </div>
          <div className="restart-buttons">
            <button onClick={() => startGame(game.config)} className="btn-restart-small" title="Replay with same setup">
              ↺ Same setup
            </button>
            <button onClick={resetGame} className="btn-restart-small btn-restart-new" title="Back to setup screen">
              ⇤ New setup
            </button>
          </div>
        </div>

        <div className="turn-info">
          <p>Turn: {game.turn} / 20</p>
          <p><strong>Team Score: {teamScore}</strong></p>
          <div className="header-toggles">
            <button className="btn-pts-toggle" onClick={() => setShowAIRules(true)} title="How the computer plays">
              🤖 CPU rules
            </button>
            <button className="btn-pts-toggle" onClick={() => setCropCards(p => !p)} title="Toggle card crop">
              {cropCards ? '⬜ full' : '⬛ crop'}
            </button>
            <button className="btn-pts-toggle" onClick={() => setShowPointsLabels(p => !p)} title="Toggle points labels">
              {showPointsLabels ? '— pts' : '+ pts'}
            </button>
            <button className="btn-dark-toggle" onClick={toggleDark} title="Toggle dark mode">
              {dark ? '☀️' : '🌙'}
            </button>
          </div>
        </div>

        <div className="player-list">
          <h3>Players ({game.players.length})</h3>
          <ul>
            {game.players.map((p, idx) => (
              <li key={p.id} className={idx === game.currentPlayerIdx ? 'active' : ''}>
                <span className="player-color" style={{ backgroundColor: playerColors[idx % playerColors.length] }} />
                {p.name}{p.isComputer ? ' 🤖' : ''}: {p.hand.length} cards
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ── Other players' hands ── */}
      <OtherPlayersBar players={game.players} currentIdx={game.currentPlayerIdx} />

      {/* ── Main table ── */}
      <div className="game-table">
        {/* Stacks area */}
        <div className="stacks-area">
          {/* Game log */}
          {showLog && (
            <div className="game-log-panel">
              <div className="game-log-header">
                <h3>Game Log</h3>
                <button className="btn-toggle-log" onClick={() => setShowLog(false)}>✕</button>
              </div>
              <div className="game-log-content">
                {(game.log ?? []).length > 0 ? (
                  <ul className="game-log-list">
                    {[...(game.log ?? [])].reverse().map((entry) => (
                      <LogEntryRow key={entry.id} entry={entry} />
                    ))}
                  </ul>
                ) : (
                  <p className="game-log-empty">No actions yet.</p>
                )}
              </div>
            </div>
          )}
          {!showLog && (
            <button className="btn-show-log" onClick={() => setShowLog(true)}>▶ Log</button>
          )}

          {/* Stacks grid */}
          <div className="stacks-container">
            {game.stacks.map((stack, idx) => {
              const score = stackScores[idx];
              return (
                <div key={stack.id} className="stack-wrapper" data-stack-id={stack.id}>
                  <StackDisplay
                    stack={stack}
                    label={`Stack ${idx + 1}`}
                    isSelectable={false}
                    isSelected={false}
                    onClose={() => handleCloseStack(stack.id)}
                    canCloseStack={!hasPlayedCardThisTurn && !isCpuTurn}
                    arrivedCardId={arrivedCardId}
                    showPoints={showPointsLabels}
                    cropCard={cropCards}
                  />
                  {score && (
                    <div className="stack-score-preview">
                      <p>Score: <strong>{score.total}</strong></p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Sidebar */}
        <TableSidebar
          deckCount={game.deck.length}
          discardPile={game.discard}
          discardedStackCount={game.discardedStackCount ?? 0}
          history={game.history}
          teamScore={teamScore}
          discardAnimKey={discardAnimKey}
        />
      </div>

      {/* ── Close stack modal ── */}
      {closeStackConfirm !== null && (
        <div
          className="modal-overlay"
          onClick={() => { if (!aiPendingAfterClose.current) setCloseStackConfirm(null); }}
        >
          <div className="modal-content" onClick={(e) => {
            e.stopPropagation();
            if (countdown !== null && !modalInteracted) {
              setModalInteracted(true);
              if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
              setCountdown(null);
            }
          }}>
            <h3>Close and Score Stack</h3>

            {/* CPU cooldown countdown — top of modal */}
            {aiPendingAfterClose.current && countdown !== null && !modalInteracted && (
              <div className="cpu-countdown">
                <div className="cpu-countdown-bar" style={{ width: `${(countdown / (game.config.cpuCooldown > 0 ? game.config.cpuCooldown : 1)) * 100}%` }} />
                <span className="cpu-countdown-text">Auto-accepting in {countdown}s</span>
                <button
                  className="btn-dismiss-countdown"
                  onClick={() => {
                    setModalInteracted(true);
                    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
                    setCountdown(null);
                  }}
                >
                  I need more time
                </button>
              </div>
            )}

            {aiPendingAfterClose.current && !modalInteracted && (
              <div className="auto-assessment incomplete" style={{ marginBottom: '0.5rem' }}>
                <strong>🤖 CPU action</strong> — please verify the stability assessment below before confirming.
              </div>
            )}

            {/* Stack cards preview */}
            {(() => {
              const closingStack = game.stacks.find(s => s.id === closeStackConfirm);
              if (!closingStack) return null;
              const meshCard = meshCards.find(
                c => c.discretization?.meshType === closingStack.meshType && !c.id.includes('empty')
              ) ?? { id: 'mesh-fallback', category: 'mesh' as const, name: closingStack.meshType, imageUrl: `/cards_png_mini_first/mesh/stdmesh.png` };
              const allCards = [meshCard, ...closingStack.cards];
              if (allCards.length === 0) return null;
              return (
                <div className="modal-stack-cards">
                  {allCards.map(card => (
                    <CardComponent key={card.id} card={card} selected={false} showPoints={false} enableZoom cropCard />
                  ))}
                </div>
              );
            })()}

            {/* Auto-assessment banner — hidden once user interacts */}
            {!modalInteracted && (() => {
              const closingStack = game.stacks.find(s => s.id === closeStackConfirm);
              if (!closingStack) return null;
              const { velocitySpace: v, pressureSpace: p } = closingStack;
              if (!v || !p) {
                return <div className="auto-assessment incomplete"><strong>Auto-assessment:</strong> incomplete — velocity or pressure missing.</div>;
              }
              if (!autoAssessment) return null;
              const [stable, optimal, robust] = autoAssessment;
              return (
                <div className={`auto-assessment ${stable ? 'assessed-stable' : 'assessed-unstable'}`}>
                  <strong>Auto-assessment</strong> for <code>{v}–{p}</code>:{' '}
                  {stable ? (
                    <>
                      <span className="badge badge-stable">Stable</span>
                      {optimal && <span className="badge badge-optimal">Optimal</span>}
                      {robust && <span className="badge badge-robust">P-robust</span>}
                    </>
                  ) : (
                    <span className="badge badge-unstable">Not stable</span>
                  )}
                  <small>Pre-filled below — override if the manual says otherwise.</small>
                </div>
              );
            })()}

            <p>Validate the discretization:</p>
            {(() => {
              const hoverOn = (img: string) => (e: React.MouseEvent) => {
                setHoverCardImg(img);
                setHoverCardPos({ x: e.clientX, y: e.clientY });
              };
              const hoverMove = (e: React.MouseEvent) => {
                if (hoverCardImg) setHoverCardPos({ x: e.clientX, y: e.clientY });
              };
              const hoverOff = () => { setHoverCardImg(null); setHoverCardPos(null); };

              const closingStack = game.stacks.find(s => s.id === closeStackConfirm);
              const velImg  = closingStack?.cards.find(c => c.category === 'velocity')?.imageUrl ?? null;
              const presImg = closingStack?.cards.find(c => c.category === 'pressure')?.imageUrl ?? null;
              const meshImg = meshCards.find(c => c.discretization?.meshType === closingStack?.meshType && !c.id.includes('empty'))?.imageUrl ?? null;
              const OC_IMG = '/cards_png_mini_first/reward/oc.png';
              const PR_IMG = '/cards_png_mini_first/reward/pr.png';

              return (
                <>
                  <div className="validation-group" onMouseMove={hoverMove}>
                    <label className="validation-checkbox">
                      <input type="checkbox" checked={isStable} onChange={(e) => { setIsStable(e.target.checked); if (!e.target.checked) { setIsOptimalConvergent(false); setIsPressureRobust(false); } }} />
                      <span><strong>Stable</strong><small>Is this inf-sup stable?</small></span>
                    </label>
                    <label
                      className={`validation-checkbox ${!isStable ? 'disabled' : ''}`}
                      onMouseEnter={hoverOn(OC_IMG)} onMouseLeave={hoverOff}
                    >
                      <input type="checkbox" checked={isOptimalConvergent && isStable} onChange={(e) => setIsOptimalConvergent(e.target.checked && isStable)} disabled={!isStable} />
                      <span><strong>Optimal Convergent</strong><small>+2 pts</small></span>
                    </label>
                    <label
                      className={`validation-checkbox ${!isStable ? 'disabled' : ''}`}
                      onMouseEnter={hoverOn(PR_IMG)} onMouseLeave={hoverOff}
                    >
                      <input type="checkbox" checked={isPressureRobust && isStable} onChange={(e) => setIsPressureRobust(e.target.checked && isStable)} disabled={!isStable} />
                      <span><strong>Pressure Robust</strong><small>+2 pts</small></span>
                    </label>
                  </div>

                  {/* Score preview */}
                  {closingStack && (() => {
                    const cardPts = getCardPoints(closingStack.velocitySpace, closingStack.pressureSpace, closingStack.meshType);
                    const extrasBonus = getStabilizationBonus(closingStack.extras);
                    let calculatedScore = 0;
                    if (isStable) {
                      calculatedScore = cardPts.total;
                      if (isOptimalConvergent) calculatedScore += 2;
                      if (isPressureRobust) calculatedScore += 2;
                    }
                    calculatedScore += extrasBonus;
                    return (
                      <div className="score-breakdown" onMouseMove={hoverMove}>
                        <h4>Points:</h4>
                        <div className="breakdown-items">
                          {isStable ? (
                            <>
                              <div className="breakdown-item" onMouseEnter={velImg ? hoverOn(velImg) : undefined} onMouseLeave={hoverOff}>
                                <span>Velocity ({closingStack.velocitySpace ?? '—'}):</span><strong>+{cardPts.velocity}</strong>
                              </div>
                              <div className="breakdown-item" onMouseEnter={presImg ? hoverOn(presImg) : undefined} onMouseLeave={hoverOff}>
                                <span>Pressure ({closingStack.pressureSpace ?? '—'}):</span><strong>+{cardPts.pressure}</strong>
                              </div>
                              <div className="breakdown-item" onMouseEnter={meshImg ? hoverOn(meshImg) : undefined} onMouseLeave={hoverOff}>
                                <span>Mesh ({closingStack.meshType}):</span><strong>+{cardPts.mesh}</strong>
                              </div>
                              {isOptimalConvergent && (
                                <div className="breakdown-item" onMouseEnter={hoverOn(OC_IMG)} onMouseLeave={hoverOff}>
                                  <span>Optimal convergence:</span><strong>+2</strong>
                                </div>
                              )}
                              {isPressureRobust && (
                                <div className="breakdown-item" onMouseEnter={hoverOn(PR_IMG)} onMouseLeave={hoverOff}>
                                  <span>Pressure robust:</span><strong>+2</strong>
                                </div>
                              )}
                            </>
                          ) : (
                            <div className="breakdown-item unstable"><span>Not stable — cards returned to discard</span><strong>0 pts</strong></div>
                          )}
                          {closingStack.extras.length > 0 && (
                            <div className="breakdown-item">
                              <span>Stabilizations ({closingStack.extras.join(', ')}):</span>
                              <strong>{extrasBonus >= 0 ? '+' : ''}{extrasBonus}</strong>
                            </div>
                          )}
                        </div>
                        <div className="breakdown-total"><span>Total:</span><strong>{calculatedScore} pts</strong></div>
                      </div>
                    );
                  })()}
                </>
              );
            })()}

            <div className="modal-actions">
              {aiPendingAfterClose.current ? (
                <button onClick={handleRejectCloseStack} className="btn-cancel btn-reject">
                  Reject (Keep Open)
                </button>
              ) : (
                <button onClick={handleRejectCloseStack} className="btn-cancel">Cancel</button>
              )}
              <button onClick={() => handleConfirmCloseStack(closeStackConfirm)} className="btn-confirm">Close Stack</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Player hand — always show the human player's hand; grayed when CPU is acting ── */}
      {(() => {
        const humanIdx = game.players.findIndex(p => !p.isComputer);
        if (humanIdx === -1) return null; // all-CPU game

        if (currentPlayer.isComputer) {
          // Show the (first) human's hand grayed out while CPU plays
          return (
            <PlayerHand
              selectedCardId={null}
              onSelectCard={() => {}}
              onPlayCard={() => {}}
              onDiscardCard={() => {}}
              onNextTurn={() => {}}
              showPoints={showPointsLabels}
              cropToImage={cropCards}
              disabled={true}
              viewPlayerIdx={humanIdx}
            />
          );
        }

        return (
          <PlayerHand
            selectedCardId={selectedCardId}
            onSelectCard={setSelectedCardId}
            onPlayCard={handlePlayCard}
            onDiscardCard={handleDiscardCard}
            onNextTurn={handleNextTurn}
            leavingCardId={leavingCardId}
            dealSequence={dealSequence}
            showPoints={showPointsLabels}
            cropToImage={cropCards}
          />
        );
      })()}

      {/* ── Modal hover card preview ── */}
      {hoverCardImg && hoverCardPos && (
        <div style={{
          position: 'fixed',
          left: Math.min(hoverCardPos.x + 20, window.innerWidth - 180),
          top: Math.max(8, Math.min(hoverCardPos.y - 100, window.innerHeight - 280)),
          width: 160,
          zIndex: 10001,
          pointerEvents: 'none',
          borderRadius: 10,
          boxShadow: '0 8px 32px rgba(0,0,0,0.55)',
        }}>
          <img src={withBase(hoverCardImg)} alt="" style={{ width: '100%', borderRadius: 10, display: 'block' }} />
        </div>
      )}

      {/* ── Flying card overlay ── */}
      {flyingCard && (
        <FlyingCard
          {...flyingCard}
          onComplete={() => setFlyingCard(null)}
        />
      )}
      {drawCard && (
        <FlyingCardBack
          srcRect={drawCard.srcRect}
          destRect={drawCard.destRect}
          onComplete={() => setDrawCard(null)}
        />
      )}

      {/* ── Stack success celebration ── */}
      {successAnim && (
        <div className="stack-success-overlay" aria-live="polite">
          <div className="stack-success-popup">
            <div className="success-check">✓</div>
            <div className="success-score">+{successAnim.score} pts</div>
            <div className="success-label">Stack Complete!</div>
          </div>
        </div>
      )}

      {/* ── CPU rules help ── */}
      {showAIRules && <AIRulesModal onClose={() => setShowAIRules(false)} />}
    </div>
  );
}
