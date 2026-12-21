"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo } from "react";
import { useBreadcrumbLabel } from "@/components/header";
import { toast } from "@/components/ui/toast";
import { PAYMENT_LABELS, RECEIPT_LABELS } from "@/domain/cycles/ui/themes/cycle-status";
import type { RecurrenceDetails } from "@/domain/recurrences/models/recurrence.schema";
import {
    ARCHIVE_RECURRENCE_MESSAGES,
    RESTORE_RECURRENCE_MESSAGES,
    setActiveFeedback,
} from "@/domain/recurrences/ui/messages";
import { archiveRecurrenceAction } from "@/features/archive-recurrence/actions/archive-recurrence.action";
import type { RecurrenceProfileCommandContext } from "@/features/recurrence-profile/commands/types";
import { restoreRecurrenceAction } from "@/features/restore-recurrence/actions/restore-recurrence.action";
import { setRecurrenceActiveAction } from "@/features/set-recurrence-active/actions/set-recurrence-active.action";
import { useConfirmAction } from "@/hooks/use-confirm-action";
import { useModalHref } from "@/hooks/use-modal-href";
import { runWithFeedback } from "@/lib/result-feedback";
import { recurrenceHref } from "@/lib/routes";
import type { RecurrenceProfileInput } from "../view/types";
import { useRecurrenceCycleFilters } from "./use-cycle-filters";

const archive = (recurrence: RecurrenceDetails) => archiveRecurrenceAction({ id: recurrence.id });
const restore = (recurrence: RecurrenceDetails) => restoreRecurrenceAction({ id: recurrence.id });

/**
 * O que desktop e mobile têm em comum. Perfil e ciclos vêm da Server Page: depois de uma
 * escrita, o `revalidatePath` da action entrega os novos por props.
 */
export function useRecurrenceProfile({ profile, cycles: data }: RecurrenceProfileInput) {
    const router = useRouter();
    const modalHref = useModalHref();
    useBreadcrumbLabel("recurrenceProfile", profile.name);
    const cycleFilters = useRecurrenceCycleFilters();

    const { context: archiveContext, open: onArchive } = useConfirmAction<RecurrenceDetails>({
        action: archive,
        messages: ARCHIVE_RECURRENCE_MESSAGES,
        onSuccess: () => router.replace("/recurrences"),
    });
    const { context: restoreContext, open: onRestore } = useConfirmAction<RecurrenceDetails>({
        action: restore,
        messages: RESTORE_RECURRENCE_MESSAGES,
    });

    const onSetActive = useCallback(async (recurrence: RecurrenceDetails, isActive: boolean) => {
        const outcome = await runWithFeedback(
            () => setRecurrenceActiveAction({ id: recurrence.id, isActive }),
            setActiveFeedback(recurrence.name, isActive),
        );
        toast.add(outcome.feedback);
    }, []);

    const commandContext = useMemo<RecurrenceProfileCommandContext>(
        () => ({
            item: profile,
            editHref: modalHref(`${recurrenceHref(profile.id)}/edit`),
            adjustAmountHref: modalHref(`${recurrenceHref(profile.id)}/adjust-amount`),
            adjustDeadlinesHref: modalHref(`${recurrenceHref(profile.id)}/adjust-deadlines`),
            onSetActive,
            onArchive,
            onRestore,
        }),
        [profile, modalHref, onSetActive, onArchive, onRestore],
    );

    const cycles = {
        ...cycleFilters,
        data,
        settlementLabels: profile.direction === "CREDIT" ? RECEIPT_LABELS : PAYMENT_LABELS,
    };

    return { profile, cycles, commandContext, archiveContext, restoreContext };
}

export type RecurrenceProfileBase = ReturnType<typeof useRecurrenceProfile>;
