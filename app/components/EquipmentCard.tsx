import type { EquipmentListing } from "@/lib/types";

interface EquipmentCardProps {
  item: EquipmentListing;
}

export default function EquipmentCard({ item }: EquipmentCardProps) {
  const isOut = item.checkedOutUntil !== null;

  return (
    <li className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wide text-zinc-500">{item.category}</p>
          <h2 className="text-lg font-semibold">{item.name}</h2>
        </div>
        <span
          className={
            isOut
              ? "rounded-full bg-amber-100 px-2 py-1 text-xs font-medium text-amber-800"
              : "rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-800"
          }
        >
          {isOut ? "Checked out" : "In stock"}
        </span>
      </div>

      {item.description && (
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{item.description}</p>
      )}

      {isOut && (
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Due back {item.checkedOutUntil}
        </p>
      )}
    </li>
  );
}
