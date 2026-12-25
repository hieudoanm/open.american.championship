import type { Metadata } from "next";
import type { FC } from "react";
import UefaDivisionalLeagueApp from "@/components/simulation/UefaDivisionalLeagueApp";
import SimulationHeader from "@/components/simulation/SimulationHeader";

export const metadata: Metadata = {
  title: "UEFA International League Simulator",
  description:
    "Play the UEFA three-division international league simulator — divisions of 20, 20 and 15 associations, double round robins, and direct three-up/three-down movement across seasons.",
  alternates: { canonical: "/simulation/europe/international/league" },
};

const UefaInternationalLeaguePage: FC = () => (
  <>
    <SimulationHeader
      title="UEFA Three-Division League"
      description="Seeded divisions of 20, 20 and 15 associations play double round robins. Positions 1–3 promote directly, the bottom three relegate directly, and advancing the season applies every movement at once."
      backHref="/simulation/europe/international"
      backLabel="UEFA international"
    />
    <UefaDivisionalLeagueApp />
  </>
);

export default UefaInternationalLeaguePage;
