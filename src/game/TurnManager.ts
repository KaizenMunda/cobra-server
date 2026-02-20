import { TableState } from "../types.js";

/**
 * Advance the turn to the next connected player (clockwise).
 */
export function advanceTurn(table: TableState): void {
  const playerCount = table.players.length;
  let next = (table.currentTurnIndex + 1) % playerCount;

  // Skip disconnected players (bots take over, so this is a safety check)
  let attempts = 0;
  while (!table.players[next].isConnected && !table.players[next].isBot && attempts < playerCount) {
    next = (next + 1) % playerCount;
    attempts++;
  }

  table.currentTurnIndex = next;
  table.turnPhase = "PICK";
  table.turnTimerMs = 30_000; // reset timer (uses table config in real impl)
}

/**
 * Handle turn timeout: auto-pick from deck + auto-discard the picked card.
 */
export function handleTimeout(table: TableState): { pickedCard: string; discardedCard: string } | null {
  if (table.phase !== "IN_PROGRESS") return null;

  const player = table.players[table.currentTurnIndex];

  if (table.turnPhase === "PICK") {
    // Auto-pick from closed deck
    const picked = table.deck.shift();
    if (!picked) return null;
    player.hand.push(picked);

    // Auto-discard the picked card
    player.hand.pop();
    table.discardPile.push(picked);

    advanceTurn(table);
    return { pickedCard: picked.id, discardedCard: picked.id };
  }

  if (table.turnPhase === "DISCARD") {
    // Player already picked but didn't discard — auto-discard last card in hand
    const lastCard = player.hand[player.hand.length - 1];
    // Find a non-joker card to discard
    const discardable = player.hand.find((c) => c.rank !== "JK" && !c.isWildJoker);
    if (discardable) {
      const idx = player.hand.indexOf(discardable);
      player.hand.splice(idx, 1);
      table.discardPile.push(discardable);
      advanceTurn(table);
      return { pickedCard: "", discardedCard: discardable.id };
    }

    // Edge case: all cards are jokers — discard last card anyway
    const card = player.hand.pop()!;
    table.discardPile.push(card);
    advanceTurn(table);
    return { pickedCard: "", discardedCard: card.id };
  }

  return null;
}
