import type { LoanRequestFields } from "./types";

// Used by both the request form (in the browser) and the submit server action,
// so the same rules run in both places.

export const DEPARTMENTS = [
  "Athletics",
  "Business",
  "Engineering Technology",
  "Liberal Arts",
  "Media Studies",
  "Nursing",
  "Student Services",
  "Other",
] as const;

export const CAMPUS_EMAIL_DOMAIN = "@mohawkcollege.ca";

export type LoanRequestErrors = Partial<Record<keyof LoanRequestFields, string>>;

// Today's date as YYYY-MM-DD in local time.
export function todayString(): string {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  // Catches dates like 2026-02-31, which JavaScript rolls into March.
  return !isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function validateLoanRequest(fields: LoanRequestFields, today: string): LoanRequestErrors {
  const errors: LoanRequestErrors = {};

  // 1. Name: required, 2 to 100 characters
  const name = fields.requesterName.trim();
  if (name.length === 0) {
    errors.requesterName = "Enter your full name.";
  } else if (name.length < 2 || name.length > 100) {
    errors.requesterName = "Name must be between 2 and 100 characters.";
  }

  // 2. Email: must look like an email address
  // 3. Email: must be a campus address (requesters are staff and faculty)
  const email = fields.requesterEmail.trim().toLowerCase();
  if (email.length === 0) {
    errors.requesterEmail = "Enter your email address.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.requesterEmail = "Enter a valid email address.";
  } else if (!email.endsWith(CAMPUS_EMAIL_DOMAIN)) {
    errors.requesterEmail = `Use your campus email (ending in ${CAMPUS_EMAIL_DOMAIN}).`;
  }

  // 4. Department: must be one from the list
  if (!(DEPARTMENTS as readonly string[]).includes(fields.department)) {
    errors.department = "Choose your department.";
  }

  // 5. Equipment: an item must be chosen
  if (!Number.isInteger(fields.equipmentId) || fields.equipmentId <= 0) {
    errors.equipmentId = "Choose the equipment you need.";
  }

  // 6. Purpose: 10 to 500 characters
  const purpose = fields.purpose.trim();
  if (purpose.length < 10) {
    errors.purpose = "Describe what it's for (at least 10 characters).";
  } else if (purpose.length > 500) {
    errors.purpose = "Keep the purpose under 500 characters.";
  }

  // 7. Start date: a real date, not in the past
  if (!isValidDate(fields.neededFrom)) {
    errors.neededFrom = "Choose a start date.";
  } else if (fields.neededFrom < today) {
    errors.neededFrom = "The start date can't be in the past.";
  }

  // 8. End date: a real date, on or after the start date
  if (!isValidDate(fields.neededUntil)) {
    errors.neededUntil = "Choose an end date.";
  } else if (isValidDate(fields.neededFrom) && fields.neededUntil < fields.neededFrom) {
    errors.neededUntil = "The end date must be on or after the start date.";
  }

  return errors;
}

export function hasErrors(errors: LoanRequestErrors): boolean {
  return Object.keys(errors).length > 0;
}
