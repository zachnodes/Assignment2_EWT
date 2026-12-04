import Link from "next/link";

const STEPS = [
  { title: "Find what you need", text: "Browse projectors, mics, laptop carts and more." },
  { title: "Send a request", text: "Tell us the dates and what it's for. No account needed." },
  { title: "Pick it up", text: "Once the Coordinator approves it, collect it from the Depot." },
];

export default function Home() {
  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-16">
      <section className="max-w-2xl">
        <p className="text-sm font-semibold tracking-wide text-teal-700 uppercase">Mohawk College</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">
          Borrow campus equipment
        </h1>
        <p className="mt-4 text-lg text-slate-600">
          AV gear, laptop carts and other equipment for your class, event or meeting.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/request" className="btn-primary px-5 py-2.5">
            Request equipment
          </Link>
          <Link href="/equipment" className="btn-secondary px-5 py-2.5">
            See what&apos;s available
          </Link>
        </div>
      </section>

      <section className="mt-16 grid gap-4 sm:grid-cols-3">
        {STEPS.map(function (step, i) {
          return (
            <div key={step.title} className="card">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-teal-100 text-sm font-bold text-teal-800">
                {i + 1}
              </span>
              <h2 className="mt-4 font-semibold">{step.title}</h2>
              <p className="mt-1 text-sm text-slate-600">{step.text}</p>
            </div>
          );
        })}
      </section>

      <p className="mt-12 text-sm text-slate-500">
        Coordinator or Depot Staff?{" "}
        <Link href="/login" className="font-medium text-teal-700 hover:underline">
          Sign in here
        </Link>
        .
      </p>
    </div>
  );
}
