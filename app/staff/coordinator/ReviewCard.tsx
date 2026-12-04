import type { OverlappingRequest, ReviewItem } from "@/lib/types";
import ReviewActions from "./ReviewActions";

interface ReviewCardProps {
  request: ReviewItem;
}

function dateRange(from: string, until: string): string {
  return from === until ? from : `${from} to ${until}`;
}

function describe(r: OverlappingRequest): string {
  const label = r.status === "checked_out" ? "checked out" : r.status;
  return `${r.referenceCode} (${label}, ${r.requesterName}, ${dateRange(r.neededFrom, r.neededUntil)})`;
}

export default function ReviewCard({ request: r }: ReviewCardProps) {
  const w = r.warnings;

  // Things that could be a reason to deny. Shown in amber.
  const warnings: string[] = [];
  if (w.setAside) {
    warnings.push(`This item is set aside${w.setAside.note ? `: ${w.setAside.note}` : "."}`);
  }
  for (const c of w.conflicts) {
    warnings.push(`Scheduling conflict with ${describe(c)}.`);
  }
  if (w.stillOut) {
    warnings.push(`Item hasn't come back yet: ${describe(w.stillOut)} is overdue.`);
  }
  if (w.startDatePassed) {
    warnings.push("The requested start date has already passed.");
  }

  // Useful context that isn't a problem on its own. Shown in grey.
  const notes: string[] = [];
  for (const p of w.otherPending) {
    notes.push(`Also requested by ${describe(p)}.`);
  }
  notes.push(
    w.departmentActiveLoans === 0
      ? `${r.department} has no other active loans.`
      : `${r.department} has ${w.departmentActiveLoans} other active loan${w.departmentActiveLoans === 1 ? "" : "s"}.`
  );

  return (
    <li className="card">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold">{r.equipmentName}</h3>
          <p className="text-sm text-slate-600">{dateRange(r.neededFrom, r.neededUntil)}</p>
        </div>
        <span className="font-mono text-xs text-slate-500">{r.referenceCode}</span>
      </div>

      <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-slate-500">Requester</dt>
          <dd>
            {r.requesterName} <span className="text-slate-500">({r.department})</span>
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Email</dt>
          <dd>{r.requesterEmail}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-slate-500">Purpose</dt>
          <dd>{r.purpose}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Submitted</dt>
          <dd>{r.createdAt}</dd>
        </div>
      </dl>

      {warnings.length > 0 && (
        <ul className="mt-4 space-y-1 rounded-md bg-amber-50 p-3 text-sm text-amber-900">
          {warnings.map(function (text) {
            return <li key={text}>⚠ {text}</li>;
          })}
        </ul>
      )}

      <ul className="mt-3 space-y-1 text-sm text-slate-500">
        {notes.map(function (text) {
          return <li key={text}>{text}</li>;
        })}
      </ul>

      <ReviewActions requestId={r.id} hasWarnings={warnings.length > 0} />
    </li>
  );
}
