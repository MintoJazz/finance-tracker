"use client";

import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { CycleTable } from "@/domain/cycles/ui/components/cycle-table";
import type { CycleSelection } from "@/domain/cycles/ui/types/cycle-selection";
import { PLANNER_CYCLE_COMMANDS } from "@/features/agreements-planner/commands/cycle";
import type { PlannerCycleCommandContext } from "@/features/agreements-planner/commands/types";
import { CycleGroup } from "@/features/agreements-planner/components/cycle-group";
import type { CyclesSlice } from "./types";
import { useGroups } from "./use-groups";

interface Props {
    cycles: CyclesSlice;
    selection: CycleSelection;
    commandContext: PlannerCycleCommandContext;
    onSelectItem: (item: CycleListItem) => void;
    /** Ciclo com o detalhe aberto ao lado. */
    isItemOpen: (item: CycleListItem) => boolean;
}

export function CycleGroupsDesktop({ cycles, selection, commandContext, onSelectItem, isItemOpen }: Props) {
    const { groups, isDoneOpen, setIsDoneOpen } = useGroups(cycles);
    const { isLoading, hasFilters, onClearFilters } = cycles;

    if (groups.length === 0) {
        return <CycleTable items={[]} isLoading={isLoading} hasFilters={hasFilters} onClearFilters={onClearFilters} />;
    }

    return (
        <div className="flex flex-col gap-6">
            {groups.map(({ group, items }) => (
                <CycleGroup key={group} group={group} count={items.length} isOpen={isDoneOpen} onOpenChange={setIsDoneOpen}>
                    <CycleTable
                        items={items}
                        isLoading={isLoading}
                        rowActions={PLANNER_CYCLE_COMMANDS}
                        actionContext={commandContext}
                        onSelectItem={onSelectItem}
                        isRowActive={isItemOpen}
                        selection={selection}
                    />
                </CycleGroup>
            ))}
        </div>
    );
}
