/* Curated sample places used by the demo trip and the "Explorar roteiros" templates.
   Coordinates are real. Opening hours are marked `hoursSource: "exemplo"` — they are
   sample values for demonstration and must be checked on the official sites. */

import type { CategoryId, Place } from "../types";

function p(id: string, name: string, category: CategoryId, lat: number, lng: number, extra: Partial<Place> = {}): Place {
  return { id: `ex_${id}`, name, category, lat, lng, source: "exemplo", ...extra };
}

const H = (openingHours: string) => ({ openingHours, hoursSource: "exemplo" as const });

export const PARIS = {
  cdg: p("cdg", "Aeroporto Charles de Gaulle (CDG)", "airport", 49.0097, 2.5479, { address: "Roissy-en-France" }),
  hotel: p("hotel_sg", "Seu hotel (exemplo) — Saint-Germain", "hotel", 48.854, 2.3335, { address: "Saint-Germain-des-Prés, 6º arr." }),
  eiffel: p("eiffel", "Torre Eiffel", "attraction", 48.8584, 2.2945, { address: "Champ de Mars, 7º arr.", ...H("Mo-Su 09:30-23:45") }),
  trocadero: p("trocadero", "Trocadéro", "photo", 48.8616, 2.2893, { address: "Place du Trocadéro, 16º arr." }),
  arc: p("arc", "Arco do Triunfo", "attraction", 48.8738, 2.295, { address: "Place Charles de Gaulle, 8º arr.", ...H("Mo-Su 10:00-23:00") }),
  champs: p("champs", "Champs-Élysées", "shopping", 48.8698, 2.3078, { address: "Av. des Champs-Élysées, 8º arr." }),
  louvre: p("louvre", "Museu do Louvre", "museum", 48.8606, 2.3376, { address: "Rue de Rivoli, 1º arr.", ...H("Mo,Th,Sa,Su 09:00-18:00; We,Fr 09:00-21:00; Tu off") }),
  tuileries: p("tuileries", "Jardim das Tulherias", "park", 48.8635, 2.3275, { address: "Place de la Concorde, 1º arr." }),
  orsay: p("orsay", "Museu d'Orsay", "museum", 48.86, 2.3266, { address: "Esplanade Valéry Giscard d'Estaing, 7º arr.", ...H("Tu,We,Fr,Sa,Su 09:30-18:00; Th 09:30-21:45; Mo off") }),
  luxembourg: p("luxembourg", "Jardim de Luxemburgo", "park", 48.8462, 2.3372, { address: "6º arr." }),
  flore: p("flore", "Café de Flore", "cafe", 48.8541, 2.3326, { address: "172 Bd Saint-Germain, 6º arr." }),
  notredame: p("notredame", "Catedral de Notre-Dame", "attraction", 48.853, 2.3499, { address: "Île de la Cité, 4º arr." }),
  chapelle: p("chapelle", "Sainte-Chapelle", "attraction", 48.8554, 2.345, { address: "10 Bd du Palais, 1º arr.", ...H("Mo-Su 09:00-19:00") }),
  vosges: p("vosges", "Place des Vosges", "photo", 48.8556, 2.3655, { address: "Le Marais, 4º arr." }),
  carnavalet: p("carnavalet", "Museu Carnavalet", "museum", 48.8575, 2.3625, { address: "23 Rue de Sévigné, 3º arr.", ...H("Tu-Su 10:00-18:00; Mo off") }),
  sacrecoeur: p("sacrecoeur", "Basílica de Sacré-Cœur", "attraction", 48.8867, 2.3431, { address: "Montmartre, 18º arr.", ...H("Mo-Su 06:30-22:30") }),
  tertre: p("tertre", "Place du Tertre", "photo", 48.8865, 2.3408, { address: "Montmartre, 18º arr." }),
  rodin: p("rodin", "Museu Rodin", "museum", 48.8553, 2.3159, { address: "77 Rue de Varenne, 7º arr.", ...H("Tu-Su 10:00-18:30; Mo off") }),
  invalides: p("invalides", "Les Invalides", "attraction", 48.8566, 2.3125, { address: "7º arr." }),
  bateaux: p("bateaux", "Cruzeiro pelo Sena (Port de la Bourdonnais)", "entertainment", 48.8597, 2.2928, { address: "Port de la Bourdonnais, 7º arr." }),
  alexandre: p("alexandre", "Ponte Alexandre III", "photo", 48.8639, 2.3136, { address: "8º arr." }),
  opera: p("opera", "Ópera Garnier", "attraction", 48.872, 2.3316, { address: "Place de l'Opéra, 9º arr." }),
  lafayette: p("lafayette", "Galeries Lafayette Haussmann", "shopping", 48.8738, 2.332, { address: "40 Bd Haussmann, 9º arr." }),
  pantheon: p("pantheon", "Panthéon", "attraction", 48.8462, 2.3464, { address: "Place du Panthéon, 5º arr." }),
  shakespeare: p("shakespeare", "Shakespeare and Company", "shopping", 48.8526, 2.3471, { address: "37 Rue de la Bûcherie, 5º arr." }),
  canal: p("canal", "Canal Saint-Martin", "photo", 48.871, 2.365, { address: "10º arr." }),
  chartier: p("chartier", "Bouillon Chartier (Grands Boulevards)", "restaurant", 48.8718, 2.3434, { address: "7 Rue du Faubourg Montmartre, 9º arr." }),
  procope: p("procope", "Le Procope", "restaurant", 48.8531, 2.3389, { address: "13 Rue de l'Ancienne Comédie, 6º arr." }),
};

export const RIO = {
  gig: p("gig", "Aeroporto do Galeão (GIG)", "airport", -22.8089, -43.2436, { address: "Ilha do Governador" }),
  hotel: p("hotel_copa", "Seu hotel (exemplo) — Copacabana", "hotel", -22.9671, -43.1806, { address: "Copacabana" }),
  cristo: p("cristo", "Cristo Redentor", "attraction", -22.9519, -43.2105, { address: "Parque Nacional da Tijuca" }),
  paodeacucar: p("paodeacucar", "Bondinho Pão de Açúcar (Praia Vermelha)", "attraction", -22.9555, -43.1655, { address: "Av. Pasteur, Urca" }),
  selaron: p("selaron", "Escadaria Selarón", "photo", -22.9154, -43.1791, { address: "Lapa / Santa Teresa" }),
  copacabana: p("copacabana", "Praia de Copacabana", "beach", -22.9711, -43.1822, { address: "Av. Atlântica" }),
  ipanema: p("ipanema", "Praia de Ipanema", "beach", -22.9838, -43.2096, { address: "Ipanema" }),
  arpoador: p("arpoador", "Pedra do Arpoador", "photo", -22.9889, -43.1924, { address: "Arpoador" }),
  jardim: p("jardim", "Jardim Botânico", "park", -22.9668, -43.2245, { address: "R. Jardim Botânico, 1008" }),
  lage: p("lage", "Parque Lage", "park", -22.9601, -43.2117, { address: "R. Jardim Botânico, 414" }),
  amanha: p("amanha", "Museu do Amanhã", "museum", -22.8944, -43.1794, { address: "Praça Mauá" }),
  mar: p("mar", "Museu de Arte do Rio (MAR)", "museum", -22.8963, -43.1817, { address: "Praça Mauá" }),
  lagoa: p("lagoa", "Lagoa Rodrigo de Freitas", "park", -22.9737, -43.2167, { address: "Lagoa" }),
  urca: p("urca", "Mureta da Urca", "photo", -22.9481, -43.1622, { address: "Urca" }),
};
