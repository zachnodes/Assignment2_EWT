"use server";

import { redirect } from "next/navigation";
import { getDb, get } from "@/lib/db";
import { createLoanRequest } from "@/lib/requests";
import { validateLoanRequest, hasErrors, todayString, type LoanRequestErrors } from "@/lib/validation";
import type { LoanRequestFields } from "@/lib/types";

export type SubmitRequestState = { errors: LoanRequestErrors; formError?: string } | undefined;

// Server action: submit a new loan request. No login needed.
export async function submitLoanRequest(
  prevState: SubmitRequestState,
  formData: FormData
): Promise<SubmitRequestState> {
  const fields: LoanRequestFields = {
    requesterName: String(formData.get("requesterName") ?? "").trim(),
    requesterEmail: String(formData.get("requesterEmail") ?? "").trim().toLowerCase(),
    department: String(formData.get("department") ?? ""),
    equipmentId: Number(formData.get("equipmentId")),
    purpose: String(formData.get("purpose") ?? "").trim(),
    neededFrom: String(formData.get("neededFrom") ?? ""),
    neededUntil: String(formData.get("neededUntil") ?? ""),
  };

  // Never trust the browser: run the same checks again on the server.
  const errors = validateLoanRequest(fields, todayString());
  if (hasErrors(errors)) {
    return { errors };
  }

  // Make sure the item exists and hasn't been set aside since the page loaded.
  const db = await getDb();
  const item = await get<{ id: number }>(
    db,
    "SELECT id FROM equipment WHERE id = ? AND in_service = 1",
    [fields.equipmentId]
  );
  if (!item) {
    return { errors: { equipmentId: "That item can't be requested right now. Choose another." } };
  }

  let code: string;
  try {
    code = await createLoanRequest(fields);
  } catch (err) {
    console.error("Failed to save loan request", err);
    return { errors: {}, formError: "Something went wrong saving your request. Please try again." };
  }

  redirect(`/request/submitted?code=${encodeURIComponent(code)}`);
}
