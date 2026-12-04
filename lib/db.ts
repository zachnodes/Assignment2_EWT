import sqlite3 from "sqlite3";
import fs from "fs";
import path from "path";
import { seedDatabase } from "./seed";

const DB_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DB_DIR, "equipment.db");

const SCHEMA = `
PRAGMA foreign_keys = ON;

-- Staff accounts. Requesters do not have accounts.
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  username      TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name     TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('coordinator', 'depot'))
);

-- Borrowable items. in_service = 0 means set aside (e.g. maintenance).
CREATE TABLE IF NOT EXISTS equipment (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  name         TEXT NOT NULL UNIQUE,
  category     TEXT NOT NULL,
  description  TEXT,
  in_service   INTEGER NOT NULL DEFAULT 1 CHECK (in_service IN (0, 1)),
  service_note TEXT
);

-- One row per request. Dates are stored as YYYY-MM-DD text.
-- Overdue is not stored: it is worked out from status = 'checked_out'
-- and needed_until being in the past.
CREATE TABLE IF NOT EXISTS loan_requests (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  reference_code  TEXT NOT NULL UNIQUE,
  requester_name  TEXT NOT NULL,
  requester_email TEXT NOT NULL,
  department      TEXT NOT NULL,
  equipment_id    INTEGER NOT NULL REFERENCES equipment(id),
  purpose         TEXT NOT NULL,
  needed_from     TEXT NOT NULL,
  needed_until    TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending', 'approved', 'denied', 'checked_out', 'returned')),
  decision_note   TEXT,
  decided_by      INTEGER REFERENCES users(id),
  decided_at      TEXT,
  checked_out_by  INTEGER REFERENCES users(id),
  checked_out_at  TEXT,
  returned_by     INTEGER REFERENCES users(id),
  returned_at     TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK (needed_until >= needed_from)
);

CREATE INDEX IF NOT EXISTS idx_requests_equipment_dates
  ON loan_requests (equipment_id, needed_from, needed_until);
`;

// Keep one connection across Next.js hot reloads in dev.
const globalForDb = globalThis as unknown as {
  dbReady?: Promise<sqlite3.Database>;
};

function openDatabase(): Promise<sqlite3.Database> {
  return new Promise(function (resolve, reject) {
    fs.mkdirSync(DB_DIR, { recursive: true });

    const db = new sqlite3.Database(DB_PATH, function (openErr) {
      if (openErr) return reject(openErr);

      // serialize() runs each queued statement one at a time, in order:
      // tables are created first, then the seed runs.
      db.serialize(function () {
        db.exec(SCHEMA, function (schemaErr) {
          if (schemaErr) return reject(schemaErr);

          seedDatabase(db, function (seedErr) {
            if (seedErr) return reject(seedErr);
            resolve(db);
          });
        });
      });
    });
  });
}

export function getDb(): Promise<sqlite3.Database> {
  if (!globalForDb.dbReady) {
    globalForDb.dbReady = openDatabase();
  }
  return globalForDb.dbReady;
}

// Small helpers around sqlite3's callback methods so pages can use await.

export function run(
  db: sqlite3.Database,
  sql: string,
  params: unknown[] = []
): Promise<{ lastID: number; changes: number }> {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

export function get<T>(
  db: sqlite3.Database,
  sql: string,
  params: unknown[] = []
): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) return reject(err);
      resolve(row as T | undefined);
    });
  });
}

export function all<T>(
  db: sqlite3.Database,
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows as T[]);
    });
  });
}
