"use client";

import React from "react";
import { CycleStatementBlockMobile } from "@/domain/cycles/ui/blocks/cycle-statement/mobile";
import { StatementSectionMobile } from "@/domain/movements/ui/blocks/statement-section/mobile";
import { CycleStatementMobileProps } from "../types";

const FILTER_DRAWER = {
    title: "Filtros da Fatura",
    description: "Filtre os lançamentos por tipo e direção.",
};

export function CycleStatementMobileView({
    cycleDetail,
    isLoadingDetail,
    detailError,
    items,
    typeOptions,
    total,
    hasMore,
    isLoadingMovements,
    isLoadingMore,
    movementsError,
    filters,
    activeFilterCount,
    applyFilters,
    clearFilters,
    onNavigate,
    sentinelRef,
    summaryLabels,
}: CycleStatementMobileProps) {
    return (
        <CycleStatementBlockMobile
            cycleDetail={cycleDetail}
            isLoadingDetail={isLoadingDetail}
            detailError={detailError}
            summaryLabels={summaryLabels}
            onNavigate={onNavigate}
        >
            <StatementSectionMobile
                title="Extrato"
                items={items}
                total={total}
                hasMore={hasMore}
                isLoadingMore={isLoadingMore}
                sentinelRef={sentinelRef}
                typeOptions={typeOptions}
                filterDrawer={FILTER_DRAWER}
                filters={filters}
                activeFilterCount={activeFilterCount}
                onApplyFilters={applyFilters}
                onClearFilters={clearFilters}
                isLoading={isLoadingMovements}
                error={movementsError}
            />
        </CycleStatementBlockMobile>
    );
}
