"use client";

import { ConfirmDialogDesktop } from "@/components/confirm-dialog/desktop";
import { FilterBarDesktop } from "@/components/filters";
import { HorizonNavigatorDesktop } from "@/domain/cycles/ui/blocks/horizon-navigator/desktop";
import { PlannerBoardDesktop } from "@/features/agreements-planner/blocks/board/desktop";
import { PLANNER_SEARCH_PLACEHOLDER } from "@/features/agreements-planner/components/filters";
import type { AgreementsPlannerProps } from "../types";

export default function AgreementsPlannerViewDesktop({ period, filters, board, undoPaymentDialog, waiveCycleDialog, undoWaiverDialog, cancelOneTimeDialog }: AgreementsPlannerProps) {
    return (
        <div className="mx-auto flex w-full max-w-[816px] min-w-0 flex-col gap-5 px-6 py-4">
            <PlannerBoardDesktop
                board={board}
                period={<HorizonNavigatorDesktop {...period} />}
                filters={<FilterBarDesktop {...filters} searchPlaceholder={PLANNER_SEARCH_PLACEHOLDER} />}
            />
            <ConfirmDialogDesktop {...undoPaymentDialog} />
            <ConfirmDialogDesktop {...waiveCycleDialog} />
            <ConfirmDialogDesktop {...undoWaiverDialog} />
            <ConfirmDialogDesktop {...cancelOneTimeDialog} />
        </div>
    );
}
