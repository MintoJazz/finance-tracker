"use client";

import * as React from "react";
import { ActionsDrawer } from "@/components/actions/drawer";
import {
    EntityHeader,
    EntityHeaderContent,
    EntityHeaderDescription,
    EntityHeaderMedia,
    EntityHeaderTitle,
} from "@/components/entity-header";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { Action } from "@/types/actions.types";
import type { CycleListItem } from "@/modules/cycles/models/cycle-list-item.schema";
import {
    CYCLE_STATUS_THEME,
    resolveRelatedLabel,
    STATUS_BADGE_CLASSES,
    STATUS_TEXT_CLASSES,
} from "../../themes/cycle-status";

export interface CycleItemActionsDrawerProps<TContext = unknown> {
    item: CycleListItem | null;
    /** Ações por ciclo, de quem usa a lista. Sem ações, a gaveta mostra só o resumo. */
    actions?: Action<{ item: CycleListItem } & TContext>[];
    context?: TContext;
    /** Rótulo do valor principal no vocabulário de quem usa (ex.: "Valor previsto"). */
    amountLabel?: string;
    onOpenChange: (open: boolean) => void;
}

/**
 * Gaveta do ciclo tocado na lista (mobile). O cabeçalho é o resumo completo do ciclo:
 * o que a linha omite para não crescer na vertical aparece aqui (DIR-UX-011).
 */
export function CycleItemActionsDrawer<TContext = unknown>({
    item,
    actions = [],
    context,
    amountLabel,
    onOpenChange,
}: CycleItemActionsDrawerProps<TContext>) {
    const itemContext = React.useMemo(
        () => (item ? ({ ...context, item } as { item: CycleListItem } & TContext) : undefined),
        [item, context]
    );

    return (
        <ActionsDrawer
            open={Boolean(item)}
            onOpenChange={onOpenChange}
            actions={itemContext ? actions : []}
            context={itemContext}
            header={item ? <CycleItemSummary item={item} amountLabel={amountLabel} /> : null}
        />
    );
}

function SummaryValue({ label, value, align = "left" }: { label: string; value: number; align?: "left" | "right" }) {
    return (
        <div className={cn("flex flex-col min-w-0", align === "right" && "text-right")}>
            <span className="text-xs text-muted-foreground">{label}</span>
            <span className="text-sm font-medium font-mono tabular-nums text-foreground [overflow-wrap:anywhere]">
                {formatMoney(value)}
            </span>
        </div>
    );
}

function SummaryLine({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-muted-foreground shrink-0">{label}</span>
            <span className="text-xs text-foreground text-right [overflow-wrap:anywhere]">{value}</span>
        </div>
    );
}

/**
 * Resumo do ciclo na gaveta. Componente próprio, com a mesma linguagem visual do resumo
 * da fatura (valor principal em destaque, barra de pagamento, valores secundários em grade
 * e linhas de período), para o ciclo parecer o mesmo em qualquer lugar.
 */
export function CycleItemSummary({ item, amountLabel = "Valor" }: { item: CycleListItem; amountLabel?: string }) {
    const theme = CYCLE_STATUS_THEME[item.status];
    const StatusIcon = theme.icon;
    const isOverdue = item.status === "OVERDUE";
    // Pago e transferido nunca se somam (DIR-DOM-036): a barra mede só o pago, quando ele se aplica.
    const paidPercent =
        item.paid !== null && item.amount > 0 ? Math.min(100, Math.max(0, (item.paid / item.amount) * 100)) : null;
    const secondary: { label: string; value: number }[] = [];
    if (item.paid !== null) secondary.push({ label: "Pago", value: item.paid });
    if (item.transferred !== null) secondary.push({ label: "Transferido", value: item.transferred });
    secondary.push({ label: "Em aberto", value: item.remaining });

    return (
        <div className="flex flex-col gap-2.5">
            <EntityHeader>
                <EntityHeaderMedia>
                    <span
                        className={cn(
                            "flex size-11 items-center justify-center rounded-full border",
                            STATUS_BADGE_CLASSES[theme.tone]
                        )}
                    >
                        <StatusIcon className="size-5" aria-hidden />
                    </span>
                </EntityHeaderMedia>
                <EntityHeaderContent>
                    <EntityHeaderTitle>{item.title}</EntityHeaderTitle>
                    <EntityHeaderDescription className="flex items-center gap-1.5 mt-0.5">
                        <span className={STATUS_TEXT_CLASSES[theme.tone]}>{theme.label}</span>
                        <span>•</span>
                        <span className={cn(isOverdue && STATUS_TEXT_CLASSES.destructive)}>
                            {item.dueDate ? `Venc. ${formatCivilDate(item.dueDate)}` : "Sem vencimento"}
                        </span>
                    </EntityHeaderDescription>
                </EntityHeaderContent>
            </EntityHeader>

            <section
                aria-label="Resumo do ciclo"
                className="rounded-xl border border-border bg-card/60 shadow-xs px-4 pt-3.5 pb-3 flex flex-col"
            >
                <span className="text-xs text-muted-foreground">{amountLabel}</span>
                <span
                    className={cn(
                        "text-2xl font-medium font-mono tabular-nums text-foreground [overflow-wrap:anywhere] leading-tight",
                        item.status === "PROJECTED" && "text-muted-foreground"
                    )}
                >
                    {formatMoney(item.amount)}
                </span>

                {paidPercent !== null ? (
                    <div className="h-1.5 w-full rounded-full bg-muted my-3 overflow-hidden">
                        <div className="h-full rounded-full bg-emerald-500" style={{ width: `${paidPercent}%` }} />
                    </div>
                ) : (
                    <div className="h-3" />
                )}

                <div
                    className="grid gap-3"
                    style={{ gridTemplateColumns: `repeat(${secondary.length}, minmax(0, 1fr))` }}
                >
                    {secondary.map((value, index) => (
                        <SummaryValue
                            key={value.label}
                            label={value.label}
                            value={value.value}
                            align={index === secondary.length - 1 && index > 0 ? "right" : "left"}
                        />
                    ))}
                </div>

                <div className="border-t border-border/40 mt-3 pt-2.5 flex flex-col gap-1.5">
                    <SummaryLine label="Período" value={`${formatCivilDate(item.from)} a ${formatCivilDate(item.to)}`} />
                    {item.related && <SummaryLine label="Relacionado" value={resolveRelatedLabel(item.related)} />}
                </div>
            </section>
        </div>
    );
}
