import { describe, it, expect } from "vitest";
import { createSingleDeck, createDeck, shuffle } from "../src/game/Deck.js";

describe("Deck", () => {
  it("creates a 54-card single deck", () => {
    const deck = createSingleDeck();
    expect(deck).toHaveLength(54);
  });

  it("creates 108 cards for 5+ players", () => {
    const deck = createDeck(5);
    expect(deck).toHaveLength(108);
  });

  it("includes 2 printed jokers per deck", () => {
    const deck = createSingleDeck();
    const jokers = deck.filter((c) => c.suit === "JK");
    expect(jokers).toHaveLength(2);
  });

  it("shuffle randomizes order", () => {
    const deck1 = createSingleDeck();
    const deck2 = [...deck1];
    shuffle(deck2);
    // Very unlikely to be identical after shuffle
    const sameOrder = deck1.every((c, i) => c.id === deck2[i].id);
    expect(sameOrder).toBe(false);
  });
});
