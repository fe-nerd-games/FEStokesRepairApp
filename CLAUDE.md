# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository layout

Two coupled parts with one shared asset tree:

1. **React web game** under `app/` — playable digital version of the FEStokes RePair card game (React 19 + TypeScript + Vite + Zustand).
2. **Card game source** under `card-game/` — git submodule pointing at the LaTeX/TikZ card definitions, rules booklets, and Python numerical experiments (`2024_FEStokes-RePair`).
3. **Card images** — committed PNG trees at the repo root:
   - `cards_png_mini_first/` — thumbnails used by the app (served via `app/public/cards_png_mini_first` symlink)
   - `cards_png/` — full-resolution PNGs for printing (served via `app/public/cards_png` symlink)

The `app/public/` symlinks point up two levels (`../../cards_png*`) so Vite can serve the images without copying them. When adding new cards, run the LaTeX pipeline in `card-game/` (see below), copy the resulting PNGs here, and commit them.

## App (web game) — common commands

All commands run from `app/`:

```bash
npm install
npm run dev              # Vite dev server at http://localhost:5173
npm run build            # tsc -b && vite build
npm run lint             # ESLint (flat config in eslint.config.js)
npm run preview          # Serve production build
npx tsc -b               # Type-check only (no emit)
```

No test runner is configured. Verify changes by playing the dev build in a browser.

## App architecture

The game logic and state live almost entirely in two files; UI components are thin views over them:

- `app/src/state/gameStore.ts` — single Zustand store (`useGameStore`) with `devtools + persist` middleware. Persisted to `localStorage` under key `fe-stokes-game-state`. Contains the full game lifecycle: `startGame`, `playCard`, `closeStack`, `nextTurn`, `undoMove`, plus query helpers (`getCurrentPlayer`, `isGameOver`, etc.).
- `app/src/utils/scoring.ts` — pure rules engine. `validateStability(v, p, extras, meshType)` returns `[stable, optimal, pressureRobust]` from a hardcoded `stablePairs` table; `computeScore(discretization)` and `isValidDiscretization(...)` build on it.

Types in `app/src/types/index.ts` are the contract between the store, the scoring engine, and the UI. Key shapes:

- `Stack` — central play surface with a fixed `meshType`, one `velocitySpace` slot, one `pressureSpace` slot, and a list of `extras` (stabilizations).
- `Discretization` — closed/scored form of a stack.
- `GameState` — `players[]`, `stacks[]`, `deck`, `discard`, `history`, `teamScore`, `log[]`. Players share `teamScore`; the game is cooperative. Designed for 2-player hot-seat play (`getOtherPlayer` assumes exactly two players); `status` is `'setup' | 'in_progress' | 'finished'` and drives the top-level router in `Game.tsx`.
- `LogEntry` — structured game log entry with `type`, `playerName`, `message`, optional card image/name, stack composition snapshot, and score.

Component tree (under `app/src/components/`):

- `Game.tsx` — top-level router: shows `GameSetup` / `GameBoard` / `GameOver` based on `game.status`.
- `GameBoard.tsx` — composes `StackDisplay`, `PlayerHand`, `TableSidebar`, game log panel. Exports `LogEntryRow` for reuse in `GameOver`.
- `GameOver.tsx` — end screen with stats, completed discretizations (expandable with card thumbnails), 60s auto-restart countdown, and full game log.
- `TableSidebar.tsx` — Deck / Discard / Completed piles share one zone, switched by tabs (`PilesPanel`); team score is always shown below the tabs.

Cards live in `app/src/data/cards.ts` as typed `Card[]` arrays grouped by category. The deck is split into `playableDeck` (dealt to hands) and `meshCards` (assigned randomly to stacks at game start).

**Turn flow**: each turn a player does exactly one action — play a card on a stack OR close a stack. `game.cardPlayedThisTurn` enforces mutual exclusion. "End Turn" only appears after an action.

**Close-stack scoring**: the modal asks players to manually declare `isStable`, `isOptimalConvergent`, `isPressureRobust` (educational mechanic). The engine auto-computes via `computeScore` / `validateStability`, but manual checkbox flags take precedence.

**Stuck-round detection**: `game.noPlayStreak` tracks how many consecutive turns had no card placed on a stack. When `noPlayStreak >= numPlayers`, the AI (`app/src/utils/ai.ts`) force-closes the least-complete stack as unstable, resetting the streak.

**AI**: `computeAITurn` in `app/src/utils/ai.ts` returns a sequence of typed actions. Priority: close a complete+stable stack → play a useful card → discard → end turn. Emergency stack-discard fires when `noPlayStreak` threshold is hit. Stabilizations are gated by `stabilizationGain`: a stabilization is only played when it *may be useful* on some stack — i.e. given the stack's fixed mesh and any already-placed space, there is at least one completion of the open velocity/pressure slots for which the extra newly reaches a stable/optimal/pressure-robust configuration (for a complete stack this collapses to a direct improvement). Otherwise it is discarded; `pickRandomPlay` never dumps stabilizations as a fallback. `AIRulesModal.tsx` documents this for players (opened via the "🤖 CPU rules" header button); keep it in sync with `ai.ts`.

**Game end**: when `game.turn > 20` (hardcoded) or all players' hands are empty.

**Known stub**: `undoMove` is not implemented.

When changing rules: edit `scoring.ts` and ensure `gameStore.closeStack` still calls `computeScore` correctly.

## Card game source (submodule `card-game/`)

The submodule tracks LaTeX source at `https://sharelatex.gwdg.de/...`. To update:

```bash
git submodule update --remote card-game
```

To regenerate card PNGs after editing LaTeX:

```bash
cd card-game
python3 makecards.py          # generates cards_png/ and cards_png_mini_first/
# then copy updated PNGs back to the repo root:
cp -r cards_png/ cards_png_mini_first/ ../
```

ImageMagick v7's `magick` command is required (not the older `convert`).

Card macros live in `card-game/cards/*.tex`. Shared TikZ primitives in `card-game/include/tikzcards.tex`. Rules PDFs: `latexmk -pdf card-game/rules.tex`.
