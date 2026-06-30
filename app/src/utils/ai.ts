import type { Card, GameState, Stack, VelocitySpace, PressureSpace } from '../types';
import { validateStability, getStabilizationBonus } from './scoring';

export type AIAction =
  | { type: 'closeStack'; stackId: string; stable: boolean; optimal: boolean; robust: boolean }
  | { type: 'playCard'; cardId: string; stackId: string }
  | { type: 'discard'; cardId: string }
  | { type: 'endTurn' };

/**
 * Compute the full sequence of actions the AI will take this turn.
 * Order: optionally close one stable stack → play or discard a card → end turn.
 * forbiddenStackIds: stacks the human already rejected closing this turn.
 */
export function computeAITurn(game: GameState, forbiddenStackIds: Set<string> = new Set()): AIAction[] {
  const actions: AIAction[] = [];
  const hand = game.players[game.currentPlayerIdx].hand;
  const numPlayers = game.players.length;
  const noPlayStreak = game.noPlayStreak ?? 0;

  // Emergency: a full round passed with no card placements — clear a stuck stack.
  // This runs before normal close logic so the freed stack is immediately available.
  if (noPlayStreak >= numPlayers) {
    const emergencyStack = pickStackToReset(game.stacks, forbiddenStackIds);
    if (emergencyStack) {
      // Close it as unstable (score=0) to reset the mesh and free the slots.
      actions.push({ type: 'closeStack', stackId: emergencyStack.id, stable: false, optimal: false, robust: false });
      actions.push({ type: 'endTurn' });
      return actions;
    }
  }

  // 1. Close the highest-scoring stable+complete stack (before playing a card).
  const stackToClose = pickStackToClose(game.stacks, forbiddenStackIds);
  if (stackToClose) {
    const [stable, optimal, robust] = validateStability(
      stackToClose.velocitySpace,
      stackToClose.pressureSpace,
      stackToClose.extras,
      stackToClose.meshType,
    );
    actions.push({ type: 'closeStack', stackId: stackToClose.id, stable, optimal, robust });
  }

  // 2. Play the best card; fall back to random playable card; fall back to discard.
  if (hand.length > 0) {
    const play = pickBestPlay(hand, game.stacks);
    if (play) {
      actions.push({ type: 'playCard', cardId: play.cardId, stackId: play.stackId });
    } else {
      // Fallback: try any playable card on any stack (random order to avoid loops).
      const random = pickRandomPlay(hand, game.stacks);
      if (random) {
        actions.push({ type: 'playCard', cardId: random.cardId, stackId: random.stackId });
      } else if (game.config.allowDiscard) {
        // Prefer discarding a stabilization that can't help any stack (per the
        // "only stabilize when it may be useful" rule); else discard at random.
        const uselessExtra = hand.find(
          c => isStabilization(c) && game.stacks.every(s => stabilizationGain(c, s) === null),
        );
        const cardToDiscard = uselessExtra ?? hand[Math.floor(Math.random() * hand.length)];
        actions.push({ type: 'discard', cardId: cardToDiscard.id });
      }
      // If discard also isn't allowed and nothing is playable, just end the turn.
    }
  }

  actions.push({ type: 'endTurn' });
  return actions;
}

// ── helpers ──────────────────────────────────────────────────────────────────

/** Pick the least-useful stack to force-reset during a stuck round. Prefers fewest cards, then no vel+pres. */
function pickStackToReset(stacks: Stack[], forbidden: Set<string> = new Set()): Stack | null {
  const candidates = stacks.filter(s => !forbidden.has(s.id));
  if (candidates.length === 0) return null;
  return candidates.reduce((worst, s) => {
    const worstScore = (worst.velocitySpace ? 2 : 0) + (worst.pressureSpace ? 2 : 0) + worst.extras.length;
    const sScore     = (s.velocitySpace     ? 2 : 0) + (s.pressureSpace     ? 2 : 0) + s.extras.length;
    return sScore < worstScore ? s : worst;
  });
}

function pickStackToClose(stacks: Stack[], forbidden: Set<string> = new Set()): Stack | null {
  const candidates = stacks.filter(
    s => !forbidden.has(s.id) && s.velocitySpace && s.pressureSpace &&
      validateStability(s.velocitySpace, s.pressureSpace, s.extras, s.meshType)[0],
  );
  if (candidates.length === 0) return null;
  return candidates.reduce((best, s) => s.extras.length > best.extras.length ? s : best);
}

function canPlay(card: Card, stack: Stack): boolean {
  if (card.discretization?.velocitySpace && stack.velocitySpace) return false;
  if (card.discretization?.pressureSpace && stack.pressureSpace) return false;
  return true;
}

/** Score so negative the play is never chosen and falls below the discard threshold. */
const NO_IMPROVEMENT = -100;

