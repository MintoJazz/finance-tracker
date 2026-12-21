import type { InstallmentValuesEditMode } from "../models/installment-values-mode.schema";

export interface InstallmentValuesBase {
    consolidatedInstallments: number;
    consolidatedAmount: number;
}

export interface InstallmentValuesDraft {
    totalInstallments: number;
    editMode: InstallmentValuesEditMode;
    installmentAmount: number;
    totalAmount: number;
}

function openCount(base: InstallmentValuesBase, totalInstallments: number): number {
    return Math.max(0, totalInstallments - base.consolidatedInstallments);
}

function unitFromTotal(base: InstallmentValuesBase, totalAmount: number, targetOpen: number): number {
    const remaining = Math.max(0, totalAmount - base.consolidatedAmount);
    return Math.max(1, Math.floor(remaining / targetOpen));
}

/** Mudou a quantidade: no modo "parcela" o total acompanha; no modo "total" a parcela acompanha. */
export function syncAfterCountChange(base: InstallmentValuesBase, draft: InstallmentValuesDraft): InstallmentValuesDraft {
    const targetOpen = openCount(base, draft.totalInstallments);
    if (draft.editMode === "INSTALLMENT_AMOUNT") {
        const totalAmount = Math.max(1, base.consolidatedAmount + targetOpen * (draft.installmentAmount || 0));
        return { ...draft, totalAmount };
    }
    if (targetOpen > 0) {
        return { ...draft, installmentAmount: unitFromTotal(base, draft.totalAmount || 0, targetOpen) };
    }
    return draft;
}

/** Digitou o valor da parcela: o total é recalculado. */
export function syncAfterUnitChange(base: InstallmentValuesBase, draft: InstallmentValuesDraft, installmentAmount: number): InstallmentValuesDraft {
    const totalAmount = Math.max(1, base.consolidatedAmount + openCount(base, draft.totalInstallments) * installmentAmount);
    return { ...draft, editMode: "INSTALLMENT_AMOUNT", installmentAmount, totalAmount };
}

/** Digitou o total: a parcela é recalculada (a menos que não haja parcela em aberto). */
export function syncAfterTotalChange(base: InstallmentValuesBase, draft: InstallmentValuesDraft, totalAmount: number): InstallmentValuesDraft {
    const targetOpen = openCount(base, draft.totalInstallments);
    return {
        ...draft,
        editMode: "TOTAL_AMOUNT",
        totalAmount,
        installmentAmount: targetOpen > 0 ? unitFromTotal(base, totalAmount, targetOpen) : draft.installmentAmount,
    };
}
