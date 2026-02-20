import { Card, TableState, PlayerState, TurnPhase } from "../types.js";
import { hasCard } from "./Player.js";

export type ValidationResult =
  | { valid: true }
  | { valid: false; code: string; message: string };

/**
 * Validate that it's the given player's turn.
 */
export function validateTurn(table: TableState, playerId: string): ValidationResult {
  if (table.phase !== "IN_PROGRESS") {
    return { valid: false, code: "INVALID_ACTION", message: "Game is not in progress" };
  }
  const currentPlayer = table.players[table.currentTurnIndex];
  if (currentPlayer.playerId !== playerId) {
    return { valid: false, code: "NOT_YOUR_TURN", message: "It's not your turn" };
  }
  return { valid: true };
}

/**
 * Validate a pick action (from deck or discard).
 */
export function validatePick(table: TableState, playerId: string): ValidationResult {
  const turnCheck = validateTurn(table, playerId);
  if (!turnCheck.valid) return turnCheck;

  if (table.turnPhase !== "PICK") {
    return { valid: false, code: "INVALID_ACTION", message: "You need to discard, not pick" };
  }
  return { valid: true };
}

/**
 * Validate a discard action.
 */
export function validateDiscard(
  table: TableState,
  playerId: string,
  cardId: string
): ValidationResult {
  const turnCheck = validateTurn(table, playerId);
  if (!turnCheck.valid) return turnCheck;

  if (table.turnPhase !== "DISCARD") {
    return { valid: false, code: "INVALID_ACTION", message: "You need to pick first" };
  }

  const player = table.players.find((p) => p.playerId === playerId)!;
  if (!hasCard(player.hand, cardId)) {
    return { valid: false, code: "INVALID_CARD", message: "You don't have that card" };
  }

  // Cannot discard a joker (printed or wild)
  const card = player.hand.find((c) => c.id === cardId)!;
  if (card.rank === "JK" || card.isWildJoker) {
    return { valid: false, code: "CANNOT_DISCARD_JOKER", message: "You cannot discard a joker" };
  }

  return { valid: true };
}

/**
 * Validate a declare action.
 * Declaration happens BEFORE discard and includes the discard card.
 */
export function validateDeclare(
  table: TableState,
  playerId: string,
  discardCardId: string
): ValidationResult {
  const turnCheck = validateTurn(table, playerId);
  if (!turnCheck.valid) return turnCheck;

  if (table.turnPhase !== "DISCARD") {
    return { valid: false, code: "INVALID_ACTION", message: "You need to pick first before declaring" };
  }

  const player = table.players.find((p) => p.playerId === playerId)!;
  if (!hasCard(player.hand, discardCardId)) {
    return { valid: false, code: "INVALID_CARD", message: "You don't have that card" };
  }

  // The discard card cannot be a joker
  const card = player.hand.find((c) => c.id === discardCardId)!;
  if (card.rank === "JK" || card.isWildJoker) {
    return { valid: false, code: "CANNOT_DISCARD_JOKER", message: "You cannot discard a joker" };
  }

  // Note: we don't block the declare if hand > 10 — that's a "wrong show"
  // The server allows it and applies the +40 penalty via Scorer
  return { valid: true };
}
