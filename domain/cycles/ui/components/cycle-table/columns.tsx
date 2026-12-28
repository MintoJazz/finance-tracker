"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { STATUS_TEXT_TONE_CLASSES } from "@/components/status-pill";
import { formatCivilDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { AccountLinksInline } from "@/domain/movements/ui/references/account-links/inline";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { CycleAmounts } from "../cycle-list/amounts";
import { CycleAvatar, CycleStatusText } from "../cycle-list/item";

/**
 * Colunas da lista de ciclos: as mesmas para qualquer contexto (DIR-FE-021). O título identifica
 * a linha, como no extrato; subtítulo, vencimento e contas ligadas são o apoio. As larguras são
 * fixas, para as colunas se alinharem entre tabelas da mesma tela.
 */
export function createCycleColumns(titleHeader = "Ciclo"): ColumnDef<CycleListItem>[] {
    return [
        {
            id: "dueDate",
            header: "Vencimento",
            meta: { width: "25%" },
            cell: ({ row }) => {
                const item = row.original;
                return (
                    <div className="flex flex-col items-start gap-0.5 min-w-0 py-0.5">
                        <span
                            className={cn(
                                "truncate tabular-nums",
                                item.status === "OVERDUE"
                                    ? STATUS_TEXT_TONE_CLASSES.danger
                                    : ""
                            )}
                        >
                            {item.dueDate ? `${formatCivilDate(item.dueDate)}` : "Sem vencimento"}
                        </span>
                        <CycleStatusText item={item} />
                    </div>
                );
            },
        },
        {
            id: "cycle",
            header: titleHeader,
            meta: { width: "50%" },
            cell: ({ row }) => {
                const item = row.original;
                return (
                    <div className="flex items-center gap-3 min-w-0 py-0.5">
                        <span className="shrink-0">
                            <CycleAvatar item={item} />
                        </span>
                        <div className="flex flex-col min-w-0">
                            <span
                                className={cn(
                                    "truncate font-medium text-sm text-foreground",
                                    item.status === "PROJECTED" &&
                                        "text-muted-foreground/80 italic font-normal"
                                )}
                                title={item.title}
                            >
                                {item.title}
                            </span>
                            {item.subtitle && (
                                <span
                                    className="truncate text-xs text-muted-foreground tabular-nums"
                                    title={item.subtitle}
                                >
                                    {item.subtitle}
                                </span>
                            )}
                            <AccountLinksInline links={item.links} />
                        </div>
                    </div>
                );
            },
        },
        {
            id: "amount",
            header: () => <div className="text-right">Valor</div>,
            meta: { width: "25%" },
            cell: ({ row }) => (
                <CycleAmounts item={row.original} className="py-0.5" />
            ),
        },
    ];
}
