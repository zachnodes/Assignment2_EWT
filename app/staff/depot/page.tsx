import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { getRequestsByStatus } from "@/lib/requests";
import RequestTable from "@/app/components/RequestTable";

export const metadata: Metadata = {
  title: "Depot | Equipment Loans",
};

export default async function DepotPage() {
  await requireRole("depot");

  const readyForPickup = await getRequestsByStatus(["approved"]);
  const checkedOut = await getRequestsByStatus(["checked_out"]);

  return (
    <div className="mx-auto max-w-5xl space-y-10 px-6 py-10">
      <section>
        <h1 className="text-2xl font-bold">Ready for pickup</h1>
        <p className="mt-1 mb-4 text-sm text-slate-600">
          Approved by the Coordinator and waiting to be handed out.
        </p>
        <RequestTable requests={readyForPickup} emptyMessage="Nothing is waiting for pickup." />
      </section>

      <section>
        <h2 className="text-xl font-semibold">Currently checked out</h2>
        <p className="mt-1 mb-4 text-sm text-slate-600">
          Items that are out right now. Overdue items are marked in red.
        </p>
        <RequestTable requests={checkedOut} emptyMessage="Nothing is checked out." />
      </section>
    </div>
  );
}
