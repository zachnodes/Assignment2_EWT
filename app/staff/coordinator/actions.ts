"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { recordDecision } from "@/lib/requests";

export type DecisionState = { error: string } | undefined;

const MAX_NOTE_LENGTH = 500;

function readForm(formData: FormData): { requestId: number; note: string } {
  return {
    requestId: Number(formData.get("requestId")),
    note: String(formData.get("note") ?? "").trim(),
  };
}

// Pages that list requests, refreshed on demand after a decision.
function refreshPages(): void {
  revalidatePath("/staff/coordinator");
  revalidatePath("/staff/depot");
}

// Server action: the Coordinator approves a request. The note is optional.
export async function approveRequest(
  prevState: DecisionState,
  formData: FormData
): Promise<DecisionState> {
  const coordinator = await requireRole("coordinator");
  const { requestId, note } = readForm(formData);

  if (!Number.isInteger(requestId) || requestId <= 0) {
    return { error: "That request couldn't be found." };
  }
  if (note.length > MAX_NOTE_LENGTH) {
    return { error: `Keep the note under ${MAX_NOTE_LENGTH} characters.` };
  }

  const saved = await recordDecision(requestId, "approved", note || null, coordinator);
  if (!saved) {
    return { error: "This request has already been decided. Refresh the page." };
  }

  refreshPages();
  return undefined;
}

// Server action: the Coordinator denies a request. A reason is required.
export async function denyRequest(
  prevState: DecisionState,
  formData: FormData
): Promise<DecisionState> {
  const coordinator = await requireRole("coordinator");
  const { requestId, note } = readForm(formData);

  if (!Number.isInteger(requestId) || requestId <= 0) {
    return { error: "That request couldn't be found." };
  }
  if (note.length < 3) {
    return { error: "Add a reason before denying the request." };
  }
  if (note.length > MAX_NOTE_LENGTH) {
    return { error: `Keep the reason under ${MAX_NOTE_LENGTH} characters.` };
  }

  const saved = await recordDecision(requestId, "denied", note, coordinator);
  if (!saved) {
    return { error: "This request has already been decided. Refresh the page." };
  }

  refreshPages();
  return undefined;
}
