import { useState } from 'react';
import { useGameStore } from '../state/gameStore';
import type { GameConfig } from '../types';
import { withBase } from '../utils/assets';
import '../styles/GameSetup.css';

const CARD_BACK = withBase('/cards_png_mini_first/std/titlebackcard.png');

interface BgCard {
  top?: string; bottom?: string; left?: string; right?: string;
  rotate: string;
  faceUp?: boolean;
  src?: string;
  size?: number;
  opacity?: number;
}

const BG_CARDS: BgCard[] = [
  // Face-down (card backs)
  { top: '4%',   left: '2%',   rotate: '-14deg' },
  { top: '10%',  right: '3%',  rotate: '11deg'  },
  { top: '35%',  left: '-1%',  rotate: '22deg'  },
  { top: '58%',  right: '-1%', rotate: '-19deg' },
  { bottom: '7%', left: '5%', rotate: '6deg'   },
  { bottom: '12%', right: '4%', rotate: '-7deg' },
  { top: '75%',  left: '11%',  rotate: '13deg'  },
  { top: '22%',  left: '8%',   rotate: '-4deg'  },
  { top: '48%',  right: '7%',  rotate: '9deg',  size: 72, opacity: 0.13 },
  { bottom: '28%', left: '18%', rotate: '-22deg', size: 68, opacity: 0.14 },
  { top: '67%',  right: '14%', rotate: '19deg', size: 76, opacity: 0.11 },
  { bottom: '3%', right: '22%', rotate: '-5deg', size: 65, opacity: 0.12 },
  // Face-up (real card images, semi-transparent)
  { top: '12%',  right: '11%', rotate: '9deg',  faceUp: true, src: '/cards_png_mini_first/velocity/Ptwovel.png',       size: 88, opacity: 0.28 },
  { bottom: '18%', right: '6%', rotate: '-13deg', faceUp: true, src: '/cards_png_mini_first/pressure/Ponepressure.png', size: 82, opacity: 0.24 },
  { top: '52%',  left: '2%',   rotate: '-9deg', faceUp: true, src: '/cards_png_mini_first/mesh/stdmesh.png',           size: 80, opacity: 0.22 },
  { bottom: '4%', left: '24%', rotate: '15deg', faceUp: true, src: '/cards_png_mini_first/velocity/BDMonevel.png',     size: 84, opacity: 0.20 },
  { top: '3%',   left: '23%',  rotate: '-7deg', faceUp: true, src: '/cards_png_mini_first/pressure/Pzeropressure.png', size: 78, opacity: 0.17 },
  { top: '30%',  right: '2%',  rotate: '6deg',  faceUp: true, src: '/cards_png_mini_first/velocity/CRvel.png',         size: 74, opacity: 0.16 },
];

function useDarkMode(): [boolean, () => void] {
  const [dark, setDark] = useState(() => localStorage.getItem('theme') === 'dark');

  const toggle = () => {
    setDark(d => {
      const next = !d;
      document.documentElement.setAttribute('data-theme', next ? 'dark' : 'light');
      localStorage.setItem('theme', next ? 'dark' : 'light');
      return next;
    });
  };

  return [dark, toggle];
}

