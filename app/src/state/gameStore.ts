/**
 * Game state management using Zustand
 * Handles 2-stack discretization game with correct rules
 */

import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import type {
  GameState,
  GameConfig,
  Player,
  Stack,
  CompletedDiscretization,
  Card,
  Discretization,
  LogEntry,
} from '../types';
import { playableDeck, meshCards } from '../data/cards';
import { computeScore, isValidDiscretization, getStabilizationBonus } from '../utils/scoring';

function shuffleArray<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getRandomMeshType(): any {
  const meshOptions = meshCards.filter(c => !c.id.includes('empty'));
  const randomCard = meshOptions[Math.floor(Math.random() * meshOptions.length)];
  return randomCard.discretization?.meshType || 'unstructured';
}

function createEmptyStack(id: string): Stack {
  return {
    id,
    meshType: getRandomMeshType(),
    velocitySpace: null,
    pressureSpace: null,
    extras: [],
    cards: [],
  };
}

function initializeGame(config: GameConfig): GameState {
  const multiplier = Math.max(1, config.deckMultiplier ?? 1);
  const shuffledDeck = shuffleArray(
    Array.from({ length: multiplier }, () => [...playableDeck]).flat()
  );
  
  // Create players with variable hand size
  const players = config.playerNames.map((name, idx) => {
    const hand = shuffledDeck.splice(0, config.handSize);
    return {
      id: idx,
      name,
      hand,
      completedDiscretizations: [],
      isComputer: (config.playerTypes?.[idx] ?? 'human') === 'computer',
    };
  });

  // Create variable number of stacks
  const stacks = Array.from({ length: config.numStacks }, (_, i) =>
    createEmptyStack(`stack${i}`)
  );

  return {
    gameId: `game_${Date.now()}`,
    status: 'in_progress',
    players,
    currentPlayerIdx: 0,
    deck: shuffledDeck,
    discard: [],
    stacks,
    turn: 1,
    history: [],
    config,
    createdAt: new Date(),
    updatedAt: new Date(),
    cardPlayedThisTurn: false,
    teamScore: 0,
    noPlayStreak: 0,
    discardedStackCount: 0,
    log: [],
    logSeq: 0,
  };
}

function makeEntry(game: GameState, partial: Omit<LogEntry, 'id' | 'turn'>): LogEntry {
  return { id: game.logSeq, turn: game.turn, ...partial };
}

interface GameStore {
  game: GameState | null;
  config: GameConfig | null;

  // Initialization
  startGame: (config: GameConfig) => void;
  resetGame: () => void;

  // Actions
  closeStack: (stackId: string, isStable?: boolean, isOptimalConvergent?: boolean, isPressureRobust?: boolean) => void;
  playCard: (cardId: string, stackId: string) => void;
  discardCard: (cardId: string) => void;
  nextTurn: () => void;
  undoMove: () => void;
  addLogEntry: (partial: Omit<LogEntry, 'id' | 'turn'>) => void;

  // Queries
  getCurrentPlayer: () => Player | null;
  getOtherPlayer: () => Player | null;
  canPlayCardOnStack: (card: Card, stackId: string) => boolean;
  isGameOver: () => boolean;
  getWinner: () => Player | null;
  hasPlayedCardThisTurn: () => boolean;
}

