"use client";

import { ConfirmDialogMobile } from "@/components/confirm-dialog/mobile";
import { FilterBarMobile } from "@/components/filters";
import { HorizonNavigatorMobile } from "@/domain/cycles/ui/blocks/horizon-navigator/mobile";
import { PlannerBoardMobile } from "@/features/agreements-planner/blocks/board/mobile";
import { PLANNER_SEARCH_PLACEHOLDER } from "@/features/agreements-planner/components/filters";
import type { AgreementsPlannerProps } from "../types";

export default function AgreementsPlannerViewMobile({ period, filters, board, undoPaymentDialog, waiveCycleDialog, undoWaiverDialog, cancelOneTimeDialog }: AgreementsPlannerProps) {
    return (
        <div className="flex w-full flex-col pb-12">
            <div className="border-b border-border">
                <HorizonNavigatorMobile {...period} />
            </div>
            <PlannerBoardMobile board={board}>
                <FilterBarMobile
                    {...filters}
                    searchPlaceholder={PLANNER_SEARCH_PLACEHOLDER}
                    count={{ shown: board.cycles.items.length, total: board.cycles.unfilteredTotal }}
                    className="px-4 py-3"
                />
            </PlannerBoardMobile>
            <ConfirmDialogMobile {...undoPaymentDialog} />
            <ConfirmDialogMobile {...waiveCycleDialog} />
            <ConfirmDialogMobile {...undoWaiverDialog} />
            <ConfirmDialogMobile {...cancelOneTimeDialog} />
        </div>
    );
}
