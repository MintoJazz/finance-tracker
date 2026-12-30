"use client";

import { MobileList } from "@/components/mobile-list";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { CycleList } from "@/domain/cycles/ui/components/cycle-list";
import type { CycleSelection } from "@/domain/cycles/ui/types/cycle-selection";
import { CycleGroupMobile } from "@/features/agreements-planner/components/cycle-group-mobile";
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
        // Uma lista só, como a do extrato: as faixas separam os grupos, sem espaço entre eles.
        <MobileList aria-busy={isLoading} className="border-b-0">
            {groups.map(({ group, items }) => (
                <CycleGroupMobile
                    key={group}
                    group={group}
                    count={items.length}
                    isOpen={isDoneOpen}
                    onOpenChange={setIsDoneOpen}
                >
                    <CycleList
                        items={items}
                        isLoading={isLoading}
                        onSelectItem={onSelectItem}
                        selection={selection}
                        className="border-t-0"
                    />
                </CycleGroupMobile>
            ))}
        </MobileList>
    );
}
