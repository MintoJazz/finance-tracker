import type { Action } from "@/types/actions.types";
import type { InstallmentSummary } from "@/modules/installments/models/schemas/installment-item.schema";

export interface InstallmentOverviewActionContext {
    onCreate: () => void;
}

export interface InstallmentActionContext {
    onView?: (installment: InstallmentSummary) => void;
    /** Edição cadastral (apenas Nome). Sempre liberada, mesmo 100% consolidado. */
    onEdit?: (installment: InstallmentSummary) => void;
    /** Troca de categoria (com seletor de escopo: abertas ou todo o parcelamento). */
    onChangeCategory?: (installment: InstallmentSummary) => void;
    /** Fluxo exclusivo de Valores e Parcelas (reconciliação de valor e quantidade). */
    onAdjustValues?: (installment: InstallmentSummary) => void;
    /** Ajuste do dia de vencimento (exclusivo de MONTHLY; oculto completamente em INVOICE). */
    onAdjustDeadlines?: (installment: InstallmentSummary) => void;
    /** Troca de cartão (exclusivo de INVOICE; oculto completamente em MONTHLY). */
    onChangeCard?: (installment: InstallmentSummary) => void;
    /** Abre a confirmação de arquivamento irreversível. */
    onArchive?: (installment: InstallmentSummary) => void;
}

export type InstallmentItemActionContext = {
    item: InstallmentSummary;
} & InstallmentActionContext;

export type InstallmentOverviewAction = Action<InstallmentOverviewActionContext>;
export type InstallmentItemAction = Action<InstallmentItemActionContext>;
