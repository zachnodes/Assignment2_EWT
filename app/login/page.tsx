import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser, homeForRole } from "@/lib/auth";
import LoginForm from "./LoginForm";

export const metadata: Metadata = {
  title: "Staff sign in | Equipment Loans",
};

export default async function LoginPage() {
  // Already signed in? Go straight to the staff page.
  const user = await getCurrentUser();
  if (user) redirect(homeForRole(user.role));

  return (
    <div className="mx-auto w-full max-w-sm px-6 py-16">
      <div className="card">
        <h1 className="text-2xl font-bold">Staff sign in</h1>
        <p className="mt-1 mb-6 text-sm text-slate-600">
          For the Equipment Coordinator and Depot Staff. You don&apos;t need an account to request
          equipment.
        </p>
        <LoginForm />
      </div>
    </div>
  );
}
