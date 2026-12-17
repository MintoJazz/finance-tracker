import type { CycleSummaryLabels } from "@/domain/cycles/ui/components/cycle-summary/types";

/** Vocabulário do resumo do ciclo quando o ciclo é a fatura do cartão. */
export const INVOICE_SUMMARY_LABELS: CycleSummaryLabels = {
    total: "Total da fatura",
    period: "Ciclo",
    dueDate: "Vencimento",
    paid: "Pago",
    open: "Em aberto",
};
