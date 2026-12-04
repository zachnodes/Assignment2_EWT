import type sqlite3 from "sqlite3";
import { hashPassword } from "./password";
import type { RequestStatus, StaffRole } from "./types";

// Demo staff accounts. Change these passwords before anything real.
const STAFF: { username: string; password: string; fullName: string; role: StaffRole }[] = [
  { username: "denise", password: "coordinator123", fullName: "Denise", role: "coordinator" },
  { username: "depot1", password: "depot123", fullName: "Depot Staff One", role: "depot" },
  { username: "depot2", password: "depot123", fullName: "Depot Staff Two", role: "depot" },
];

// Items taken from the current loan tracker spreadsheet.
const EQUIPMENT: { name: string; category: string; description: string }[] = [
  { name: "HDMI Projector", category: "AV", description: "Portable projector with HDMI input" },
  { name: "Wireless Mic Set (2)", category: "Audio", description: "Two wireless handheld microphones" },
  { name: "Tripod + DSLR Camera", category: "Camera", description: "DSLR camera kit with tripod" },
  { name: "Laptop Cart (10 units)", category: "Computers", description: "Rolling cart with 10 laptops" },
  { name: "Portable PA Speaker", category: "Audio", description: "Battery powered PA speaker" },
  { name: "Zoom Conference Kit", category: "AV", description: "Webcam, speakerphone and mic for video calls" },
  { name: "Whiteboard on Wheels", category: "Furniture", description: "Mobile double sided whiteboard" },
  { name: "Extension Cords (set of 4)", category: "Power", description: "Four heavy duty extension cords" },
];

type SeedRequest = {
  created: string;
  name: string;
  dept: string;
  item: string;
  purpose: string;
  from: string;
  until: string;
  status: RequestStatus;
  note?: string;
};

// Rows from the spreadsheet, cleaned up: dates normalized to YYYY-MM-DD and
// the free-text statuses mapped onto the app's statuses.
const REQUESTS: SeedRequest[] = [
  { created: "2026-01-12", name: "Tunde Okafor", dept: "Business", item: "HDMI Projector", purpose: "Guest lecture", from: "2026-01-14", until: "2026-01-14", status: "returned" },
  { created: "2026-01-13", name: "Sofia Lindqvist", dept: "Nursing", item: "Wireless Mic Set (2)", purpose: "Skills fair", from: "2026-01-20", until: "2026-01-21", status: "checked_out" },
  { created: "2026-01-15", name: "Marcus Chen", dept: "Media Studies", item: "Tripod + DSLR Camera", purpose: "Student film project", from: "2026-01-16", until: "2026-02-01", status: "returned" },
  { created: "2026-01-16", name: "Ravi Patel", dept: "Engineering Technology", item: "Laptop Cart (10 units)", purpose: "New hire onboarding week", from: "2026-01-19", until: "2026-01-23", status: "denied", note: "All carts already out that week" },
  { created: "2026-01-18", name: "Amara Beaulieu", dept: "Student Services", item: "Portable PA Speaker", purpose: "Club fair", from: "2026-01-22", until: "2026-01-22", status: "returned" },
  { created: "2026-01-20", name: "Tunde Okafor", dept: "Business", item: "HDMI Projector", purpose: "Second guest lecture", from: "2026-01-28", until: "2026-01-28", status: "pending" },
  { created: "2026-01-21", name: "Jordan Whitmore", dept: "Athletics", item: "Zoom Conference Kit", purpose: "Recruiting call with transfer student", from: "2026-01-22", until: "2026-01-24", status: "checked_out" },
  { created: "2026-01-22", name: "Sofia Lindqvist", dept: "Nursing", item: "Whiteboard on Wheels", purpose: "Skills fair overflow room", from: "2026-01-20", until: "2026-01-21", status: "denied", note: "Already booked" },
  { created: "2026-01-25", name: "Delphine Fontaine", dept: "Liberal Arts", item: "Extension Cords (set of 4)", purpose: "Poetry night", from: "2026-01-26", until: "2026-01-26", status: "returned" },
  { created: "2026-01-27", name: "Marcus Chen", dept: "Media Studies", item: "Tripod + DSLR Camera", purpose: "Follow up shoot", from: "2026-01-29", until: "2026-02-05", status: "approved" },
  { created: "2026-01-29", name: "Katarina Novak", dept: "Business", item: "Wireless Mic Set (2)", purpose: "Panel discussion", from: "2026-02-02", until: "2026-02-02", status: "pending" },
  { created: "2026-01-30", name: "Ravi Patel", dept: "Engineering Technology", item: "Laptop Cart (10 units)", purpose: "New hire onboarding week 2", from: "2026-02-02", until: "2026-02-06", status: "returned" },
  { created: "2026-02-02", name: "Amara Beaulieu", dept: "Student Services", item: "Portable PA Speaker", purpose: "Winter carnival", from: "2026-02-06", until: "2026-02-06", status: "checked_out" },
  { created: "2026-02-03", name: "Tunde Okafor", dept: "Business", item: "HDMI Projector", purpose: "Third guest lecture", from: "2026-02-11", until: "2026-02-11", status: "approved" },
  { created: "2026-02-04", name: "Jordan Whitmore", dept: "Athletics", item: "Extension Cords (set of 4)", purpose: "Outdoor scoreboard setup", from: "2026-02-05", until: "2026-02-07", status: "denied", note: "No stock, cords are out with Liberal Arts" },
  { created: "2026-02-06", name: "Delphine Fontaine", dept: "Liberal Arts", item: "Whiteboard on Wheels", purpose: "Workshop series pt 1", from: "2026-02-09", until: "2026-02-13", status: "returned" },
  { created: "2026-02-07", name: "Katarina Novak", dept: "Business", item: "Zoom Conference Kit", purpose: "Client call", from: "2026-02-08", until: "2026-02-08", status: "returned" },
  { created: "2026-02-09", name: "Sofia Lindqvist", dept: "Nursing", item: "Tripod + DSLR Camera", purpose: "Recording skills demo for accreditation", from: "2026-02-10", until: "2026-02-24", status: "pending" },
];

