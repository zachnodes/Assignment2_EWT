"use server";

import { redirect } from "next/navigation";
import { getDb, get } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { createSession, destroySession, homeForRole } from "@/lib/auth";
import type { StaffRole } from "@/lib/types";

export type LoginState = { error: string; username: string } | undefined;

export async function login(prevState: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!username || !password) {
    return { error: "Enter your username and password.", username };
  }

  const db = await getDb();
  const user = await get<{ id: number; password_hash: string; role: StaffRole }>(
    db,
    "SELECT id, password_hash, role FROM users WHERE username = ?",
    [username]
  );

  // Same message either way, so the form doesn't reveal which usernames exist.
  if (!user || !verifyPassword(password, user.password_hash)) {
    return { error: "Incorrect username or password.", username };
  }

  await createSession(user.id);
  redirect(homeForRole(user.role));
}

export async function logout(): Promise<void> {
  await destroySession();
  redirect("/login");
}
