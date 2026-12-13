"use client";

import { useEffect, useRef, useState } from "react";
import type { CycleListItem } from "@/modules/cycles/models/cycle-list-item.schema";
import type { MacroHorizonInfo } from "@/modules/cycles/models/cycle-horizon.schema";
import type {
    RecurrenceCycleFilters,
    RecurrenceCyclesResult,
} from "@/modules/recurrences/models/schemas/recurrence-cycle-filters.schema";
import { getRecurrenceCyclesAction } from "@/modules/recurrences/ui/actions/get-recurrence-cycles.action";

export interface UseRecurrenceCyclesDataInput {
    balanceId: number;
    filters: RecurrenceCycleFilters;
    initialData?: RecurrenceCyclesResult | null;
}

export interface UseRecurrenceCyclesDataReturn {
    horizon: MacroHorizonInfo;
    cycles: CycleListItem[];
    isLoadingCycles: boolean;
    cyclesError: string | null;
}

const DEFAULT_HORIZON: MacroHorizonInfo = {
    label: "Carregando horizonte...",
    offset: 0,
    canPrev: false,
    canNext: false,
    prevOffset: -1,
    nextOffset: 1,
};

export function useRecurrenceCyclesData({
    balanceId,
    filters,
    initialData,
}: UseRecurrenceCyclesDataInput): UseRecurrenceCyclesDataReturn {
    const isMatchingInitial =
        Boolean(initialData) &&
        initialData?.horizon.offset === filters.offset &&
        filters.status === "ALL" &&
        filters.includeProjected === true &&
        !filters.from &&
        !filters.to &&
        !filters.q;

    const filterKey = `${balanceId}_${filters.offset}_${filters.status}_${filters.includeProjected}_${filters.from ?? ""}_${filters.to ?? ""}_${filters.q ?? ""}`;

    const [horizon, setHorizon] = useState<MacroHorizonInfo>(
        isMatchingInitial && initialData ? initialData.horizon : DEFAULT_HORIZON
    );
    const [cycles, setCycles] = useState<CycleListItem[]>(
        isMatchingInitial && initialData ? initialData.cycles : []
    );
    const [isLoadingCycles, setIsLoadingCycles] = useState<boolean>(!isMatchingInitial);
    const [cyclesError, setCyclesError] = useState<string | null>(null);

    const prevFilterKeyRef = useRef<string>(isMatchingInitial ? filterKey : "");
    /** Busca mais recente; resposta de uma busca anterior é descartada. */
    const requestRef = useRef(0);

    // Ciclos vindos do servidor (navegação para outro horizonte, ajuste de prazos/valor): só aplica
    // se forem do horizonte/filtros atuais, sem chamar a action (a URL pode ser a de um modal).
    const [synced, setSynced] = useState({ initialData, filterKey });
    if (initialData !== synced.initialData || filterKey !== synced.filterKey) {
        setSynced({ initialData, filterKey });
        if (isMatchingInitial && initialData) {
            setHorizon(initialData.horizon);
            setCycles(initialData.cycles);
            setCyclesError(null);
            setIsLoadingCycles(false);
        } else if (filterKey !== synced.filterKey) {
            // Filtro que o servidor não trouxe: o efeito abaixo busca pela action.
            setCyclesError(null);
            setIsLoadingCycles(true);
        }
    }

    useEffect(() => {
        if (prevFilterKeyRef.current === filterKey) return;
        prevFilterKeyRef.current = filterKey;

        // Invalida a busca em andamento: a resposta dela já não é a do filtro atual.
        const request = ++requestRef.current;
        const isCurrent = () => request === requestRef.current;

        // A navegação já trouxe estes ciclos do servidor: buscar de novo seria repetir.
        if (isMatchingInitial) return;

        getRecurrenceCyclesAction(balanceId, filters)
            .then((res) => {
                if (!isCurrent()) return;
                if (!res.success || !res.data) {
                    setCyclesError(res.error ?? "Erro ao carregar ciclos da recorrência.");
                    return;
                }
                setHorizon(res.data.horizon);
                setCycles(res.data.cycles);
            })
            .catch((error) => {
                console.error(
                    `[useRecurrenceCyclesData] Erro crítico ao buscar ciclos (${balanceId}):`,
                    error
                );
                if (isCurrent()) setCyclesError("Ocorreu um erro ao carregar os ciclos.");
            })
            .finally(() => {
                if (isCurrent()) setIsLoadingCycles(false);
            });
    }, [balanceId, filters, filterKey, isMatchingInitial]);

    return {
        horizon,
        cycles,
        isLoadingCycles,
        cyclesError,
    };
}
