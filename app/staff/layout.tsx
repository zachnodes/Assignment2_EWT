import { requireRole } from "@/lib/auth";
import { logout } from "@/app/login/actions";

// Every page under /staff needs a logged in staff member.
// Each page also checks the exact role it needs.
export default async function StaffLayout({ children }: LayoutProps<"/staff">) {
  const user = await requireRole();
  const roleLabel = user.role === "coordinator" ? "Equipment Coordinator" : "Depot Staff";

  return (
    <div className="flex-1">
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-3 text-sm">
          <p>
            Signed in as <span className="font-semibold">{user.fullName}</span>
            <span className="ml-2 badge bg-teal-100 text-teal-800">{roleLabel}</span>
          </p>
          <form action={logout}>
            <button type="submit" className="btn-secondary">
              Sign out
            </button>
          </form>
        </div>
      </div>
      {children}
    </div>
  );
}
