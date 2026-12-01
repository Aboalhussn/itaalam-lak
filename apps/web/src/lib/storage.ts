import Dexie, { type Table } from 'dexie';
import type { Storage } from '@itaalam/core';

interface Row {
  key: string;
  value: string;
}

class ItaalamDB extends Dexie {
  kv!: Table<Row, string>;
  constructor() {
    super('itaalam-lak');
    this.version(1).stores({ kv: 'key' });
  }
}

/** IndexedDB (Dexie) implementation of the shared Storage interface. */
export class DexieStorage implements Storage {
  private db = new ItaalamDB();
  async get(key: string) {
    return (await this.db.kv.get(key))?.value ?? null;
  }
  async set(key: string, value: string) {
    await this.db.kv.put({ key, value });
  }
  async remove(key: string) {
    await this.db.kv.delete(key);
  }
}
