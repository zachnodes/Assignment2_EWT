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
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <h1 className="text-3xl font-bold">Available Equipment</h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">
        Equipment that can be borrowed from the Equipment Depot. Submit a request and the
        Equipment Coordinator will review it.
      </p>

      {items.length === 0 ? (
        <p className="mt-8">No equipment is available right now.</p>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2">
          {items.map(function (item) {
            return <EquipmentCard key={item.id} item={item} />;
          })}
        </ul>
      )}

      <p className="mt-8 text-xs text-zinc-500">
        Last updated {generatedAt}. This list refreshes about every minute.
      </p>
    </main>
  );
}
