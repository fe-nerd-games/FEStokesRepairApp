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

/** Body of the Deck tab: face-down stack with the remaining card count. */
function DeckBody({ count }: { count: number }) {
  const layers = Math.min(Math.max(count > 0 ? 3 : 0, 0), 5);
  return (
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
  );
}

/** Body of the Discard tab: pile stats + overlapping top-3 preview (expandable). */
function DiscardBody({ cards, stackCount, animKey }: { cards: Card[]; stackCount: number; animKey: number }) {
  const [expanded, setExpanded] = useState(false);
  const topThree = cards.slice(-3);

  return (
    <>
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

      {cards.length > 0 && (
        <button className="pile-expand-toggle" onClick={() => setExpanded(e => !e)}>
          {expanded ? '▲ less' : '▼ more'}
        </button>
      )}
    </>
  );
}

/** Body of the Completed tab: overlapping preview of the latest discretization (expandable). */
function CompletedBody({ history }: { history: CompletedDiscretization[] }) {
  const [expanded, setExpanded] = useState(false);
  const count = history.length;
  const lastDisc = count > 0 ? history[count - 1] : null;

  // Top cards to show in the collapsed stack preview (last discretization, up to 3 cards)
  const topCards = lastDisc ? cardsForDisc(lastDisc.discretization).slice(-3) : [];

  return (
    <>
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

      {count > 0 && (
        <button className="pile-expand-toggle" onClick={() => setExpanded(e => !e)}>
          {expanded ? '▲ less' : '▼ more'}
        </button>
      )}
    </>
  );
}

/** Deck, Discard and Completed piles share one zone; tabs ("Reiter") switch between them. */
function PilesPanel({ deckCount, discardPile, discardedStackCount, history, teamScore, discardAnimKey }: Props) {
  const [tab, setTab] = useState<'completed' | 'discard' | 'deck'>('completed');

  return (
    <div className="pile-zone sidebar-pile">
      <div className="sidebar-tabs" role="tablist">
        <button
          role="tab"
          aria-selected={tab === 'completed'}
          className={`sidebar-tab${tab === 'completed' ? ' active' : ''}`}
          onClick={() => setTab('completed')}
        >
          Completed ({history.length})
        </button>
        <button
          role="tab"
          aria-selected={tab === 'discard'}
          className={`sidebar-tab${tab === 'discard' ? ' active' : ''}`}
          onClick={() => setTab('discard')}
        >
          Discard ({discardPile.length})
        </button>
        <button
          role="tab"
          aria-selected={tab === 'deck'}
          className={`sidebar-tab${tab === 'deck' ? ' active' : ''}`}
          onClick={() => setTab('deck')}
        >
          Deck ({deckCount})
        </button>
      </div>

      <div className="sidebar-tab-body">
        {tab === 'completed' && <CompletedBody history={history} />}
        {tab === 'discard' && <DiscardBody cards={discardPile} stackCount={discardedStackCount} animKey={discardAnimKey} />}
        {tab === 'deck' && <DeckBody count={deckCount} />}
      </div>

      <div className="completed-score-badge">{teamScore} pts total</div>
    </div>
  );
}

export default function TableSidebar(props: Props) {
  return (
    <div className="table-sidebar">
      <PilesPanel {...props} />
    </div>
  );
}
