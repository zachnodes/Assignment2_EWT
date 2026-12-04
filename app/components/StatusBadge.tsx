import type { RequestStatus } from "@/lib/types";

interface StatusBadgeProps {
  status: RequestStatus;
  overdue?: boolean;
}

const LABELS: Record<RequestStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  denied: "Denied",
  checked_out: "Checked out",
  returned: "Returned",
};

const COLOURS: Record<RequestStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  approved: "bg-sky-100 text-sky-800",
  denied: "bg-red-100 text-red-800",
  checked_out: "bg-violet-100 text-violet-800",
  returned: "bg-slate-200 text-slate-700",
};

export default function StatusBadge({ status, overdue = false }: StatusBadgeProps) {
  if (overdue) {
    return <span className="badge bg-red-600 text-white">Overdue</span>;
  }
  return <span className={`badge ${COLOURS[status]}`}>{LABELS[status]}</span>;
}
