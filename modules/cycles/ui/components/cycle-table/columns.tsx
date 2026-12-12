"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { formatCivilDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { resolveLinkText } from "@/modules/movements/ui";
import type { CycleListItem } from "@/modules/cycles/models/cycle-list-item.schema";
import { STATUS_TEXT_CLASSES } from "../../themes/cycle-status";
import { CycleAmounts } from "../cycle-list/amounts";
import { CycleStatusText } from "../cycle-list/status";

export const CYCLE_COLUMNS: ColumnDef<CycleListItem>[] = [
    {
        id: "validity",
        header: "Vigência",
        cell: ({ row }) => {
            const { from, to, dueDate, status, links } = row.original;
            return (
                <div className="flex flex-col min-w-0 py-0.5">
                    <span className="truncate font-medium text-sm text-foreground">
                        {formatCivilDate(from)} a {formatCivilDate(to)}
                    </span>
                    <span
                        className={cn(
                            "truncate text-xs text-muted-foreground tabular-nums",
                            status === "OVERDUE" && STATUS_TEXT_CLASSES.destructive
                        )}
                    >
                        {dueDate ? `Venc. ${formatCivilDate(dueDate)}` : "Sem vencimento"}
                        {links.map((link) => ` · ${resolveLinkText(link)}`)}
                    </span>
                </div>
            );
        },
    },
    {
        id: "cycle",
        header: "Ciclo",
        cell: ({ row }) => {
            const { title, status } = row.original;
            const isProjected = status === "PROJECTED";
            return (
                <div className="flex flex-col min-w-0 py-0.5">
                    <span
                        className={cn(
                            "truncate font-medium text-sm text-foreground",
                            isProjected && "text-muted-foreground/80 italic font-normal"
                        )}
                        title={title}
                    >
                        {title}
                    </span>
                    <CycleStatusText status={status} className="text-xs text-muted-foreground" />
                </div>
            );
        },
    },
    {
        id: "amount",
        header: () => <div className="text-right">Valor</div>,
        cell: ({ row }) => <CycleAmounts item={row.original} className="py-0.5" />,
    },
];
