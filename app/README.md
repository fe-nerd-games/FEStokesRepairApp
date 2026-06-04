# FEStokes Repair Game - Web App

Interactive web-based card game for learning and exploring finite element discretizations for Stokes problems.

## Overview

This is a 2-player hot-seat multiplayer game built with React + TypeScript where players:
1. Draw and play cards representing FE discretizations (velocity & pressure spaces, mesh types, stabilizations)
2. Build discretizations and score points based on stability, convergence rates, and pressure robustness
3. Optionally override computed scores for edge cases or rule clarifications

## Project Structure

```
app/
├── src/
│   ├── components/          # React components
│   │   ├── Game.tsx         # Main game orchestrator
│   │   ├── GameSetup.tsx    # Setup / player name input
│   │   ├── GameBoard.tsx    # Main game board
│   │   ├── GameOver.tsx     # End game screen
│   │   ├── CardComponent.tsx # Card rendering
│   │   ├── DiscretizationBuilder.tsx  # FE selection UI
│   │   └── ScoreDisplay.tsx # Score calculation display
│   │
│   ├── state/               # State management (Zustand)
│   │   └── gameStore.ts     # Game state + actions
│   │
│   ├── utils/               # Utility functions
│   │   └── scoring.ts       # Rules engine & scoring logic
│   │
│   ├── data/                # Static data
│   │   └── cards.ts         # Card definitions
│   │
│   ├── types/               # TypeScript types
│   │   └── index.ts         # All type definitions
│   │
│   ├── styles/              # CSS stylesheets
│   │   ├── index.css        # Global styles
│   │   ├── Game.css
│   │   ├── GameBoard.css
│   │   ├── CardComponent.css
│   │   ├── DiscretizationBuilder.css
│   │   ├── ScoreDisplay.css
│   │   └── GameOver.css
│   │
│   └── App.tsx              # App root
│
├── public/                  # Static assets
│   └── cards_png/           # Card images (from repo)
├── index.html               # HTML entry
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md (this file)
```

## Development

### Install Dependencies

```bash
cd app
npm install
```

### Run Development Server

```bash
npm run dev
```

Visit `http://localhost:5173` in your browser.

### Build for Production

```bash
npm run build
```

Output in `dist/`.

### Type Checking

```bash
npm run tsc -b
```

## Game Rules (Quick Reference)

- **Draw Phase**: Current player draws 1 card from deck
- **Play Phase**: Play cards to build a discretization (velocity + pressure + mesh)
- **Resolve Phase**: Score calculation (auto-computed, user can override)
- **Next Turn**: Alternate to other player

### Scoring

- **Base Points**: 0-3 depending on stability of velocity-pressure pair
- **Optimal Convergence**: +2 (if rates are optimal)
- **Pressure Robustness**: +2 (if discretization is pressure-robust)
- **Stabilizations**: +1 per extra (IP, BP, PJ, Alfeld, PS, P3Bubble)

### Supported Spaces

**Velocity**: P1, P2, P3, P4, P1*, P2*, P3*, P4*, BDM1-4, RT0, CR  
**Pressure**: P0, P1, P2, P3, P1*, P2*, P3*  
**Mesh**: unstructured, type-one, curved  
**Extras**: IP, graddiv, BP, PJ, Alfeld, Powell-Sabin, P3Bubble

## Features (v1)

- ✅ 2-Player Hot-Seat Mode
- ✅ Card draw & play mechanics
- ✅ Auto-scoring from rule cheat-sheet
- ✅ Manual score override
- ✅ Game state persistence (localStorage)
- ✅ Responsive UI (mobile/tablet/desktop)
- ✅ Score history & game stats

## Future Features

- [ ] AI Opponent (smart strategy)
- [ ] Network multiplayer (WebSocket)
- [ ] Backend validation (ngsolve integration)
- [ ] Tournament mode
- [ ] Rule search/clarification UI
- [ ] Statistics & leaderboard

## Styling

Global theme variables defined in `src/styles/index.css`:
- Primary: `#2563eb` (blue)
- Secondary: `#7c3aed` (purple)
- Success: `#16a34a` (green)
- Danger: `#dc2626` (red)

Uses CSS Grid & Flexbox for responsive layout.

## Persistence

Game state persists to browser `localStorage` via Zustand middleware. Survives page refresh.

## Known Limitations / TODOs

- [ ] Card images require PNG assets from main repo (cards_png/)
- [ ] Scoring rules extracted manually from rules.tex (may need refinement)
- [ ] No undo feature yet
- [ ] No advanced AI strategy (placeholder logic only)
- [ ] Backend validation stub only (ngsolve integration pending)

## Contributing

- Add new cards → update `src/data/cards.ts`
- Update scoring rules → modify `src/utils/scoring.ts`
- New UI components → add to `src/components/` + corresponding CSS
- Game logic → modify `src/state/gameStore.ts`

## License

Part of FEStokes-RePair-game project (see parent repo).
