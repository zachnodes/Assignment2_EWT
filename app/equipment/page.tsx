import type { Metadata } from "next";
import EquipmentCard from "@/app/components/EquipmentCard";
import { getPublicEquipment } from "@/lib/equipment";

export const metadata: Metadata = {
  title: "Available Equipment | Mohawk College Equipment Loans",
};

// Static generation with time based revalidation.
// Next.js builds this page ahead of time. After 60 seconds, the next visit
// still gets the cached page right away while Next.js rebuilds it in the
// background with fresh data from the database.
export const revalidate = 60;

export default async function EquipmentPage() {
  const { items, generatedAt } = await getPublicEquipment();

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-12">
      <h1 className="text-3xl font-bold">Available Equipment</h1>
      <p className="mt-2 text-slate-600">
        Equipment you can borrow from the Equipment Depot. Items that are checked out can still
        be requested for later dates.
      </p>

      {items.length === 0 ? (
        <p className="mt-8">No equipment is available right now.</p>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(function (item) {
            return <EquipmentCard key={item.id} item={item} />;
          })}
        </ul>
      )}

      <p className="mt-8 text-xs text-slate-500">
        Last updated {generatedAt}. This list refreshes about every minute.
      </p>
    </div>
  );
}
