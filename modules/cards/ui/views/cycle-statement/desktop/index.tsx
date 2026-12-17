"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import { CycleStatementBlockDesktop } from "@/domain/cycles/ui/blocks/cycle-statement/desktop";
import { StatementSectionDesktop } from "@/domain/movements/ui/blocks/statement-section/desktop";
import { CycleStatementDesktopProps } from "../types";

export function CycleStatementDesktopView<TContext = unknown>({
    cycleDetail,
    isLoadingDetail,
    detailError,
    movementsData,
    isLoadingMovements,
    movementsError,
    filters,
    activeFilterCount,
    applyFilters,
    clearFilters,
    onNavigate,
    paginationContext,
    summaryLabels,
    rowActions,
    actionContext,
}: CycleStatementDesktopProps<TContext>) {
    return (
        <CycleStatementBlockDesktop
            cycleDetail={cycleDetail}
            isLoadingDetail={isLoadingDetail}
            detailError={detailError}
            summaryLabels={summaryLabels}
            onNavigate={onNavigate}
        >
            <StatementSectionDesktop
                className="mt-2"
                header={
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <h3 className="text-base font-semibold tracking-tight text-foreground">
                                Extrato
                            </h3>
                            <Badge variant="outline" className="tabular-nums text-xs">
                                {movementsData?.total ?? 0}
                            </Badge>
                        </div>

                        {activeFilterCount > 0 && (
                            <span className="text-xs text-muted-foreground">
                                {activeFilterCount}{" "}
                                {activeFilterCount === 1 ? "filtro ativo" : "filtros ativos"}
                            </span>
                        )}
                    </div>
                }
                data={movementsData}
                paginationContext={paginationContext}
                actions={rowActions}
                actionContext={actionContext}
                filters={filters}
                activeFilterCount={activeFilterCount}
                onApplyFilters={applyFilters}
                onClearFilters={clearFilters}
                isLoading={isLoadingMovements}
                error={movementsError}
            />
        </CycleStatementBlockDesktop>
    );
}
