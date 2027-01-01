import { MoneyInput } from "@/components/form";
import type { WizardStep } from "@/components/wizard";
import type { CategoryOptions } from "@/domain/categories/models/category.schema";
import type { SearchTokens } from "@/domain/categories/ui/blocks/category-classification/category-appearance-fields";
import { optionalClassificationMobileSteps } from "@/domain/categories/ui/blocks/category-classification/optional-classification";
import { categorySelectField } from "@/domain/categories/ui/blocks/category-selection";
import { formatCivilDate } from "@/lib/formatters";
import type { FormFieldItem } from "@/types/form.types";
import { AmountStepSchema, BillStepSchema, type CycleBillFormValues } from "../schemas/record-cycle-bill.schema";
import type { CycleBillPreview } from "../use-cases/get-cycle-bill.use-case";

type Step = WizardStep<CycleBillFormValues>;
/** Cada passo só conhece os campos dele. */
const asStep = (step: unknown) => step as Step;

export const BILL_TITLES = { DEBIT: "Ainda vou pagar", CREDIT: "Ainda vou receber" } as const;
export const SUBMIT_TEXT = "Registrar conta";

/** De qual conta se trata e o que muda ao gravar. */
export const describeBill = ({ name, dueDate, direction }: CycleBillPreview): string =>
    `"${name}", com vencimento em ${formatCivilDate(dueDate)}, fica ${direction === "DEBIT" ? "atrasada e entra nos totais até você marcar o pagamento" : "em atraso e entra nos totais até você marcar o recebimento"}.`;

const amountField = (description: string): FormFieldItem<CycleBillFormValues> => ({
    name: "amount",
    label: "Valor",
    description,
    children: (
        <MoneyInput className="h-13 w-full rounded-lg border border-input bg-transparent px-3.5 font-mono text-xl font-bold tabular-nums transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset aria-invalid:border-destructive dark:bg-input/30" />
    ),
});

/** Computador: o valor e, quando o acordo não tem uma, a categoria. */
export const buildBillDesktopSteps = (bill: CycleBillPreview, options: CategoryOptions, searchTokens: SearchTokens): Step[] => [
    asStep({
        id: "main",
        title: BILL_TITLES[bill.direction],
        description: describeBill(bill),
        schema: BillStepSchema,
        fields: [
            amountField("Vale só para este ciclo. O valor do contrato não muda."),
            ...(bill.needsCategory
                ? [{ ...categorySelectField<CycleBillFormValues>({ options, searchTokens }), description: "Fica guardada na recorrência para os próximos ciclos." }]
                : []),
        ],
    }),
];

/** Celular: um assunto por tela, sem a descrição do passo, que só o computador mostra; as da categoria só existem quando ela falta. */
export const buildBillMobileSteps = (bill: CycleBillPreview, options: CategoryOptions, searchTokens: SearchTokens): Step[] => [
    asStep({ id: "amount", title: BILL_TITLES[bill.direction], schema: AmountStepSchema, fields: [amountField(describeBill(bill))] }),
    ...optionalClassificationMobileSteps<CycleBillFormValues>(options, searchTokens),
];
