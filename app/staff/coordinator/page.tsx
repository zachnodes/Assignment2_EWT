import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { getPendingForReview, getRequestsByStatus } from "@/lib/requests";
import RequestTable from "@/app/components/RequestTable";
import ReviewCard from "./ReviewCard";

export const metadata: Metadata = {
  title: "Coordinator | Equipment Loans",
};

export default async function CoordinatorPage() {
  await requireRole("coordinator");

  const pending = await getPendingForReview();
  const decided = await getRequestsByStatus(["approved", "checked_out", "denied"]);

  return (
    <div className="mx-auto max-w-5xl space-y-10 px-6 py-10">
      <section>
        <h1 className="text-2xl font-bold">Requests to review</h1>
        <p className="mt-1 mb-4 text-sm text-slate-600">
          Warnings are there to help you decide. The decision is always yours.
        </p>
        {pending.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            No requests are waiting for review.
          </p>
        ) : (
          <ul className="space-y-4">
            {pending.map(function (r) {
              return <ReviewCard key={r.id} request={r} />;
            })}
          </ul>
        )}
      </section>

      <section>
        <h2 className="text-xl font-semibold">Decided</h2>
        <p className="mt-1 mb-4 text-sm text-slate-600">
          Approved, denied and checked out requests.
        </p>
        <RequestTable requests={decided} emptyMessage="No requests have been decided yet." />
      </section>
    </div>
  );
}
