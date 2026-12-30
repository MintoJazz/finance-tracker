"use client";

import { useCallback, useEffect, useEffectEvent, useMemo, useState } from "react";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import type { CycleSelection } from "@/domain/cycles/ui/types/cycle-selection";
import { getPlannerBaselineAction } from "@/features/agreements-planner/actions/get-planner-baseline.action";
import type { SimulationSlice } from "@/features/agreements-planner/blocks/simulation/types";
import { plannerCycleKey, toPlannerCycleRef } from "@/features/agreements-planner/schemas/planner-cycle.schema";
import { PLANNER_GROUP_BY_STATUS } from "@/features/agreements-planner/schemas/planner-group.schema";
import type { PlannerBaseline, PlannerCycle, PlannerCycles } from "@/features/agreements-planner/types";
import { UNEXPECTED_ERROR_DESCRIPTION } from "@/lib/result-feedback";
import { failure, type Result } from "@/types/result.types";
import { simulatePlanner } from "./simulate-planner";

const isSelectable = ({ status }: CycleListItem) => PLANNER_GROUP_BY_STATUS[status] !== "DONE";

interface Answer {
    /** O pedido que ela responde: outro pedido na tela quer dizer que os dados mudaram. */
    request: object;
    result: Result<{ baseline: PlannerBaseline; reread: Map<string | null, PlannerCycle | null> }>;
}

/**
 * Ciclos escolhidos e o efeito deles, calculado na tela a partir das contas de hoje. A escolha mora aqui,
 * e não num block, porque vale para a lista e para a lateral e continua ao trocar o período: por isso
 * guarda os ciclos inteiros. O servidor só é consultado ao começar e quando os dados da página mudam.
 */
export function usePlannerSimulation(planner: PlannerCycles): SimulationSlice {
    /** `null` fora da simulação; nunca vazio: tirar o último ciclo a encerra. */
    const [chosen, setChosen] = useState<PlannerCycle[] | null>(null);
    const [answer, setAnswer] = useState<Answer | null>(null);
    const [attempt, setAttempt] = useState(0);
    const isActive = chosen !== null;

    // Gravar algo ou ligar uma recorrência entrega outro `planner`: as contas e os ciclos são relidos.
    const request = useMemo(() => (isActive ? { planner, attempt } : null), [isActive, planner, attempt]);

    const load = useEffectEvent(async (): Promise<Answer["result"]> => {
        const asked = chosen ?? [];
        try {
            const result = await getPlannerBaselineAction({ cycles: asked.map(toPlannerCycleRef) });
            if (!result.success) return result;
            const { baseline, cycles } = result.data;
            // O que não voltou deixou de existir: continua escolhido, mas fora do cálculo.
            const reread = new Map<string | null, PlannerCycle | null>(asked.map((cycle) => [plannerCycleKey(cycle), null]));
            for (const cycle of cycles) reread.set(plannerCycleKey(cycle), cycle);
            return { success: true, data: { baseline, reread } };
        } catch (error) {
            console.error("[usePlannerSimulation] Erro ao carregar as contas:", error);
            return failure(UNEXPECTED_ERROR_DESCRIPTION);
        }
    });

    useEffect(() => {
        if (!request) return;
        let isStale = false;
        void load().then((result) => {
            if (!isStale) setAnswer({ request, result });
        });
        return () => {
            isStale = true;
        };
    }, [request]);

    const selection = useMemo<CycleSelection>(() => {
        const keys = new Set(chosen?.map(plannerCycleKey));
        const listed = new Map(planner.cycles.map((cycle) => [plannerCycleKey(cycle), cycle]));

        return {
            isActive,
            isSelectable,
            isSelected: (item) => keys.has(plannerCycleKey(item)),
            onChange: (items, selected) => {
                const changed = new Set(items.map(plannerCycleKey));
                const others = chosen?.filter((cycle) => !changed.has(plannerCycleKey(cycle))) ?? [];
                const added = selected ? [...changed].flatMap((key) => listed.get(key) ?? []) : [];
                const next = [...others, ...added];
                if (!chosen) setAnswer(null);
                setChosen(next.length > 0 ? next : null);
            },
        };
    }, [chosen, isActive, planner]);

    const isLoading = request !== null && answer?.request !== request;
    const result = answer?.result;

    const data = useMemo(() => {
        if (!chosen || !result?.success) return null;
        const { baseline, reread } = result.data;
        const current = chosen.flatMap((cycle) => {
            const fresh = reread.get(plannerCycleKey(cycle));
            return fresh === undefined ? [cycle] : (fresh ?? []);
        });
        return simulatePlanner(current, baseline);
    }, [chosen, result]);

    return {
        isActive,
        chosenCount: chosen?.length ?? 0,
        data,
        error: result && !result.success && !isLoading ? result.error : null,
        isLoading,
        selection,
        onClear: useCallback(() => setChosen(null), []),
        onRetry: useCallback(() => setAttempt((current) => current + 1), []),
    };
}
