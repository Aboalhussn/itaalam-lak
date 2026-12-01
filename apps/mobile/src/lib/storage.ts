import * as SQLite from 'expo-sqlite';
import type { Storage } from '@itaalam/core';

/** expo-sqlite implementation of the shared Storage interface (one key-value table). */
export class SqliteStorage implements Storage {
  private db = SQLite.openDatabaseAsync('itaalam-lak.db').then(async (db) => {
    await db.execAsync('CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);');
    return db;
  });
  async get(key: string) {
    const row = await (await this.db).getFirstAsync<{ value: string }>('SELECT value FROM kv WHERE key = ?', key);
    return row?.value ?? null;
  }
  async set(key: string, value: string) {
    await (await this.db).runAsync('INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)', key, value);
  }
  async remove(key: string) {
    await (await this.db).runAsync('DELETE FROM kv WHERE key = ?', key);
  }
}
