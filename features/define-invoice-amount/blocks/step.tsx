import { MONEY_INPUT_CLASS, MoneyInput } from "@/components/form";
import type { WizardStep } from "@/components/wizard";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import { InvoiceAmountFormSchema, type InvoiceAmountFormValues } from "../schemas/define-invoice-amount.schema";
import type { InvoiceAmountPreview } from "../use-cases/get-invoice-amount.use-case";

export const INVOICE_AMOUNT_TITLE = "Definir valor da fatura";
export const SUBMIT_TEXT = "Definir valor";

/** De qual fatura se trata. */
export const describeInvoice = ({ cardName, dueDate }: InvoiceAmountPreview): string => `${cardName}, com vencimento em ${formatCivilDate(dueDate)}.`;

/** Um passo só, igual no computador e no celular: o total que veio do banco. */
export const buildInvoiceAmountSteps = (invoice: InvoiceAmountPreview): WizardStep<InvoiceAmountFormValues>[] => {
    const step = {
        id: "amount",
        title: INVOICE_AMOUNT_TITLE,
        schema: InvoiceAmountFormSchema,
        submitText: SUBMIT_TEXT,
        fields: [
            {
                name: "amount",
                label: "Total que veio do banco",
                description: `Já lançado: ${formatMoney(invoice.launched)}. A diferença fica na fatura como "Não detalhado".`,
                children: <MoneyInput placeholder="R$ 0,00" className={MONEY_INPUT_CLASS} />,
            },
        ],
    };
    return [step as unknown as WizardStep<InvoiceAmountFormValues>];
};
