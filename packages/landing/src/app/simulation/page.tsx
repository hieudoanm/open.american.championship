import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Simulator',
  description: 'American championship simulator — formats coming soon.'
};

export default function SimulationHubPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-12">
      <h1 className="text-3xl font-bold tracking-tight">Simulator</h1>
      <p className="mt-4 max-w-2xl opacity-80">
        Tournament formats are being built. The engine currently ships a
        deterministic round-robin league; formats will appear here as they
        land.
      </p>
      <div className="mt-8">
        <Link href="/" className="btn btn-outline btn-sm">
          ← Back to home
        </Link>
      </div>
    </main>
  );
}
