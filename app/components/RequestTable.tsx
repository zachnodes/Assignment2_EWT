import type { LoanRequestWithItem } from "@/lib/types";
import { todayString } from "@/lib/validation";
import StatusBadge from "./StatusBadge";

interface RequestTableProps {
  requests: LoanRequestWithItem[];
  emptyMessage: string;
}

export default function RequestTable({ requests, emptyMessage }: RequestTableProps) {
  if (requests.length === 0) {
    return <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">{emptyMessage}</p>;
  }

  const today = todayString();

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-4 py-3">Code</th>
            <th className="px-4 py-3">Item</th>
            <th className="px-4 py-3">Requester</th>
            <th className="px-4 py-3">Dates</th>
            <th className="px-4 py-3">Purpose</th>
            <th className="px-4 py-3">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {requests.map(function (r) {
            const overdue = r.status === "checked_out" && r.neededUntil < today;
            return (
              <tr key={r.id} className="align-top">
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">{r.referenceCode}</td>
                <td className="px-4 py-3 font-medium">{r.equipmentName}</td>
                <td className="px-4 py-3">
                  {r.requesterName}
                  <div className="text-xs text-slate-500">{r.department}</div>
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  {r.neededFrom === r.neededUntil ? r.neededFrom : `${r.neededFrom} to ${r.neededUntil}`}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {r.purpose}
                  {r.decisionNote && (
                    <div className="mt-1 text-xs text-slate-500">Note: {r.decisionNote}</div>
                  )}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={r.status} overdue={overdue} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
