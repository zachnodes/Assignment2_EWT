// Setup script: creates the tables and seeds test staff accounts and equipment.
// No loan requests are seeded; those come from the request form.
//
//   npm run setup            create tables, seed if the database is empty
//   npm run setup -- --reset delete the database first, then start fresh
//
// Plain JavaScript so it runs with Node and nothing else.

import sqlite3 from "sqlite3";
import crypto from "crypto";
import fs from "fs";
import path from "path";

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

-- Logged in staff. The cookie holds a random token; only its SHA-256 hash is stored.
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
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
  created_at      TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  CHECK (needed_until >= needed_from)
);

CREATE INDEX IF NOT EXISTS idx_requests_equipment_dates
  ON loan_requests (equipment_id, needed_from, needed_until);
`;

// Test accounts. Same password format as lib/password.ts ("salt:hash", scrypt).
const STAFF = [
  { username: "denise", password: "coordinator123", fullName: "Denise", role: "coordinator" },
  { username: "depot1", password: "depot123", fullName: "Depot Staff One", role: "depot" },
  { username: "depot2", password: "depot123", fullName: "Depot Staff Two", role: "depot" },
];

// Items taken from the current loan tracker spreadsheet.
const EQUIPMENT = [
  { name: "HDMI Projector", category: "AV", description: "Portable projector with HDMI input" },
  { name: "Wireless Mic Set (2)", category: "Audio", description: "Two wireless handheld microphones" },
  { name: "Tripod + DSLR Camera", category: "Camera", description: "DSLR camera kit with tripod" },
  { name: "Laptop Cart (10 units)", category: "Computers", description: "Rolling cart with 10 laptops" },
  { name: "Portable PA Speaker", category: "Audio", description: "Battery powered PA speaker" },
  { name: "Zoom Conference Kit", category: "AV", description: "Webcam, speakerphone and mic for video calls" },
  { name: "Whiteboard on Wheels", category: "Furniture", description: "Mobile double sided whiteboard" },
  { name: "Extension Cords (set of 4)", category: "Power", description: "Four heavy duty extension cords" },
];

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function fail(message, err) {
  console.error(message, err ? err.message : "");
  process.exit(1);
}

// ---- Start ----

if (process.argv.includes("--reset") && fs.existsSync(DB_PATH)) {
  fs.unlinkSync(DB_PATH);
  console.log("Deleted existing database.");
}

fs.mkdirSync(DB_DIR, { recursive: true });

const db = new sqlite3.Database(DB_PATH, function (openErr) {
  if (openErr) fail("Could not open database:", openErr);
});

db.serialize(function () {
  db.exec(SCHEMA, function (err) {
    if (err) fail("Could not create tables:", err);
    console.log("Tables ready.");
  });

  db.get("SELECT COUNT(*) AS count FROM users", function (err, row) {
    if (err) fail("Could not read users:", err);

    if (row.count > 0) {
      console.log("Database already has data, skipping seed. Use --reset to start fresh.");
      db.close();
      return;
    }

    seed();
  });
});

function seed() {
  // Remember the first error so the transaction can be rolled back.
  let firstError = null;
  function check(err) {
    if (err && !firstError) firstError = err;
  }

  db.serialize(function () {
    db.run("BEGIN", check);

    for (const s of STAFF) {
      db.run(
        "INSERT INTO users (username, password_hash, full_name, role) VALUES (?, ?, ?, ?)",
        [s.username, hashPassword(s.password), s.fullName, s.role],
        check
      );
    }

    for (const e of EQUIPMENT) {
      db.run(
        "INSERT INTO equipment (name, category, description) VALUES (?, ?, ?)",
        [e.name, e.category, e.description],
        check
      );
    }

    // Runs after every insert above has finished.
    db.run("SELECT 1", function () {
      if (firstError) {
        const err = firstError;
        db.run("ROLLBACK", function () {
          fail("Seeding failed, nothing was saved:", err);
        });
        return;
      }

      db.run("COMMIT", function (err) {
        if (err) fail("Could not save seed data:", err);
        console.log(`Seeded ${STAFF.length} staff accounts and ${EQUIPMENT.length} equipment items.`);
        console.log("Test logins:");
        for (const s of STAFF) {
          console.log(`  ${s.role.padEnd(11)} ${s.username} / ${s.password}`);
        }
        db.close();
      });
    });
  });
}
