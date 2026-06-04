import { useState, useEffect, useRef } from 'react';
import { useGameStore } from '../state/gameStore';
import type { Card } from '../types';
import CardComponent from './CardComponent';
import '../styles/PlayerHand.css';

interface PlayerHandProps {
  selectedCardId: string | null;
  onSelectCard: (cardId: string | null) => void;
  onPlayCard: (cardId: string, stackId: string) => void;
  onDiscardCard: (cardId: string) => void;
  onNextTurn: () => void;
  leavingCardId?: string | null;
  dealSequence?: number;
  showPoints?: boolean;
  cropToImage?: boolean;
  disabled?: boolean;       // grayed-out waiting view (CPU turn)
  viewPlayerIdx?: number;   // which player's hand to display (defaults to currentPlayerIdx)
}

export default function PlayerHand({
  selectedCardId,
  onSelectCard,
  onPlayCard,
  onDiscardCard,
  onNextTurn,
  leavingCardId,
  dealSequence,
  showPoints = true,
  cropToImage = false,
  disabled = false,
  viewPlayerIdx,
}: PlayerHandProps) {
  const game = useGameStore((state) => state.game);
  const canPlayCardOnStack = useGameStore((state) => state.canPlayCardOnStack);
  const [showingOptions, setShowingOptions] = useState(false);

  // All hooks before any early returns
  const prevHandRef = useRef<Card[]>([]);
  const [newCardId, setNewCardId] = useState<string | null>(null);
  const [isDeal, setIsDeal] = useState(false);
  const prevDealSeqRef = useRef<number | undefined>(undefined);

  const playerIdx = viewPlayerIdx !== undefined ? viewPlayerIdx : (game?.currentPlayerIdx ?? 0);
  const currentPlayer = game ? game.players[playerIdx] : null;
  const cards: Card[] = currentPlayer?.hand ?? [];

  useEffect(() => {
    const prev = prevHandRef.current;
    if (cards.length > prev.length && prev.length > 0) {
      const newCard = cards.find(c => !prev.some(p => p.id === c.id));
      if (newCard) {
        setNewCardId(newCard.id);
        const t = setTimeout(() => setNewCardId(null), 600);
        return () => clearTimeout(t);
      }
    }
    prevHandRef.current = cards;
  }, [cards]);

  useEffect(() => {
    if (dealSequence !== undefined && dealSequence !== prevDealSeqRef.current) {
      prevDealSeqRef.current = dealSequence;
      setIsDeal(true);
      const t = setTimeout(() => setIsDeal(false), 1200);
      return () => clearTimeout(t);
    }
  }, [dealSequence]);

  if (!game) return <div className="player-hand empty">Game not loaded</div>;
  if (!currentPlayer) return <div className="player-hand empty">Player data missing</div>;
  if (cards.length === 0) return <div className="player-hand empty">No cards in hand</div>;

  const hasPlayedCard = game.cardPlayedThisTurn;
  const selectedCard = selectedCardId ? cards.find((c) => c.id === selectedCardId) : null;

  const getValidStacksForCard = (card: Card): string[] =>
    game.stacks.filter(s => canPlayCardOnStack(card, s.id)).map(s => s.id);

  const validStacks = selectedCard ? getValidStacksForCard(selectedCard) : [];

  const handleCardClick = (cardId: string) => {
    if (selectedCardId === cardId) {
      onSelectCard(null);
      setShowingOptions(false);
    } else {
      onSelectCard(cardId);
      setShowingOptions(true);
    }
  };

  const handlePlayCard = (cardId: string, stackId: string) => {
    onPlayCard(cardId, stackId);
    setShowingOptions(false);
    onSelectCard(null);
  };

  const handleDiscardCard = (cardId: string) => {
    onDiscardCard(cardId);
    setShowingOptions(false);
    onSelectCard(null);
  };

  return (
    <div className={`player-hand${disabled ? ' hand-disabled' : ''}`}>
      {disabled && (
        <div className="hand-waiting-overlay">
          <span>CPU is playing… please wait</span>
        </div>
      )}

      <div className="hand-header">
        <h4>{currentPlayer.name}'s Hand ({cards.length} cards)</h4>
      </div>

      <div className="hand-cards">
        {cards.map((card, idx) => {
          const isLeaving = leavingCardId === card.id;
          const isNew = newCardId === card.id;
          let animClass = '';
          if (isLeaving) animClass = 'card-leaving';
          else if (isNew) animClass = 'card-draw-in';
          else if (isDeal) animClass = 'card-deal-in';

          const delay = isDeal ? `${idx * 80}ms` : undefined;

          return (
            <div key={card.id} className="hand-card-wrapper">
              <div
                className={`hand-card-container ${selectedCardId === card.id ? 'selected' : ''}`}
                data-card-id={card.id}
                onClick={() => { if (!disabled && !hasPlayedCard && !isLeaving) handleCardClick(card.id); }}
              >
                <div className={animClass} style={delay ? { animationDelay: delay } : undefined}>
                  <CardComponent
                    card={card}
                    selected={selectedCardId === card.id}
                    showPoints={showPoints}
                    basePoints={card.basePoints}
                    enableZoom={!disabled}
                    cropCard={cropToImage}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Action panel — hidden when disabled */}
      {!disabled && selectedCard && showingOptions && (
        <div className="card-action-panel">
          <div className="action-header">
            <h5>{selectedCard.name}</h5>
            <button className="btn-close-panel" onClick={() => setShowingOptions(false)}>✕</button>
          </div>

          <div className="action-buttons-group">
            <strong>Play on Stack:</strong>
            <div className="stack-buttons">
              {game.stacks.map((stack, idx) => {
                const isValid = validStacks.includes(stack.id);
                return (
                  <button
                    key={stack.id}
                    className={`btn-stack ${isValid ? 'valid' : 'invalid'}`}
                    onClick={() => { if (isValid && selectedCardId) handlePlayCard(selectedCardId, stack.id); }}
                    disabled={!isValid}
                  >
                    Stack {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {game.config.allowDiscard && (
            <div className="action-buttons-group">
              <button className="btn-discard" onClick={() => { if (selectedCardId) handleDiscardCard(selectedCardId); }}>
                Discard this card
              </button>
            </div>
          )}

          {validStacks.length === 0 && (
            <p className="warning">⚠️ This card cannot be played on any stack (constraints violated).</p>
          )}
        </div>
      )}

      {/* End turn button — hidden when disabled */}
      {!disabled && hasPlayedCard && (
        <div className="turn-end-panel">
          <button className="btn-end-turn" onClick={onNextTurn}>✓ End Turn</button>
        </div>
      )}
    </div>
  );
}
