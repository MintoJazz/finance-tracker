"use client";

import { startTransition, useCallback, useOptimistic } from "react";
import { toast } from "@/components/ui/toast";
import { setActiveFeedback } from "@/domain/recurrences/ui/messages";
import { setPlannerRecurrenceActiveAction } from "@/features/agreements-planner/actions/set-planner-recurrence-active.action";
import type { PlannerRecurrence } from "@/features/agreements-planner/types";
import { runWithFeedback } from "@/lib/result-feedback";

/** Interruptores das recorrências: mudam na hora e voltam sozinhos se a gravação falhar. */
export function usePlannerRecurrences(recurrences: PlannerRecurrence[] | null) {
    const [items, setItem] = useOptimistic(
        recurrences,
        (current, { id, isEnabled }: { id: number; isEnabled: boolean }) =>
            current?.map((item) => (item.recurrence.id === id ? { ...item, isEnabled } : item)) ?? null,
    );

    const onSetEnabled = useCallback(
        ({ id, name }: { id: number; name: string }, isEnabled: boolean) => {
            startTransition(async () => {
                setItem({ id, isEnabled });
                const outcome = await runWithFeedback(
                    () => setPlannerRecurrenceActiveAction({ id, isActive: isEnabled }),
                    setActiveFeedback(name, isEnabled),
                );
                toast.add(outcome.feedback);
            });
        },
        [setItem],
    );

    return { items, onSetEnabled };
}
