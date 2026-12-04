"use client";

import { useActionState, useState, type MouseEvent } from "react";
import { approveRequest, denyRequest, type DecisionState } from "./actions";

interface ReviewActionsProps {
  requestId: number;
  hasWarnings: boolean;
}

export default function ReviewActions({ requestId, hasWarnings }: ReviewActionsProps) {
  const [approveState, approveAction, approving] = useActionState<DecisionState, FormData>(
    approveRequest,
    undefined
  );
  const [denyState, denyAction, denying] = useActionState<DecisionState, FormData>(
    denyRequest,
    undefined
  );
  const [note, setNote] = useState("");
  const [clientError, setClientError] = useState<string | null>(null);

  const busy = approving || denying;
  const error = clientError ?? denyState?.error ?? approveState?.error;

  function handleDenyClick(e: MouseEvent<HTMLButtonElement>) {
    if (note.trim().length < 3) {
      e.preventDefault(); // nothing is sent until there's a reason
      setClientError("Add a reason before denying the request.");
    }
  }

  return (
    <form className="mt-4 border-t border-slate-100 pt-4">
      <input type="hidden" name="requestId" value={requestId} />

      <label htmlFor={`note-${requestId}`} className="label">
        Note to requester <span className="font-normal text-slate-500">(required to deny)</span>
      </label>
      <textarea
        id={`note-${requestId}`}
        name="note"
        rows={2}
        maxLength={500}
        value={note}
        onChange={function (e) {
          setNote(e.target.value);
          setClientError(null);
        }}
        placeholder="e.g. Already booked that week, or pick up from Room B120"
        className="input"
      />

      {error && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <button type="submit" formAction={approveAction} disabled={busy} className="btn-primary">
          {approving ? "Approving..." : hasWarnings ? "Approve anyway" : "Approve"}
        </button>
        <button
          type="submit"
          formAction={denyAction}
          onClick={handleDenyClick}
          disabled={busy}
          className="inline-flex items-center justify-center rounded-md border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
        >
          {denying ? "Denying..." : "Deny"}
        </button>
      </div>
    </form>
  );
}
