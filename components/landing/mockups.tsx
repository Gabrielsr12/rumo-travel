/* Static product mockups for the landing page — built from the same visual language as the app. */

import { Bus, Footprints, Sparkles } from "lucide-react";

const STOPS = [
  { n: 1, name: "Hotel", t: "09:00", c: "#EC542D", x: 132, y: 262 },
  { n: 2, name: "Torre Eiffel", t: "09:40", c: "#EC542D", x: 58, y: 168 },
  { n: 3, name: "Museu do Louvre", t: "12:30", c: "#EC542D", x: 232, y: 120 },
  { n: 4, name: "Almoço", t: "15:10", c: "#EC542D", x: 300, y: 196 },
];

export function MapArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 380 330" className={className} aria-hidden>
      <rect width="380" height="330" fill="#EEF0EC" />
      {/* parks */}
      <rect x="18" y="186" width="80" height="58" rx="10" fill="#D7EBD3" />
      <rect x="250" y="246" width="96" height="60" rx="12" fill="#D7EBD3" />
      {/* river */}
      <path d="M-10 140 C 60 120, 110 190, 180 160 S 300 90, 400 120" stroke="#BFD8EE" strokeWidth="18" fill="none" strokeLinecap="round" />
      {/* streets */}
      <g stroke="#fff" strokeWidth="7" strokeLinecap="round">
        <path d="M0 60 L380 92" />
        <path d="M0 238 L380 214" />
        <path d="M110 0 L150 330" />
        <path d="M260 0 L222 330" />
        <path d="M0 300 L380 286" />
      </g>
      <g stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".9">
        <path d="M40 0 L70 330" />
        <path d="M330 0 L318 330" />
        <path d="M0 20 L380 30" />
        <path d="M190 0 L196 330" />
      </g>
      {/* route */}
      <path
        d="M132 262 C 110 230, 70 210, 58 168 C 120 150, 180 130, 232 120 C 270 140, 290 170, 300 196"
        fill="none"
        stroke="#fff"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path
        className="animate-dash"
        d="M132 262 C 110 230, 70 210, 58 168 C 120 150, 180 130, 232 120 C 270 140, 290 170, 300 196"
        fill="none"
        stroke="#EC542D"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeDasharray="2 9"
      />
      {STOPS.map((s) => (
        <g key={s.n} transform={`translate(${s.x} ${s.y})`}>
          <path d="M0 0 C -12 -12 -14 -18 -14 -24 A 14 14 0 1 1 14 -24 C 14 -18 12 -12 0 0 Z" fill={s.c} stroke="#fff" strokeWidth="2.5" />
          <text x="0" y="-19" textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff" fontFamily="Inter Variable, sans-serif">
            {s.n}
          </text>
        </g>
      ))}
      <g transform="translate(238 70)">
        <rect width="16" height="16" rx="8" fill="#fff" stroke="#2563D6" strokeWidth="2" />
        <text x="8" y="12" textAnchor="middle" fontSize="9">🚇</text>
      </g>
    </svg>
  );
}

export function AppMockup() {
  return (
    <div className="relative overflow-hidden rounded-[22px] border border-line bg-surface shadow-[0_40px_80px_-30px_rgba(22,24,29,.35)]">
      <div className="flex h-9 items-center gap-1.5 border-b border-line bg-paper px-3">
        <span className="size-2.5 rounded-full bg-[#ff5f57]" />
        <span className="size-2.5 rounded-full bg-[#febc2e]" />
        <span className="size-2.5 rounded-full bg-[#28c840]" />
        <span className="ml-3 truncate text-[11px] font-semibold text-muted">🇫🇷 Minha viagem para Paris · 12 — 15 de junho</span>
      </div>
      <div className="grid grid-cols-[minmax(0,210px)_1fr]">
        <div className="space-y-1.5 border-r border-line bg-paper p-3">
          <div className="mb-2 flex gap-1">
            <span className="rounded-lg bg-ink px-2 py-1 text-[10px] font-bold text-white">Dia 1</span>
            <span className="rounded-lg border border-line bg-surface px-2 py-1 text-[10px] font-bold">Dia 2</span>
            <span className="rounded-lg border border-line bg-surface px-2 py-1 text-[10px] font-bold">Dia 3</span>
          </div>
          {STOPS.map((s, i) => (
            <div key={s.n}>
              {i > 0 && (
                <div className="ml-2.5 flex items-center gap-1.5 border-l-2 border-dotted border-accent/50 py-1 pl-3 text-[9.5px] text-muted">
                  {i === 2 ? <Bus className="size-3 text-sea" /> : <Footprints className="size-3 text-accent" />}
                  {i === 2 ? "18 min · 1 baldeação" : i === 1 ? "22 min · 1,7 km" : "14 min · 1,1 km"}
                </div>
              )}
              <div className="flex items-center gap-2 rounded-lg border border-line bg-surface p-1.5 shadow-card">
                <span className="grid size-5 place-items-center rounded-full text-[10px] font-bold text-white" style={{ background: s.c }}>
                  {s.n}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[11px] font-semibold">{s.name}</span>
                  <span className="block text-[9.5px] text-muted">{s.t}</span>
                </span>
              </div>
            </div>
          ))}
          <div className="mt-2 rounded-lg border border-accent/30 bg-accent-soft p-2 text-[9.5px] font-semibold">
            <Sparkles className="mb-0.5 inline size-3 text-accent" /> Rota mais eficiente encontrada · 18 min a menos
          </div>
        </div>
        <div className="relative">
          <MapArt className="h-full w-full" />
          <div className="absolute left-3 top-3 right-3 rounded-xl bg-surface/95 px-3 py-2 text-[10.5px] text-muted shadow-float">🔍 Para onde você quer ir?</div>
        </div>
      </div>
    </div>
  );
}

export function PhoneMockup() {
  return (
    <div className="relative mx-auto w-[220px] overflow-hidden rounded-[34px] border-[6px] border-ink bg-ink shadow-[0_30px_60px_-20px_rgba(22,24,29,.5)]">
      <div className="relative h-[420px] overflow-hidden rounded-[28px] bg-surface">
        <MapArt className="absolute inset-0 h-[300px] w-full" />
        <div className="absolute left-1/2 top-3 flex -translate-x-1/2 gap-0.5 rounded-xl bg-surface p-0.5 text-[9px] font-bold shadow-float">
          <span className="rounded-lg px-2 py-1 text-muted">Mapa</span>
          <span className="rounded-lg bg-ink px-2 py-1 text-white">Roteiro</span>
          <span className="rounded-lg px-2 py-1 text-muted">Dia</span>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-[200px] rounded-t-3xl border-t border-line bg-paper p-3 shadow-sheet">
          <div className="mx-auto mb-2 h-1 w-8 rounded-full bg-ink/20" />
          {STOPS.slice(0, 3).map((s) => (
            <div key={s.n} className="mb-1.5 flex items-center gap-2 rounded-lg border border-line bg-surface p-1.5">
              <span className="grid size-5 place-items-center rounded-full text-[9px] font-bold text-white" style={{ background: s.c }}>
                {s.n}
              </span>
              <span className="text-[10px] font-semibold">{s.name}</span>
              <span className="ml-auto text-[9px] text-muted">{s.t}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
