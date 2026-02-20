import { Table } from "../game/Table.js";

/**
 * Simple matchmaker: maintains a map of tables and a queue for auto-matching.
 */
export class Matchmaker {
  private tables: Map<string, Table> = new Map();
  private waitingQueue: string[] = []; // playerIds waiting for a match

  createTable(maxPlayers?: number, turnTimerSec?: number, isPrivate?: boolean): Table {
    const table = new Table({ maxPlayers, turnTimerSec, isPrivate });
    this.tables.set(table.state.tableId, table);
    return table;
  }

  getTable(tableId: string): Table | undefined {
    return this.tables.get(tableId);
  }

  removeTable(tableId: string): void {
    this.tables.delete(tableId);
  }

  /**
   * Find an open public table or create a new one.
   */
  findOpenTable(): Table {
    for (const table of this.tables.values()) {
      if (
        !table.state.config.isPrivate &&
        table.state.phase === "WAITING" &&
        table.state.players.length < table.state.config.maxPlayers
      ) {
        return table;
      }
    }
    return this.createTable();
  }

  listTables(): Table[] {
    return Array.from(this.tables.values());
  }
}
