"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { AmountSpan } from "@/components/amount-span";
import { STATUS_TEXT_TONE_CLASSES } from "@/components/status-pill";
import { cn } from "@/lib/utils";
import { getRecurrenceStatus } from "@/domain/recurrences/core/recurrence-status";
import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import {
    formatRecurrenceDue,
    formatRecurrenceFrequency,
} from "@/domain/recurrences/ui/themes/recurrence";
import { RecurrenceAvatar } from "@/domain/recurrences/ui/components/recurrence-avatar";
import { RecurrenceStatusText } from "@/domain/recurrences/ui/components/recurrence-status-badge";

export const RECURRENCE_COLUMNS: ColumnDef<RecurrenceSummary>[] = [
    {
        id: "name",
        header: "Nome",
        accessorKey: "name",
        cell: ({ row }) => {
            const item = row.original;
            return (
                <div className="flex max-w-72 items-center gap-3 min-w-0">
                    <RecurrenceAvatar item={item} size="md" />
                    <div className="flex flex-col min-w-0">
                        <span
                            className={cn(
                                "truncate font-medium text-foreground",
                                !item.isActive && "text-muted-foreground"
                            )}
                            title={item.name}
                        >
                            {item.name}
                        </span>
                        <span className="truncate text-xs text-muted-foreground">
                            {item.category?.name ?? "Sem categoria"}
                        </span>
                    </div>
                </div>
            );
        },
    },
    {
        id: "payment",
        header: "Pagamento",
        cell: ({ row }) => {
            const { paymentMethod, isActive } = row.original;
            if (!paymentMethod) return <span className="text-muted-foreground">Sem meio definido</span>;
            return (
                <div className="flex max-w-48 flex-col items-start min-w-0">
                    <span className={cn("max-w-full truncate", !isActive && "text-muted-foreground")} title={paymentMethod.name}>
                        {paymentMethod.name}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                        {paymentMethod.kind === "CREDIT" ? "Cartão de crédito" : "Carteira"}
                    </span>
                </div>
            );
        },
    },
    {
        id: "dueDay",
        header: "Vencimento",
        accessorKey: "dueDay",
        cell: ({ row }) => {
            const item = row.original;
            return (
                <div className="flex flex-col items-start min-w-0">
                    <span
                        className={cn(
                            "truncate tabular-nums",
                            getRecurrenceStatus(item) === "OVERDUE" && STATUS_TEXT_TONE_CLASSES.danger,
                            !item.isActive && "text-muted-foreground"
                        )}
                    >
                        {formatRecurrenceDue(item)}
                    </span>
                    <RecurrenceStatusText item={item} />
                </div>
            );
        },
    },
    {
        id: "currentAmount",
        header: () => <div className="text-right">Valor</div>,
        accessorKey: "currentAmount",
        cell: ({ row }) => {
            const { currentAmount, direction, isActive } = row.original;
            return (
                <div className="flex flex-col items-end min-w-0">
                    <AmountSpan
                        className="text-right"
                        amount={currentAmount}
                        isPositive={isActive && direction === "CREDIT"}
                        isNegative={isActive && direction === "DEBIT"}
                        isCancelled={!isActive}
                    />
                    <span className="truncate text-xs text-muted-foreground">
                        {formatRecurrenceFrequency(row.original)}
                    </span>
                </div>
            );
        },
    },
];

