import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import type { Action } from "@/types/actions.types";

export interface InstallmentsOverviewCommandContext {
    createHref: string;
    archivedHref: string;
}

export interface InstallmentListCommandContext {
    onView: (installment: InstallmentSummary) => void;
    editHref: (installment: InstallmentSummary) => string;
    changeCategoryHref: (installment: InstallmentSummary) => string;
    adjustValuesHref: (installment: InstallmentSummary) => string;
    adjustDeadlinesHref: (installment: InstallmentSummary) => string;
    changeCardHref: (installment: InstallmentSummary) => string;
    onArchive: (installment: InstallmentSummary) => void;
    onClose: (installment: InstallmentSummary) => void | Promise<void>;
    onDiscard: (installment: InstallmentSummary) => void;
}

export type InstallmentListItemCommandContext = InstallmentListCommandContext & { item: InstallmentSummary };

export type InstallmentsOverviewCommand = Action<InstallmentsOverviewCommandContext>;
export type InstallmentListCommand = Action<InstallmentListItemCommandContext>;
