"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { recurrenceHref } from "@/lib/routes";
import { useModalHref } from "@/hooks/use-modal-href";
import { toast } from "@/components/ui/toast";
import { useConfirmAction, type ConfirmActionMessages } from "@/hooks/use-confirm-action";
import { restoreRecurrenceAction } from "@/modules/recurrences/ui/actions/restore-recurrence.action";
import { archiveRecurrenceAction } from "@/modules/recurrences/ui/actions/archive-recurrence.action";
import { useRecurrenceStatusActions } from "@/modules/recurrences/ui/hooks/use-recurrence-status-actions";
import { useBreadcrumbLabel } from "@/components/header";
import type {
    RecurrenceProfileInput,
    RecurrenceProfileMobileProps,
} from "../types";
import { useRecurrenceProfileData } from "../hooks/use-recurrence-profile-data";
import { useRecurrenceCyclesData } from "../hooks/use-recurrence-cycles-data";
import { useRecurrenceCycleFilters } from "@/modules/recurrences/ui/hooks/use-recurrence-cycle-filters";
import type { RecurrenceCycleActionContext } from "@/modules/recurrences/ui/menu-actions";

const ARCHIVE_MESSAGES: ConfirmActionMessages<{ id: number; name: string }> = {
    successTitle: "Recorrência arquivada",
    successDescription: (item) => `A recorrência "${item.name}" foi arquivada com sucesso.`,
    errorTitle: "Erro ao arquivar recorrência",
};

const RESTORE_MESSAGES: ConfirmActionMessages<{ id: number; name: string }> = {
    successTitle: "Recorrência desarquivada",
    successDescription: (item) => `A recorrência "${item.name}" foi desarquivada com sucesso.`,
    errorTitle: "Erro ao desarquivar recorrência",
};

export function useRecurrenceProfileMobile({
    balanceId,
    profile: initialProfile,
    initialCyclesData,
}: RecurrenceProfileInput): RecurrenceProfileMobileProps {
    const [isVisible, setIsVisible] = useState(true);
    const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
    const [isRecurrenceActionsOpen, setIsRecurrenceActionsOpen] = useState(false);

    // 1. Perfil da Recorrência
    const {
        profile,
        isLoadingProfile,
        profileError,
        reloadProfile,
    } = useRecurrenceProfileData(balanceId, initialProfile);

    // Atualiza dinamicamente o breadcrumb
    useBreadcrumbLabel("recurrenceProfile", profile?.name);

    // 2. Filtros na URL (offset, status, includeProjected, from, to)
    const {
        filters,
        activeFilterCount,
        hasAnyFilter,
        activeFilterBadges,
        dateRange,
        applyFilters,
        onSelectDateRange,
        onResetDateRange,
        onNavigateOffset,
        onPrevHorizon,
        onNextHorizon,
        clearFilters,
    } = useRecurrenceCycleFilters();

    // 3. Ciclos da recorrência
    const {
        horizon,
        cycles,
        isLoadingCycles,
        cyclesError,
    } = useRecurrenceCyclesData({
        balanceId,
        filters,
        initialData: initialCyclesData,
    });

    // 4. Ações
    const actionContext = useMemo<RecurrenceCycleActionContext>(
        () => ({
            onViewCycle: (cycle) => {
                toast.add({
                    type: "info",
                    title: cycle.title,
                    description: `Período: ${cycle.from} a ${cycle.to}.`,
                });
            },
            onSettleCycle: (cycle) => {
                toast.add({
                    type: "info",
                    title: `Liquidar ${cycle.title}`,
                    description:
                        "O registro de quitação/baixa do ciclo estará disponível em breve.",
                });
            },
        }),
        []
    );

    const router = useRouter();
    const modalHref = useModalHref();

    const onAdjustAmount = () => {
        router.push(modalHref(`${recurrenceHref(balanceId)}/adjust-amount`));
    };

    const onAdjustDeadlines = () => {
        router.push(modalHref(`${recurrenceHref(balanceId)}/adjust-deadlines`));
    };

    const onEditRecurrence = () => {
        router.push(modalHref(`${recurrenceHref(balanceId)}/edit`));
    };

    const { setActive } = useRecurrenceStatusActions(reloadProfile);

    const onToggleActiveRecurrence = () => {
        if (!profile) return;
        void setActive(balanceId, profile.name, !profile.isActive);
    };

    const { context: archiveContext, open: onArchive } = useConfirmAction<{ id: number; name: string }>({
        action: (recurrence) => archiveRecurrenceAction({ id: recurrence.id }),
        messages: ARCHIVE_MESSAGES,
        onSuccess: () => router.replace("/recurrences"),
    });
    const { context: restoreContext, open: onRestore } = useConfirmAction<{ id: number; name: string }>({
        action: (recurrence) => restoreRecurrenceAction({ id: recurrence.id }),
        messages: RESTORE_MESSAGES,
        onSuccess: async () => {
            router.refresh();
            await reloadProfile();
        },
    });

    const onRestoreRecurrence = () => {
        if (!profile) return;
        onRestore({ id: profile.id, name: profile.name });
    };

    const onArchiveRecurrence = () => {
        if (!profile) return;
        onArchive({ id: profile.id, name: profile.name });
    };

    const onOpenRecurrenceActions = () => {
        setIsRecurrenceActionsOpen(true);
    };

    const onSelectCycle = (cycle: (typeof cycles)[number]) => {
        toast.add({
            type: "info",
            title: cycle.title,
            description: `Vencimento: ${cycle.dueDate}. Status: ${cycle.status}.`,
        });
    };

    return {
        profile,
        isLoadingProfile,
        profileError,
        reloadProfile,
        horizon,
        cycles,
        isLoadingCycles,
        cyclesError,
        filters,
        activeFilterCount,
        hasAnyFilter,
        activeFilterBadges,
        dateRange,
        applyFilters,
        onSelectDateRange,
        onResetDateRange,
        onNavigateOffset,
        onPrevHorizon,
        onNextHorizon,
        clearFilters,
        isVisible,
        setIsVisible,
        actionContext,
        isFilterDrawerOpen,
        setIsFilterDrawerOpen,
        isRecurrenceActionsOpen,
        setIsRecurrenceActionsOpen,
        onEditRecurrence,
        onAdjustAmount,
        onAdjustDeadlines,
        onToggleActiveRecurrence,
        onArchiveRecurrence,
        archiveContext,
        onRestoreRecurrence,
        restoreContext,
        onOpenRecurrenceActions,
        onSelectCycle,
    };
}
