import crypto from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb, get, run } from "./db";
import type { StaffRole, StaffUser } from "./types";

const COOKIE_NAME = "session";
const SESSION_HOURS = 8;

// The cookie holds a random token. Only its hash is saved in the database,
// so a copy of the database can't be used to log in as someone.
function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: number): Promise<void> {
  const token = crypto.randomBytes(32).toString("hex");
  const db = await getDb();

  // Clear out old sessions while we're here.
  await run(db, "DELETE FROM sessions WHERE expires_at <= datetime('now')");
  await run(
    db,
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', ?))",
    [hashToken(token), userId, `+${SESSION_HOURS} hours`]
  );

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true, // page scripts can't read it
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_HOURS * 60 * 60,
  });
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (token) {
    const db = await getDb();
    await run(db, "DELETE FROM sessions WHERE token_hash = ?", [hashToken(token)]);
  }
  cookieStore.delete(COOKIE_NAME);
}

// Returns the logged in staff member, or null if nobody is logged in.
export async function getCurrentUser(): Promise<StaffUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const db = await getDb();
  const user = await get<StaffUser>(
    db,
    `SELECT u.id, u.username, u.full_name AS fullName, u.role
       FROM sessions s
       JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ?
        AND s.expires_at > datetime('now')`,
    [hashToken(token)]
  );
  return user ?? null;
}

export function homeForRole(role: StaffRole): string {
  return role === "coordinator" ? "/staff/coordinator" : "/staff/depot";
}

// Use at the top of any staff page or server action.
// Not logged in -> login page. Logged in with the wrong role -> their own page.
export async function requireRole(role?: StaffRole): Promise<StaffUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (role && user.role !== role) redirect(homeForRole(user.role));
  return user;
}
