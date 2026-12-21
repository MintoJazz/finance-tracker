"use client";

import React from "react";
import { FilterBadgesCarousel } from "@/components/filter-badges-carousel";
import { Card, CardContent } from "@/components/ui/card";
import { ErrorView } from "@/components/error-view";
import { RecurrenceProfileCard } from "@/features/recurrence-profile/components/recurrence-profile-card";
import { RecurrenceCycleSidebarFilter } from "@/modules/recurrences/ui/components/recurrence-cycle-filter";
import { CycleTable } from "@/domain/cycles/ui/components/cycle-table";
import { HorizonNavigatorDesktop } from "@/domain/cycles/ui/blocks/horizon-navigator/desktop";
import { PAYMENT_LABELS, RECEIPT_LABELS } from "@/domain/cycles/ui/themes/cycle-status";
import { ArchiveRecurrenceModalViewDesktop } from "@/modules/recurrences/ui/views/archive-recurrence-modal";
import { RestoreRecurrenceModalViewDesktop } from "@/modules/recurrences/ui/views/restore-recurrence-modal";
import { useGlobalActions } from "@/components/global-actions";
import { RECURRENCE_PROFILE_ACTIONS } from "@/modules/recurrences/ui/menu-actions";
import type { RecurrenceProfileDesktopProps } from "@/features/recurrence-profile/view/types";

export function RecurrenceProfileDesktopView({
    profile,
    isLoadingProfile,
    profileError,
    horizon,
    cycles,
    isLoadingCycles,
    cyclesError,
    filters,
    activeFilterBadges,
    dateRange,
    applyFilters,
    onSelectDateRange,
    onResetDateRange,
    onPrevHorizon,
    onNextHorizon,
    clearFilters,
    isVisible,
    setIsVisible,
    onAdjustAmount,
    onAdjustDeadlines,
    onEditRecurrence,
    onToggleActiveRecurrence,
    onArchiveRecurrence,
    archiveContext,
    onRestoreRecurrence,
    restoreContext,
}: RecurrenceProfileDesktopProps) {
    useGlobalActions(RECURRENCE_PROFILE_ACTIONS, {
        context: profile
            ? {
                  item: profile,
                  onEdit: onEditRecurrence,
                  onAdjustAmount,
                  onAdjustDeadlines,
                  onActivate: onToggleActiveRecurrence,
                  onDeactivate: onToggleActiveRecurrence,
                  onArchive: onArchiveRecurrence,
                  onRestore: onRestoreRecurrence,
              }
            : undefined,
        enabled: Boolean(profile),
    });

    if (profileError) {
        return (
            <ErrorView
                title="Erro ao carregar recorrência"
                error={profileError}
            />
        );
    }

    return (
        <div className="w-full max-w-5xl lg:max-w-6xl mx-auto flex flex-col gap-5 p-4 md:p-6 lg:p-8 lg:py-2 min-w-0">
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_290px] xl:grid-cols-[minmax(0,1fr)_310px] items-start gap-6 w-full min-w-0">
                {/* Coluna Principal: Navegador de Macro-Horizonte e Listagem Direta de Ciclos */}
                <main className="min-w-0 w-full flex flex-col gap-3.5">
                    {/* 1. Navegador de Macro-Horizonte */}
                    <HorizonNavigatorDesktop
                        horizon={horizon}
                        onPrev={() => onPrevHorizon(horizon)}
                        onNext={() => onNextHorizon(horizon)}
                        isLoading={isLoadingCycles}
                        period={{
                            range: dateRange,
                            onSelect: onSelectDateRange,
                            onReset: onResetDateRange,
                        }}
                    />

                    {/* 2. Listagem Direta de Ciclos */}
                    <div className="min-w-0 w-full flex flex-col gap-3 mt-1">
                        {/* Badges de Filtros Ativos (quando houver) */}
                        {activeFilterBadges.length > 0 && (
                            <div className="w-full mb-1">
                                <FilterBadgesCarousel
                                    items={activeFilterBadges}
                                    onClearAll={clearFilters}
                                />
                            </div>
                        )}

                        {/* Tabela de Ciclos, ou o erro no lugar dela */}
                        {cyclesError ? (
                            <ErrorView title="Erro ao carregar ciclos" error={cyclesError} />
                        ) : (
                            <CycleTable
                                items={cycles}
                                isLoading={isLoadingCycles}
                                hasFilters={activeFilterBadges.length > 0}
                                onClearFilters={clearFilters}
                                settlementLabels={
                                    profile?.direction === "CREDIT" ? RECEIPT_LABELS : PAYMENT_LABELS
                                }
                            />
                        )}
                    </div>
                </main>

                {/* Coluna Lateral: Sticky Sidebar com Perfil + Filtros */}
                <aside className="w-full flex flex-col gap-5 lg:sticky lg:top-6 min-w-0">
                    {isLoadingProfile || !profile ? (
                        <Card className="w-full animate-pulse h-80 bg-muted/40">
                            <CardContent className="p-6" />
                        </Card>
                    ) : (
                        <div className="flex flex-col rounded-xl border border-border/80 bg-card overflow-hidden shadow-2xs">
                            <RecurrenceProfileCard
                                recurrence={profile}
                                isVisible={isVisible}
                                onToggleVisibility={() => setIsVisible((v) => !v)}
                                className="border-0 shadow-none rounded-none"
                            />

                            <div className="border-t border-border/40 mx-4 sm:mx-4.5" />

                            <div className="px-4 sm:px-4.5 pb-4 pt-3">
                                <RecurrenceCycleSidebarFilter
                                    filters={filters}
                                    onApply={applyFilters}
                                    onClear={clearFilters}
                                />
                            </div>
                        </div>
                    )}
                </aside>
            </div>

            <ArchiveRecurrenceModalViewDesktop {...archiveContext} />
            <RestoreRecurrenceModalViewDesktop {...restoreContext} />
        </div>
    );
}

export default RecurrenceProfileDesktopView;
