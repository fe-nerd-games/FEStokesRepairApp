/**
 * Core type definitions for FEStokes Repair Game
 */

export type CardCategory = 'velocity' | 'pressure' | 'mesh' | 'extra' | 'reward' | 'std';

export type VelocitySpace = 
  | 'P1' | 'P2' | 'P3' | 'P4' 
  | 'P1*' | 'P2*' | 'P3*' | 'P4*' 
  | 'BDM1' | 'BDM2' | 'BDM3' | 'BDM4' 
  | 'RT0' | 'CR';

export type PressureSpace = 'P0' | 'P1' | 'P2' | 'P3' | 'P1*' | 'P2*' | 'P3*';

export type MeshType = 'unstructured' | 'type_one' | 'singular_vertex' | 'curved';

export type ExtraOption = 'IP' | 'graddiv' | 'BP' | 'PJ' | 'Alfeld' | 'PS' | 'P3Bubble';

/**
 * A stack in the game - each stack has exactly one mesh card and can accumulate velocity/pressure/stabilizations
 */
export interface Stack {
  id: string; // Unique stack ID (e.g. "stack0", "stack1", etc.)
  meshType: MeshType; // Always has a mesh card
  velocitySpace: VelocitySpace | null; // Max 1
  pressureSpace: PressureSpace | null; // Max 1
  extras: ExtraOption[]; // Can have multiple
  cards: Card[]; // Cards currently on this stack
}

/**
 * Discretization (complete set) from a closed/evaluated stack
 */
export interface Discretization {
  velocitySpace: VelocitySpace | null;
  pressureSpace: PressureSpace | null;
  meshType: MeshType;
  extras: ExtraOption[];
}

/**
 * Card representation
 */
export interface Card {
  id: string;
  category: CardCategory;
  name: string;
  description?: string;
  imageUrl: string; // Path to PNG in public/
  discretization?: Partial<Discretization>;
  isReward?: boolean;
  basePoints?: number;
}

/**
 * Scoring result for a turn
 */
export interface Score {
  basePoints: number;
  bonusPoints: number;
  total: number;
  breakdown?: string; // Human-readable explanation
}

/**
 * A completed discretization that was evaluated
 */
export interface CompletedDiscretization {
  discretization: Discretization;
  score: Score;
  turn: number;
}

/**
 * Player state
 */
export interface Player {
  id: number;
  name: string;
  hand: Card[];
  completedDiscretizations: CompletedDiscretization[];
  isComputer: boolean;
}

/**
 * Game state
 */
export interface GameState {
  gameId: string;
  status: 'setup' | 'in_progress' | 'finished';
  players: Player[]; // Variable number of players
  currentPlayerIdx: number; // Index of current player
  deck: Card[];
  discard: Card[];
  stacks: Stack[]; // Variable number of stacks
  turn: number;
  history: CompletedDiscretization[];
  config: GameConfig;
  createdAt: Date;
  updatedAt: Date;
  // Track if current player has played a card this turn
  cardPlayedThisTurn: boolean;
  // Team score (shared among all players)
  teamScore: number;
  // Consecutive turns where no player placed a card (for stuck-round detection)
  noPlayStreak: number;
  // Count of stacks closed as unstable (discarded)
  discardedStackCount: number;
  // Rich game log for replay and GameOver display
  log: LogEntry[];
  logSeq: number; // monotonic counter for LogEntry ids
}

/**
 * A single game-log entry, rich enough to render card images and stack compositions.
 */
export interface LogEntry {
  id: number;
  turn: number;
  type: 'turn-start' | 'play' | 'discard' | 'close-success' | 'close-fail' | 'note';
  playerName: string;
  message: string;
  cardName?: string;
  cardImageUrl?: string;
  stackLabel?: string;
  stackVelocity?: string | null;
  stackPressure?: string | null;
  stackMesh?: string;
  stackExtras?: string[];
  score?: number;
}

/**
 * Game settings
 */
export interface GameConfig {
  playerNames: string[];
  playerTypes: ('human' | 'computer')[];
  numStacks: number;
  handSize: number;
  allowDiscard: boolean;
  deckMultiplier: number;
  cpuCooldown: number; // seconds before CPU-proposed close auto-accepts; 0 = instant; -1 = manual only
  cpuDelay: number;    // ms between CPU actions (controls visible thinking speed)
}