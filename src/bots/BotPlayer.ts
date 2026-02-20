import { Card, PlayerState, TableState } from "../types.js";
import { handTotal } from "../game/Player.js";

/**
 * Simple bot AI for Cobra.
 * Strategy: discard highest-value non-joker card; declare if hand ≤ 10.
 */
export class BotPlayer {
  /**
   * Decide whether to pick from deck or discard pile.
   * Simple heuristic: pick from discard if it lowers hand total.
   */
  static decidePick(table: TableState, player: PlayerState): "DECK" | "DISCARD" {
    const topDiscard = table.discardPile[table.discardPile.length - 1];
    if (!topDiscard) return "DECK";

    // If the discard card is a joker (0 points), always pick it
    if (topDiscard.points === 0) return "DISCARD";

    // If discard card has lower points than our highest card, pick it
    const highestInHand = Math.max(...player.hand.map((c) => c.points));
    if (topDiscard.points < highestInHand - 2) return "DISCARD";

    return "DECK";
  }

  /**
   * Choose which card to discard: highest-value non-joker.
   */
  static chooseDiscard(player: PlayerState): string {
    const discardable = player.hand
      .filter((c) => c.rank !== "JK" && !c.isWildJoker)
      .sort((a, b) => b.points - a.points);

    if (discardable.length > 0) {
      return discardable[0].id;
    }

    // Fallback: all jokers — discard last card
    return player.hand[player.hand.length - 1].id;
  }

  /**
   * Decide whether to declare.
   * Simple: declare if hand total (after discarding highest) ≤ 10.
   */
  static shouldDeclare(player: PlayerState): { declare: boolean; discardCardId: string } {
    const discardId = this.chooseDiscard(player);
    const remaining = player.hand.filter((c) => c.id !== discardId);
    const total = handTotal(remaining);

    return {
      declare: total <= 10,
      discardCardId: discardId,
    };
  }
}
