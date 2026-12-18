import Link from "next/link";
import { PiArrowLeft } from "react-icons/pi";

interface SimulationHeaderProps {
  title: string;
  description: string;
  backHref: string;
  backLabel: string;
}

export default function SimulationHeader({
  title,
  description,
  backHref,
  backLabel,
}: SimulationHeaderProps) {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 pt-8">
      <Link href={backHref} className="btn btn-ghost btn-sm mb-4 -ml-2">
        <PiArrowLeft aria-hidden="true" /> Back to {backLabel}
      </Link>
      <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
        {title}
      </h1>
      <p className="mt-2 max-w-3xl text-sm opacity-70">{description}</p>
    </div>
  );
}
