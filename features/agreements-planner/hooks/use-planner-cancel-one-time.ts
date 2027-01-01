"use client";

import { useCallback } from "react";
import { Ban } from "lucide-react";
import type { ConfirmDialogCopy, ConfirmDialogProps } from "@/components/confirm-dialog/types";
import type { PlannerCycle } from "@/features/agreements-planner/types";
import { cancelOneTimeAction } from "@/features/cancel-one-time/actions/cancel-one-time.action";
import { useConfirmAction, type ConfirmActionMessages } from "@/hooks/use-confirm-action";

type OneTime = { id: number; name: string };
const cancel = ({ id }: OneTime) => cancelOneTimeAction({ id });

const MESSAGES: ConfirmActionMessages<OneTime> = {
    successTitle: "Lançamento cancelado",
    successDescription: ({ name }) => `"${name}" saiu do planner.`,
    errorTitle: "Erro ao cancelar lançamento",
};

const COPY: ConfirmDialogCopy = {
    title: "Cancelar lançamento",
    descriptionBefore: "Deseja cancelar ",
    descriptionAfter: "? O lançamento marcado sai do planner, e não dá para reativar depois. O que já tiver sido registrado continua no histórico, com o estorno.",
    confirmLabel: "Sim, cancelar lançamento",
    submittingLabel: "Cancelando...",
    icon: Ban,
    tone: "destructive",
};

/** Confirmação do cancelamento do pontual. */
export function usePlannerCancelOneTime() {
    const { context, open } = useConfirmAction<OneTime>({ action: cancel, messages: MESSAGES });
    const onCancelOneTime = useCallback((cycle: PlannerCycle) => open({ id: cycle.agreement.target.id, name: cycle.title }), [open]);

    const cancelOneTimeDialog: ConfirmDialogProps = { ...context, copy: COPY };
    return { cancelOneTimeDialog, onCancelOneTime };
}
