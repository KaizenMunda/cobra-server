import { TableState, TableConfig, PlayerState, GamePhase, Card, Rank } from "../types.js";
import { createDeck, shuffle, deal, pickWildJoker, markWildJokers } from "./Deck.js";
import { createPlayer, removeCard } from "./Player.js";
import { scoreRound, RoundResult } from "./Scorer.js";
import { validatePick, validateDiscard, validateDeclare } from "./Validator.js";
import { advanceTurn } from "./TurnManager.js";
import { v4 as uuidv4 } from "uuid";

const CARDS_PER_PLAYER = 7;

export class Table {
  state: TableState;

  constructor(config: Partial<TableConfig> = {}) {
    this.state = {
      tableId: uuidv4(),
      config: {
        maxPlayers: config.maxPlayers ?? 4,
        turnTimerSec: config.turnTimerSec ?? 30,
        isPrivate: config.isPrivate ?? false,
      },
      phase: "WAITING",
      round: 0,
      players: [],
      deck: [],
      discardPile: [],
      wildJokerRank: null,
      currentTurnIndex: 0,
      turnPhase: "PICK",
      turnTimerMs: 0,
    };
  }

  // ── Lobby ───────────────────────────────────────────────

  addPlayer(name: string, avatarId: number = 0): PlayerState | null {
    if (this.state.players.length >= this.state.config.maxPlayers) return null;
    if (this.state.phase !== "WAITING") return null;

    const player = createPlayer(name, avatarId);
    this.state.players.push(player);
    return player;
  }

  removePlayer(playerId: string): boolean {
    const idx = this.state.players.findIndex((p) => p.playerId === playerId);
    if (idx === -1) return false;
    this.state.players.splice(idx, 1);
    return true;
  }

  // ── Game start ──────────────────────────────────────────

  startGame(): boolean {
    if (this.state.phase !== "WAITING") return false;
    if (this.state.players.length < 2) return false;

    this.state.round++;
    this.state.phase = "DEALING";

    // Create and shuffle deck
    const deck = shuffle(createDeck(this.state.players.length));

    // Pick wild joker
    const { rank: wildRank, flippedCard } = pickWildJoker(deck);
    this.state.wildJokerRank = wildRank;

    // Mark wild jokers in deck
    markWildJokers(deck, wildRank);

    // Deal 7 cards to each player
    for (const player of this.state.players) {
      player.hand = deal(deck, CARDS_PER_PLAYER);
      markWildJokers(player.hand, wildRank);
    }

    // Place flipped card + one more on discard pile
    this.state.discardPile = [flippedCard];
    const firstDiscard = deck.shift();
    if (firstDiscard) this.state.discardPile.push(firstDiscard);

    this.state.deck = deck;
    this.state.currentTurnIndex = 0;
    this.state.turnPhase = "PICK";
    this.state.turnTimerMs = this.state.config.turnTimerSec * 1000;
    this.state.phase = "IN_PROGRESS";

    return true;
  }

  // ── Actions ─────────────────────────────────────────────

  pickFromDeck(playerId: string): Card | { error: string; code: string } {
    const v = validatePick(this.state, playerId);
    if (!v.valid) return { error: v.message, code: v.code };

    if (this.state.deck.length === 0) {
      this.reshuffleDeck();
    }

    const card = this.state.deck.shift()!;
    const player = this.findPlayer(playerId)!;
    player.hand.push(card);
    this.state.turnPhase = "DISCARD";

    return card;
  }

  pickFromDiscard(playerId: string): Card | { error: string; code: string } {
    const v = validatePick(this.state, playerId);
    if (!v.valid) return { error: v.message, code: v.code };

    if (this.state.discardPile.length === 0) {
      return { error: "Discard pile is empty", code: "INVALID_ACTION" };
    }

    const card = this.state.discardPile.pop()!;
    const player = this.findPlayer(playerId)!;
    player.hand.push(card);
    this.state.turnPhase = "DISCARD";

    return card;
  }

  discard(playerId: string, cardId: string): Card | { error: string; code: string } {
    const v = validateDiscard(this.state, playerId, cardId);
    if (!v.valid) return { error: v.message, code: v.code };

    const player = this.findPlayer(playerId)!;
    const card = removeCard(player.hand, cardId)!;
    this.state.discardPile.push(card);

    advanceTurn(this.state);
    return card;
  }

  declare(
    playerId: string,
    discardCardId: string
  ): { results: RoundResult[]; isValid: boolean } | { error: string; code: string } {
    const v = validateDeclare(this.state, playerId, discardCardId);
    if (!v.valid) return { error: v.message, code: v.code };

    // Remove the discard card from hand
    const player = this.findPlayer(playerId)!;
    const discardCard = removeCard(player.hand, discardCardId)!;
    this.state.discardPile.push(discardCard);

    // Score the round
    this.state.phase = "ROUND_END";
    const result = scoreRound(this.state.players, playerId);

    return result;
  }

  // ── Helpers ─────────────────────────────────────────────

  private findPlayer(playerId: string): PlayerState | undefined {
    return this.state.players.find((p) => p.playerId === playerId);
  }

  private reshuffleDeck(): void {
    if (this.state.discardPile.length <= 1) return;

    const topCard = this.state.discardPile.pop()!;
    this.state.deck = shuffle([...this.state.discardPile]);
    this.state.discardPile = [topCard];
  }
}
