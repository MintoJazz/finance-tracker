import type { WizardStep } from "@/components/wizard";
import type { ConfirmDialogContext } from "@/hooks/use-confirm-action";
import type { UseRouteFormModalReturn } from "@/hooks/use-route-form-modal";
import type { InvoiceAmountFormValues, InvoiceRef } from "../schemas/define-invoice-amount.schema";
import type { InvoiceAmountPreview } from "../use-cases/get-invoice-amount.use-case";

export interface InvoiceAmountModalInput {
    invoiceRef: InvoiceRef;
    invoice: InvoiceAmountPreview;
}

export interface InvoiceAmountModalProps extends UseRouteFormModalReturn<InvoiceAmountFormValues> {
    description: string;
    steps: WizardStep<InvoiceAmountFormValues>[];
    initialData: InvoiceAmountFormValues;
    /** Pede a confirmação para remover; `null` quando não há valor definido. */
    onClear: (() => void) | null;
    /** A confirmação de remover o valor definido. */
    clearContext: ConfirmDialogContext;
}
