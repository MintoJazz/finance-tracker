import React from "react";
import { Badge } from "@/components/ui/badge";
import { StatusPill } from "@/components/status-pill";
import { cn } from "@/lib/utils";
import {
    type RecurrenceItemStatus,
    type RecurrenceSummary,
} from "@/domain/recurrences/models/recurrence.schema";
import { getRecurrenceStatus } from "@/domain/recurrences/core/recurrence-status";
import { RECURRENCE_STATUS_THEMES } from "@/modules/recurrences/ui/themes/recurrence.themes";

export interface RecurrenceStatusBadgeProps {
    item?: Pick<RecurrenceSummary, "isActive" | "isOverdue"> & {
        status?: RecurrenceItemStatus;
    };
    status?: RecurrenceItemStatus;
    className?: string;
}

export function RecurrenceStatusBadge({
    item,
    status: explicitStatus,
    className,
}: RecurrenceStatusBadgeProps) {
    const status = explicitStatus ?? (item ? getRecurrenceStatus(item) : null);

    if (!status || status === "ACTIVE") {
        return null;
    }

    const theme = RECURRENCE_STATUS_THEMES[status];
    if (!theme) {
        return null;
    }

    return (
        <Badge
            variant="outline"
            className={cn(theme.badgeClassName, className)}
        >
            {theme.label}
        </Badge>
    );
}


type StatusInput = Pick<RecurrenceSummary, "isActive" | "isOverdue"> & {
    status?: RecurrenceItemStatus;
};

/** "Ativa" é o normal e não ganha etiqueta: só a exceção aparece. */
export function hasRecurrenceStatusPill(item: StatusInput): boolean {
    return getRecurrenceStatus(item) !== "ACTIVE";
}

/** Etiqueta compacta da situação (lista mobile e gaveta). */
export function RecurrenceStatusPill({ item }: { item: StatusInput }) {
    const status = getRecurrenceStatus(item);
    if (status === "ACTIVE") return null;
    const theme = RECURRENCE_STATUS_THEMES[status];
    return <StatusPill tone={theme.tone}>{theme.label}</StatusPill>;
}
