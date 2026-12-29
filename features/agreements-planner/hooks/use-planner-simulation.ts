"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import type { CycleSelection } from "@/domain/cycles/ui/types/cycle-selection";
import { getPlannerSimulationAction } from "@/features/agreements-planner/actions/get-planner-simulation.action";
import type { SimulationSlice } from "@/features/agreements-planner/blocks/simulation/types";
import { PLANNER_GROUP_BY_STATUS } from "@/features/agreements-planner/schemas/planner-group.schema";
import {
    plannerCycleRefKey,
    toPlannerCycleRef,
    type PlannerCycleRef,
    type PlannerSimulationInput,
} from "@/features/agreements-planner/schemas/planner-simulation.schema";
import type { PlannerRecurrence, PlannerSimulation } from "@/features/agreements-planner/types";
import { useDebounce } from "@/hooks/use-debounce";
import { UNEXPECTED_ERROR_DESCRIPTION } from "@/lib/result-feedback";
import { failure, type Result } from "@/types/result.types";

/** Espera depois do último clique: marcações seguidas fazem uma busca só. */
const SIMULATION_DELAY_MS = 300;

const NO_CYCLES: PlannerCycleRef[] = [];

const isSelectable = ({ status }: CycleListItem) => PLANNER_GROUP_BY_STATUS[status] !== "DONE";

interface Answer {
    request: PlannerSimulationInput;
    result: Result<PlannerSimulation>;
}

/**
 * Ciclos escolhidos e o efeito deles, calculado no servidor. A escolha mora aqui, e não num block,
 * porque define o que se consulta, vale para a lista e para a lateral e continua ao trocar o período.
 */
export function usePlannerSimulation(recurrences: PlannerRecurrence[] | null): SimulationSlice {
    /** `null` fora da simulação. */
    const [chosen, setChosen] = useState<PlannerCycleRef[] | null>(null);
    const [answer, setAnswer] = useState<Answer | null>(null);
    const [attempt, setAttempt] = useState(0);

    // Ligar ou desligar uma recorrência muda quais ciclos existem, então o efeito é calculado de novo.
    const request = useMemo(
        () => (chosen ? { cycles: chosen, recurrences, attempt } : null),
        [chosen, recurrences, attempt],
    );

    // A resposta anterior continua na tela, marcada como carregando, até a nova chegar.
    const settled = useDebounce(request, SIMULATION_DELAY_MS);

    useEffect(() => {
        if (!request || settled !== request) return;
        let isStale = false;

        const simulate = async () => {
            let result: Result<PlannerSimulation>;
            try {
                result = await getPlannerSimulationAction({ cycles: request.cycles });
            } catch (error) {
                console.error("[usePlannerSimulation] Erro ao simular:", error);
                result = failure(UNEXPECTED_ERROR_DESCRIPTION);
            }
            if (!isStale) setAnswer({ request, result });
        };
        void simulate();

        return () => {
            isStale = true;
        };
    }, [request, settled]);

    const start = useCallback((cycles: PlannerCycleRef[]) => {
        setAnswer(null);
        setChosen(cycles);
    }, []);

    const selection = useMemo<CycleSelection>(() => {
        const keys = new Set(chosen?.map(plannerCycleRefKey));

        return {
            isActive: chosen !== null,
            isSelectable,
            isSelected: (item) => {
                const ref = toPlannerCycleRef(item);
                return ref !== null && keys.has(plannerCycleRefKey(ref));
            },
            onChange: (items, selected) => {
                const refs = items.map(toPlannerCycleRef).filter((ref) => ref !== null);
                if (!chosen) return start(refs);

                const changed = new Set(refs.map(plannerCycleRefKey));
                const others = chosen.filter((ref) => !changed.has(plannerCycleRefKey(ref)));
                setChosen(selected ? [...others, ...refs] : others);
            },
        };
    }, [chosen, start]);

    const isLoading = request !== null && answer?.request !== request;
    const result = answer?.result;

    return {
        isActive: chosen !== null,
        hasChosen: Boolean(chosen?.length),
        data: result?.success ? result.data : null,
        error: result && !result.success && !isLoading ? result.error : null,
        isLoading,
        selection,
        onStart: useCallback(() => start(NO_CYCLES), [start]),
        onExit: useCallback(() => setChosen(null), []),
        onClear: useCallback(() => setChosen(NO_CYCLES), []),
        onRetry: useCallback(() => setAttempt((current) => current + 1), []),
    };
}
