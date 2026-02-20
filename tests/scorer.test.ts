import { describe, it, expect } from "vitest";
import { isValidDeclare, scoreRound } from "../src/game/Scorer.js";
import { createPlayer } from "../src/game/Player.js";
import { Card } from "../src/types.js";

function makeCard(rank: string, points: number): Card {
  return { id: `T${rank}`, suit: "H", rank: rank as any, points, isWildJoker: false };
}

describe("Scorer", () => {
  it("valid declare when hand total ≤ 10", () => {
    const hand: Card[] = [
      makeCard("A", 1),
      makeCard("2", 2),
      makeCard("3", 3),
      makeCard("A", 1),
      makeCard("2", 2),
      { id: "JK1", suit: "JK", rank: "JK", points: 0, isWildJoker: false },
    ];
    expect(isValidDeclare(hand)).toBe(true);
  });

  it("invalid declare when hand total > 10", () => {
    const hand: Card[] = [
      makeCard("K", 10),
      makeCard("5", 5),
    ];
    expect(isValidDeclare(hand)).toBe(false);
  });

  it("wrong show gives +40 penalty", () => {
    const p1 = createPlayer("Alice");
    p1.hand = [makeCard("K", 10), makeCard("Q", 10)]; // total = 20, wrong show
    const p2 = createPlayer("Bob");
    p2.hand = [makeCard("3", 3), makeCard("2", 2)]; // total = 5

    const { results, isValid } = scoreRound([p1, p2], p1.playerId);

    expect(isValid).toBe(false);
    expect(results.find((r) => r.playerId === p1.playerId)?.penalty).toBe(40);
    expect(results.find((r) => r.playerId === p1.playerId)?.roundScore).toBe(60); // 20 + 40
    expect(results.find((r) => r.playerId === p2.playerId)?.roundScore).toBe(5);
  });
});
