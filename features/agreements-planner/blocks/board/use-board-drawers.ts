"use client";

import { useState } from "react";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import type { CycleSelection } from "@/domain/cycles/ui/types/cycle-selection";
import { plannerCycleKey } from "@/features/agreements-planner/schemas/planner-cycle.schema";
import type { BoardSlice } from "./types";

type Front = { type: "cycle"; key: string | null } | { type: "recurrences" };

/**
 * Drawers do planner no desktop. A simulação abre ao marcar ciclos e fica atrás; o ciclo e as recorrências
 * abrem na frente dela, um no lugar do outro, e fechar volta para ela.
 */
export function useBoardDrawers({ cycles, simulation }: Pick<BoardSlice, "cycles" | "simulation">) {
    const [front, setFront] = useState<Front | null>(null);
    // Separado de `front`, para o conteúdo continuar na tela enquanto o drawer fecha.
    const [isFrontOpen, setIsFrontOpen] = useState(false);
    const [isSimulationHidden, setIsSimulationHidden] = useState(false);

    const open = (next: Front) => {
        setFront(next);
        setIsFrontOpen(true);
    };

    const selection: CycleSelection = {
        ...simulation.selection,
        onChange: (items, selected) => {
            if (selected) {
                setIsSimulationHidden(false);
                setFront(null);
                setIsFrontOpen(false);
            }
            simulation.selection.onChange(items, selected);
        },
    };

    // Pela chave, o detalhe acompanha os dados novos e fecha quando o ciclo sai da lista.
    const cycleKey = front?.type === "cycle" ? front.key : null;
    const cycle = cycleKey ? cycles.items.find((item) => plannerCycleKey(item) === cycleKey) : undefined;

    return {
        selection,
        cycle,
        cycleKey,
        isRecurrences: front?.type === "recurrences",
        isFrontOpen,
        onOpenCycle: (item: CycleListItem) => open({ type: "cycle", key: plannerCycleKey(item) }),
        onOpenRecurrences: () => open({ type: "recurrences" }),
        onCloseFront: () => setIsFrontOpen(false),
        isCycleOpen: (item: CycleListItem) => isFrontOpen && cycleKey !== null && plannerCycleKey(item) === cycleKey,
        isSimulationOpen: simulation.isActive && !isSimulationHidden,
        onShowSimulation: () => {
            setIsSimulationHidden(false);
            setIsFrontOpen(false);
        },
        onHideSimulation: () => setIsSimulationHidden(true),
    };
}
