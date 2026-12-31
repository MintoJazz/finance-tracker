"use client";

import { useCallback, useMemo } from "react";
import { toast } from "@/components/ui/toast";
import type { RecurrenceDetails } from "@/domain/recurrences/models/recurrence.schema";
import { ARCHIVE_RECURRENCE_MESSAGES, RESTORE_RECURRENCE_MESSAGES, setActiveFeedback } from "@/domain/recurrences/ui/messages";
import { archiveRecurrenceAction } from "@/features/archive-recurrence/actions/archive-recurrence.action";
import { restoreRecurrenceAction } from "@/features/restore-recurrence/actions/restore-recurrence.action";
import type { RecurrencePanelCommandContext } from "@/features/recurrence-panel/commands/types";
import { setRecurrenceActiveAction } from "@/features/set-recurrence-active/actions/set-recurrence-active.action";
import { useConfirmAction } from "@/hooks/use-confirm-action";
import { useModalHref } from "@/hooks/use-modal-href";
import { useRouteModal } from "@/hooks/use-route-modal";
import { runWithFeedback } from "@/lib/result-feedback";
import { RECURRENCES_HREF, recurrenceHref, recurrencePanelHref } from "@/lib/routes";

const archive = (recurrence: RecurrenceDetails) => archiveRecurrenceAction({ id: recurrence.id });
const restore = (recurrence: RecurrenceDetails) => restoreRecurrenceAction({ id: recurrence.id });

export function useRecurrencePanel(recurrence: RecurrenceDetails) {
  const modalHref = useModalHref();
  // Fecha para a lista: o histórico pode ter outro drawer antes deste.
  const drawer = useRouteModal({ closeTo: modalHref(RECURRENCES_HREF) });

  const { context: archiveContext, open: onArchive } = useConfirmAction<RecurrenceDetails>({
    action: archive,
    messages: ARCHIVE_RECURRENCE_MESSAGES,
  });
  const { context: restoreContext, open: onRestore } = useConfirmAction<RecurrenceDetails>({
    action: restore,
    messages: RESTORE_RECURRENCE_MESSAGES,
  });

  const onSetActive = useCallback(async (item: RecurrenceDetails, isActive: boolean) => {
    const outcome = await runWithFeedback(
      () => setRecurrenceActiveAction({ id: item.id, isActive }),
      setActiveFeedback(item.name, isActive),
    );
    toast.add(outcome.feedback);
  }, []);

  const commandContext = useMemo<RecurrencePanelCommandContext>(
    () => ({
      item: recurrence,
      pageHref: recurrenceHref(recurrence.id),
      editHref: modalHref(`${recurrencePanelHref(recurrence.id)}/edit`),
      adjustAmountHref: modalHref(`${recurrencePanelHref(recurrence.id)}/adjust-amount`),
      adjustDeadlinesHref: modalHref(`${recurrencePanelHref(recurrence.id)}/adjust-deadlines`),
      onSetActive,
      onArchive,
      onRestore,
    }),
    [recurrence, modalHref, onSetActive, onArchive, onRestore],
  );

  return { drawer, commandContext, archiveContext, restoreContext };
}
