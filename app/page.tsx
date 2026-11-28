import { ArrowRight, CalendarDays, Compass, Map, Route, Sparkles, TrainFront } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { AppMockup, MapArt, PhoneMockup } from "@/components/landing/mockups";
import { Button } from "@/components/ui/button";

const FEATURES = [
  {
    icon: Map,
    title: "Planejamento visual",
    text: "Cada lugar vira um ponto numerado no mapa, ligado ao próximo pela rota real. Você enxerga o dia antes de vivê-lo.",
    art: (
      <div className="flex items-center gap-1.5">
        {["Hotel", "Torre", "Louvre"].map((n, i) => (
          <span key={n} className="flex items-center gap-1.5">
            <span className="grid size-6 place-items-center rounded-full bg-accent text-[11px] font-bold text-white">{i + 1}</span>
            <span className="text-[12px] font-semibold">{n}</span>
            {i < 2 && <ArrowRight className="size-3 text-muted" />}
          </span>
        ))}
      </div>
    ),
  },
  {
    icon: Sparkles,
    title: "Rotas inteligentes",
    text: "“Organizar melhor roteiro” encontra uma ordem com menos idas e voltas, considerando horários — e só aplica se você quiser.",
    art: <p className="rounded-lg bg-accent-soft px-2.5 py-1.5 text-[12px] font-semibold">✨ Encontramos uma rota potencialmente mais eficiente.</p>,
  },
  {
    icon: Compass,
    title: "Roteiros personalizados",
    text: "Comece por sugestões prontas — Paris em 3 dias, Paris romântica, Rio de praia em praia — e ajuste tudo depois.",
    art: (
      <div className="flex gap-1.5 text-[12px] font-semibold">
        <span className="rounded-lg bg-[#FDE3D9] px-2 py-1">🗼 3 dias</span>
        <span className="rounded-lg bg-[#F9D9EA] px-2 py-1">💞 Romântica</span>
        <span className="rounded-lg bg-[#D6F2E2] px-2 py-1">💸 Econômica</span>
      </div>
    ),
  },
  {
    icon: TrainFront,
    title: "Transporte",
    text: "Compare a pé, bicicleta, carro e transporte público em cada trecho, com estações próximas de cada parada.",
    art: (
      <div className="grid grid-cols-3 gap-1.5 text-[11px]">
        <span className="rounded-lg border border-line px-2 py-1">🚶 15 min</span>
        <span className="rounded-lg border border-ink px-2 py-1 font-semibold">🚇 12 min</span>
        <span className="rounded-lg border border-line px-2 py-1">🚗 10 min</span>
      </div>
    ),
  },
  {
    icon: CalendarDays,
    title: "Organização por dia",
    text: "Arraste lugares entre dias, defina horários fixos e veja a agenda com deslocamentos e tempo livre.",
    art: (
      <div className="space-y-1 text-[12px]">
        <p>
          <b className="tabular-nums">10:00</b> Torre Eiffel
        </p>
        <p className="text-muted">12:00 → 12:25 · 🚶 deslocamento</p>
        <p>
          <b className="tabular-nums">12:30</b> Almoço
        </p>
      </div>
    ),
  },
  {
    icon: Route,
    title: "Alertas que poupam a viagem",
    text: "Museu fechado no dia? Pouca margem antes de um ingresso marcado? Você fica sabendo enquanto ainda dá para mudar.",
    art: <p className="rounded-lg bg-danger/[.08] px-2.5 py-1.5 text-[12px] font-semibold text-danger">⚠️ O museu fecha às 18:00 e seu roteiro chega às 18:20</p>,
  },
];

