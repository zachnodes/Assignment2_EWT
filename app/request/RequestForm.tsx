"use client";

import { useActionState, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { submitLoanRequest, type SubmitRequestState } from "./actions";
import { validateLoanRequest, hasErrors, todayString, type LoanRequestErrors } from "@/lib/validation";
import type { LoanRequestFields } from "@/lib/types";

interface RequestFormProps {
  equipment: { id: number; name: string }[];
  departments: readonly string[];
  initialEquipmentId?: number;
}

// Every input value is a string in the browser; equipmentId becomes a number on submit.
type FormValues = Record<keyof LoanRequestFields, string>;

function toFields(values: FormValues): LoanRequestFields {
  return { ...values, equipmentId: Number(values.equipmentId) };
}

export default function RequestForm({ equipment, departments, initialEquipmentId }: RequestFormProps) {
  const [state, formAction, pending] = useActionState<SubmitRequestState, FormData>(
    submitLoanRequest,
    undefined
  );

  const [values, setValues] = useState<FormValues>({
    requesterName: "",
    requesterEmail: "",
    department: "",
    equipmentId: initialEquipmentId ? String(initialEquipmentId) : "",
    purpose: "",
    neededFrom: "",
    neededUntil: "",
  });
  const [clientErrors, setClientErrors] = useState<LoanRequestErrors>({});
  const [triedSubmit, setTriedSubmit] = useState(false);

  const today = todayString();

  function handleChange(e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    const next = { ...values, [e.target.name]: e.target.value };
    setValues(next);
    // After the first submit attempt, update the messages as the user types.
    if (triedSubmit) {
      setClientErrors(validateLoanRequest(toFields(next), today));
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    setTriedSubmit(true);
    const errors = validateLoanRequest(toFields(values), today);
    setClientErrors(errors);
    if (hasErrors(errors)) {
      e.preventDefault(); // stop here, nothing is sent to the server
    }
  }

  // Browser messages first; server messages show if something only the server could catch.
  function errorFor(field: keyof LoanRequestFields): string | undefined {
    return clientErrors[field] ?? state?.errors[field];
  }

  function fieldClass(field: keyof LoanRequestFields): string {
    return errorFor(field) ? "input input-error" : "input";
  }

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Full name" htmlFor="requesterName" error={errorFor("requesterName")}>
          <input
            id="requesterName"
            name="requesterName"
            autoComplete="name"
            value={values.requesterName}
            onChange={handleChange}
            className={fieldClass("requesterName")}
          />
        </Field>

        <Field label="Campus email" htmlFor="requesterEmail" error={errorFor("requesterEmail")}>
          <input
            id="requesterEmail"
            name="requesterEmail"
            type="email"
            autoComplete="email"
            placeholder="name@mohawkcollege.ca"
            value={values.requesterEmail}
            onChange={handleChange}
            className={fieldClass("requesterEmail")}
          />
        </Field>

        <Field label="Department" htmlFor="department" error={errorFor("department")}>
          <select
            id="department"
            name="department"
            value={values.department}
            onChange={handleChange}
            className={fieldClass("department")}
          >
            <option value="">Choose a department</option>
            {departments.map(function (d) {
              return (
                <option key={d} value={d}>
                  {d}
                </option>
              );
            })}
          </select>
        </Field>

        <Field label="Equipment" htmlFor="equipmentId" error={errorFor("equipmentId")}>
          <select
            id="equipmentId"
            name="equipmentId"
            value={values.equipmentId}
            onChange={handleChange}
            className={fieldClass("equipmentId")}
          >
            <option value="">Choose an item</option>
            {equipment.map(function (item) {
              return (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              );
            })}
          </select>
        </Field>

        <Field label="Needed from" htmlFor="neededFrom" error={errorFor("neededFrom")}>
          <input
            id="neededFrom"
            name="neededFrom"
            type="date"
            min={today}
            value={values.neededFrom}
            onChange={handleChange}
            className={fieldClass("neededFrom")}
          />
        </Field>

        <Field label="Needed until" htmlFor="neededUntil" error={errorFor("neededUntil")}>
          <input
            id="neededUntil"
            name="neededUntil"
            type="date"
            min={values.neededFrom || today}
            value={values.neededUntil}
            onChange={handleChange}
            className={fieldClass("neededUntil")}
          />
        </Field>
      </div>

      <Field label="What is it for?" htmlFor="purpose" error={errorFor("purpose")}>
        <textarea
          id="purpose"
          name="purpose"
          rows={3}
          placeholder="e.g. Guest lecture in room G102"
          value={values.purpose}
          onChange={handleChange}
          className={fieldClass("purpose")}
        />
        <p className="mt-1 text-right text-xs text-slate-500">{values.purpose.trim().length}/500</p>
      </Field>

      {state?.formError && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.formError}
        </p>
      )}

      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? "Submitting..." : "Submit request"}
      </button>
    </form>
  );
}

interface FieldProps {
  label: string;
  htmlFor: string;
  error?: string;
  children: ReactNode;
}

function Field({ label, htmlFor, error, children }: FieldProps) {
  return (
    <div>
      <label htmlFor={htmlFor} className="label">
        {label}
      </label>
      {children}
      {error && (
        <p className="mt-1 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
