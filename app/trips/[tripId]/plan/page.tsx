"use client";

import { Planner } from "@/components/planner/planner";
import { TripGate } from "@/components/trip/trip-gate";

export default function PlanPage() {
  return <TripGate variant="full">{(trip) => <Planner trip={trip} />}</TripGate>;
}
