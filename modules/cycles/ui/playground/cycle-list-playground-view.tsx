"use client";

import React, { useState } from "react";
import { Eye, Monitor, SlidersHorizontal, Smartphone } from "lucide-react";
import type { DataTableRowAction } from "@/components/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import type { CycleListItem } from "@/modules/cycles/models/cycle-list-item.schema";
import { CycleList } from "../components/cycle-list";
import { CycleTable } from "../components/cycle-table";
import { CycleItemActionsDrawer } from "../components/cycle-item-drawer";

type ViewportMode = "desktop" | "mobile";
/** Qual lista de exemplo carregar. Só escolhe os dados: os componentes não recebem contexto. */
type Sample = "recurrence" | "monthly-installment" | "card-installment" | "empty";

const cycle = (overrides: Partial<CycleListItem> & Pick<CycleListItem, "from" | "to" | "title" | "status">): CycleListItem => ({
    dueDate: null,
    amount: 15000,
    paid: 0,
    transferred: null,
    remaining: 15000,
    links: [],
    ...overrides,
});

// Dados de exemplo no próprio playground (sem `infra/mock`, DIR-ARQ-012), no formato que cada mapper de contexto produz.
const SAMPLES: Record<Sample, { label: string; items: CycleListItem[] }> = {
    recurrence: {
        label: "Conta a pagar",
        items: [
            cycle({ from: "2026-09-01", to: "2026-09-30", dueDate: "2026-09-10", title: "Setembro 2026", status: "PAID", amount: 18990, paid: 18990, remaining: 0 }),
            cycle({ from: "2026-10-01", to: "2026-10-31", dueDate: "2026-10-10", title: "Outubro 2026", status: "OVERDUE", amount: 18990, paid: 0, remaining: 18990 }),
            cycle({ from: "2026-11-01", to: "2026-11-30", dueDate: "2026-12-10", title: "Novembro 2026", status: "PARTIAL", amount: 18990, paid: 9000, remaining: 9990 }),
            cycle({ from: "2026-12-01", to: "2026-12-31", dueDate: "2027-01-10", title: "Dezembro 2026", status: "OPEN", amount: 18990, paid: 0, remaining: 18990 }),
            cycle({ from: "2027-01-01", to: "2027-01-31", dueDate: "2027-02-10", title: "Janeiro 2027", status: "PROJECTED", amount: 18990, paid: 0, remaining: 18990 }),
        ],
    },
    "monthly-installment": {
        label: "Parcela mês a mês",
        items: [
            cycle({ from: "2026-10-01", to: "2026-10-31", dueDate: "2026-10-15", title: "Parcela 1 de 10", status: "PAID", amount: 45000, paid: 45000, remaining: 0 }),
            cycle({ from: "2026-11-01", to: "2026-11-30", dueDate: "2026-11-15", title: "Parcela 2 de 10", status: "PENDING", amount: 45000, paid: 0, remaining: 45000 }),
            cycle({ from: "2026-12-01", to: "2026-12-31", dueDate: "2026-12-15", title: "Parcela 3 de 10", status: "OPEN", amount: 45000, paid: 0, remaining: 45000 }),
            cycle({ from: "2027-01-01", to: "2027-01-31", dueDate: "2027-01-15", title: "Parcela 4 de 10", status: "PROJECTED", amount: 45000, paid: 0, remaining: 45000 }),
        ],
    },
    "card-installment": {
        label: "Parcela no cartão",
        items: [
            cycle({
                from: "2026-10-01", to: "2026-10-31", dueDate: "2026-11-05", title: "Parcela 1 de 10", status: "PAID",
                amount: 29990, paid: null, transferred: 29990, remaining: 0,
                links: [{ type: "CREDIT", label: "Fatura", target: { id: 7, name: "Nubank", icon: null, color: null }, period: { from: "2026-10-06", to: "2026-11-05" } }],
            }),
            cycle({
                from: "2026-11-01", to: "2026-11-30", dueDate: "2026-12-05", title: "Parcela 2 de 10", status: "TRANSFERRED",
                amount: 29990, paid: null, transferred: 29990, remaining: 0,
                links: [{ type: "CREDIT", label: "Fatura", target: { id: 7, name: "Nubank", icon: null, color: null }, period: { from: "2026-11-06", to: "2026-12-05" } }],
            }),
            cycle({
                from: "2026-12-01", to: "2026-12-31", dueDate: "2027-01-05", title: "Parcela 3 de 10", status: "PROJECTED",
                amount: 29990, paid: null, transferred: 0, remaining: 29990,
            }),
        ],
    },
    empty: { label: "Vazio", items: [] },
};

