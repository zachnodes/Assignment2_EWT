import Link from "next/link";

// No cookie reads here, so public pages like /equipment can stay static.
export default function SiteHeader() {
  return (
    <header className="bg-slate-900 text-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span className="grid h-8 w-8 place-items-center rounded-md bg-teal-500 text-sm font-bold text-slate-900">
            EL
          </span>
          Equipment Loans
        </Link>
        <nav className="flex items-center gap-5 text-sm">
          <Link href="/equipment" className="text-slate-300 hover:text-white">
            Equipment
          </Link>
          <Link href="/request" className="text-slate-300 hover:text-white">
            Request
          </Link>
          <Link href="/staff" className="rounded-md bg-white/10 px-3 py-1.5 hover:bg-white/20">
            Staff
          </Link>
        </nav>
      </div>
    </header>
  );
}
