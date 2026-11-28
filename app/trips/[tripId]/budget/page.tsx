"use client";

import { CheckCircle2, Circle, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { TripBar } from "@/components/trip/trip-bar";
import { TripGate } from "@/components/trip/trip-gate";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Label, Select } from "@/components/ui/input";
import { BUDGET_CATEGORIES } from "@/lib/categories";
import { useTrips } from "@/lib/store/trips";
import type { BudgetCategory, Trip } from "@/lib/types";
import { cn, formatMoney } from "@/lib/utils";

const CURRENCIES = ["BRL", "EUR", "USD", "GBP", "ARS", "CLP", "JPY", "MXN", "CAD", "CHF"];

export default function BudgetPage() {
  return <TripGate>{(trip) => <Budget trip={trip} />}</TripGate>;
}

function parseAmount(v: string) {
  const n = Number(v.replace(/\./g, "").replace(",", "."));
  return isFinite(n) ? n : NaN;
}

function Budget({ trip }: { trip: Trip }) {
  const { setBudget, addExpense, updateExpense, removeExpense } = useTrips();
  const b = trip.budget;
  const planned = b.expenses.filter((e) => e.status === "planned").reduce((a, e) => a + e.amount, 0);
  const paid = b.expenses.filter((e) => e.status === "paid").reduce((a, e) => a + e.amount, 0);
  const balance = b.limit - planned - paid;
  const fmt = (n: number) => formatMoney(n, b.currency);

  const [desc, setDesc] = useState("");
  const [amount, setAmount] = useState("");
  const [cat, setCat] = useState<BudgetCategory>("food");
  const [status, setStatus] = useState<"planned" | "paid">("planned");
  const amt = parseAmount(amount);
  const valid = desc.trim().length > 0 && amt > 0;

  const byCat = (Object.keys(BUDGET_CATEGORIES) as BudgetCategory[]).map((c) => {
    const list = b.expenses.filter((e) => e.category === c);
    return { c, planned: list.filter((e) => e.status === "planned").reduce((a, e) => a + e.amount, 0), paid: list.filter((e) => e.status === "paid").reduce((a, e) => a + e.amount, 0) };
  });
  const maxCat = Math.max(1, ...byCat.map((x) => x.planned + x.paid));

  return (
    <div className="min-h-dvh pb-16">
      <TripBar trip={trip} />
      <main className="mx-auto max-w-[1100px] px-4 py-6 sm:px-5 sm:py-8">
        <h1 className="font-display text-3xl font-extrabold">Orçamento</h1>
        <p className="mt-1 text-muted">Opcional. Valores são seus — o app não estima preços.</p>

        <section className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="card p-4">
            <Label htmlFor="limit" className="text-muted">
              Orçamento previsto
            </Label>
            <div className="flex gap-2">
              <Input
                id="limit"
                inputMode="decimal"
                className="h-11 font-display text-xl font-extrabold"
                defaultValue={b.limit ? String(b.limit) : ""}
                placeholder="0"
                onBlur={(e) => {
                  const n = parseAmount(e.target.value || "0");
                  if (n >= 0) setBudget(trip.id, { limit: n });
                }}
              />
              <Select aria-label="Moeda" className="h-11 w-[86px]" value={b.currency} onChange={(e) => setBudget(trip.id, { currency: e.target.value })}>
                {CURRENCIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
            </div>
          </div>
          <Kpi label="Gasto planejado" value={fmt(planned)} />
          <Kpi label="Gasto realizado" value={fmt(paid)} />
          <Kpi label="Saldo" value={b.limit ? fmt(balance) : "—"} tone={b.limit ? (balance < 0 ? "danger" : "leaf") : undefined} hint={b.limit ? (balance < 0 ? "acima do previsto" : "disponível") : "defina o previsto"} />
        </section>

        {b.limit > 0 && (
          <div className="mt-4 h-3 overflow-hidden rounded-full bg-ink/[.07]" role="img" aria-label={`Realizado ${fmt(paid)}, planejado ${fmt(planned)} de ${fmt(b.limit)}`}>
            <div className="flex h-full">
              <div className="h-full bg-ink" style={{ width: `${Math.min(100, (paid / b.limit) * 100)}%` }} />
              <div className="h-full bg-ink/35" style={{ width: `${Math.min(100 - Math.min(100, (paid / b.limit) * 100), (planned / b.limit) * 100)}%` }} />
            </div>
          </div>
        )}

        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.3fr]">
          <section className="card p-5">
            <h2 className="font-display text-lg font-bold">Por categoria</h2>
            <ul className="mt-4 space-y-3">
              {byCat.map(({ c, planned: p, paid: d }) => (
                <li key={c}>
                  <div className="flex items-center justify-between text-[13.5px]">
                    <span>
                      {BUDGET_CATEGORIES[c].emoji} {BUDGET_CATEGORIES[c].label}
                    </span>
                    <span className="font-semibold tabular-nums">{fmt(p + d)}</span>
                  </div>
                  <div className="mt-1.5 flex h-2 overflow-hidden rounded-full bg-ink/[.06]">
                    <div style={{ width: `${(d / maxCat) * 100}%`, background: BUDGET_CATEGORIES[c].color }} />
                    <div style={{ width: `${(p / maxCat) * 100}%`, background: BUDGET_CATEGORIES[c].color, opacity: 0.35 }} />
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-4 flex gap-4 text-[12px] text-muted">
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-ink" /> realizado
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-ink/35" /> planejado
              </span>
            </p>
          </section>

          <section className="card p-5">
            <h2 className="font-display text-lg font-bold">Gastos</h2>
            <form
              className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-[1.4fr_1fr_1fr_auto]"
              onSubmit={(e) => {
                e.preventDefault();
                if (!valid) return;
                addExpense(trip.id, { description: desc.trim(), amount: amt, category: cat, status });
                setDesc("");
                setAmount("");
              }}
            >
              <Input className="col-span-2 sm:col-span-1" placeholder="Descrição" value={desc} onChange={(e) => setDesc(e.target.value)} aria-label="Descrição" />
              <Input placeholder="Valor" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} aria-label="Valor" />
              <Select value={cat} onChange={(e) => setCat(e.target.value as BudgetCategory)} aria-label="Categoria">
                {(Object.keys(BUDGET_CATEGORIES) as BudgetCategory[]).map((c) => (
                  <option key={c} value={c}>
                    {BUDGET_CATEGORIES[c].emoji} {BUDGET_CATEGORIES[c].label}
                  </option>
                ))}
              </Select>
              <Button type="submit" disabled={!valid} className="col-span-2 sm:col-span-1">
                <Plus /> Adicionar
              </Button>
              <label className="col-span-2 flex items-center gap-2 text-[13px] text-muted sm:col-span-4">
                <input type="checkbox" checked={status === "paid"} onChange={(e) => setStatus(e.target.checked ? "paid" : "planned")} className="size-4 accent-[rgb(var(--ink))]" />
                Já foi pago
              </label>
            </form>

            {b.expenses.length === 0 ? (
              <EmptyState className="mt-4" icon="💰" title="Nenhum gasto ainda" description="Adicione hospedagem, passagens, ingressos…" />
            ) : (
              <ul className="mt-4 divide-y divide-line">
                {b.expenses.map((e) => (
                  <li key={e.id} className="flex items-center gap-3 py-2.5">
                    <button
                      onClick={() => updateExpense(trip.id, e.id, { status: e.status === "paid" ? "planned" : "paid" })}
                      aria-label={e.status === "paid" ? "Marcar como planejado" : "Marcar como pago"}
                      className={cn("shrink-0", e.status === "paid" ? "text-leaf" : "text-muted")}
                    >
                      {e.status === "paid" ? <CheckCircle2 className="size-5" /> : <Circle className="size-5" />}
                    </button>
                    <span className="text-lg">{BUDGET_CATEGORIES[e.category].emoji}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-semibold">{e.description}</span>
                      <span className="text-[12px] text-muted">
                        {BUDGET_CATEGORIES[e.category].label} · {e.status === "paid" ? "pago" : "planejado"}
                      </span>
                    </span>
                    <span className="font-semibold tabular-nums">{fmt(e.amount)}</span>
                    <button onClick={() => removeExpense(trip.id, e.id)} className="rounded-lg p-1.5 text-muted hover:bg-danger/10 hover:text-danger" aria-label={`Remover ${e.description}`}>
                      <Trash2 className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

function Kpi({ label, value, tone, hint }: { label: string; value: string; tone?: "danger" | "leaf"; hint?: string }) {
  return (
    <div className="card p-4">
      <p className="text-[13px] font-semibold text-muted">{label}</p>
      <p className={cn("mt-1.5 font-display text-2xl font-extrabold tabular-nums", tone === "danger" && "text-danger", tone === "leaf" && "text-leaf")}>{value}</p>
      {hint && <p className="text-[12px] text-muted">{hint}</p>}
    </div>
  );
}
