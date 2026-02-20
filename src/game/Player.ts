import { Card, PlayerState } from "../types.js";
import { v4 as uuidv4 } from "uuid";

export function createPlayer(name: string, avatarId: number = 0, isBot: boolean = false): PlayerState {
  return {
    playerId: uuidv4(),
    playerName: name,
    avatarId,
    hand: [],
    score: 0,
    isConnected: true,
    isBot,
  };
}

export function handTotal(hand: Card[]): number {
  return hand.reduce((sum, card) => sum + card.points, 0);
}

export function hasCard(hand: Card[], cardId: string): boolean {
  return hand.some((c) => c.id === cardId);
}

export function removeCard(hand: Card[], cardId: string): Card | null {
  const idx = hand.findIndex((c) => c.id === cardId);
  if (idx === -1) return null;
  return hand.splice(idx, 1)[0];
}
