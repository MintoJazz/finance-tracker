"use client";

import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { CycleList } from "@/domain/cycles/ui/components/cycle-list";
import type { CycleSelection } from "@/domain/cycles/ui/types/cycle-selection";
import { CycleGroup } from "@/features/agreements-planner/components/cycle-group";
import type { CyclesSlice } from "./types";
import { useGroups } from "./use-groups";

interface Props {
    cycles: CyclesSlice;
    selection: CycleSelection;
    onSelectItem: (item: CycleListItem) => void;
}

export function CycleGroupsMobile({ cycles, selection, onSelectItem }: Props) {
    const { groups, isDoneOpen, setIsDoneOpen } = useGroups(cycles);
    const { isLoading, hasFilters, onClearFilters } = cycles;

    if (groups.length === 0) {
        return <CycleList items={[]} isLoading={isLoading} hasFilters={hasFilters} onClearFilters={onClearFilters} />;
    }

    return (
        <div aria-busy={isLoading} className="flex flex-col gap-5">
            {groups.map(({ group, items }) => (
                <CycleGroup
                    key={group}
                    group={group}
                    count={items.length}
                    isOpen={isDoneOpen}
                    onOpenChange={setIsDoneOpen}
                    headerClassName="px-4"
                >
                    <CycleList items={items} isLoading={isLoading} onSelectItem={onSelectItem} selection={selection} />
                </CycleGroup>
            ))}
        </div>
    );
}
