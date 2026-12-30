"use client";

import { useCallback, useState } from "react";
import type { ConfirmDialogProps } from "@/components/confirm-dialog/types";
import type { CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import { UNDO_CYCLE_PAYMENT_MESSAGES, undoCyclePaymentDialog } from "@/domain/cycles/ui/messages";
import { toPlannerCycleRef } from "@/features/agreements-planner/schemas/planner-cycle.schema";
import type { PlannerCycle } from "@/features/agreements-planner/types";
import { undoCyclePaymentAction } from "@/features/pay-cycle/actions/undo-cycle-payment.action";
import { useConfirmAction } from "@/hooks/use-confirm-action";
import { formatCivilDate } from "@/lib/formatters";

type PaidCycle = { name: string; ref: CycleRef };
const undoPayment = ({ ref }: PaidCycle) => undoCyclePaymentAction(ref);

/** Confirmação do desfazer, com o texto do acordo e da direção do ciclo escolhido. */
export function usePlannerUndoPayment() {
    const [copy, setCopy] = useState(() => undoCyclePaymentDialog("RECURRENCE", "DEBIT"));
    const { context, open } = useConfirmAction<PaidCycle>({ action: undoPayment, messages: UNDO_CYCLE_PAYMENT_MESSAGES });

    const onUndoPayment = useCallback(
        (cycle: PlannerCycle) => {
            setCopy(undoCyclePaymentDialog(cycle.agreement.type, cycle.direction));
            // O nome se repete entre os ciclos da mesma recorrência; o vencimento diz qual é.
            const name = cycle.dueDate ? `${cycle.title} (venc. ${formatCivilDate(cycle.dueDate)})` : cycle.title;
            open({ name, ref: toPlannerCycleRef(cycle) });
        },
        [open],
    );

    const undoPaymentDialog: ConfirmDialogProps = { ...context, copy };
    return { undoPaymentDialog, onUndoPayment };
}
