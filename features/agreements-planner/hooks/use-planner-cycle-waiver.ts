"use client";

import { useCallback, useState } from "react";
import type { ConfirmDialogCopy, ConfirmDialogProps } from "@/components/confirm-dialog/types";
import type { CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import { undoCycleWaiverDialog, UNDO_CYCLE_WAIVER_MESSAGES, waiveCycleDialog, WAIVE_CYCLE_MESSAGES } from "@/domain/cycles/ui/messages";
import { toPlannerCycleRef } from "@/features/agreements-planner/schemas/planner-cycle.schema";
import type { PlannerCycle } from "@/features/agreements-planner/types";
import { undoCycleWaiverAction } from "@/features/waive-cycle/actions/undo-cycle-waiver.action";
import { waiveCycleAction } from "@/features/waive-cycle/actions/waive-cycle.action";
import { useConfirmAction, type ConfirmActionMessages } from "@/hooks/use-confirm-action";
import { formatCivilDate } from "@/lib/formatters";
import type { Result } from "@/types/result.types";

type WaiverTarget = { name: string; ref: CycleRef };
const waive = ({ ref }: WaiverTarget) => waiveCycleAction(ref);
const undoWaiver = ({ ref }: WaiverTarget) => undoCycleWaiverAction(ref);

function useCycleConfirm(
    action: (target: WaiverTarget) => Promise<Result<void>>,
    messages: ConfirmActionMessages<WaiverTarget>,
    dialogOf: (direction: PlannerCycle["direction"]) => ConfirmDialogCopy,
) {
    const [direction, setDirection] = useState<PlannerCycle["direction"]>("DEBIT");
    const { context, open } = useConfirmAction<WaiverTarget>({ action, messages });

    const onOpen = useCallback(
        (cycle: PlannerCycle) => {
            setDirection(cycle.direction);
            // O nome se repete entre os ciclos da mesma recorrência; o vencimento diz qual é.
            const name = cycle.dueDate ? `${cycle.title} (venc. ${formatCivilDate(cycle.dueDate)})` : cycle.title;
            open({ name, ref: toPlannerCycleRef(cycle) });
        },
        [open],
    );

    const dialog: ConfirmDialogProps = { ...context, copy: dialogOf(direction) };
    return { dialog, onOpen };
}

/** "Não houve cobrança" e o desfazer dela, cada um com a sua confirmação. */
export function usePlannerCycleWaiver() {
    const waiver = useCycleConfirm(waive, WAIVE_CYCLE_MESSAGES, waiveCycleDialog);
    const undo = useCycleConfirm(undoWaiver, UNDO_CYCLE_WAIVER_MESSAGES, undoCycleWaiverDialog);
    return { waiveCycleDialog: waiver.dialog, onWaiveCycle: waiver.onOpen, undoWaiverDialog: undo.dialog, onUndoWaiver: undo.onOpen };
}
