import { PlayerState } from "../types.js";

/**
 * Tournament: multi-round elimination.
 * Players are eliminated when they cross score thresholds.
 */
export class Tournament {
  private eliminationThresholds: number[];
  private eliminatedPlayers: Set<string> = new Set();

  constructor(thresholds: number[] = [100, 150, 200]) {
    this.eliminationThresholds = thresholds.sort((a, b) => a - b);
  }

  /**
   * Check if any players should be eliminated after a round.
   * Returns list of newly eliminated player IDs.
   */
  checkEliminations(players: PlayerState[]): string[] {
    const newlyEliminated: string[] = [];
    const currentThreshold = this.getCurrentThreshold(players);

    for (const player of players) {
      if (this.eliminatedPlayers.has(player.playerId)) continue;
      if (player.score >= currentThreshold) {
        this.eliminatedPlayers.add(player.playerId);
        newlyEliminated.push(player.playerId);
      }
    }

    return newlyEliminated;
  }

  /**
   * Get the current elimination threshold based on how many players remain.
   */
  private getCurrentThreshold(players: PlayerState[]): number {
    const activePlayers = players.filter((p) => !this.eliminatedPlayers.has(p.playerId));
    const idx = Math.min(
      this.eliminationThresholds.length - 1,
      players.length - activePlayers.length
    );
    return this.eliminationThresholds[idx] ?? this.eliminationThresholds[0];
  }

  /**
   * Check if the tournament is over (1 player remaining).
   */
  isOver(players: PlayerState[]): boolean {
    const remaining = players.filter((p) => !this.eliminatedPlayers.has(p.playerId));
    return remaining.length <= 1;
  }

  /**
   * Get the winner (last player standing).
   */
  getWinner(players: PlayerState[]): PlayerState | null {
    const remaining = players.filter((p) => !this.eliminatedPlayers.has(p.playerId));
    return remaining.length === 1 ? remaining[0] : null;
  }
}
