# cobra-server

Realtime authoritative backend for **Cobra** (Least Count card game).

Handles matchmaking, game rules enforcement, bots, and tournaments over WebSocket.

## Stack

- **Runtime**: Node.js + TypeScript
- **Transport**: WebSocket (`ws`)
- **Shared rules**: `cobra-shared` (git submodule at `shared/`)

## Structure

```
src/
  index.ts          — Entry point, WebSocket server setup
  game/
    Table.ts        — Table state machine (waiting → dealing → in_progress → round_end)
    Deck.ts         — Deck creation, shuffle, deal
    Player.ts       — Player state within a game
    TurnManager.ts  — Turn loop, timers, auto-play on timeout
    Scorer.ts       — Hand scoring, penalty logic
    Validator.ts    — Action validation (can discard? can declare?)
  matchmaking/
    Matchmaker.ts   — Queue players, create tables
  tournaments/
    Tournament.ts   — Multi-round elimination logic
  bots/
    BotPlayer.ts    — AI bot logic (takes over on disconnect)
config/
  default.ts        — Default server configuration
docker/
  Dockerfile        — Production container
tests/              — Server-specific tests
shared/             — cobra-shared submodule
```

## Getting Started

```bash
npm install
npm run dev
```

Server starts on `ws://localhost:8080` by default.
