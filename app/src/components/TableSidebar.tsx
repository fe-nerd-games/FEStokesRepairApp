import { useState } from 'react';
import type { Card, CompletedDiscretization } from '../types';
import { velocityCards, pressureCards, meshCards, extraCards } from '../data/cards';
import CardComponent from './CardComponent';
import { withBase } from '../utils/assets';
import '../styles/TableSidebar.css';

const CARD_BACK = withBase('/cards_png_mini_first/std/titlebackcard.png');

interface Props {
  deckCount: number;
  discardPile: Card[];
  discardedStackCount: number;
  history: CompletedDiscretization[];
  teamScore: number;
  discardAnimKey: number;
}

/** Look up the actual Card objects for a completed discretization. */
function cardsForDisc(disc: CompletedDiscretization['discretization']): Card[] {
  const found: Card[] = [];
  if (disc.velocitySpace) {
    const c = velocityCards.find(c => c.discretization?.velocitySpace === disc.velocitySpace);
    if (c) found.push(c);
  }
  if (disc.pressureSpace) {
    const c = pressureCards.find(c => c.discretization?.pressureSpace === disc.pressureSpace);
    if (c) found.push(c);
  }
  if (disc.meshType) {
    const c = meshCards.find(c => c.discretization?.meshType === disc.meshType && !c.id.includes('empty'));
    if (c) found.push(c);
  }
  for (const extra of disc.extras) {
    const c = extraCards.find(c => c.discretization?.extras?.includes(extra));
    if (c) found.push(c);
  }
  return found;
}

function DeckPile({ count }: { count: number }) {
  const layers = Math.min(Math.max(count > 0 ? 3 : 0, 0), 5);
  return (
    <div className="pile-zone">
      <h4 className="pile-label">Deck</h4>
      <div className="deck-stack">
        {count === 0 ? (
          <div className="pile-empty pile-empty-abs">Empty</div>
        ) : (
          Array.from({ length: layers }, (_, i) => (
            <div key={i} className="deck-layer" style={{ bottom: i * 3, left: i * 1, zIndex: i }}>
              <img src={CARD_BACK} alt="card" />
            </div>
          ))
        )}
        {count > 0 && <span className="deck-count-badge">{count}</span>}
      </div>
    </div>
  );
}

function DiscardPile({ cards, stackCount, animKey }: { cards: Card[]; stackCount: number; animKey: number }) {
  const [expanded, setExpanded] = useState(false);
  const topThree = cards.slice(-3);

  return (
    <div className="pile-zone sidebar-pile">
      <h4
        className="pile-label pile-label-toggle"
        onClick={() => cards.length > 0 && setExpanded(e => !e)}
        style={{ cursor: cards.length > 0 ? 'pointer' : 'default' }}
      >
        Discard{cards.length > 0 ? (expanded ? ' ▲' : ' ▼') : ''}
      </h4>
      <div className="discard-stats">
        <span title="Cards in discard pile">{cards.length} card{cards.length !== 1 ? 's' : ''}</span>
        {stackCount > 0 && (
          <span className="discard-stack-count" title="Stacks discarded (closed as unstable)">
            {stackCount} stack{stackCount !== 1 ? 's' : ''} lost
          </span>
        )}
      </div>

      {expanded ? (
        <div className="pile-expanded">
          {[...topThree].reverse().map((card) => (
            <div key={card.id} className="pile-expanded-card">
              <CardComponent card={card} selected={false} showPoints={false} enableZoom />
            </div>
          ))}
          {cards.length === 0 && <div className="pile-empty">Empty</div>}
        </div>
      ) : (
        <div className="discard-stack">
          {cards.length === 0 ? (
            <div className="pile-empty pile-empty-abs">Empty</div>
          ) : (
            topThree.map((card, i) => {
              const isTop = i === topThree.length - 1;
              const offset = (topThree.length - 1 - i) * 6;
              return (
                <div
                  key={`${card.id}-${animKey}`}
                  className={`discard-card-slot${isTop ? ' arriving' : ''}`}
                  style={{ bottom: offset, left: offset * 0.5, zIndex: i }}
                >
                  <CardComponent card={card} selected={false} showPoints={false} enableZoom />
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

function CompletedPile({ history, teamScore }: { history: CompletedDiscretization[]; teamScore: number }) {
  const [expanded, setExpanded] = useState(false);
  const count = history.length;
  const lastDisc = count > 0 ? history[count - 1] : null;

  // Top cards to show in the collapsed stack preview (last discretization, up to 3 cards)
  const topCards = lastDisc ? cardsForDisc(lastDisc.discretization).slice(-3) : [];

  return (
    <div className="pile-zone sidebar-pile">
      <h4
        className="pile-label pile-label-toggle"
        onClick={() => count > 0 && setExpanded(e => !e)}
        style={{ cursor: count > 0 ? 'pointer' : 'default' }}
      >
        Completed ({count}){count > 0 ? (expanded ? ' ▲' : ' ▼') : ''}
      </h4>

      {expanded && lastDisc ? (
        <div className="pile-expanded">
          <div className="completed-disc-turn">Turn {lastDisc.turn} · +{lastDisc.score.total} pts</div>
          {cardsForDisc(lastDisc.discretization).map(card => (
            <div key={card.id} className="pile-expanded-card">
              <CardComponent card={card} selected={false} showPoints={false} enableZoom />
            </div>
          ))}
        </div>
      ) : (
        <div className="completed-cards-stack">
          {count === 0 ? (
            <div className="pile-empty pile-empty-abs">Empty</div>
          ) : (
            topCards.map((card, i) => {
              const offset = (topCards.length - 1 - i) * 6;
              return (
                <div
                  key={card.id}
                  className="discard-card-slot"
                  style={{ bottom: offset, left: offset * 0.5, zIndex: i }}
                >
                  <CardComponent card={card} selected={false} showPoints={false} enableZoom />
                </div>
              );
            })
          )}
        </div>
      )}

      <div className="completed-score-badge">{teamScore} pts total</div>
    </div>
  );
}

export default function TableSidebar({ deckCount, discardPile, discardedStackCount, history, teamScore, discardAnimKey }: Props) {
  return (
    <div className="table-sidebar">
      <DeckPile count={deckCount} />
      <DiscardPile cards={discardPile} stackCount={discardedStackCount} animKey={discardAnimKey} />
      <CompletedPile history={history} teamScore={teamScore} />
    </div>
  );
}