const ROW_ACTIONS: DataTableRowAction<CycleListItem>[] = [
    {
        id: "inspect",
        label: "Inspecionar ciclo",
        icon: Eye,
        onClick: ({ item }) => {
            toast.add({ type: "info", title: item.title, description: `${item.from} a ${item.to} · ${item.status}` });
        },
    },
];

export function CycleListPlaygroundView() {
    const [sample, setSample] = useState<Sample>("recurrence");
    const [viewport, setViewport] = useState<ViewportMode>("desktop");
    const [selected, setSelected] = useState<CycleListItem | null>(null);
    const items = SAMPLES[sample].items;

    return (
        <div className="flex flex-col w-full min-h-screen bg-background text-foreground pb-12">
            <div className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-20 px-4 sm:px-6 py-4">
                <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                            <SlidersHorizontal className="size-5 text-primary" />
                            <h1 className="text-lg font-bold tracking-tight">Playground de Ciclos</h1>
                            <Badge variant="outline" className="text-[10px] uppercase">UI Preview</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            Validação visual do contrato <code>CycleListItem</code>: a mesma lista para
                            qualquer contexto, sem saber qual é.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex items-center rounded-lg border border-border p-0.5 bg-muted/40">
                            {(Object.keys(SAMPLES) as Sample[]).map((key) => (
                                <Button
                                    key={key}
                                    type="button"
                                    size="sm"
                                    variant={sample === key ? "secondary" : "ghost"}
                                    className="h-7 text-xs"
                                    onClick={() => {
                                        setSample(key);
                                        setSelected(null);
                                    }}
                                >
                                    {SAMPLES[key].label}
                                </Button>
                            ))}
                        </div>
                        <div className="inline-flex items-center rounded-lg border border-border p-0.5 bg-muted/40">
                            <Button type="button" size="sm" variant={viewport === "desktop" ? "secondary" : "ghost"} className="h-7 text-xs gap-1" onClick={() => setViewport("desktop")}>
                                <Monitor className="size-3.5" /> Desktop
                            </Button>
                            <Button type="button" size="sm" variant={viewport === "mobile" ? "secondary" : "ghost"} className="h-7 text-xs gap-1" onClick={() => setViewport("mobile")}>
                                <Smartphone className="size-3.5" /> Mobile
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 grid gap-6 lg:grid-cols-[1fr_320px]">
                <div className={cn("w-full", viewport === "mobile" && "max-w-sm mx-auto rounded-2xl border border-border overflow-hidden")}>
                    {viewport === "desktop" ? (
                        <CycleTable items={items} rowActions={ROW_ACTIONS} onSelectItem={setSelected} />
                    ) : (
                        <>
                            <CycleList items={items} onSelectItem={setSelected} />
                            <CycleItemActionsDrawer
                                item={selected}
                                actions={ROW_ACTIONS}
                                onOpenChange={(open) => {
                                    if (!open) setSelected(null);
                                }}
                            />
                        </>
                    )}
                </div>
                <pre className="text-[11px] leading-relaxed rounded-xl border border-border bg-muted/30 p-3 overflow-auto max-h-[70vh]">
                    {selected ? JSON.stringify(selected, null, 2) : "Toque num ciclo para ver o item do contrato."}
                </pre>
            </div>
        </div>
    );
}
