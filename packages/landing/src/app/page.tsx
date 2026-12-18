import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-16">
      <section className="flex flex-col items-start gap-6">
        <p className="badge badge-neutral badge-outline">Scaffold</p>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Open American Championship
        </h1>
        <p className="text-lg opacity-80 max-w-2xl">
          A deterministic football championship simulator for the Americas —
          CONCACAF and CONMEBOL member associations. Tournament formats and the
          FIFA ranking snapshot land next; the engine shell (deterministic RNG,
          Poisson match simulation, round-robin league) is already in place.
        </p>
        <div className="flex gap-3">
          <Link href="/simulation" className="btn btn-primary">
            Open the simulator
          </Link>
          <a
            href="https://github.com/hieudoanm/open.american.championship"
            target="_blank"
            rel="noreferrer"
            className="btn btn-outline"
          >
            GitHub
          </a>
        </div>
      </section>
    </main>
  );
}
