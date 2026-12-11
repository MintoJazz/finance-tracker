"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CycleRange } from "@/modules/cycles/models/cycle-primitives.schema";
import { useMovementEntryFilters } from "@/modules/movements/ui";
import { useCycleDetailData } from "../hooks/use-cycle-detail-data";
import { useCycleMovementsPaginated } from "../hooks/use-cycle-movements-paginated";
import { CycleStatementInput, CycleStatementMobileProps } from "../types";

export function useCycleStatementMobile<TContext = unknown>({
    balanceId,
    range,
    summaryLabels,
    initialDetail,
    initialMovements,
    onNavigateCycle,
    onOpenFilters,
    onSelectItem,
}: CycleStatementInput<TContext>): CycleStatementMobileProps {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    // 1. Busca isolada dos detalhes do ciclo
    const {
        cycleDetail,
        isLoadingDetail,
        detailError,
    } = useCycleDetailData({
        balanceId,
        range,
        initialData: initialDetail,
    });

    // 2. Filtros sincronizados com a URL
    const {
        filters,
        activeFilterCount,
        applyFilters,
        clearFilters,
    } = useMovementEntryFilters();

    // 3. Busca das movimentações paginadas (com append infinito no mobile)
    const {
        items,
        typeOptions,
        total,
        hasMore,
        isLoading: isLoadingMovements,
        isLoadingMore,
        error: movementsError,
        sentinelRef,
    } = useCycleMovementsPaginated({
        balanceId,
        range,
        filters,
        initialData: initialMovements,
    });

    // 4. Navegação declarativa entre ciclos
    const onNavigate = useCallback(
        (targetRange: CycleRange) => {
            if (onNavigateCycle) {
                onNavigateCycle(targetRange);
            }
            const params = new URLSearchParams(searchParams.toString());
            params.set("from", targetRange.from);
            params.set("to", targetRange.to);
            params.delete("page"); // Reseta para a primeira página no novo ciclo
            const qs = params.toString();
            router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
        },
        [onNavigateCycle, pathname, router, searchParams]
    );

    return {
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
        onOpenFilters,
        sentinelRef,
        summaryLabels,
        onSelectItem,
    };
}

