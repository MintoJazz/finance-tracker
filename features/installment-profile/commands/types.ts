import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import type { Action } from "@/types/actions.types";

export interface InstallmentProfileCommandContext {
    item: InstallmentSummary;
    editHref: string;
    changeCategoryHref: string;
    adjustValuesHref: string;
    adjustDeadlinesHref: string;
    changeCardHref: string;
    onArchive: (installment: InstallmentSummary) => void;
    onRestore: (installment: InstallmentSummary) => void;
    onClose: (installment: InstallmentSummary) => void | Promise<void>;
    onDiscard: (installment: InstallmentSummary) => void;
}

export type InstallmentProfileCommand = Action<InstallmentProfileCommandContext>;