const ALL_VELOCITY: VelocitySpace[] = [
  'P1', 'P2', 'P3', 'P4', 'P1*', 'P2*', 'P3*', 'P4*',
  'BDM1', 'BDM2', 'BDM3', 'BDM4', 'RT0', 'CR',
];
const ALL_PRESSURE: PressureSpace[] = ['P0', 'P1', 'P2', 'P3', 'P1*', 'P2*', 'P3*'];

function isStabilization(card: Card): boolean {
  return (card.discretization?.extras?.length ?? 0) > 0;
}

/**
 * Score for adding this stabilization to the stack, or null when no improvement
 * is expected anywhere on it. A stabilization "may be useful" when there is at
 * least one way to fill the stack's still-open velocity/pressure slots — its mesh
 * and any already-placed space stay fixed — for which the extra newly reaches a
 * stable, optimal, or pressure-robust configuration that the same fill cannot
 * reach without it. A fully-decided stack has only one such fill, so for it this
 * collapses to a direct, immediate improvement.
 */
function stabilizationGain(card: Card, stack: Stack): number | null {
  const extras = card.discretization?.extras ?? [];
  if (extras.length === 0) return null;
  // Already present → adding it again has no effect.
  if (extras.some(e => stack.extras.includes(e as never))) return null;

  const vCandidates = stack.velocitySpace ? [stack.velocitySpace] : ALL_VELOCITY;
  const pCandidates = stack.pressureSpace ? [stack.pressureSpace] : ALL_PRESSURE;

  let bestLevel = 0; // 0 = no effect, 1 = newly optimal/p-robust, 2 = newly stable
  for (const v of vCandidates) {
    for (const p of pCandidates) {
      const before = validateStability(v, p, stack.extras, stack.meshType);
      const after  = validateStability(v, p, [...stack.extras, ...extras], stack.meshType);
      if (after[0] && !before[0]) { bestLevel = 2; break; }
      if ((after[1] && !before[1]) || (after[2] && !before[2])) bestLevel = Math.max(bestLevel, 1);
    }
    if (bestLevel === 2) break;
  }
  if (bestLevel === 0) return null; // never useful here → better discarded

  const extraCost = getStabilizationBonus(extras as never[]); // 0 for IP, negative for others
  const decided = !!stack.velocitySpace && !!stack.pressureSpace;
  // A guaranteed improvement on a finished pair beats a speculative one on an
  // open stack; primary (velocity/pressure) plays still outrank speculation.
  const base = bestLevel === 2 ? (decided ? 20 : 4) : (decided ? 6 : 2);
  return base + extraCost;
}

function scorePlay(card: Card, stack: Stack): number {
  const v = card.discretization?.velocitySpace;
  const p = card.discretization?.pressureSpace;
  const extras = card.discretization?.extras ?? [];

  if (extras.length > 0) {
    // New rule: only play a stabilization when it may be useful here; otherwise
    // it scores below the discard threshold so the AI discards it instead of
    // dumping it on an arbitrary stack.
    return stabilizationGain(card, stack) ?? NO_IMPROVEMENT;
  }

  if (v) {
    const partnerP = stack.pressureSpace;
    if (partnerP) {
      const [stable, optimal, robust] = validateStability(v, partnerP, stack.extras, stack.meshType);
      if (!stable) return -8;
      return 20 + (optimal ? 4 : 0) + (robust ? 4 : 0);
    }
    return 5;
  }

  if (p) {
    const partnerV = stack.velocitySpace;
    if (partnerV) {
      const [stable, optimal, robust] = validateStability(partnerV, p, stack.extras, stack.meshType);
      if (!stable) return -8;
      return 20 + (optimal ? 4 : 0) + (robust ? 4 : 0);
    }
    return 5;
  }

  return 0;
}

function pickBestPlay(hand: Card[], stacks: Stack[]): { cardId: string; stackId: string } | null {
  let best = { score: -Infinity, cardId: '', stackId: '' };

  for (const card of hand) {
    for (const stack of stacks) {
      if (!canPlay(card, stack)) continue;
      const score = scorePlay(card, stack);
      if (score > best.score) {
        best = { score, cardId: card.id, stackId: stack.id };
      }
    }
  }

  // Don't play a card with a very negative score — better to discard if allowed.
  if (best.score === -Infinity || best.score < -5) return null;
  return best.cardId ? { cardId: best.cardId, stackId: best.stackId } : null;
}

/**
 * Try cards in random order; return the first (card, stack) pair that is playable.
 * Stabilizations are excluded here — they are only ever placed by the usefulness
 * check in scorePlay, never dumped onto an arbitrary stack as a last resort.
 */
function pickRandomPlay(hand: Card[], stacks: Stack[]): { cardId: string; stackId: string } | null {
  const cards = hand.filter(c => !isStabilization(c)).sort(() => Math.random() - 0.5);
  const shuffledStacks = [...stacks].sort(() => Math.random() - 0.5);
  for (const card of cards) {
    for (const stack of shuffledStacks) {
      if (canPlay(card, stack)) return { cardId: card.id, stackId: stack.id };
    }
  }
  return null;
}

