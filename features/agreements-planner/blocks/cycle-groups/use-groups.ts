"use client";

import { useMemo, useState } from "react";
import { PLANNER_GROUP_BY_STATUS, PlannerGroupSchema } from "@/features/agreements-planner/schemas/planner-group.schema";
import type { CyclesSlice } from "./types";

/**
 * Os grupos com ciclos, na ordem da tela. Concluídos começa fechado, e abre sozinho quando há filtro
 * ou quando só ele tem ciclos; a escolha da pessoa vale até essa condição mudar.
 */
export function useGroups({ items, hasFilters }: CyclesSlice) {
    const groups = useMemo(
        () =>
            PlannerGroupSchema.options
                .map((group) => ({ group, items: items.filter(({ status }) => PLANNER_GROUP_BY_STATUS[status] === group) }))
                .filter((entry) => entry.items.length > 0),
        [items],
    );

    const opensByDefault = hasFilters || (groups.length === 1 && groups[0].group === "DONE");
    const [choice, setChoice] = useState({ opensByDefault, isOpen: opensByDefault });
    const isDoneOpen = choice.opensByDefault === opensByDefault ? choice.isOpen : opensByDefault;

    return { groups, isDoneOpen, setIsDoneOpen: (isOpen: boolean) => setChoice({ opensByDefault, isOpen }) };
}
