"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { AmountSpan } from "@/components/amount-span";
import { STATUS_TEXT_TONE_CLASSES } from "@/components/status-pill";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import {
    getInstallmentStatus,
    getRemainingAmount,
    isInstallmentPaid,
} from "@/domain/installments/core/installment-status";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { getInstallmentSourceLabel } from "@/domain/installments/ui/themes/installment";
import { InstallmentAvatar } from "@/domain/installments/ui/components/installment-avatar";
import { InstallmentStatusText } from "@/domain/installments/ui/components/installment-status-badge";

export const INSTALLMENT_COLUMNS: ColumnDef<InstallmentSummary>[] = [
    {
        id: "description",
        header: "Descrição",
        accessorKey: "description",
        cell: ({ row }) => {
            const item = row.original;
            return (
                <div className="flex max-w-64 items-center gap-3 min-w-0">
                    <InstallmentAvatar item={item} size="md" />
                    <div className="flex flex-col min-w-0">
                        <span
                            className={cn(
                                "truncate font-medium text-foreground",
                                isInstallmentPaid(item) && "text-muted-foreground"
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
            const item = row.original;
            const source = getInstallmentSourceLabel(item);
            return (
                <div className="flex max-w-48 flex-col items-start min-w-0">
                    <span
                        className={cn("max-w-full truncate", isInstallmentPaid(item) && "text-muted-foreground")}
                        title={source}
                    >
                        {source}
                    </span>
                    <span className="truncate text-xs text-muted-foreground tabular-nums">
                        {item.paidInstallments} de {item.totalInstallments} parcelas
                    </span>
                </div>
            );
        },
    },
    {
        id: "nextDueDate",
        header: "Vencimento",
        accessorKey: "nextDueDate",
        cell: ({ row }) => {
            const item = row.original;
            return (
                <div className="flex flex-col items-start min-w-0">
                    <span
                        className={cn(
                            "truncate tabular-nums",
                            getInstallmentStatus(item) === "OVERDUE" && STATUS_TEXT_TONE_CLASSES.danger,
                            getInstallmentStatus(item) === "PAID" && "text-muted-foreground"
                        )}
                    >
                        {item.nextDueDate ? formatCivilDate(item.nextDueDate) : "Sem vencimento"}
                    </span>
                    <InstallmentStatusText item={item} />
                </div>
            );
        },
    },
    {
        id: "installmentAmount",
        header: () => <div className="text-right">Parcela</div>,
        accessorKey: "installmentAmount",
        cell: ({ row }) => {
            const item = row.original;
            const paid = isInstallmentPaid(item);
            const remaining = getRemainingAmount(item);
            return (
                <div className="flex flex-col items-end min-w-0">
                    <AmountSpan
                        className="text-right"
                        amount={item.installmentAmount}
                        isNegative={!paid}
                        isCancelled={paid}
                    />
                    {!paid && remaining > 0 && (
                        <span className="truncate text-xs text-muted-foreground tabular-nums">
                            Restam {formatMoney(remaining)}
                        </span>
                    )}
                </div>
            );
        },
    },
];
