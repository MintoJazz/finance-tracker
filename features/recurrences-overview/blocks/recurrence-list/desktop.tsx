"use client";

import { FilterBarDesktop } from "@/components/filters";
import { RECURRENCE_LIST_COMMANDS } from "@/features/recurrences-overview/commands/list";
import { RECURRENCE_SEARCH_PLACEHOLDER } from "@/features/recurrences-overview/components/filters";
import { RecurrenceTable } from "@/features/recurrences-overview/components/recurrence-table";
import type { RecurrenceListDesktopSlice } from "./types";

export function RecurrenceListDesktop({ list }: { list: RecurrenceListDesktopSlice }) {
    const { data, filters } = list;

    return (
        <>
            <FilterBarDesktop {...filters} searchPlaceholder={RECURRENCE_SEARCH_PLACEHOLDER} />

            <RecurrenceTable
                {...list.paginationContext}
                data={data}
                actions={RECURRENCE_LIST_COMMANDS}
                actionContext={list.context}
                isRowActive={list.isInPanel}
                hasFilters={filters.hasAny}
                onClearFilters={filters.clear}
            />

            <p className="text-xs text-muted-foreground">
                Mostrando {data.data.length} de {data.unfilteredTotal} recorrências
            </p>
        </>
    );
}
