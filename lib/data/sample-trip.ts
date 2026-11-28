import { makeActivity, makeTrip } from "../trip-factory";
import type { Trip } from "../types";
import { uid } from "../utils";
import { PARIS } from "./places";

/** Demo trip: Paris, 12–15 June 2027. Day 1 is deliberately in a sub-optimal order
    (Trocadéro after Champs-Élysées) so "Organizar melhor roteiro" has something to fix. */
export function buildSampleTrip(): Trip {
  const trip = makeTrip({
    name: "Minha viagem para Paris",
    destination: { name: "Paris", country: "França", countryCode: "fr", center: { lat: 48.8566, lng: 2.3522 } },
    startDate: "2027-06-12",
    endDate: "2027-06-15",
    defaultMode: "walk",
    currency: "EUR",
  });
  const [d1, d2, d3, d4] = trip.days;

  d1.startTime = "09:00";
  d1.items = [
    makeActivity(PARIS.cdg, { durationMin: 45, note: "Imigração e bagagem", title: "Chegada em Paris" }),
    makeActivity(PARIS.hotel, { durationMin: 45, travelMode: "car", title: "Check-in no hotel" }),
    makeActivity(PARIS.eiffel, { durationMin: 120, travelMode: "transit", fixedStart: "13:30", note: "Ingresso com horário marcado" }),
    makeActivity(PARIS.arc, { durationMin: 60 }),
    makeActivity(PARIS.champs, { durationMin: 75 }),
    makeActivity(PARIS.trocadero, { durationMin: 30, note: "Vista da torre ao entardecer" }),
  ];

  d2.startTime = "08:30";
  d2.items = [
    makeActivity(PARIS.hotel, { durationMin: 15, title: "Saída do hotel" }),
    makeActivity(PARIS.louvre, { durationMin: 180, fixedStart: "09:00" }),
    makeActivity(PARIS.tuileries, { durationMin: 45 }),
    makeActivity(PARIS.orsay, { durationMin: 150 }),
    makeActivity(PARIS.luxembourg, { durationMin: 60 }),
    makeActivity(PARIS.flore, { durationMin: 75, fixedStart: "19:30", title: "Jantar no Café de Flore" }),
  ];

  d3.startTime = "09:30";
  d3.items = [
    makeActivity(PARIS.hotel, { durationMin: 15, title: "Saída do hotel" }),
    makeActivity(PARIS.notredame, { durationMin: 60 }),
    makeActivity(PARIS.chapelle, { durationMin: 60 }),
    makeActivity(PARIS.carnavalet, { durationMin: 90 }),
    makeActivity(PARIS.vosges, { durationMin: 30 }),
    makeActivity(PARIS.sacrecoeur, { durationMin: 90, travelMode: "transit" }),
    makeActivity(PARIS.tertre, { durationMin: 45 }),
  ];

  d4.startTime = "09:30";
  d4.items = [
    makeActivity(PARIS.hotel, { durationMin: 30, title: "Check-out" }),
    makeActivity(PARIS.rodin, { durationMin: 90 }),
    makeActivity(PARIS.bateaux, { durationMin: 60 }),
    makeActivity(PARIS.cdg, { durationMin: 120, travelMode: "car", title: "Voo de volta", fixedStart: "17:00" }),
  ];

  trip.inbox = [makeActivity(PARIS.opera), makeActivity(PARIS.lafayette)];

  trip.budget = {
    limit: 2400,
    currency: "EUR",
    expenses: [
      { id: uid("exp"), category: "lodging", description: "Hotel — 3 noites (exemplo)", amount: 720, status: "paid" },
      { id: uid("exp"), category: "flights", description: "Passagens (exemplo)", amount: 980, status: "paid" },
      { id: uid("exp"), category: "tickets", description: "Louvre + Torre Eiffel (exemplo)", amount: 64, status: "planned" },
      { id: uid("exp"), category: "transport", description: "Passe de transporte (exemplo)", amount: 40, status: "planned" },
      { id: uid("exp"), category: "food", description: "Refeições (estimativa)", amount: 320, status: "planned" },
    ],
  };
  trip.isSample = true;
  return trip;
}
