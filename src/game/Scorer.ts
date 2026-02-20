import { Card, PlayerState } from "../types.js";
import { handTotal } from "./Player.js";

const WRONG_SHOW_PENALTY = 40;
const DECLARE_THRESHOLD = 10;

export interface RoundResult {
  playerId: string;
  hand: Card[];
  handTotal: number;
  penalty: number;
  roundScore: number;
  totalScore: number;
}

/**
 * Check if a declaration is valid (hand total ≤ 10).
 */
export function isValidDeclare(hand: Card[]): boolean {
  return handTotal(hand) <= DECLARE_THRESHOLD;
}

/**
 * Score all players after a round ends.
 * - Valid declare: declarer scores their hand total, others score theirs
 * - Invalid declare (wrong show): declarer gets +40 penalty, others score normally
 */
export function scoreRound(
  players: PlayerState[],
  declarerId: string
): { results: RoundResult[]; isValid: boolean } {
  const declarer = players.find((p) => p.playerId === declarerId)!;
  const isValid = isValidDeclare(declarer.hand);

  const results: RoundResult[] = players.map((player) => {
    const total = handTotal(player.hand);
    let penalty = 0;

    if (player.playerId === declarerId && !isValid) {
      penalty = WRONG_SHOW_PENALTY;
    }

    const roundScore = total + penalty;
    const totalScore = player.score + roundScore;

    // Update the player's running score
    player.score = totalScore;

    return {
      playerId: player.playerId,
      hand: [...player.hand],
      handTotal: total,
      penalty,
      roundScore,
      totalScore,
    };
  });

  return { results, isValid };
}
