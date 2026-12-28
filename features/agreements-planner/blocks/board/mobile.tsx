"use client";

import { useState } from "react";
import { useGlobalActions } from "@/components/global-actions";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { CycleItemActionsDrawer } from "@/domain/cycles/ui/blocks/cycle-item-drawer";
import { CycleGroupsMobile } from "@/features/agreements-planner/blocks/cycle-groups/mobile";
import { RecurrencesMobile } from "@/features/agreements-planner/blocks/recurrences/mobile";
import { SimulationMobile } from "@/features/agreements-planner/blocks/simulation/mobile";
import { PLANNER_CYCLE_DRAWER_COMMANDS } from "@/features/agreements-planner/commands/cycle";
import { PLANNER_COMMANDS } from "@/features/agreements-planner/commands/planner";
import { SectionError } from "@/features/agreements-planner/components/section-error";
import { Totals } from "@/features/agreements-planner/components/totals";
import { TOTALS_ERROR, type BoardProps } from "./types";

/** Resumo ou simulação, filtros e lista. O ciclo e as recorrências abrem em gavetas. */
export function PlannerBoardMobile({ board, children }: BoardProps) {
    const { cycles, totals, recurrences, simulation, commandContext } = board;
    const [activeCycle, setActiveCycle] = useState<CycleListItem | null>(null);
    const [isRecurrencesOpen, setIsRecurrencesOpen] = useState(false);

    useGlobalActions(PLANNER_COMMANDS, {
        context: {
            isSimulating: simulation.isActive,
            onSimulate: simulation.onStart,
            onOpenRecurrences: () => setIsRecurrencesOpen(true),
        },
    });

    return (
        <>
            <div className="border-b border-border">
                {simulation.isActive ? (
                    <SimulationMobile simulation={simulation} />
                ) : (
                    <section aria-label="Totais do período" className="p-4">
                        {totals.data ? (
                            <Totals totals={totals.data} compact />
                        ) : (
                            <SectionError message={TOTALS_ERROR} onRetry={totals.onRetry} />
                        )}
                    </section>
                )}
            </div>

            {children}

            <CycleGroupsMobile cycles={cycles} selection={simulation.selection} onSelectItem={setActiveCycle} />

            <CycleItemActionsDrawer
                item={activeCycle}
                actions={PLANNER_CYCLE_DRAWER_COMMANDS}
                context={commandContext}
                onOpenChange={(open) => {
                    if (!open) setActiveCycle(null);
                }}
            />
            <RecurrencesMobile recurrences={recurrences} open={isRecurrencesOpen} onOpenChange={setIsRecurrencesOpen} />
        </>
    );
}
