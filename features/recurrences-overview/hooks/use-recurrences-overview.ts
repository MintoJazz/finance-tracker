"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo } from "react";
import { toast } from "@/components/ui/toast";
import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import { ARCHIVE_RECURRENCE_MESSAGES, setActiveFeedback } from "@/domain/recurrences/ui/messages";
import { archiveRecurrenceAction } from "@/features/archive-recurrence/actions/archive-recurrence.action";
import type {
    RecurrenceListCommandContext,
    RecurrencesOverviewCommandContext,
} from "@/features/recurrences-overview/commands/types";
import { setRecurrenceActiveAction } from "@/features/set-recurrence-active/actions/set-recurrence-active.action";
import { useConfirmAction } from "@/hooks/use-confirm-action";
import { useModalHref } from "@/hooks/use-modal-href";
import { runWithFeedback } from "@/lib/result-feedback";
import { RECURRENCES_HREF, recurrenceHref } from "@/lib/routes";

const archive = (recurrence: RecurrenceSummary) => archiveRecurrenceAction({ id: recurrence.id });

/** O que desktop e mobile têm em comum: comandos e confirmação de arquivar. */
export function useRecurrencesOverview() {
    const router = useRouter();
    const modalHref = useModalHref();

    const { context: archiveContext, open: onArchive } = useConfirmAction<RecurrenceSummary>({
        action: archive,
        messages: ARCHIVE_RECURRENCE_MESSAGES,
    });

    const onSetActive = useCallback(async (recurrence: RecurrenceSummary, isActive: boolean) => {
        const outcome = await runWithFeedback(
            () => setRecurrenceActiveAction({ id: recurrence.id, isActive }),
            setActiveFeedback(recurrence.name, isActive),
        );
        toast.add(outcome.feedback);
    }, []);

    const commandContext = useMemo<RecurrencesOverviewCommandContext>(
        () => ({ createHref: modalHref(`${RECURRENCES_HREF}/create`), archivedHref: modalHref(`${RECURRENCES_HREF}/archived`) }),
        [modalHref],
    );

    const listCommandContext = useMemo<RecurrenceListCommandContext>(
        () => ({
            onView: (recurrence) => router.push(recurrenceHref(recurrence.id)),
            editHref: (recurrence) => modalHref(`${recurrenceHref(recurrence.id)}/edit`),
            adjustAmountHref: (recurrence) => modalHref(`${recurrenceHref(recurrence.id)}/adjust-amount`),
            adjustDeadlinesHref: (recurrence) => modalHref(`${recurrenceHref(recurrence.id)}/adjust-deadlines`),
            onSetActive,
            onArchive,
        }),
        [router, modalHref, onSetActive, onArchive],
    );

    return { list: { context: listCommandContext }, commandContext, archiveContext };
}

export type RecurrencesOverviewBase = ReturnType<typeof useRecurrencesOverview>;