export default function GameSetup() {
  const startGame = useGameStore((state) => state.startGame);
  const [dark, toggleDark] = useDarkMode();

  const [numPlayers, setNumPlayers] = useState(2);
  const [playerNames, setPlayerNames] = useState(['Player 1', 'Player 2']);
  const [playerTypes, setPlayerTypes] = useState<('human' | 'computer')[]>(['human', 'human']);
  const [numStacks, setNumStacks] = useState(2);
  const [handSize, setHandSize] = useState(4);
  const [allowDiscard, setAllowDiscard] = useState(true);
  const [deckMultiplier, setDeckMultiplier] = useState(1);
  const [cpuCooldown, setCpuCooldown] = useState(10); // -1 = ∞ manual, 0 = instant, N = Ns
  const [cpuDelay, setCpuDelay] = useState(700);      // ms between CPU actions

  const handleNumPlayersChange = (num: number) => {
    setNumPlayers(num);
    setPlayerNames(prev =>
      num > prev.length
        ? [...prev, ...Array.from({ length: num - prev.length }, (_, i) => `Player ${prev.length + i + 1}`)]
        : prev.slice(0, num)
    );
    setPlayerTypes(prev =>
      num > prev.length
        ? [...prev, ...Array<'human' | 'computer'>(num - prev.length).fill('human')]
        : prev.slice(0, num)
    );
  };

  const handleStart = () => {
    if (playerNames.some(n => !n.trim())) {
      alert('Please enter names for all players');
      return;
    }
    const config: GameConfig = {
      playerNames: playerNames.map(n => n.trim()),
      playerTypes,
      numStacks,
      handSize,
      allowDiscard,
      deckMultiplier,
      cpuCooldown,
      cpuDelay,
    };
    startGame(config);
  };

  return (
    <div className="game-setup">
      {/* Scattered background card images */}
      <div className="setup-bg-cards" aria-hidden="true">
        {BG_CARDS.map((card, i) => (
          <img
            key={i}
            src={card.faceUp && card.src ? withBase(card.src) : CARD_BACK}
            alt=""
            className={`setup-bg-card${card.faceUp ? ' setup-bg-card--faceup' : ''}`}
            style={{
              top: card.top,
              bottom: card.bottom,
              left: card.left,
              right: card.right,
              transform: `rotate(${card.rotate})`,
              width: card.size ? `${card.size}px` : undefined,
              opacity: card.opacity ?? (card.faceUp ? 0.22 : 0.18),
            }}
          />
        ))}
      </div>

      {/* Dark mode toggle */}
      <button className="btn-dark-toggle-setup" onClick={toggleDark} title="Toggle dark mode">
        {dark ? '☀️ Light' : '🌙 Dark'}
      </button>

      <h1>FEStokes Repair Game</h1>
      <p>Cooperative 2+ Player Mode</p>

      <div className="setup-form">
        <div className="form-section">
          <h3>Players</h3>

          <div className="form-group">
            <label>Number of Players:</label>
            <div className="number-input">
              <button onClick={() => handleNumPlayersChange(Math.max(1, numPlayers - 1))}>−</button>
              <span>{numPlayers}</span>
              <button onClick={() => handleNumPlayersChange(Math.min(6, numPlayers + 1))}>+</button>
            </div>
          </div>

          {playerNames.map((name, idx) => (
            <div key={idx} className="form-group player-row">
              <label htmlFor={`player${idx}`}>Player {idx + 1}:</label>
              <input
                id={`player${idx}`}
                type="text"
                value={name}
                onChange={(e) => {
                  const next = [...playerNames];
                  next[idx] = e.target.value;
                  setPlayerNames(next);
                }}
                placeholder={`Player ${idx + 1}`}
                disabled={playerTypes[idx] === 'computer'}
              />
              <label className="cpu-toggle">
                <input
                  type="checkbox"
                  checked={playerTypes[idx] === 'computer'}
                  onChange={(e) => {
                    const next = [...playerTypes] as ('human' | 'computer')[];
                    next[idx] = e.target.checked ? 'computer' : 'human';
                    setPlayerTypes(next);
                    if (e.target.checked) {
                      const nextNames = [...playerNames];
                      nextNames[idx] = `CPU ${idx + 1}`;
                      setPlayerNames(nextNames);
                    }
                  }}
                />
                🤖 CPU
              </label>
            </div>
          ))}
        </div>

        <div className="form-section">
          <h3>Game Settings</h3>

          <div className="form-group">
            <label>Number of Stacks:</label>
            <div className="number-input-row">
              <div className="number-input">
                <button onClick={() => setNumStacks(Math.max(1, numStacks - 1))}>−</button>
                <span>{numStacks}</span>
                <button onClick={() => setNumStacks(Math.min(6, numStacks + 1))}>+</button>
              </div>
              <p className="help-text">Discretization stacks on the board</p>
            </div>
          </div>

          <div className="form-group">
            <label>Cards per Player:</label>
            <div className="number-input-row">
              <div className="number-input">
                <button onClick={() => setHandSize(Math.max(1, handSize - 1))}>−</button>
                <span>{handSize}</span>
                <button onClick={() => setHandSize(Math.min(10, handSize + 1))}>+</button>
              </div>
              <p className="help-text">Starting hand size</p>
            </div>
          </div>

          <div className="form-group">
            <label>Deck Multiplier:</label>
            <div className="number-input-row">
              <div className="number-input">
                <button onClick={() => setDeckMultiplier(Math.max(1, deckMultiplier - 1))}>−</button>
                <span>{deckMultiplier}×</span>
                <button onClick={() => setDeckMultiplier(Math.min(3, deckMultiplier + 1))}>+</button>
              </div>
              <p className="help-text">Repeat the deck 1–3× for larger games</p>
            </div>
          </div>

          <div className="form-group checkbox">
            <label>
              <input
                type="checkbox"
                checked={allowDiscard}
                onChange={(e) => setAllowDiscard(e.target.checked)}
              />
              Allow Discarding Cards
            </label>
            <p className="help-text">Players may discard instead of playing</p>
          </div>

          <div className="form-group">
            <label>CPU Close Cooldown:</label>
            <div className="number-input-row">
              <div className="number-input">
                <button onClick={() => {
                  if (cpuCooldown === -1) return;
                  if (cpuCooldown === 0) { setCpuCooldown(-1); return; }
                  setCpuCooldown(prev => prev <= 5 ? 0 : prev - 5);
                }}>−</button>
                <span style={{ minWidth: 48 }}>
                  {cpuCooldown === -1 ? '∞' : cpuCooldown === 0 ? '0s' : `${cpuCooldown}s`}
                </span>
                <button onClick={() => {
                  if (cpuCooldown === -1) { setCpuCooldown(0); return; }
                  setCpuCooldown(prev => Math.min(60, prev + 5));
                }}>+</button>
              </div>
              <p className="help-text">
                {cpuCooldown === -1 ? 'Manual only — you always decide' :
                 cpuCooldown === 0  ? 'Instant — CPU close is auto-accepted' :
                 `Auto-accept after ${cpuCooldown}s; any click gives more time`}
              </p>
            </div>
          </div>

          <div className="form-group">
            <label>CPU Action Speed:</label>
            <div className="number-input-row">
              <div className="number-input">
                <button onClick={() => setCpuDelay(prev => Math.max(100, prev - 100))}>−</button>
                <span style={{ minWidth: 48 }}>{(cpuDelay / 1000).toFixed(1)}s</span>
                <button onClick={() => setCpuDelay(prev => Math.min(3000, prev + 100))}>+</button>
              </div>
              <p className="help-text">Pause between CPU actions (0.1s – 3.0s)</p>
            </div>
          </div>
        </div>

        <button onClick={handleStart} className="btn-primary">
          Start Game
        </button>
      </div>
    </div>
  );
}
