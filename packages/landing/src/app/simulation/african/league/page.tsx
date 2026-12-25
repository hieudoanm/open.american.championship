import type { Metadata } from "next";
import AfricanDivisionalLeagueApp from "@/components/simulation/AfricanDivisionalLeagueApp";
import SimulationHeader from "@/components/simulation/SimulationHeader";

export const metadata: Metadata = {
  title: "CAF Three-Division League",
  description:
    "Simulate the 54-team CAF league across three 18-team divisions with direct three-up and three-down movement.",
};

export default function AfricanLeagueSimulationPage() {
  return (
    <>
      <SimulationHeader
        title="CAF Three-Division League"
        description="Three seeded 18-team divisions play double round robins. Positions 1–3 promote directly, positions 16–18 relegate directly, and advancing the season applies every movement at once."
        backHref="/simulation/african"
        backLabel="CAF championship"
      />
      <AfricanDivisionalLeagueApp />
    </>
  );
}
