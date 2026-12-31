"use client";

import { useState } from "react";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import type { CycleSelection } from "@/domain/cycles/ui/types/cycle-selection";
import { simulationRowKeys } from "@/features/agreements-planner/components/simulation-groups";
import { plannerCycleKey } from "@/features/agreements-planner/schemas/planner-cycle.schema";
import type { BoardSlice } from "./types";

type Front = { type: "cycle"; key: string | null } | { type: "recurrences" } | { type: "simulation-row"; key: string };

/**
 * Drawers do planner no desktop. A simulação abre ao marcar ciclos e fica atrás; o ciclo, as recorrências
 * e o extrato de uma linha da simulação abrem na frente dela, um no lugar do outro, e fechar volta para ela.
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

    const listedKeys = new Set(cycles.items.map(plannerCycleKey));
    const isListed = (cycle: CycleListItem) => listedKeys.has(plannerCycleKey(cycle));

    const rowKey = front?.type === "simulation-row" ? front.key : null;
    const { isActive, data } = simulation;
    // Sem a linha, o extrato fecha de vez: não reabre sozinho se ela voltar.
    if (rowKey !== null && (!isActive || (data && !simulationRowKeys(data, isListed).has(rowKey)))) {
        setFront(null);
        setIsFrontOpen(false);
    }

    const selection: CycleSelection = {
        ...simulation.selection,
        onChange: (items, selected) => {
            if (selected) {
                setIsSimulationHidden(false);
                // O extrato aberto acompanha a escolha nova; o ciclo e as recorrências dão lugar à simulação.
                if (rowKey === null) {
                    setFront(null);
                    setIsFrontOpen(false);
                }
            }
            simulation.selection.onChange(items, selected);
        },
    };

    // Pela chave, o detalhe acompanha os dados novos e fecha quando o ciclo sai da lista.
    const cycleKey = front?.type === "cycle" ? front.key : null;
    const cycle = cycleKey ? cycles.items.find((item) => plannerCycleKey(item) === cycleKey) : undefined;

    const isSimulationOpen = simulation.isActive && !isSimulationHidden;
    const frontType: Front["type"] | "simulation" | null = isFrontOpen ? (front?.type ?? null) : isSimulationOpen ? "simulation" : null;

    return {
        selection,
        /** O da frente, entre os que têm botão no cabeçalho. */
        frontDrawer: frontType === "simulation" || frontType === "recurrences" ? frontType : null,
        isListed,
        rowDrawers: {
            openKey: rowKey,
            isOpen: isFrontOpen,
            onOpen: (key: string) => open({ type: "simulation-row", key }),
            onClose: () => setIsFrontOpen(false),
        },
        cycle,
        cycleKey,
        isRecurrences: front?.type === "recurrences",
        isFrontOpen,
        onOpenCycle: (item: CycleListItem) => open({ type: "cycle", key: plannerCycleKey(item) }),
        onOpenRecurrences: () => open({ type: "recurrences" }),
        onCloseFront: () => setIsFrontOpen(false),
        isCycleOpen: (item: CycleListItem) => isFrontOpen && cycleKey !== null && plannerCycleKey(item) === cycleKey,
        isSimulationOpen,
        onShowSimulation: () => {
            setIsSimulationHidden(false);
            setIsFrontOpen(false);
        },
        onHideSimulation: () => setIsSimulationHidden(true),
    };
}
