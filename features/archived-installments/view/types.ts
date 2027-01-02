import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import type { ArchivedInstallmentListContext } from "@/features/archived-installments/commands/list";
import type { ConfirmDialogContext } from "@/hooks/use-confirm-action";

export interface ArchivedInstallmentsViewProps {
    list: {
        items: InstallmentSummary[];
        context: ArchivedInstallmentListContext;
    };
    restoreContext: ConfirmDialogContext;
}
