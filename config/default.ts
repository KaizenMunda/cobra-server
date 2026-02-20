export const config = {
  server: {
    port: Number(process.env.PORT) || 8080,
    host: process.env.HOST || "0.0.0.0",
  },
  game: {
    defaultMaxPlayers: 4,
    defaultTurnTimerSec: 30,
    disconnectGracePeriodMs: 60_000,
    cardsPerPlayer: 7,
  },
  tournament: {
    eliminationThresholds: [100, 150, 200],
  },
};
