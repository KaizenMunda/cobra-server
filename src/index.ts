import { WebSocketServer, WebSocket } from "ws";
import { config } from "../config/default.js";
import { Matchmaker } from "./matchmaking/Matchmaker.js";
import { Table } from "./game/Table.js";
import { ClientAction, StateSnapshotEvent, PlayerState } from "./types.js";

const wss = new WebSocketServer({ port: config.server.port, host: config.server.host });
const matchmaker = new Matchmaker();

// Map WebSocket connections to player/table info
const connections = new Map<WebSocket, { playerId: string; tableId: string }>();

console.log(`🐍 Cobra server starting on ws://${config.server.host}:${config.server.port}`);

wss.on("connection", (ws: WebSocket) => {
  console.log("New connection");

  ws.on("message", (raw: Buffer) => {
    let msg: ClientAction;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      ws.send(JSON.stringify({ event: "ERROR", code: "INVALID_ACTION", message: "Invalid JSON" }));
      return;
    }

    handleAction(ws, msg);
  });

  ws.on("close", () => {
    const info = connections.get(ws);
    if (info) {
      const table = matchmaker.getTable(info.tableId);
      if (table) {
        const player = table.state.players.find((p) => p.playerId === info.playerId);
        if (player) {
          player.isConnected = false;
          broadcastState(table);
        }
      }
      connections.delete(ws);
    }
  });
});

function handleAction(ws: WebSocket, msg: ClientAction): void {
  switch (msg.action) {
    case "CREATE_TABLE": {
      const table = matchmaker.createTable(msg.maxPlayers, msg.turnTimerSec, msg.isPrivate);
      ws.send(JSON.stringify({ event: "TABLE_CREATED", tableId: table.state.tableId }));
      break;
    }

    case "JOIN_TABLE": {
      const table = msg.tableId
        ? matchmaker.getTable(msg.tableId)
        : matchmaker.findOpenTable();

      if (!table) {
        ws.send(JSON.stringify({ event: "ERROR", code: "TABLE_NOT_FOUND", message: "Table not found" }));
        return;
      }

      const player = table.addPlayer(msg.playerName, msg.avatarId);
      if (!player) {
        ws.send(JSON.stringify({ event: "ERROR", code: "TABLE_FULL", message: "Table is full" }));
        return;
      }

      connections.set(ws, { playerId: player.playerId, tableId: table.state.tableId });
      broadcastState(table);
      break;
    }

    case "START_GAME": {
      const info = connections.get(ws);
      if (!info) return;
      const table = matchmaker.getTable(info.tableId);
      if (!table) return;

      if (!table.startGame()) {
        ws.send(JSON.stringify({ event: "ERROR", code: "INVALID_ACTION", message: "Cannot start game" }));
        return;
      }

      broadcastState(table);
      break;
    }

    case "PICK_FROM_DECK": {
      const info = connections.get(ws);
      if (!info) return;
      const table = matchmaker.getTable(info.tableId);
      if (!table) return;

      const result = table.pickFromDeck(info.playerId);
      if ("error" in result) {
        ws.send(JSON.stringify({ event: "ERROR", code: result.code, message: result.error }));
        return;
      }

      broadcastState(table);
      break;
    }

    case "PICK_FROM_DISCARD": {
      const info = connections.get(ws);
      if (!info) return;
      const table = matchmaker.getTable(info.tableId);
      if (!table) return;

      const result = table.pickFromDiscard(info.playerId);
      if ("error" in result) {
        ws.send(JSON.stringify({ event: "ERROR", code: result.code, message: result.error }));
        return;
      }

      broadcastState(table);
      break;
    }

    case "DISCARD": {
      const info = connections.get(ws);
      if (!info) return;
      const table = matchmaker.getTable(info.tableId);
      if (!table) return;

      const result = table.discard(info.playerId, msg.cardId);
      if ("error" in result) {
        ws.send(JSON.stringify({ event: "ERROR", code: result.code, message: result.error }));
        return;
      }

      broadcastState(table);
      break;
    }

    case "DECLARE": {
      const info = connections.get(ws);
      if (!info) return;
      const table = matchmaker.getTable(info.tableId);
      if (!table) return;

      const result = table.declare(info.playerId, msg.discardCardId);
      if ("error" in result) {
        ws.send(JSON.stringify({ event: "ERROR", code: result.code, message: result.error }));
        return;
      }

      // Broadcast round end to all players
      broadcastToTable(table, {
        event: "ROUND_END",
        declarerId: info.playerId,
        isValidDeclare: result.isValid,
        playerResults: result.results,
      });
      break;
    }

    default:
      ws.send(JSON.stringify({ event: "ERROR", code: "INVALID_ACTION", message: "Unknown action" }));
  }
}

/**
 * Build a per-player state snapshot (hides other players' hands).
 */
function buildSnapshot(table: Table, forPlayerId: string): StateSnapshotEvent {
  const s = table.state;
  return {
    event: "STATE_SNAPSHOT",
    tableId: s.tableId,
    phase: s.phase,
    round: s.round,
    players: s.players.map((p) => ({
      playerId: p.playerId,
      playerName: p.playerName,
      avatarId: p.avatarId,
      cardCount: p.hand.length,
      hand: p.playerId === forPlayerId ? p.hand : undefined,
      score: p.score,
      isConnected: p.isConnected,
      isBot: p.isBot,
    })),
    currentTurnPlayerId: s.phase === "IN_PROGRESS" ? s.players[s.currentTurnIndex]?.playerId ?? null : null,
    turnPhase: s.turnPhase,
    turnTimerRemainingMs: s.turnTimerMs,
    discardPileTop: s.discardPile[s.discardPile.length - 1] ?? null,
    deckCardsRemaining: s.deck.length,
    wildJokerRank: s.wildJokerRank,
  };
}

function broadcastState(table: Table): void {
  for (const [ws, info] of connections) {
    if (info.tableId === table.state.tableId) {
      const snapshot = buildSnapshot(table, info.playerId);
      ws.send(JSON.stringify(snapshot));
    }
  }
}

function broadcastToTable(table: Table, event: object): void {
  for (const [ws, info] of connections) {
    if (info.tableId === table.state.tableId) {
      ws.send(JSON.stringify(event));
    }
  }
}

console.log(`✅ Cobra server ready on ws://${config.server.host}:${config.server.port}`);
