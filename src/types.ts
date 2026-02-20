// ── Card types ──────────────────────────────────────────────

export type Suit = "H" | "D" | "C" | "S" | "JK";
export type Rank =
  | "A" | "2" | "3" | "4" | "5" | "6" | "7"
  | "8" | "9" | "10" | "J" | "Q" | "K" | "JK";

export interface Card {
  id: string;           // e.g. "H7", "SQ", "JK1"
  suit: Suit;
  rank: Rank;
  points: number;       // 0-10
  isWildJoker: boolean;
}

// ── Player ──────────────────────────────────────────────────

export interface PlayerState {
  playerId: string;
  playerName: string;
  avatarId: number;
  hand: Card[];
  score: number;        // running total across rounds
  isConnected: boolean;
  isBot: boolean;
}

// ── Table / Game ────────────────────────────────────────────

export type GamePhase =
  | "WAITING"
  | "DEALING"
  | "IN_PROGRESS"
  | "DECLARING"
  | "ROUND_END"
  | "GAME_OVER";

export type TurnPhase = "PICK" | "DISCARD";

export interface TableConfig {
  maxPlayers: number;
  turnTimerSec: number;
  isPrivate: boolean;
}

export interface TableState {
  tableId: string;
  config: TableConfig;
  phase: GamePhase;
  round: number;
  players: PlayerState[];
  deck: Card[];
  discardPile: Card[];
  wildJokerRank: Rank | null;
  currentTurnIndex: number;
  turnPhase: TurnPhase;
  turnTimerMs: number;
}

// ── Protocol: Client → Server ───────────────────────────────

export type ClientAction =
  | { action: "JOIN_TABLE"; tableId?: string; playerName: string; avatarId?: number }
  | { action: "CREATE_TABLE"; maxPlayers?: number; turnTimerSec?: number; isPrivate?: boolean }
  | { action: "START_GAME"; tableId: string }
  | { action: "PICK_FROM_DECK" }
  | { action: "PICK_FROM_DISCARD" }
  | { action: "DISCARD"; cardId: string }
  | { action: "DECLARE"; discardCardId: string }
  | { action: "EMOJI"; emojiId: string };

// ── Protocol: Server → Client ───────────────────────────────

export type ServerEvent =
  | StateSnapshotEvent
  | RoundEndEvent
  | ErrorEvent;

export interface StateSnapshotEvent {
  event: "STATE_SNAPSHOT";
  tableId: string;
  phase: GamePhase;
  round: number;
  players: Array<{
    playerId: string;
    playerName: string;
    avatarId: number;
    cardCount: number;
    hand?: Card[];        // only for the receiving player
    score: number;
    isConnected: boolean;
    isBot: boolean;
  }>;
  currentTurnPlayerId: string | null;
  turnPhase: TurnPhase;
  turnTimerRemainingMs: number;
  discardPileTop: Card | null;
  deckCardsRemaining: number;
  wildJokerRank: Rank | null;
}

export interface RoundEndEvent {
  event: "ROUND_END";
  declarerId: string;
  isValidDeclare: boolean;
  playerResults: Array<{
    playerId: string;
    hand: Card[];
    handTotal: number;
    penalty: number;
    roundScore: number;
    totalScore: number;
  }>;
}

export interface ErrorEvent {
  event: "ERROR";
  code: string;
  message: string;
}
