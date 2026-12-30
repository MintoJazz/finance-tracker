"use client";

import { useState } from "react";
import { useGlobalActions } from "@/components/global-actions";
import type { CycleSelection } from "@/domain/cycles/ui/types/cycle-selection";
import { CycleGroupsDesktop } from "@/features/agreements-planner/blocks/cycle-groups/desktop";
import { PlannerPanelDesktop } from "@/features/agreements-planner/blocks/panel/desktop";
import type { PanelTab } from "@/features/agreements-planner/blocks/panel/types";
import { PLANNER_DESKTOP_COMMANDS } from "@/features/agreements-planner/commands/planner";
import { plannerCycleKey } from "@/features/agreements-planner/schemas/planner-cycle.schema";
import type { BoardProps } from "./types";

/** Lista e painel lateral: marcar ciclos os simula no painel, e clicar em um abre o detalhe dele lá. */
export function PlannerBoardDesktop({ board, children }: BoardProps) {
    const { cycles, simulation, commandContext } = board;
    const [tab, setTab] = useState<PanelTab>("summary");
    const [openKey, setOpenKey] = useState<string | null>(null);
    // Pela chave, o detalhe acompanha os dados novos e fecha quando o ciclo sai da lista.
    const openItem = openKey ? cycles.items.find((item) => plannerCycleKey(item) === openKey) : undefined;

    useGlobalActions(PLANNER_DESKTOP_COMMANDS);

    const listedKeys = new Set(cycles.items.map(plannerCycleKey));

    const selection: CycleSelection = {
        ...simulation.selection,
        onChange: (items, selected) => {
            if (selected) {
                setTab("summary");
                setOpenKey(null);
            }
            simulation.selection.onChange(items, selected);
        },
    };

    return (
        <div className="grid w-full min-w-0 grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_360px]">
            <main className="flex w-full min-w-0 flex-col gap-3.5">
                {children}
                <CycleGroupsDesktop
                    cycles={cycles}
                    selection={selection}
                    commandContext={commandContext}
                    onSelectItem={(item) => setOpenKey(plannerCycleKey(item))}
                />
            </main>

            {/* A altura desconta o cabeçalho da página (4rem) e os espaços acima e abaixo do painel. */}
            <aside
                aria-label="Resumo e recorrências"
                className="h-80 w-full min-w-0 max-lg:order-first lg:sticky lg:top-6 lg:h-[calc(100svh-6rem)] lg:min-h-64"
            >
                <PlannerPanelDesktop
                    board={board}
                    tab={tab}
                    onTabChange={setTab}
                    openItem={openItem}
                    onCloseItem={() => setOpenKey(null)}
                    isListed={(cycle) => listedKeys.has(plannerCycleKey(cycle))}
                />
            </aside>
        </div>
    );
}
