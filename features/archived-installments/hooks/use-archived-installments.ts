"use client";

import { useMemo } from "react";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { RESTORE_INSTALLMENT_MESSAGES } from "@/domain/installments/ui/messages";
import type { ArchivedInstallmentsViewProps } from "@/features/archived-installments/view/types";
import { restoreInstallmentAction } from "@/features/restore-installment/actions/restore-installment.action";
import { useConfirmAction } from "@/hooks/use-confirm-action";

const restore = (installment: InstallmentSummary) => restoreInstallmentAction({ id: installment.id });

/** Desktop e mobile só diferem no diálogo: os dois usam este hook. */
export function useArchivedInstallments(items: InstallmentSummary[]): ArchivedInstallmentsViewProps {
    const { context: restoreContext, open: onRestore } = useConfirmAction<InstallmentSummary>({
        action: restore,
        messages: RESTORE_INSTALLMENT_MESSAGES,
    });

    const context = useMemo(() => ({ onRestore }), [onRestore]);

    return { list: { items, context }, restoreContext };
}
