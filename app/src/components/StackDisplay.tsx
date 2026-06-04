import type { Stack } from '../types';
import { getCardBasePoints } from '../utils/scoring';
import { meshCards } from '../data/cards';
import CardComponent from './CardComponent';
import '../styles/StackDisplay.css';

interface StackDisplayProps {
  stack: Stack;
  label: string;
  isSelectable: boolean;
  isSelected: boolean;
  onClose?: () => void;
  canCloseStack?: boolean;
  arrivedCardId?: string | null;
  showPoints?: boolean;
  cropCard?: boolean;
}

function EmptySlot({ label, color, cropCard }: { label: string; color: string; cropCard?: boolean }) {
  return (
    <div className={`card empty-slot-card${cropCard ? ' card-cropped' : ''}`} style={{ borderColor: color, borderStyle: 'dashed' }}>
      <div className="card-image empty-slot-image">
        <span className="slot-empty-label" style={{ color }}>{label}</span>
        {!cropCard && <span className="slot-empty-hint">empty</span>}
      </div>
      {!cropCard && (
        <div className="card-label">
          <p className="card-name" style={{ color: '#bbb' }}>—</p>
        </div>
      )}
    </div>
  );
}

function meshImageUrl(meshType: string): string {
  const byType: Record<string, string> = {
    unstructured: '/cards_png_mini_first/mesh/stdmesh.png',
    type_one: '/cards_png_mini_first/mesh/typeonemesh.png',
    singular_vertex: '/cards_png_mini_first/mesh/crisscross.png',
    curved: '/cards_png_mini_first/mesh/curvedmesh.png',
  };
  return byType[meshType] ?? '/cards_png_mini_first/mesh/stdmesh.png';
}

export default function StackDisplay({
  stack,
  label,
  onClose,
  canCloseStack,
  arrivedCardId,
  showPoints = true,
  cropCard = false,
}: StackDisplayProps) {
  const velocityCard = stack.cards.find(c => c.category === 'velocity');
  const pressureCard = stack.cards.find(c => c.category === 'pressure');
  const extraCardsList = stack.cards.filter(c => c.category === 'extra');

  // Synthetic card object for mesh (it is never a played card, just an initial assignment)
  const meshCardObj = meshCards.find(
    c => c.discretization?.meshType === stack.meshType && !c.id.includes('empty')
  ) ?? { id: 'mesh-fallback', category: 'mesh' as const, name: stack.meshType, imageUrl: meshImageUrl(stack.meshType) };

  return (
    <div className="stack-display">
      <div className="stack-header">
        <h3>{label}</h3>
        {onClose && (
          <button
            className={`btn-close-stack ${canCloseStack ? '' : 'disabled'}`}
            onClick={(e) => {
              e.stopPropagation();
              if (canCloseStack) onClose();
            }}
            disabled={!canCloseStack}
          >
            Close Stack
          </button>
        )}
      </div>

      <div className="stack-slots">
        <div className="stack-slot mesh-slot">
          <span className="slot-label" style={{ color: '#4caf50' }}>Mesh</span>
          <CardComponent card={meshCardObj} selected={false} showPoints={showPoints} enableZoom cropCard={cropCard} />
        </div>

        <div className="stack-slot velocity-slot">
          <span className="slot-label" style={{ color: '#0288d1' }}>Velocity</span>
          {velocityCard ? (
            <div className={arrivedCardId === velocityCard.id ? 'card-arrive' : ''}>
              <CardComponent
                card={velocityCard}
                selected={false}
                showPoints={showPoints}
                basePoints={getCardBasePoints(velocityCard)}
                enableZoom
                cropCard={cropCard}
              />
            </div>
          ) : (
            <EmptySlot label="Velocity" color="#0288d1" cropCard={cropCard} />
          )}
        </div>

        <div className="stack-slot pressure-slot">
          <span className="slot-label" style={{ color: '#c2185b' }}>Pressure</span>
          {pressureCard ? (
            <div className={arrivedCardId === pressureCard.id ? 'card-arrive' : ''}>
              <CardComponent
                card={pressureCard}
                selected={false}
                showPoints={showPoints}
                basePoints={getCardBasePoints(pressureCard)}
                enableZoom
                cropCard={cropCard}
              />
            </div>
          ) : (
            <EmptySlot label="Pressure" color="#c2185b" cropCard={cropCard} />
          )}
        </div>

        {extraCardsList.length > 0 && (
          <div className="stack-slot extras-slot">
            <span className="slot-label" style={{ color: '#7b1fa2' }}>Stabilizations</span>
            <div className="extras-cards">
              {extraCardsList.map(card => (
                <div key={card.id} className={arrivedCardId === card.id ? 'card-arrive' : ''}>
                  <CardComponent
                    card={card}
                    selected={false}
                    showPoints={showPoints}
                    basePoints={getCardBasePoints(card)}
                    enableZoom
                    cropCard={cropCard}
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
