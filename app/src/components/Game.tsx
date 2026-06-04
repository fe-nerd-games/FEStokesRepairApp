import { useEffect } from 'react';
import { useGameStore } from '../state/gameStore';
import GameSetup from './GameSetup';
import GameBoard from './GameBoard';
import GameOver from './GameOver';
import '../styles/Game.css';

export default function Game() {
  const game = useGameStore((state) => state.game);
  const status = game?.status;

  // Safety check: if game is malformed, reset it
  useEffect(() => {
    if (game && (!game.stacks || game.stacks.length < 1 || !game.players || game.players.length < 1)) {
      console.warn('Game state is malformed, resetting...');
      localStorage.removeItem('fe-stokes-game-state');
      window.location.reload();
    }
  }, [game]);

  if (!game) {
    return <GameSetup />;
  }

  if (status === 'finished') {
    return <GameOver />;
  }

  return <GameBoard />;
}
