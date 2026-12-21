"use client";

import { MobileList } from "@/components/mobile-list";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { Page } from "@/types/pagination.types";
import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import {
    RecurrenceActionsDrawer,
    type RecurrenceActionContext,
} from "@/domain/recurrences/ui/blocks/recurrence-drawer";
import EmptyRecurrenceList from "@/features/recurrences-overview/components/empty-recurrence-list";
import RecurrenceListItem from "@/domain/recurrences/ui/components/recurrence-row";

interface Props {
    data: Page<RecurrenceSummary> | RecurrenceSummary[];
    actionContext: RecurrenceActionContext;
    hasFilters?: boolean;
    onClearFilters?: () => void;
    className?: string;
}

export default function RecurrenceList({
    data,
    actionContext,
    hasFilters = false,
    onClearFilters,
    className,
}: Props) {
    const items = Array.isArray(data) ? data : data.data;
    const [activeRecurrence, setActiveRecurrence] =
        useState<RecurrenceSummary | null>(null);

    if (items.length === 0) {
        return (
            <div className={cn("px-4", className)}>
                <EmptyRecurrenceList
                    hasFilters={hasFilters}
                    onClearFilters={onClearFilters}
                />
            </div>
        );
    }

    return (
        <MobileList className={className}>
            {items.map((recurrence) => (
                <RecurrenceListItem
                    key={recurrence.id}
                    recurrence={recurrence}
                    onSelect={() => setActiveRecurrence(recurrence)}
                />
            ))}

            <RecurrenceActionsDrawer
                open={Boolean(activeRecurrence)}
                onOpenChange={(open) => {
                    if (!open) setActiveRecurrence(null);
                }}
                recurrence={activeRecurrence}
                context={actionContext}
                trigger={null}
            />
        </MobileList>
    );
}

