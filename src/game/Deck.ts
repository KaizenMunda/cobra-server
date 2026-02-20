import { Card, Rank, Suit } from "../types.js";

const SUITS: Suit[] = ["H", "D", "C", "S"];
const RANKS: Rank[] = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

const POINTS: Record<string, number> = {
  A: 1, "2": 2, "3": 3, "4": 4, "5": 5, "6": 6, "7": 7,
  "8": 8, "9": 9, "10": 10, J: 10, Q: 10, K: 10, JK: 0,
};

/**
 * Create a standard 54-card deck (52 + 2 printed jokers).
 * For 5-6 players, call this twice and concat.
 */
export function createSingleDeck(deckIndex: number = 0): Card[] {
  const cards: Card[] = [];
  const prefix = deckIndex > 0 ? `D${deckIndex}_` : "";

  for (const suit of SUITS) {
    for (const rank of RANKS) {
      cards.push({
        id: `${prefix}${suit}${rank}`,
        suit,
        rank,
        points: POINTS[rank],
        isWildJoker: false,
      });
    }
  }

  // 2 printed jokers per deck
  cards.push({ id: `${prefix}JK1`, suit: "JK", rank: "JK", points: 0, isWildJoker: false });
  cards.push({ id: `${prefix}JK2`, suit: "JK", rank: "JK", points: 0, isWildJoker: false });

  return cards;
}

/**
 * Create the full deck based on player count.
 * 2-4 players = 1 deck (54 cards), 5-6 players = 2 decks (108 cards).
 */
export function createDeck(playerCount: number): Card[] {
  if (playerCount <= 4) {
    return createSingleDeck(0);
  }
  return [...createSingleDeck(0), ...createSingleDeck(1)];
}

/**
 * Fisher-Yates shuffle (in-place).
 */
export function shuffle(cards: Card[]): Card[] {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

/**
 * Deal `count` cards from the top of the deck.
 * Mutates the deck array (removes from front).
 */
export function deal(deck: Card[], count: number): Card[] {
  return deck.splice(0, count);
}

/**
 * Pick a wild joker by flipping a card. All cards of that rank become wild jokers.
 * Returns the rank. Mutates the deck (removes the flipped card to discard pile).
 */
export function pickWildJoker(deck: Card[]): { rank: Rank; flippedCard: Card } {
  const flippedCard = deck.shift()!;
  const rank = flippedCard.rank === "JK" ? "A" : flippedCard.rank; // If joker flipped, Ace is wild
  return { rank, flippedCard };
}

/**
 * Mark all cards matching the wild joker rank.
 */
export function markWildJokers(cards: Card[], wildRank: Rank): void {
  for (const card of cards) {
    if (card.rank === wildRank) {
      card.isWildJoker = true;
      card.points = 0;
    }
  }
}
