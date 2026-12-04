import sqlite3 from "sqlite3";
import fs from "fs";
import path from "path";

// Tables and test data are created by the setup script: npm run setup
const DB_PATH = path.join(process.cwd(), "data", "equipment.db");

// Keep one connection across Next.js hot reloads in dev.
const globalForDb = globalThis as unknown as {
  dbReady?: Promise<sqlite3.Database>;
};

function openDatabase(): Promise<sqlite3.Database> {
  return new Promise(function (resolve, reject) {
    if (!fs.existsSync(DB_PATH)) {
      return reject(new Error("Database not found. Run `npm run setup` first."));
    }

    const db = new sqlite3.Database(DB_PATH, function (openErr) {
      if (openErr) return reject(openErr);

      db.serialize(function () {
        // Foreign keys are off by default in SQLite and must be turned on per connection.
        db.run("PRAGMA foreign_keys = ON");

        db.get(
          "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'users'",
          function (err, row) {
            if (err) return reject(err);
            if (!row) {
              return reject(new Error("Database tables are missing. Run `npm run setup` first."));
            }
            resolve(db);
          }
        );
      });
    });
  });
}

export function getDb(): Promise<sqlite3.Database> {
  if (!globalForDb.dbReady) {
    globalForDb.dbReady = openDatabase();
    // If opening fails, try again on the next call instead of caching the error.
    globalForDb.dbReady.catch(function () {
      globalForDb.dbReady = undefined;
    });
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
