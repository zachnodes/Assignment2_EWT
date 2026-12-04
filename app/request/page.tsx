import type { Metadata } from "next";
import { getRequestableEquipment } from "@/lib/equipment";
import { DEPARTMENTS } from "@/lib/validation";
import RequestForm from "./RequestForm";

export const metadata: Metadata = {
  title: "Request equipment | Equipment Loans",
};

// ?item=3 pre-selects an item (used by the "Request" links on the equipment page).
export default async function RequestPage({ searchParams }: PageProps<"/request">) {
  const { item } = await searchParams;
  const equipment = await getRequestableEquipment();

  const itemId = Number(item);
  const initialEquipmentId = equipment.some(function (e) {
    return e.id === itemId;
  })
    ? itemId
    : undefined;

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-12">
      <h1 className="text-3xl font-bold">Request equipment</h1>
      <p className="mt-2 mb-8 text-slate-600">
        No account needed. The Equipment Coordinator reviews every request, and you&apos;ll get a
        tracking code once it&apos;s submitted.
      </p>
      <div className="card">
        <RequestForm
          equipment={equipment}
          departments={DEPARTMENTS}
          initialEquipmentId={initialEquipmentId}
        />
      </div>
    </div>
  );
}
