"use client";

import { useCallback, useState } from "react";
import { useRouteFormModal } from "@/hooks/use-route-form-modal";
import { formatMoney } from "@/lib/formatters";
import { defineInvoiceAmountAction } from "../actions/define-invoice-amount.action";
import { buildInvoiceAmountSteps, describeInvoice } from "../blocks/step";
import type { InvoiceAmountFormValues } from "../schemas/define-invoice-amount.schema";
import type { InvoiceAmountModalInput, InvoiceAmountModalProps } from "../view/types";

const messages = ({ amount }: InvoiceAmountFormValues) => ({
    successTitle: "Valor da fatura definido",
    successDescription: `O total da fatura agora é ${formatMoney(amount)}.`,
    errorTitle: "Erro ao definir o valor da fatura",
});

export function useDefineInvoiceAmount({ invoiceRef, invoice }: InvoiceAmountModalInput): InvoiceAmountModalProps {
    const persist = useCallback((values: InvoiceAmountFormValues) => defineInvoiceAmountAction({ ...values, ...invoiceRef }), [invoiceRef]);
    const modal = useRouteFormModal<InvoiceAmountFormValues>({ persist, messages });
    // Gravar relê a rota com o modal ainda fechando; vale o que o abriu.
    const [opened] = useState(() => ({
        description: describeInvoice(invoice),
        steps: buildInvoiceAmountSteps(invoice),
        initialData: { amount: invoice.total },
    }));
    return { ...modal, ...opened };
}
