import { redirect } from "next/navigation";
import { requireRole, homeForRole } from "@/lib/auth";

// /staff sends each person to the page for their role.
export default async function StaffHome() {
  const user = await requireRole();
  redirect(homeForRole(user.role));
}
