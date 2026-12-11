"use client";

import React, { useState } from "react";
import { ActionsDrawer } from "@/components/actions/drawer";
import { DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { formatCivilDate } from "@/lib/formatters";
import type { CycleListItem } from "@/modules/cycles/models/cycle-list-item.schema";
import { CycleList } from "@/modules/cycles/ui";
import { ErrorView } from "@/components/error-view";
import { Card, CardContent } from "@/components/ui/card";
import { FilterBadgesCarousel } from "@/components/filter-badges-carousel";
import { RecurrenceCycleNavigatorMobile } from "@/modules/recurrences/ui/components/recurrence-cycle-navigator";
import { RecurrenceProfileCard } from "@/modules/recurrences/ui/components/recurrence-profile-card";
import { RecurrenceCycleFilterDrawer } from "@/modules/recurrences/ui/components/recurrence-cycle-filter/drawer";
import { useGlobalActions } from "@/components/global-actions";
import {
    RECURRENCE_CYCLE_ACTIONS,
    RECURRENCE_PROFILE_ACTIONS,
} from "@/modules/recurrences/ui/menu-actions";
import { ArchiveRecurrenceModalViewMobile } from "../../archive-recurrence-modal";
import { RestoreRecurrenceModalViewMobile } from "../../restore-recurrence-modal";
import type { RecurrenceProfileMobileProps } from "../types";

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
    actionContext,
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
    onSelectCycle,
}: RecurrenceProfileMobileProps) {
    const [activeCycle, setActiveCycle] = useState<CycleListItem | null>(null);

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
                <RecurrenceCycleNavigatorMobile
                    horizon={horizon}
                    onPrev={() => onPrevHorizon(horizon)}
                    onNext={() => onNextHorizon(horizon)}
                    isLoading={isLoadingCycles}
                    dateRange={dateRange}
                    onSelectDateRange={onSelectDateRange}
                    onResetDateRange={onResetDateRange}
                    onOpenFilters={() => setIsFilterDrawerOpen(true)}
                    activeFilterCount={activeFilterCount}
                />
            </div>

            {/* Erro de Ciclos (se houver) */}
            {cyclesError && (
                <div className="p-4">
                    <ErrorView
                        title="Erro ao carregar ciclos"
                        error={cyclesError}
                    />
                </div>
            )}

            {/* 3. Badges de Filtros Ativos (se houver) */}
            {activeFilterBadges.length > 0 && (
                <div className="w-full px-4 py-2.5">
                    <FilterBadgesCarousel
                        items={activeFilterBadges}
                        onClearAll={clearFilters}
                    />
                </div>
            )}

            {/* 4. Lista de Ciclos Full-Bleed */}
            <div className="w-full">
                <CycleList
                    items={cycles}
                    hasFilters={hasAnyFilter}
                    onClearFilters={clearFilters}
                    onSelectItem={setActiveCycle}
                />
            </div>

            {/* Gaveta de ações do ciclo tocado */}
            <ActionsDrawer
                open={Boolean(activeCycle)}
                onOpenChange={(open) => {
                    if (!open) setActiveCycle(null);
                }}
                actions={activeCycle ? RECURRENCE_CYCLE_ACTIONS : []}
                context={
                    activeCycle
                        ? {
                              ...actionContext,
                              onViewCycle: actionContext.onViewCycle ?? onSelectCycle,
                              item: activeCycle,
                          }
                        : undefined
                }
                header={
                    activeCycle ? (
                        <DrawerHeader className="text-left px-5 pt-4 pb-2 border-b border-border/40">
                            <DrawerTitle className="text-base font-semibold">
                                {activeCycle.title}
                            </DrawerTitle>
                            <DrawerDescription className="text-xs text-muted-foreground">
                                Período: {formatCivilDate(activeCycle.from)} a{" "}
                                {formatCivilDate(activeCycle.to)}
                            </DrawerDescription>
                        </DrawerHeader>
                    ) : null
                }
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
