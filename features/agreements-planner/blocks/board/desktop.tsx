"use client";

import { useState } from "react";
import { Calculator } from "lucide-react";
import { resolveActions } from "@/components/actions/resolve";
import { ProfileCard } from "@/components/profile-card";
import { Button } from "@/components/ui/button";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { CycleGroupsDesktop } from "@/features/agreements-planner/blocks/cycle-groups/desktop";
import { RecurrencesDesktop } from "@/features/agreements-planner/blocks/recurrences/desktop";
import { SimulationDesktop } from "@/features/agreements-planner/blocks/simulation/desktop";
import { PLANNER_CYCLE_COMMANDS } from "@/features/agreements-planner/commands/cycle";
import { CycleDetails } from "@/features/agreements-planner/components/cycle-details";
import { SectionError } from "@/features/agreements-planner/components/section-error";
import { Totals } from "@/features/agreements-planner/components/totals";
import {
    plannerCycleRefKey,
    toPlannerCycleRef,
} from "@/features/agreements-planner/schemas/planner-simulation.schema";
import { TOTALS_ERROR, type BoardProps } from "./types";

const keyOf = (item: CycleListItem) => {
    const ref = toPlannerCycleRef(item);
    return ref && plannerCycleRefKey(ref);
};

/** Lista e lateral: a lateral mostra os totais, o ciclo clicado ou a simulação. */
export function PlannerBoardDesktop({ board, children }: BoardProps) {
    const { cycles, totals, recurrences, simulation, commandContext } = board;
    const [openKey, setOpenKey] = useState<string | null>(null);
    // Pela chave, o detalhe acompanha os dados novos e fecha quando o ciclo sai da lista.
    const openItem = openKey ? cycles.items.find((item) => keyOf(item) === openKey) : undefined;

    const listedKeys = new Set(cycles.items.map(keyOf));

    const onSimulate = () => {
        setOpenKey(null);
        simulation.onStart();
    };

    return (
        <div className="grid w-full min-w-0 grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_290px] xl:grid-cols-[minmax(0,1fr)_310px]">
            <main className="flex w-full min-w-0 flex-col gap-3.5">
                {children}
                <CycleGroupsDesktop
                    cycles={cycles}
                    selection={simulation.selection}
                    commandContext={commandContext}
                    onSelectItem={(item) => setOpenKey(keyOf(item))}
                />
            </main>

            <aside className="flex w-full min-w-0 flex-col gap-5 max-lg:order-first lg:sticky lg:top-6">
                <ProfileCard className="shrink-0">
                    {simulation.isActive ? (
                        <SimulationDesktop
                            simulation={simulation}
                            isListed={(cycle) => listedKeys.has(keyOf(cycle))}
                        />
                    ) : openItem ? (
                        <CycleDetails
                            item={openItem}
                            actions={resolveActions(PLANNER_CYCLE_COMMANDS, { ...commandContext, item: openItem })}
                            onBack={() => setOpenKey(null)}
                        />
                    ) : (
                        <section aria-label="Totais do período" className="flex flex-col gap-4 p-4">
                            {totals.data ? (
                                <Totals totals={totals.data} />
                            ) : (
                                <SectionError message={TOTALS_ERROR} onRetry={totals.onRetry} />
                            )}
                            <Button type="button" variant="outline" onClick={onSimulate} className="w-full">
                                <Calculator className="size-4" />
                                Simular
                            </Button>
                        </section>
                    )}
                </ProfileCard>
                <div className="shrink-0">
                    <RecurrencesDesktop recurrences={recurrences} />
                </div>
            </aside>
        </div>
    );
}
