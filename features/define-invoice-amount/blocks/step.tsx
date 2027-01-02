import { Trash2 } from "lucide-react";
import { MONEY_INPUT_CLASS, MoneyInput } from "@/components/form";
import { Button } from "@/components/ui/button";
import type { WizardStep } from "@/components/wizard";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import { InvoiceAmountFormSchema, type InvoiceAmountFormValues } from "../schemas/define-invoice-amount.schema";
import type { InvoiceAmountPreview } from "../use-cases/get-invoice-amount.use-case";

export const INVOICE_AMOUNT_TITLE = "Definir valor da fatura";
export const SUBMIT_TEXT = "Definir valor";

/** De qual fatura se trata. */
export const describeInvoice = ({ cardName, dueDate }: InvoiceAmountPreview): string => `${cardName}, com vencimento em ${formatCivilDate(dueDate)}.`;

/** Um passo só, igual no computador e no celular: o total que veio do banco e, se já há um, o jeito de remover. */
export const buildInvoiceAmountSteps = (invoice: InvoiceAmountPreview, onClear: () => void): WizardStep<InvoiceAmountFormValues>[] => {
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
            {
                name: "clear",
                hidden: () => !invoice.isDefined,
                children: () => (
                    <Button type="button" variant="destructive" size="sm" className="self-start" onClick={onClear}>
                        <Trash2 data-icon="inline-start" />
                        Remover valor definido
                    </Button>
                ),
            },
        ],
    };
    return [step as unknown as WizardStep<InvoiceAmountFormValues>];
};