export const useGameStore = create<GameStore>()(
  devtools(
    persist(
      (set, get) => ({
        game: null,
        config: null,

        startGame: (config: GameConfig) => {
          const game = initializeGame(config);
          set({ game, config });
        },

        resetGame: () => {
          set({ game: null, config: null });
        },

        closeStack: (stackId: string, isStable?: boolean, isOptimalConvergent?: boolean, isPressureRobust?: boolean) => {
          set((state) => {
            if (!state.game) return state;

            const game = { ...state.game };
            const stackIndex = game.stacks.findIndex(s => s.id === stackId);
            if (stackIndex === -1) return state;

            const stack = game.stacks[stackIndex];
            const stackCards = [...stack.cards];

            const discretization: Discretization = {
              velocitySpace: stack.velocitySpace,
              pressureSpace: stack.pressureSpace,
              meshType: stack.meshType,
              extras: stack.extras,
            };

            const isSuccess = isValidDiscretization(discretization) && isStable === true;
            const closingPlayer = game.players[game.currentPlayerIdx];
            const stackLabel = `Stack ${stackIndex + 1}`;

            if (isSuccess) {
              const computedScore = computeScore(discretization);
              const basePoints = computedScore.basePoints;
              const bonus =
                (isOptimalConvergent ? 2 : 0) +
                (isPressureRobust ? 2 : 0) +
                getStabilizationBonus(stack.extras);
              const finalScore = basePoints + bonus;

              const completed: CompletedDiscretization = {
                discretization,
                score: { ...computedScore, total: finalScore },
                turn: game.turn,
              };

              game.players.forEach(player => {
                player.completedDiscretizations.push(completed);
              });
              game.teamScore += finalScore;
              game.history.push(completed);

              game.log = [...(game.log ?? []), makeEntry(game, {
                type: 'close-success',
                playerName: closingPlayer.name,
                message: `${closingPlayer.name} scored ${finalScore} pts from ${stackLabel}`,
                stackLabel,
                stackVelocity: stack.velocitySpace,
                stackPressure: stack.pressureSpace,
                stackMesh: stack.meshType,
                stackExtras: [...stack.extras],
                score: finalScore,
              })];
            } else {
              // Failed (unstable or incomplete) — return cards to discard pool
              game.discard.push(...stackCards);
              game.discardedStackCount = (game.discardedStackCount ?? 0) + 1;

              game.log = [...(game.log ?? []), makeEntry(game, {
                type: 'close-fail',
                playerName: closingPlayer.name,
                message: `${closingPlayer.name} discarded ${stackLabel} (unstable)`,
                stackLabel,
                stackVelocity: stack.velocitySpace,
                stackPressure: stack.pressureSpace,
                stackMesh: stack.meshType,
                stackExtras: [...stack.extras],
              })];
            }
            game.logSeq = (game.logSeq ?? 0) + 1;

            // Reset stack with new mesh — fresh slots available, so streak resets
            game.stacks[stackIndex] = createEmptyStack(stackId);
            game.noPlayStreak = 0;
            game.updatedAt = new Date();
            return { game };
          });
        },

        playCard: (cardId: string, stackId: string) => {
          set((state) => {
            if (!state.game) return state;

            const game = { ...state.game };
            const currentPlayer = game.players[game.currentPlayerIdx];
            const cardIndex = currentPlayer.hand.findIndex((c) => c.id === cardId);

            if (cardIndex === -1) return state;

            const card = currentPlayer.hand.splice(cardIndex, 1)[0];
            const stackIndex = game.stacks.findIndex(s => s.id === stackId);
            if (stackIndex === -1) return state;
            
            const stack = game.stacks[stackIndex];

            // Add card to stack based on its type
            if (card.discretization?.velocitySpace) {
              stack.velocitySpace = card.discretization.velocitySpace;
            } else if (card.discretization?.pressureSpace) {
              stack.pressureSpace = card.discretization.pressureSpace;
            } else if (card.discretization?.extras && card.discretization.extras.length > 0) {
              stack.extras.push(...card.discretization.extras);
            }

            stack.cards.push(card);

            // Draw new card if deck has any left (no reshuffle — discard stays discarded)
            if (game.deck.length > 0) {
              const newCard = game.deck.pop()!;
              currentPlayer.hand.push(newCard);
            }

            // Mark that player has played a card
            game.cardPlayedThisTurn = true;
            game.noPlayStreak = 0;

            game.log = [...(game.log ?? []), makeEntry(game, {
              type: 'play',
              playerName: currentPlayer.name,
              message: `${currentPlayer.name} played ${card.name} on Stack ${stackIndex + 1}`,
              cardName: card.name,
              cardImageUrl: card.imageUrl,
              stackLabel: `Stack ${stackIndex + 1}`,
              stackVelocity: stack.velocitySpace,
              stackPressure: stack.pressureSpace,
              stackMesh: stack.meshType,
              stackExtras: [...stack.extras],
            })];
            game.logSeq = (game.logSeq ?? 0) + 1;

            // End game early if all hands empty
            if (game.players.every(p => p.hand.length === 0)) {
              game.status = 'finished';
            }

            game.updatedAt = new Date();
            return { game };
          });
        },

        discardCard: (cardId: string) => {
          set((state) => {
            if (!state.game || !state.config?.allowDiscard) return state;

            const game = { ...state.game };
            const currentPlayer = game.players[game.currentPlayerIdx];
            const cardIndex = currentPlayer.hand.findIndex((c) => c.id === cardId);

            if (cardIndex === -1) return state;

            const card = currentPlayer.hand.splice(cardIndex, 1)[0];

            // Draw new card if deck has any left (no reshuffle — discard stays discarded)
            if (game.deck.length > 0) {
              const newCard = game.deck.pop()!;
              currentPlayer.hand.push(newCard);
            }

            game.discard.push(card);

            // Mark that player has taken their turn action
            game.cardPlayedThisTurn = true;
            // noPlayStreak is NOT reset here — discarding doesn't free stack slots

            game.log = [...(game.log ?? []), makeEntry(game, {
              type: 'discard',
              playerName: currentPlayer.name,
              message: `${currentPlayer.name} discarded ${card.name}`,
              cardName: card.name,
              cardImageUrl: card.imageUrl,
            })];
            game.logSeq = (game.logSeq ?? 0) + 1;

            // End game early if all hands empty
            if (game.players.every(p => p.hand.length === 0)) {
              game.status = 'finished';
            }

            game.updatedAt = new Date();
            return { game };
          });
        },

        nextTurn: () => {
          set((state) => {
            if (!state.game) return state;

            const game = { ...state.game };
            const numPlayers = game.players.length;

            // Switch to next player
            game.currentPlayerIdx = (game.currentPlayerIdx + 1) % numPlayers;

            // If back to player 0, increment turn counter
            if (game.currentPlayerIdx === 0) {
              game.turn += 1;
            }

            // Track how many consecutive turns had no card placement
            if (!game.cardPlayedThisTurn) {
              game.noPlayStreak = (game.noPlayStreak ?? 0) + 1;
            }
            // (noPlayStreak resets to 0 inside playCard/discardCard when a card is placed)

            // Reset played card flag for new turn
            game.cardPlayedThisTurn = false;

            // Log the start of the next player's turn
            const nextPlayer = game.players[game.currentPlayerIdx];
            if (nextPlayer && game.status !== 'finished') {
              game.log = [...(game.log ?? []), makeEntry(game, {
                type: 'turn-start',
                playerName: nextPlayer.name,
                message: `Turn ${game.turn}: ${nextPlayer.name}'s turn`,
              })];
              game.logSeq = (game.logSeq ?? 0) + 1;
            }

            // Game ends after 20 turns
            if (game.turn > 20) {
              game.status = 'finished';
            }

            game.updatedAt = new Date();
            return { game };
          });
        },

        addLogEntry: (partial: Omit<LogEntry, 'id' | 'turn'>) => {
          set((state) => {
            if (!state.game) return state;
            const game = { ...state.game };
            game.log = [...(game.log ?? []), makeEntry(game, partial)];
            game.logSeq = (game.logSeq ?? 0) + 1;
            return { game };
          });
        },

        undoMove: () => {
          set((state) => {
            if (!state.game) return state;
            
            // Check if there's a previous state to restore
            if (state.game.history.length === 0) {
              return state;
            }
            
            // For simplicity, we'll just reset to initial state
            // In a real implementation, we'd restore the previous game state
            // But for now, we'll just show a message
            console.warn('Undo functionality not fully implemented');
            return state;
          });
        },

        getCurrentPlayer: () => {
          const { game } = get();
          if (!game) return null;
          return game.players[game.currentPlayerIdx];
        },

        getOtherPlayer: () => {
          const { game } = get();
          if (!game) return null;
          // For 2+ players, return the next player (for UI purposes)
          // This is mainly used for displaying opponent info
          if (game.players.length === 2) {
            return game.players[1 - game.currentPlayerIdx];
          }
          // For 3+ players, return the next one in rotation
          const nextIdx = (game.currentPlayerIdx + 1) % game.players.length;
          return game.players[nextIdx];
        },

        canPlayCardOnStack: (card: Card, stackId: string) => {
          const { game } = get();
          if (!game) return false;

          const stackIndex = game.stacks.findIndex(s => s.id === stackId);
          if (stackIndex === -1) return false;
          
          const stack = game.stacks[stackIndex];

          // Can't play velocity if already have one
          if (card.discretization?.velocitySpace && stack.velocitySpace) {
            return false;
          }

          // Can't play pressure if already have one
          if (card.discretization?.pressureSpace && stack.pressureSpace) {
            return false;
          }

          // Can play stabilizations
          if (card.discretization?.extras) {
            return true;
          }

          return true;
        },

        isGameOver: () => {
          const { game } = get();
          return game?.status === 'finished';
        },

        getWinner: () => {
          const { game } = get();
          if (!game || game.status !== 'finished') return null;

          // For cooperative play, there's no individual winner
          // Return null (or could return highest scorer if needed for display)
          return null;
        },

        hasPlayedCardThisTurn: () => {
          const { game } = get();
          return game?.cardPlayedThisTurn || false;
        },
      }),
      {
        name: 'fe-stokes-game-state',
      }
    )
  )
);