"use client";

import React from "react";
import { Eye, EyeOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Toggle } from "@/components/ui/toggle";
import { ErrorView } from "@/components/error-view";
import { CycleStatementBlockDesktop } from "@/domain/cycles/ui/blocks/cycle-statement/desktop";
import { StatementTable, WalletMovementSearch } from "@/modules/movements/ui";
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
            {/* 3. Seção Extrato de Movimentações */}
            <main className="min-w-0 w-full flex flex-col gap-3.5 mt-2">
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

                <div className="flex items-center gap-2.5 w-full mb-1">
                    <WalletMovementSearch
                        value={filters.q}
                        onChange={(q: string | undefined) => applyFilters({ q })}
                        className="flex-1"
                    />

                    <Toggle
                        size="sm"
                        variant="outline"
                        pressed={Boolean(filters.includeReversed)}
                        onPressedChange={(pressed) =>
                            applyFilters({ includeReversed: pressed })
                        }
                        className="text-xs gap-1.5 shrink-0"
                        aria-label="Incluir movimentações estornadas"
                    >
                        {filters.includeReversed ? (
                            <Eye className="size-3.5" />
                        ) : (
                            <EyeOff className="size-3.5 text-muted-foreground" />
                        )}
                        Incluir estornadas
                    </Toggle>
                </div>

                {movementsError ? (
                    <ErrorView
                        title="Erro ao carregar movimentações"
                        error={movementsError}
                    />
                ) : (
                    <StatementTable
                        data={movementsData}
                        isLoading={isLoadingMovements}
                        paginationContext={paginationContext}
                        hasFilters={activeFilterCount > 0}
                        onClearFilters={clearFilters}
                        rowActions={rowActions}
                        actionContext={actionContext}
                    />
                )}
            </main>
        </CycleStatementBlockDesktop>
    );
}
