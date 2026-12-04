import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Request submitted | Equipment Loans",
};

export default async function SubmittedPage({ searchParams }: PageProps<"/request/submitted">) {
  const { code } = await searchParams;
  const trackingCode = typeof code === "string" ? code : null;

  return (
    <div className="mx-auto w-full max-w-lg px-6 py-16 text-center">
      <div className="card">
        <h1 className="text-2xl font-bold">Request submitted</h1>
        <p className="mt-2 text-slate-600">
          The Equipment Coordinator will review it. Once it&apos;s approved, pick the item up from
          the Equipment Depot.
        </p>

        {trackingCode && (
          <div className="my-6 rounded-lg bg-teal-50 p-4">
            <p className="text-sm text-teal-800">Your tracking code</p>
            <p className="mt-1 font-mono text-3xl font-bold tracking-wider text-teal-900">
              {trackingCode}
            </p>
            <p className="mt-2 text-xs text-teal-800">Keep this code to follow up on your request.</p>
          </div>
        )}

        <div className="flex justify-center gap-3">
          <Link href="/equipment" className="btn-secondary">
            Back to equipment
          </Link>
          <Link href="/request" className="btn-primary">
            Make another request
          </Link>
        </div>
      </div>
    </div>
  );
}
