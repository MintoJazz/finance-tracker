import type { InstallmentValuesEditMode } from "../models/installment-values-mode.schema";
import { computeInstallmentAmount } from "./installment-split";

/** O valor como foi digitado: o total da compra ou o de cada parcela. Sem modo, é o total. */
export interface InstallmentAmountInput {
    amountMode?: InstallmentValuesEditMode;
    totalAmount?: number;
    installmentAmount?: number;
    totalInstallments?: number;
}

/** O total da compra, em centavos, qualquer que seja o valor digitado. Zero enquanto falta algum. */
export function resolveTotalAmount({ amountMode, totalAmount, installmentAmount, totalInstallments }: InstallmentAmountInput): number {
    return amountMode === "INSTALLMENT_AMOUNT" ? (installmentAmount || 0) * (totalInstallments || 0) : totalAmount || 0;
}

/** Trocar o modo leva o valor junto. Só olhar o outro modo e voltar não muda o total, nem por um centavo da divisão. */
export function switchAmountMode(input: InstallmentAmountInput, amountMode: InstallmentValuesEditMode): Required<Omit<InstallmentAmountInput, "totalInstallments">> {
    const fromTotal = computeInstallmentAmount(input.totalAmount, input.totalInstallments);
    if (amountMode === "INSTALLMENT_AMOUNT") return { amountMode, totalAmount: input.totalAmount || 0, installmentAmount: fromTotal };

    const isUntouched = fromTotal > 0 && fromTotal === input.installmentAmount;
    return { amountMode, totalAmount: isUntouched ? (input.totalAmount as number) : resolveTotalAmount(input), installmentAmount: input.installmentAmount || 0 };
}
