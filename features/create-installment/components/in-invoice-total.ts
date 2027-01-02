import type { UnitemizedInvoice } from "@/domain/cycles/models/unitemized-invoice.schema";
import { computeLastInstallmentDate } from "@/domain/installments/core/installment-split";
import { firstInvoiceOf } from "@/domain/installments/models/installment-form.schema";
import { paymentMethodOf, type InstallmentFormValues } from "../schemas/create-installment.schema";
import type { InstallmentFormOptions } from "../schemas/form-options.schema";

/** Se alguma parcela cai numa fatura com valor a detalhar: só aí faz sentido dizer que ela já está no total. */
export function canBeInInvoiceTotal(data: Partial<InstallmentFormValues>, { accounts }: Pick<InstallmentFormOptions, "accounts">): boolean {
    const paymentMethod = paymentMethodOf(data);
    const invoices: readonly UnitemizedInvoice[] = accounts.find(({ id, kind }) => kind === "CREDIT" && paymentMethod?.kind === "CREDIT" && id === paymentMethod.id)?.unitemizedInvoices ?? [];
    const first = firstInvoiceOf({ paymentMethod, firstInvoice: data.firstInvoice })?.from ?? data.purchaseDate;
    if (invoices.length === 0 || !first) return false;
    const last = computeLastInstallmentDate(first, Number(data.totalInstallments) || 1);
    return last !== null && invoices.some(({ from, to }) => to >= first && from <= last);
}
