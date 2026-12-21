"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { recurrenceHref } from "@/lib/routes";
import { useModalHref } from "@/hooks/use-modal-href";
import { useConfirmAction, type ConfirmActionMessages } from "@/hooks/use-confirm-action";
import { archiveRecurrenceAction } from "@/features/archive-recurrence/actions/archive-recurrence.action";
import { useRecurrenceStatusActions } from "@/modules/recurrences/ui/hooks/use-recurrence-status-actions";
import { filterRecurrences } from "@/modules/recurrences/infra/mock/recurrences.mock";
import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import { useRecurrenceFilters } from "@/features/recurrences-overview/hooks/use-recurrence-filters";
import type { RecurrenceActionContext } from "@/domain/recurrences/ui/blocks/recurrence-drawer";

/**
 * Hook compartilhado entre as visões Desktop e Mobile para filtragem e ações da listagem.
 */
const ARCHIVE_MESSAGES: ConfirmActionMessages<{ id: number; name: string }> = {
    successTitle: "Recorrência arquivada",
    successDescription: (item) => `A recorrência "${item.name}" foi arquivada com sucesso.`,
    errorTitle: "Erro ao arquivar recorrência",
};

export function useRecurrenceOverviewShared(rawData: RecurrenceSummary[]) {
    const router = useRouter();
    const modalHref = useModalHref();
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const {
        filters,
        activeFilterCount,
        hasAnyFilter,
        activeFilterBadges,
        applyFilters,
        clearFilters,
        clearAllFilters,
    } = useRecurrenceFilters();

    const filteredItems = useMemo(
        () => filterRecurrences(rawData, filters),
        [rawData, filters]
    );

    const { setActive } = useRecurrenceStatusActions();

    const { context: archiveContext, open: onArchive } = useConfirmAction<{ id: number; name: string }>({
        action: (recurrence) => archiveRecurrenceAction({ id: recurrence.id }),
        messages: ARCHIVE_MESSAGES,
    });

    const onAddClick = () => {
        router.push("/recurrences/create");
    };

    const actionsMenuContext = useMemo<RecurrenceActionContext>(
        () => ({
            onView: (recurrence) => {
                router.push(recurrenceHref(recurrence.id));
            },
            onAdjustAmount: (recurrence) => {
                router.push(modalHref(`${recurrenceHref(recurrence.id)}/adjust-amount`));
            },
            onAdjustDeadlines: (recurrence) => {
                router.push(modalHref(`${recurrenceHref(recurrence.id)}/adjust-deadlines`));
            },
            onActivate: (recurrence) => {
                void setActive(recurrence.id, recurrence.name, true);
            },
            onDeactivate: (recurrence) => {
                void setActive(recurrence.id, recurrence.name, false);
            },
            onArchive: (recurrence) => {
                onArchive({ id: recurrence.id, name: recurrence.name });
            },
            onEdit: (recurrence) => {
                router.push(modalHref(`${recurrenceHref(recurrence.id)}/edit`));
            },
        }),
        [router, modalHref, setActive, onArchive]
    );

    return {
        filteredItems,
        actionsMenuContext,
        archiveContext,
        onAddClick,
        filters,
        activeFilterCount,
        hasAnyFilter,
        activeFilterBadges,
        applyFilters,
        clearFilters,
        clearAllFilters,
        isFilterOpen,
        setIsFilterOpen,
    };
}

