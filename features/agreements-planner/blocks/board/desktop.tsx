"use client";

import type { ReactNode } from "react";
import { useGlobalActions } from "@/components/global-actions";
import { Card, CardContent } from "@/components/ui/card";
import { CycleDrawerDesktop } from "@/features/agreements-planner/blocks/cycle-drawer/desktop";
import { CycleGroupsDesktop } from "@/features/agreements-planner/blocks/cycle-groups/desktop";
import { RecurrencesDesktop } from "@/features/agreements-planner/blocks/recurrences/desktop";
import { SimulationDesktop } from "@/features/agreements-planner/blocks/simulation/desktop";
import { PLANNER_DESKTOP_COMMANDS } from "@/features/agreements-planner/commands/planner";
import { SectionError } from "@/features/agreements-planner/components/section-error";
import { Totals } from "@/features/agreements-planner/components/totals";
import { TOTALS_ERROR, type BoardSlice } from "./types";
import { useBoardDrawers } from "./use-board-drawers";

interface Props {
    board: BoardSlice;
    /** Navegação do período, acima dos totais. */
    period: ReactNode;
    /** Busca e etiquetas, acima da lista. */
    filters: ReactNode;
}

/** Período, totais, filtros e lista no centro; simulação, ciclo e recorrências nos drawers ao lado. */
export function PlannerBoardDesktop({ board, period, filters }: Props) {
    const { cycles, totals, recurrences, simulation, commandContext } = board;
    const drawers = useBoardDrawers(board);

    useGlobalActions(PLANNER_DESKTOP_COMMANDS, {
        context: {
            onOpenRecurrences: drawers.onOpenRecurrences,
            onShowSimulation: drawers.onShowSimulation,
            simulatedCount: simulation.isActive ? simulation.chosenCount : 0,
            frontDrawer: drawers.frontDrawer,
        },
    });

    // Cada um com a sua chave: abrir outro desmonta o atual, que sai com a animação de troca.
    const front = (
        <>
            {drawers.cycle && (
                <CycleDrawerDesktop
                    key={drawers.cycleKey}
                    item={drawers.cycle}
                    commandContext={commandContext}
                    isOpen={drawers.isFrontOpen}
                    onClose={drawers.onCloseFront}
                />
            )}
            {drawers.isRecurrences && (
                <RecurrencesDesktop
                    recurrences={recurrences}
                    isOpen={drawers.isFrontOpen}
                    onClose={drawers.onCloseFront}
                />
            )}
        </>
    );

    return (
        <>
            {period}
            <section aria-label="Totais do período">
                <Card>
                    <CardContent>
                        {totals.data ? (
                            <Totals totals={totals.data} />
                        ) : (
                            <SectionError message={TOTALS_ERROR} onRetry={totals.onRetry} />
                        )}
                    </CardContent>
                </Card>
            </section>
            {filters}
            <CycleGroupsDesktop
                cycles={cycles}
                selection={drawers.selection}
                commandContext={commandContext}
                onSelectItem={drawers.onOpenCycle}
                isItemOpen={drawers.isCycleOpen}
            />

            <SimulationDesktop
                simulation={simulation}
                isListed={drawers.isListed}
                isOpen={drawers.isSimulationOpen}
                onClose={drawers.onHideSimulation}
                rowDrawers={drawers.rowDrawers}
            >
                {drawers.isSimulationOpen && front}
            </SimulationDesktop>
            {!drawers.isSimulationOpen && front}
        </>
    );
}
