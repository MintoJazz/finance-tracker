"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import type { PlannerCycleCommandContext } from "@/features/agreements-planner/commands/types";
import { PLANNER_FILTERS } from "@/features/agreements-planner/components/filters";
import { plannerCycleKey } from "@/features/agreements-planner/schemas/planner-cycle.schema";
import { PlannerFiltersSchema } from "@/features/agreements-planner/schemas/planner-search-params.schema";
import type { AgreementsPlannerInput } from "@/features/agreements-planner/view/types";
import { useUrlFilters } from "@/hooks/use-url-filters";
import { usePlannerCancelOneTime } from "./use-planner-cancel-one-time";
import { usePlannerCycleWaiver } from "./use-planner-cycle-waiver";
import { usePlannerPeriod } from "./use-planner-period";
import { usePlannerRecurrences } from "./use-planner-recurrences";
import { usePlannerSimulation } from "./use-planner-simulation";
import { usePlannerUndoPayment } from "./use-planner-undo-payment";

/** O que desktop e mobile têm em comum: tudo. Ciclos, totais e recorrências vêm da Server Page. */
export function useAgreementsPlanner({ planner, totals, recurrences }: AgreementsPlannerInput) {
    const router = useRouter();
    const filters = useUrlFilters({ schema: PlannerFiltersSchema, filters: PLANNER_FILTERS });
    const { values, patch, isPending, hasAny, clear } = filters;

    const period = usePlannerPeriod({ values, patch, horizon: planner.horizon, isPending });
    const simulation = usePlannerSimulation(planner);
    const { items, onSetEnabled } = usePlannerRecurrences(recurrences);
    const { undoPaymentDialog, onUndoPayment } = usePlannerUndoPayment();
    const { waiveCycleDialog, onWaiveCycle, undoWaiverDialog, onUndoWaiver } = usePlannerCycleWaiver();
    const { cancelOneTimeDialog, onCancelOneTime } = usePlannerCancelOneTime();

    const commandContext = useMemo<PlannerCycleCommandContext>(
        () => ({
            findCycle: (item) => planner.cycles.find((cycle) => plannerCycleKey(cycle) === plannerCycleKey(item)),
            onUndoPayment,
            onWaiveCycle,
            onUndoWaiver,
            onCancelOneTime,
            isRecurrenceEnabled: (id) => items?.find(({ recurrence }) => recurrence.id === id)?.isEnabled ?? null,
            onSetRecurrenceEnabled: onSetEnabled,
        }),
        [planner, items, onSetEnabled, onUndoPayment, onWaiveCycle, onUndoWaiver, onCancelOneTime],
    );

    return {
        period,
        filters,
        undoPaymentDialog,
        waiveCycleDialog,
        undoWaiverDialog,
        cancelOneTimeDialog,
        board: {
            cycles: {
                items: planner.cycles,
                unfilteredTotal: planner.unfilteredTotal,
                isLoading: isPending,
                hasFilters: hasAny,
                onClearFilters: clear,
            },
            totals: { data: totals, onRetry: router.refresh },
            recurrences: { items, onSetEnabled, onRetry: router.refresh },
            simulation,
            commandContext,
        },
    };
}

export type AgreementsPlannerProps = ReturnType<typeof useAgreementsPlanner>;
