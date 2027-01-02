"use client";

import { useCallback, useState } from "react";
import { CLEAR_INVOICE_AMOUNT_MESSAGES } from "@/domain/cycles/ui/messages";
import { useConfirmAction } from "@/hooks/use-confirm-action";
import { useRouteFormModal } from "@/hooks/use-route-form-modal";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import { clearInvoiceAmountAction } from "../actions/clear-invoice-amount.action";
import { defineInvoiceAmountAction } from "../actions/define-invoice-amount.action";
import { buildInvoiceAmountSteps, describeInvoice } from "../blocks/step";
import type { InvoiceAmountFormValues, InvoiceRef } from "../schemas/define-invoice-amount.schema";
import type { InvoiceAmountModalInput, InvoiceAmountModalProps } from "../view/types";

const messages = ({ amount }: InvoiceAmountFormValues) => ({
    successTitle: "Valor da fatura definido",
    successDescription: `O total da fatura agora é ${formatMoney(amount)}.`,
    errorTitle: "Erro ao definir o valor da fatura",
});

type ClearTarget = InvoiceRef & { name: string };
const clear = ({ cardId, from }: ClearTarget) => clearInvoiceAmountAction({ cardId, from });

export function useDefineInvoiceAmount({ invoiceRef, invoice }: InvoiceAmountModalInput): InvoiceAmountModalProps {
    const persist = useCallback((values: InvoiceAmountFormValues) => defineInvoiceAmountAction({ ...values, ...invoiceRef }), [invoiceRef]);
    const modal = useRouteFormModal<InvoiceAmountFormValues>({ persist, messages });
    const { context: clearContext, open: openClear } = useConfirmAction<ClearTarget>({ action: clear, messages: CLEAR_INVOICE_AMOUNT_MESSAGES, onSuccess: modal.onClose });
    // Gravar relê a rota com o modal ainda fechando; vale o que o abriu.
    const [opened] = useState(() => ({
        description: describeInvoice(invoice),
        steps: buildInvoiceAmountSteps(invoice),
        onClear: invoice.isDefined ? () => openClear({ ...invoiceRef, name: `${invoice.cardName} (venc. ${formatCivilDate(invoice.dueDate)})` }) : null,
        initialData: { amount: invoice.total },
    }));
    return { ...modal, ...opened, clearContext };
}