export default function Landing() {
  return (
    <div className="overflow-x-hidden">
      <header className="sticky top-0 z-40 border-b border-transparent bg-paper/80 backdrop-blur-md">
        <div className="container flex h-16 items-center gap-6">
          <Logo />
          <nav className="hidden gap-6 text-sm font-semibold text-muted md:flex">
            <a href="#recursos" className="hover:text-ink">
              Recursos
            </a>
            <a href="#como-funciona" className="hover:text-ink">
              Como funciona
            </a>
            <Link href="/explore" className="hover:text-ink">
              Roteiros
            </Link>
          </nav>
          <Button asChild size="sm" className="ml-auto">
            <Link href="/trips">Começar a planejar</Link>
          </Button>
        </div>
      </header>

      <section className="relative">
        <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[620px] bg-[radial-gradient(ellipse_at_70%_10%,rgb(var(--accent-soft))_0%,transparent_60%)]" />
        <div className="container grid items-center gap-12 pb-20 pt-12 lg:grid-cols-[1fr_1.15fr] lg:pt-20">
          <div className="animate-fade-up">
            <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-[12.5px] font-semibold text-muted shadow-card">
              <span className="size-1.5 rounded-full bg-leaf" /> Mapa, rotas e agenda no mesmo lugar
            </p>
            <h1 className="mt-5 font-display text-[44px] font-extrabold leading-[1.02] sm:text-6xl lg:text-[68px]">
              Planeje sua viagem.
              <br />
              <span className="text-accent">Viva cada momento.</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg text-muted">Organize destinos, rotas, transporte e experiências em um único mapa.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" variant="accent">
                <Link href="/trips/new">
                  Começar a planejar <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/trips">Ver exemplo: Paris</Link>
              </Button>
            </div>
            <p className="mt-4 text-[13px] text-muted">Grátis, sem cadastro. Suas viagens ficam no seu navegador.</p>
          </div>
          <div className="animate-fade-up [animation-delay:120ms]">
            <AppMockup />
          </div>
        </div>
      </section>

      <section id="recursos" className="border-y border-line bg-surface py-20">
        <div className="container">
          <p className="text-sm font-bold uppercase tracking-widest text-accent">Recursos</p>
          <h2 className="mt-2 max-w-2xl font-display text-4xl font-extrabold">“Eu coloco minha viagem aqui e enxergo exatamente como ela vai acontecer.”</h2>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <article key={f.title} className="rounded-3xl border border-line bg-paper p-6 transition hover:-translate-y-0.5 hover:shadow-float">
                <span className="grid size-10 place-items-center rounded-xl bg-ink text-white">
                  <f.icon className="size-5" />
                </span>
                <h3 className="mt-4 font-display text-xl font-bold">{f.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted">{f.text}</p>
                <div className="mt-5 rounded-2xl border border-line bg-surface p-3">{f.art}</div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="container grid items-center gap-12 lg:grid-cols-2">
          <div className="order-2 lg:order-1">
            <PhoneMockup />
          </div>
          <div className="order-1 lg:order-2">
            <p className="text-sm font-bold uppercase tracking-widest text-accent">Mapa interativo</p>
            <h2 className="mt-2 font-display text-4xl font-extrabold">Feito para a rua, não só para a mesa.</h2>
            <p className="mt-4 text-lg text-muted">
              No celular, o mapa vem primeiro e o roteiro fica num painel que você puxa com o dedo. Alterne entre <b className="text-ink">Mapa</b>, <b className="text-ink">Roteiro</b> e{" "}
              <b className="text-ink">Dia</b> com um toque.
            </p>
            <ul className="mt-6 space-y-3 text-[15px]">
              {["Estações de metrô e trem perto de cada parada", "Tempo e distância reais entre os pontos", "Rota desenhada no mapa, na ordem da visita"].map((t) => (
                <li key={t} className="flex items-center gap-3">
                  <span className="grid size-6 place-items-center rounded-full bg-leaf/15 text-leaf">✓</span> {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="como-funciona" className="border-y border-line bg-ink py-20 text-white">
        <div className="container">
          <p className="text-sm font-bold uppercase tracking-widest text-accent">Como funciona</p>
          <h2 className="mt-2 font-display text-4xl font-extrabold">Do destino ao roteiro em minutos.</h2>
          <ol className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Crie a viagem", "Escolha o destino e as datas."],
              ["Adicione lugares", "Busque ou explore por categoria — museus, cafés, praias…"],
              ["Organize os dias", "Arraste entre dias e peça a melhor ordem."],
              ["Escolha o transporte", "Compare os meios trecho a trecho e ajuste."],
            ].map(([t, d], i) => (
              <li key={t} className="rounded-3xl border border-white/10 bg-white/[.04] p-6">
                <span className="font-display text-5xl font-extrabold text-accent">{i + 1}</span>
                <h3 className="mt-3 font-display text-xl font-bold">{t}</h3>
                <p className="mt-1 text-white/65">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="py-20">
        <div className="container">
          <div className="grid items-center gap-10 overflow-hidden rounded-[32px] border border-line bg-surface p-8 shadow-card sm:p-12 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <p className="text-sm font-bold uppercase tracking-widest text-accent">Dados honestos</p>
              <h2 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">Nada de números inventados.</h2>
              <p className="mt-4 text-lg text-muted">
                Rotas, distâncias e tempos vêm de provedores de mapas reais. Quando um dado não existe — um horário não cadastrado, uma linha de metrô sem fonte — o Rumo mostra isso, em vez de chutar.
              </p>
              <Button asChild size="lg" variant="accent" className="mt-8">
                <Link href="/trips/new">
                  Começar a planejar <ArrowRight />
                </Link>
              </Button>
            </div>
            <div className="overflow-hidden rounded-3xl border border-line">
              <MapArt className="h-full w-full" />
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-line py-10">
        <div className="container flex flex-col items-center justify-between gap-4 text-sm text-muted sm:flex-row">
          <Logo />
          <p>Mapas e lugares © colaboradores do OpenStreetMap.</p>
        </div>
      </footer>
    </div>
  );
}
