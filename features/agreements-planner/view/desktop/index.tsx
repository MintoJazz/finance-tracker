"use client";

import { ConfirmDialogDesktop } from "@/components/confirm-dialog/desktop";
import { FilterBarDesktop } from "@/components/filters";
import { HorizonNavigatorDesktop } from "@/domain/cycles/ui/blocks/horizon-navigator/desktop";
import { PlannerBoardDesktop } from "@/features/agreements-planner/blocks/board/desktop";
import { PLANNER_SEARCH_PLACEHOLDER } from "@/features/agreements-planner/components/filters";
import type { AgreementsPlannerProps } from "../types";

export default function AgreementsPlannerViewDesktop({ period, filters, board, undoPaymentDialog, cancelOneTimeDialog }: AgreementsPlannerProps) {
    return (
        <div className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-5 p-4 md:p-6 lg:max-w-6xl lg:p-8 lg:py-2">
            <PlannerBoardDesktop board={board}>
                <HorizonNavigatorDesktop {...period} />
                <FilterBarDesktop {...filters} searchPlaceholder={PLANNER_SEARCH_PLACEHOLDER} />
            </PlannerBoardDesktop>
            <ConfirmDialogDesktop {...undoPaymentDialog} />
            <ConfirmDialogDesktop {...cancelOneTimeDialog} />
        </div>
    );
}
