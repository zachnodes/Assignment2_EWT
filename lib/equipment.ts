import { getDb, all, get } from "./db";
import type { EquipmentListing } from "./types";

// Items a requester can pick on the request form (in service only).
export async function getRequestableEquipment(): Promise<{ id: number; name: string }[]> {
  const db = await getDb();
  return all<{ id: number; name: string }>(
    db,
    "SELECT id, name FROM equipment WHERE in_service = 1 ORDER BY name"
  );
}

// In-service equipment for the public page. Items set aside for maintenance
// are left out. checkedOutUntil is filled in when Depot Staff have the item out.
export async function getPublicEquipment(): Promise<{
  items: EquipmentListing[];
  generatedAt: string;
}> {
  const db = await getDb();

  const items = await all<EquipmentListing>(
    db,
    `SELECT e.id,
            e.name,
            e.category,
            e.description,
            (SELECT MAX(lr.needed_until)
               FROM loan_requests lr
              WHERE lr.equipment_id = e.id
                AND lr.status = 'checked_out') AS checkedOutUntil
       FROM equipment e
      WHERE e.in_service = 1
      ORDER BY e.category, e.name`
  );

  // Time the page was generated, so you can see revalidation happen.
  const now = await get<{ generatedAt: string }>(
    db,
    "SELECT datetime('now', 'localtime') AS generatedAt"
  );

  return { items, generatedAt: now?.generatedAt ?? "" };
}
