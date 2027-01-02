import { ALREADY_IN_TOTAL_OPTION } from "@/domain/cycles/ui/components/already-in-total-option";
import type { OperationExtension } from "@/domain/operations/ui/extension.types";
import { AlreadyInInvoiceTotalRow } from "./blocks/row";
import { unitemizedInvoiceOf } from "./unitemized-invoice-of";

/**
 * A extensão da compra que já está no total da fatura: só a opção, sem etapa. A regra é
 * `core/intents/already-in-invoice-total`.
 */
export const alreadyInInvoiceTotalExtension: OperationExtension<"ALREADY_IN_INVOICE_TOTAL"> = {
    key: "ALREADY_IN_INVOICE_TOTAL",
    flow: { addSteps: [], offerAt: ["description", "amount", "account", "date", "invoice", "classification"] },
    // Ligada, continua à vista mesmo se o valor passar do que há para detalhar: desligar sozinha faria a compra somar.
    offerFor: (draft, options) => {
        const invoice = unitemizedInvoiceOf(draft, options);
        return invoice !== undefined && (draft.intents?.ALREADY_IN_INVOICE_TOTAL != null || (draft.base?.amount ?? 0) <= invoice.amount);
    },
    offer: { ...ALREADY_IN_TOTAL_OPTION, isMobileOnly: true },
    optionRow: AlreadyInInvoiceTotalRow,
    steps: {},
    summary: (draft, options) => {
        const invoice = unitemizedInvoiceOf(draft, options);
        if (!draft.intents?.ALREADY_IN_INVOICE_TOTAL || !invoice) return null;
        const left = invoice.amount - (draft.base?.amount ?? 0);
        return {
            id: "summary.already-in-invoice-total",
            order: 3200,
            title: ALREADY_IN_TOTAL_OPTION.label,
            icon: "ListChecks",
            rows: [
                { id: "unitemized", label: "Não detalhado hoje", value: { kind: "money", cents: invoice.amount } },
                left < 0
                    ? { id: "left", label: "Depois desta compra", value: { kind: "text", text: "A compra não cabe" }, stepId: "amount" }
                    : { id: "left", label: "Depois desta compra", value: { kind: "money", cents: left } },
            ],
        };
    },
};
