import crypto from "crypto";
import { getDb, all, get, run } from "./db";
import { todayString } from "./validation";
import type {
  LoanRequestFields,
  LoanRequestWithItem,
  OverlappingRequest,
  RequestStatus,
  ReviewItem,
  StaffUser,
} from "./types";

// Columns renamed to match the LoanRequest type.
const SELECT_REQUESTS = `
  SELECT lr.id,
         lr.reference_code  AS referenceCode,
         lr.requester_name  AS requesterName,
         lr.requester_email AS requesterEmail,
         lr.department,
         lr.equipment_id    AS equipmentId,
         lr.purpose,
         lr.needed_from     AS neededFrom,
         lr.needed_until    AS neededUntil,
         lr.status,
         lr.decision_note   AS decisionNote,
         lr.decided_by      AS decidedBy,
         lr.decided_at      AS decidedAt,
         lr.checked_out_by  AS checkedOutBy,
         lr.checked_out_at  AS checkedOutAt,
         lr.returned_by     AS returnedBy,
         lr.returned_at     AS returnedAt,
         lr.created_at      AS createdAt,
         e.name             AS equipmentName
    FROM loan_requests lr
    JOIN equipment e ON e.id = lr.equipment_id`;

export async function getRequestsByStatus(
  statuses: RequestStatus[]
): Promise<LoanRequestWithItem[]> {
  const db = await getDb();
  const placeholders = new Array(statuses.length).fill("?").join(", "); // "?, ?"

  return all<LoanRequestWithItem>(
    db,
    `${SELECT_REQUESTS} WHERE lr.status IN (${placeholders}) ORDER BY lr.needed_from, lr.id`,
    statuses
  );
}

// Random code like EQ-4F2A9C. Random rather than counting up, so nobody can
// guess someone else's code and look up their request.
function newReferenceCode(): string {
  return "EQ-" + crypto.randomBytes(3).toString("hex").toUpperCase();
}

// Saves a new pending request and returns its tracking code.
// The fields must already be validated.
export async function createLoanRequest(fields: LoanRequestFields): Promise<string> {
  const db = await getDb();

  // Try again in the rare case the random code is already taken.
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = newReferenceCode();
    try {
      await run(
        db,
        `INSERT INTO loan_requests (
           reference_code, requester_name, requester_email, department,
           equipment_id, purpose, needed_from, needed_until
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          code,
          fields.requesterName,
          fields.requesterEmail,
          fields.department,
          fields.equipmentId,
          fields.purpose,
          fields.neededFrom,
          fields.neededUntil,
        ]
      );
      return code;
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      if (!message.includes("loan_requests.reference_code")) throw err;
    }
  }
  throw new Error("Could not create a unique tracking code.");
}

const SELECT_OVERLAPPING = `
  SELECT reference_code AS referenceCode,
         status,
         requester_name AS requesterName,
         needed_from    AS neededFrom,
         needed_until   AS neededUntil
    FROM loan_requests`;

// Pending requests plus the warnings the Coordinator sees next to each one.
export async function getPendingForReview(): Promise<ReviewItem[]> {
  const db = await getDb();
  const today = todayString();
  const pending = await getRequestsByStatus(["pending"]);
  const results: ReviewItem[] = [];

  for (const r of pending) {
    // Two date ranges overlap when each one starts before the other ends.
    const conflicts = await all<OverlappingRequest>(
      db,
      `${SELECT_OVERLAPPING}
        WHERE equipment_id = ? AND id <> ?
          AND status IN ('approved', 'checked_out')
          AND needed_from <= ? AND needed_until >= ?
        ORDER BY needed_from`,
      [r.equipmentId, r.id, r.neededUntil, r.neededFrom]
    );

    const otherPending = await all<OverlappingRequest>(
      db,
      `${SELECT_OVERLAPPING}
        WHERE equipment_id = ? AND id <> ?
          AND status = 'pending'
          AND needed_from <= ? AND needed_until >= ?
        ORDER BY needed_from`,
      [r.equipmentId, r.id, r.neededUntil, r.neededFrom]
    );

    const item = await get<{ inService: number; serviceNote: string | null }>(
      db,
      "SELECT in_service AS inService, service_note AS serviceNote FROM equipment WHERE id = ?",
      [r.equipmentId]
    );

    // Checked out and past its due date, even if the dates don't overlap.
    const overdue = await get<OverlappingRequest>(
      db,
      `${SELECT_OVERLAPPING}
        WHERE equipment_id = ? AND status = 'checked_out' AND needed_until < ?
        ORDER BY needed_until LIMIT 1`,
      [r.equipmentId, today]
    );
    const alreadyListed = overdue
      ? conflicts.some(function (c) {
          return c.referenceCode === overdue.referenceCode;
        })
      : false;

    const department = await get<{ count: number }>(
      db,
      `SELECT COUNT(*) AS count FROM loan_requests
        WHERE department = ? AND id <> ? AND status IN ('approved', 'checked_out')`,
      [r.department, r.id]
    );

    results.push({
      ...r,
      warnings: {
        conflicts,
        otherPending,
        setAside: item && item.inService === 0 ? { note: item.serviceNote } : null,
        stillOut: overdue && !alreadyListed ? overdue : null,
        departmentActiveLoans: department?.count ?? 0,
        startDatePassed: r.neededFrom < today,
      },
    });
  }

  return results;
}

// Records the Coordinator's decision. Only changes a request that is still
// pending, so a double click or a second tab can't decide it twice.
// Returns false if the request was not pending.
export async function recordDecision(
  requestId: number,
  decision: "approved" | "denied",
  note: string | null,
  coordinator: StaffUser
): Promise<boolean> {
  const db = await getDb();
  const result = await run(
    db,
    `UPDATE loan_requests
        SET status = ?, decision_note = ?, decided_by = ?, decided_at = datetime('now', 'localtime')
      WHERE id = ? AND status = 'pending'`,
    [decision, note, coordinator.id, requestId]
  );
  return result.changes === 1;
}
