"use client";

import React, { useState } from "react";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { CycleItemActionsDrawer } from "@/domain/cycles/ui/blocks/cycle-item-drawer";
import { CycleList } from "@/domain/cycles/ui/components/cycle-list";
import { HorizonNavigatorMobile } from "@/domain/cycles/ui/blocks/horizon-navigator/mobile";
import { PAYMENT_LABELS, RECEIPT_LABELS } from "@/domain/cycles/ui/themes/cycle-status";
import { ErrorView } from "@/components/error-view";
import { Card, CardContent } from "@/components/ui/card";
import { FilterBadgesCarousel } from "@/components/filter-badges-carousel";
import { RecurrenceProfileCard } from "@/features/recurrence-profile/components/recurrence-profile-card";
import { RecurrenceCycleFilterDrawer } from "@/features/recurrence-profile/components/cycle-filter-drawer";
import { useGlobalActions } from "@/components/global-actions";
import { RECURRENCE_PROFILE_ACTIONS } from "@/modules/recurrences/ui/menu-actions";
import { ArchiveRecurrenceModalViewMobile } from "@/modules/recurrences/ui/views/archive-recurrence-modal";
import { RestoreRecurrenceModalViewMobile } from "@/modules/recurrences/ui/views/restore-recurrence-modal";
import type { RecurrenceProfileMobileProps } from "@/features/recurrence-profile/view/types";

export default function RecurrenceProfileViewMobile({
    profile,
    isLoadingProfile,
    profileError,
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
    onPrevHorizon,
    onNextHorizon,
    clearFilters,
    isVisible,
    setIsVisible,
    isFilterDrawerOpen,
    setIsFilterDrawerOpen,
    onEditRecurrence,
    onAdjustAmount,
    onAdjustDeadlines,
    onToggleActiveRecurrence,
    onArchiveRecurrence,
    archiveContext,
    onRestoreRecurrence,
    restoreContext,
}: RecurrenceProfileMobileProps) {
    const [activeCycle, setActiveCycle] = useState<CycleListItem | null>(null);
    const settlementLabels = profile?.direction === "CREDIT" ? RECEIPT_LABELS : PAYMENT_LABELS;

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
        <div className="w-full flex flex-col divide-y divide-border/60 pb-12">
            {/* 1. Header do Perfil da Recorrência (Compacto Mobile) */}
            <div className="w-full">
                {isLoadingProfile || !profile ? (
                    <div className="p-4">
                        <Card className="w-full animate-pulse h-48 bg-muted/40">
                            <CardContent className="p-6" />
                        </Card>
                    </div>
                ) : (
                    <RecurrenceProfileCard
                        recurrence={profile}
                        isVisible={isVisible}
                        onToggleVisibility={() => setIsVisible((v) => !v)}
                        className="rounded-none border-0 shadow-none pb-3"
                    />
                )}
            </div>

            {/* 2. Navegador de Macro-Horizonte com Botão de Filtros (Full-Bleed) */}
            <div className="w-full">
                <HorizonNavigatorMobile
                    horizon={horizon}
                    onPrev={() => onPrevHorizon(horizon)}
                    onNext={() => onNextHorizon(horizon)}
                    isLoading={isLoadingCycles}
                    period={{
                        range: dateRange,
                        onSelect: onSelectDateRange,
                        onReset: onResetDateRange,
                    }}
                    onOpenFilters={() => setIsFilterDrawerOpen(true)}
                    activeFilterCount={activeFilterCount}
                />
            </div>

            {/* 3. Badges de Filtros Ativos (se houver) */}
            {activeFilterBadges.length > 0 && (
                <div className="w-full px-4 py-2.5">
                    <FilterBadgesCarousel
                        items={activeFilterBadges}
                        onClearAll={clearFilters}
                    />
                </div>
            )}

            {/* 4. Lista de Ciclos Full-Bleed, ou o erro no lugar dela */}
            <div className="w-full">
                {cyclesError ? (
                    <div className="p-4">
                        <ErrorView title="Erro ao carregar ciclos" error={cyclesError} />
                    </div>
                ) : (
                    <CycleList
                        items={cycles}
                        isLoading={isLoadingCycles}
                        hasFilters={hasAnyFilter}
                        onClearFilters={clearFilters}
                        onSelectItem={setActiveCycle}
                        settlementLabels={settlementLabels}
                    />
                )}
            </div>

            {/* Gaveta do ciclo tocado: resumo completo */}
            <CycleItemActionsDrawer
                item={activeCycle}
                amountLabel="Valor previsto"
                settlementLabels={settlementLabels}
                onOpenChange={(open) => {
                    if (!open) setActiveCycle(null);
                }}
            />

            {/* Drawer de Filtros de Ciclo Mobile */}
            <RecurrenceCycleFilterDrawer
                open={isFilterDrawerOpen}
                onOpenChange={setIsFilterDrawerOpen}
                filters={filters}
                onApply={applyFilters}
                onClear={clearFilters}
            />

            <ArchiveRecurrenceModalViewMobile {...archiveContext} />
            <RestoreRecurrenceModalViewMobile {...restoreContext} />
        </div>
    );
}
