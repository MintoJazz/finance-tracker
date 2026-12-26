"use client";

import * as React from "react";
import { Pencil } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EntityIcon } from "@/components/entity-avatar";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { SummaryCard, SummaryRow, SummaryValue } from "../../core/summary";

function ValueView({ value }: { value: SummaryValue | null }) {
    if (!value) return <span className="text-xs font-normal text-muted-foreground">—</span>;
    if (value.kind === "money") return <span className="font-mono text-sm font-bold tabular-nums text-foreground">{formatMoney(value.cents)}</span>;
    if (value.kind === "date") return <span className="text-xs font-medium text-foreground">{formatCivilDate(value.iso)}</span>;
    return <span className="block truncate text-xs font-semibold text-foreground">{value.text}</span>;
}

function RowView({ row, onEdit, footer }: { row: SummaryRow; onEdit?: (stepId: string) => void; footer?: boolean }) {
    return (
        <div className={cn("flex min-w-0 items-center justify-between gap-3 px-3.5 py-2 text-xs", footer ? "bg-muted/30 font-semibold" : "hover:bg-muted/20")}>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-[11px] font-medium text-muted-foreground">{row.label}</span>
                <ValueView value={row.value} />
            </div>
            {row.stepId && onEdit && !footer && (
                <Button type="button" variant="ghost" size="icon-xs" className="size-7 shrink-0 text-muted-foreground" aria-label={`Editar ${row.label}`} onClick={() => onEdit(row.stepId!)}>
                    <Pencil className="size-3.5" />
                </Button>
            )}
        </div>
    );
}

const TONE: Record<NonNullable<SummaryCard["badge"]>["tone"], { badge: string; icon: string }> = {
    danger: { badge: "border-destructive/30 bg-destructive/10 text-destructive", icon: "bg-destructive/10 text-destructive" },
    success: { badge: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400", icon: "bg-emerald-500/10 text-emerald-500" },
    neutral: { badge: "border-primary/30 bg-primary/10 text-primary", icon: "bg-primary/10 text-primary" },
};

/** Um cartão da revisão. Só desenha o que recebe; a regra do que mostrar é do `core` e das extensões. */
export function SummaryCardView({ card, onEdit }: { card: SummaryCard; onEdit?: (stepId: string) => void }) {
    const tone = TONE[card.badge?.tone ?? "neutral"];

    return (
        <div className="divide-y divide-border/50 overflow-hidden rounded-xl border border-border/70 bg-card/60 shadow-xs">
            <div className="flex items-center justify-between gap-3 bg-muted/20 px-3.5 py-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                    <div className={cn("flex size-7 shrink-0 items-center justify-center rounded-lg", tone.icon)}>
                        <EntityIcon name={card.icon} className="size-4 shrink-0" />
                    </div>
                    <span className="truncate text-xs font-semibold text-foreground sm:text-sm">{card.title}</span>
                </div>
                {card.badge && (
                    <Badge variant="outline" className={cn("h-4.5 shrink-0 px-1.5 py-0 text-[10px] font-semibold", tone.badge)}>
                        {card.badge.label}
                    </Badge>
                )}
            </div>
            <div className="divide-y divide-border/40">
                {card.rows.map((row) => (
                    <RowView key={row.id} row={row} onEdit={onEdit} />
                ))}
            </div>
            {card.footer && card.footer.length > 0 && (
                <div className="divide-y divide-border/40 bg-muted/30">
                    {card.footer.map((row) => (
                        <RowView key={row.id} row={row} footer />
                    ))}
                </div>
            )}
        </div>
    );
}
