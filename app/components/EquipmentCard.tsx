import Link from "next/link";
import type { EquipmentListing } from "@/lib/types";

interface EquipmentCardProps {
  item: EquipmentListing;
}

export default function EquipmentCard({ item }: EquipmentCardProps) {
  const isOut = item.checkedOutUntil !== null;

  return (
    <li className="card flex flex-col">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-wide text-teal-700 uppercase">{item.category}</p>
          <h2 className="mt-1 text-lg font-semibold">{item.name}</h2>
        </div>
        <span className={isOut ? "badge bg-amber-100 text-amber-800" : "badge bg-green-100 text-green-800"}>
          {isOut ? "Checked out" : "In stock"}
        </span>
      </div>

      {item.description && <p className="mt-2 text-sm text-slate-600">{item.description}</p>}

      {isOut && <p className="mt-2 text-sm text-slate-600">Due back {item.checkedOutUntil}</p>}

      <div className="mt-auto pt-4">
        <Link href={`/request?item=${item.id}`} className="text-sm font-medium text-teal-700 hover:underline">
          Request this item &rarr;
        </Link>
      </div>
    </li>
  );
}