function emailFor(name: string): string {
  return name.toLowerCase().replace(/\s+/g, ".") + "@mohawkcollege.ca";
}

// Only seeds when the users table is empty, so it runs once on a new database.
export function seedDatabase(
  db: sqlite3.Database,
  done: (err: Error | null) => void
): void {
  db.get("SELECT COUNT(*) AS count FROM users", function (countErr, row: { count: number }) {
    if (countErr) return done(countErr);
    if (row.count > 0) return done(null);

    // Remember the first error so the transaction can be rolled back.
    let firstError: Error | null = null;
    function check(err: Error | null) {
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

      // Users and equipment are looked up by name with subqueries, because the
      // statements are queued before any of them has run.
      for (let i = 0; i < REQUESTS.length; i++) {
        const r = REQUESTS[i];
        const decided = r.status !== "pending";
        const checkedOut = r.status === "checked_out" || r.status === "returned";
        const returned = r.status === "returned";

        db.run(
          `INSERT INTO loan_requests (
             reference_code, requester_name, requester_email, department, equipment_id,
             purpose, needed_from, needed_until, status, decision_note,
             decided_by, decided_at, checked_out_by, checked_out_at,
             returned_by, returned_at, created_at
           ) VALUES (
             ?, ?, ?, ?, (SELECT id FROM equipment WHERE name = ?),
             ?, ?, ?, ?, ?,
             (SELECT id FROM users WHERE username = ?), ?,
             (SELECT id FROM users WHERE username = ?), ?,
             (SELECT id FROM users WHERE username = ?), ?, ?
           )`,
          [
            `EQ-${1001 + i}`,
            r.name,
            emailFor(r.name),
            r.dept,
            r.item,
            r.purpose,
            r.from,
            r.until,
            r.status,
            r.note ?? null,
            decided ? "denise" : null,
            decided ? `${r.created} 12:00:00` : null,
            checkedOut ? "depot1" : null,
            checkedOut ? `${r.from} 09:00:00` : null,
            returned ? "depot1" : null,
            returned ? `${r.until} 17:00:00` : null,
            `${r.created} 09:00:00`,
          ],
          check
        );
      }

      // Runs after every insert above has finished.
      db.run("SELECT 1", function () {
        if (firstError) {
          const err = firstError;
          db.run("ROLLBACK", function () {
            done(err);
          });
        } else {
          db.run("COMMIT", done);
        }
      });
    });
  });
}
