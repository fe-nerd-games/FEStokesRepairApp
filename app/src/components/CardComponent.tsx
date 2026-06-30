import { useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { Card } from '../types';
import { withBase } from '../utils/assets';
import '../styles/CardComponent.css';

interface Props {
  card: Card;
  onClick?: () => void;
  selected?: boolean;
  showPoints?: boolean;
  basePoints?: number;
  enableZoom?: boolean;
  cropCard?: boolean; // hide label + clip bottom 1/3, show full card on hover
}

const ZOOM_SCALE = 2.0;

function CardZoomOverlay({ card, rect, showPoints, basePoints }: {
  card: Card;
  rect: DOMRect;
  showPoints?: boolean;
  basePoints?: number;
}) {
  const W = rect.width;
  const H = rect.height;
  const scaledW = W * ZOOM_SCALE;
  const scaledH = H * ZOOM_SCALE;

  // Centre over the original card; fall back to below if no room above
  let left = rect.left - (scaledW - W) / 2;
  let top  = rect.top - scaledH - 10;

  left = Math.max(8, Math.min(left, window.innerWidth - scaledW - 8));
  if (top < 8) top = rect.bottom + 10;

  return createPortal(
    <div
      style={{
        position: 'fixed',
        left,
        top,
        width: W,
        transform: `scale(${ZOOM_SCALE})`,
        transformOrigin: 'top left',
        zIndex: 9900,
        pointerEvents: 'none',
        filter: 'drop-shadow(0 12px 40px rgba(0,0,0,0.5))',
        borderRadius: '0.5rem',
      }}
    >
      <CardComponent card={card} selected={false} showPoints={showPoints} basePoints={basePoints} />
    </div>,
    document.body
  );
}

export default function CardComponent({ card, onClick, selected, showPoints = true, basePoints, enableZoom = false, cropCard = false }: Props) {
  const imageUrl = withBase(card.imageUrl);
  const pts = basePoints !== undefined ? basePoints : card.basePoints;

  const [zoomRect, setZoomRect] = useState<DOMRect | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  // Always enable zoom when card is cropped so hover reveals the full card
  const zoomEnabled = enableZoom || cropCard;

  const handleMouseEnter = () => {
    if (zoomEnabled && cardRef.current) {
      setZoomRect(cardRef.current.getBoundingClientRect());
    }
  };

  const handleMouseLeave = () => {
    if (zoomEnabled) setZoomRect(null);
  };

  return (
    <>
      <div
        ref={cardRef}
        className={`card ${selected ? 'selected' : ''}${cropCard ? ' card-cropped' : ''}`}
        onClick={onClick}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        title={card.description}
      >
        <div className="card-image">
          <img
            src={imageUrl}
            alt={card.name}
            onError={(e) => {
              const img = e.target as HTMLImageElement;
              img.style.display = 'none';
              const ph = img.parentElement?.querySelector('.card-placeholder') as HTMLElement | null;
              if (ph) ph.style.display = 'flex';
            }}
          />
          <div className="card-placeholder">
            <p>{card.name}</p>
            <small>{card.category}</small>
          </div>
        </div>
        <div className="card-label">
          <p className="card-name">{card.name}</p>
          {showPoints && pts !== undefined && (
            <p className="card-points"><strong>{pts} pts</strong></p>
          )}
        </div>
      </div>

      {zoomRect && (
        <CardZoomOverlay
          card={card}
          rect={zoomRect}
          showPoints={showPoints}
          basePoints={basePoints}
        />
      )}
    </>
  );
}
