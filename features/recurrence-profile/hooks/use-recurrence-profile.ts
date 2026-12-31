"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo } from "react";
import { useBreadcrumbLabel } from "@/components/header";
import { toast } from "@/components/ui/toast";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import type { CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import { UNDO_CYCLE_PAYMENT_MESSAGES } from "@/domain/cycles/ui/messages";
import type { RecurrenceDetails } from "@/domain/recurrences/models/recurrence.schema";
import {
    ARCHIVE_RECURRENCE_MESSAGES,
    RESTORE_RECURRENCE_MESSAGES,
    setActiveFeedback,
} from "@/domain/recurrences/ui/messages";
import { archiveRecurrenceAction } from "@/features/archive-recurrence/actions/archive-recurrence.action";
import { undoCyclePaymentAction } from "@/features/pay-cycle/actions/undo-cycle-payment.action";
import type { RecurrenceCycleCommandContext, RecurrenceProfileCommandContext } from "@/features/recurrence-profile/commands/types";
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
type PaidCycle = { name: string; ref: CycleRef };
const undoPayment = ({ ref }: PaidCycle) => undoCyclePaymentAction(ref);

/**
 * O que desktop e mobile têm em comum. Perfil e ciclos vêm da Server Page: depois de uma
 * escrita, o `revalidatePath` da action entrega os novos por props.
 */
export function useRecurrenceProfile({ profile, cycles: data }: RecurrenceProfileInput) {
    const router = useRouter();
    const modalHref = useModalHref();
    useBreadcrumbLabel("recurrenceProfile", profile.name);
    const basePath = recurrenceHref(profile.id);
    const cycleFilters = useRecurrenceCycleFilters({ basePath });

    const { context: archiveContext, open: onArchive } = useConfirmAction<RecurrenceDetails>({
        action: archive,
        messages: ARCHIVE_RECURRENCE_MESSAGES,
        onSuccess: () => router.replace("/recurrences"),
    });
    const { context: restoreContext, open: onRestore } = useConfirmAction<RecurrenceDetails>({
        action: restore,
        messages: RESTORE_RECURRENCE_MESSAGES,
    });

    const { context: undoPaymentContext, open: openUndoPayment } = useConfirmAction<PaidCycle>({
        action: undoPayment,
        messages: UNDO_CYCLE_PAYMENT_MESSAGES,
    });
    const cycleCommandContext = useMemo<RecurrenceCycleCommandContext>(
        () => ({
            recurrenceId: profile.id,
            isArchived: profile.isArchived,
            onUndoPayment: ({ title, from }: CycleListItem) =>
                openUndoPayment({ name: title, ref: { type: "RECURRENCE", id: profile.id, from } }),
        }),
        [profile.id, profile.isArchived, openUndoPayment],
    );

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

    const cycles = { ...cycleFilters, data, basePath, commandContext: cycleCommandContext };

    return { profile, cycles, commandContext, archiveContext, restoreContext, undoPaymentContext };
}

export type RecurrenceProfileBase = ReturnType<typeof useRecurrenceProfile>;
