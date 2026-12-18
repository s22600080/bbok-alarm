import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const DAY = 24 * 60 * 60 * 1000;

export class Store {
  private db: DatabaseSync;

  constructor(path: string) {
    if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;
      CREATE TABLE IF NOT EXISTS devices (
        id TEXT PRIMARY KEY,
        token_hash TEXT NOT NULL UNIQUE,
        created_at INTEGER NOT NULL,
        last_seen INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS generations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        device_id TEXT NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_generations_device ON generations(device_id, created_at);
      DROP TABLE IF EXISTS characters;
    `);
  }

  createDevice(id: string, tokenHash: string, now: number): void {
    this.db.prepare('INSERT INTO devices (id, token_hash, created_at, last_seen) VALUES (?, ?, ?, ?)').run(id, tokenHash, now, now);
  }

  deviceIdByTokenHash(tokenHash: string): string | null {
    const row = this.db.prepare('SELECT id FROM devices WHERE token_hash = ?').get(tokenHash) as { id: string } | undefined;
    return row ? row.id : null;
  }

  touch(id: string, now: number): void {
    // 매 요청마다 쓰지 않도록 1시간에 한 번만 갱신한다.
    this.db.prepare('UPDATE devices SET last_seen = ? WHERE id = ? AND last_seen < ?').run(now, id, now - 60 * 60 * 1000);
  }

  /** 기기 등록과 그 기기의 사용 기록을 모두 지운다. 지울 게 있었으면 true. */
  deleteDevice(id: string): boolean {
    const r = this.db.prepare('DELETE FROM devices WHERE id = ?').run(id);
    return Number(r.changes) > 0;
  }

  purgeInactive(olderThan: number): number {
    return Number(this.db.prepare('DELETE FROM devices WHERE last_seen < ?').run(olderThan).changes);
  }

  /** 최근 24시간 안에 새로 만든 횟수와, 가장 오래된 기록의 시각. */
  recentGenerations(id: string, now: number): { count: number; oldest: number | null } {
    const row = this.db
      .prepare('SELECT COUNT(*) AS c, MIN(created_at) AS o FROM generations WHERE device_id = ? AND created_at > ?')
      .get(id, now - DAY) as { c: number; o: number | null };
    return { count: Number(row.c), oldest: row.o === null ? null : Number(row.o) };
  }

  /** 모든 기기를 합쳐 최근 24시간 동안 만든 그림 수. 이미지 서비스 비용의 하루 상한을 지키는 데 쓴다. */
  totalGenerations(now: number): number {
    const row = this.db.prepare('SELECT COUNT(*) AS c FROM generations WHERE created_at > ?').get(now - DAY) as { c: number };
    return Number(row.c);
  }

  addGeneration(id: string, now: number): void {
    this.db.prepare('INSERT INTO generations (device_id, created_at) VALUES (?, ?)').run(id, now);
    this.db.prepare('DELETE FROM generations WHERE created_at < ?').run(now - 2 * DAY);
  }

  close(): void {
    this.db.close();
  }
}
