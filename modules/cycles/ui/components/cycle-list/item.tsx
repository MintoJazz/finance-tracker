"use client";

import React from "react";
import { Calendar } from "lucide-react";
import {
    ListItem,
    ListItemContent,
    ListItemFooter,
    ListItemFooterInfo,
    ListItemFooterLeft,
    ListItemFooterRight,
    ListItemHeader,
    ListItemSubtitle,
    ListItemTitle,
} from "@/components/list-item";
import { formatCivilDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { CycleListItem } from "@/modules/cycles/models/cycle-list-item.schema";
import { resolveRelatedLabel, STATUS_TEXT_CLASSES } from "../../themes/cycle-status";
import { AmountSpan } from "@/components/amount-span";
import { CycleStatusText } from "./status";

export interface CycleListRowProps {
    item: CycleListItem;
    onSelect?: () => void;
    className?: string;
}

export function CycleListRow({ item, onSelect, className }: CycleListRowProps) {
    const isProjected = item.status === "PROJECTED";
    const isOverdue = item.status === "OVERDUE";

    return (
        <ListItem onSelect={onSelect} className={cn(isProjected && "opacity-80 italic", className)}>
            <ListItemHeader>
                <ListItemContent>
                    <ListItemTitle>
                        <span
                            className={cn(
                                "truncate font-medium text-foreground text-sm",
                                isProjected && "font-normal"
                            )}
                            title={item.title}
                        >
                            {item.title}
                        </span>
                    </ListItemTitle>
                    <ListItemSubtitle>
                        {formatCivilDate(item.from)} a {formatCivilDate(item.to)}
                        {item.related && ` · ${resolveRelatedLabel(item.related)}`}
                    </ListItemSubtitle>
                </ListItemContent>
            </ListItemHeader>

            <ListItemFooter>
                <ListItemFooterLeft>
                    <ListItemFooterInfo icon={Calendar}>
                        <span className={cn(isOverdue && STATUS_TEXT_CLASSES.destructive)}>
                            {item.dueDate ? `Venc. ${formatCivilDate(item.dueDate)}` : "Sem vencimento"}
                        </span>
                    </ListItemFooterInfo>
                    <CycleStatusText status={item.status} className="text-xs" />
                </ListItemFooterLeft>

                <ListItemFooterRight>
                    {/* Só o valor principal: pago e transferido ficam no resumo da gaveta (DIR-UX-011). */}
                    <AmountSpan amount={item.amount} isCancelled={isProjected} />
                </ListItemFooterRight>
            </ListItemFooter>
        </ListItem>
    );
}
