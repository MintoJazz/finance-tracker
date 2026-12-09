import type { Action } from "@/types/actions.types";
import type { InstallmentListItem } from "@/modules/installments/models/schemas/installment-item.schema";

export interface InstallmentOverviewActionContext {
    onCreate: () => void;
}

export interface InstallmentActionContext {
    onView?: (installment: InstallmentListItem) => void;
    /** Edição cadastral (apenas Nome). Sempre liberada, mesmo 100% consolidado. */
    onEdit?: (installment: InstallmentListItem) => void;
    /** Troca de categoria (com seletor de escopo: abertas ou todo o parcelamento). */
    onChangeCategory?: (installment: InstallmentListItem) => void;
    /** Fluxo exclusivo de Valores e Parcelas (reconciliação de valor e quantidade). */
    onAdjustValues?: (installment: InstallmentListItem) => void;
    /** Ajuste do dia de vencimento (exclusivo de MONTHLY; oculto completamente em INVOICE). */
    onAdjustDeadlines?: (installment: InstallmentListItem) => void;
    /** Troca de cartão (exclusivo de INVOICE; oculto completamente em MONTHLY). */
    onChangeCard?: (installment: InstallmentListItem) => void;
    /** Abre a confirmação de arquivamento irreversível. */
    onArchive?: (installment: InstallmentListItem) => void;
}

export type InstallmentItemActionContext = {
    item: InstallmentListItem;
} & InstallmentActionContext;

export type InstallmentOverviewAction = Action<InstallmentOverviewActionContext>;
export type InstallmentItemAction = Action<InstallmentItemActionContext>;
