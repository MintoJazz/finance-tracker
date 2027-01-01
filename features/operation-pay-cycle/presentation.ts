import type { StepDecl } from "@/domain/operations/core/flow";
import type { SummaryRow } from "@/domain/operations/core/summary";
import type { OperationNature } from "@/domain/operations/models/operation-draft.schema";
import type { OperationBaseView, StepScreen } from "@/domain/operations/ui/extension.types";
import { PaymentStepDesktop } from "./blocks/steps/payment/payment-desktop";
import { PaymentAmountMobile, PaymentDateMobile } from "./blocks/steps/payment/payment-mobile";
import { paymentWording } from "./payment-wording";
import { PaymentAmountStepSchema, PaymentDateStepSchema, PaymentStepSchema } from "./schemas/payment-step.schema";

const STEP_ID = "payment";
const AMOUNT_SCREEN_ID = `${STEP_ID}.amount`;
const DATE_SCREEN_ID = `${STEP_ID}.date`;

/** No computador, uma etapa com tudo, sem revisão. */
const DESKTOP_STEPS: readonly StepDecl[] = [{ id: STEP_ID, order: 3000, covers: ["account", "amount", "date", "classification"] }];

/** No celular, o meio de pagamento, a categoria (só no acordo que não tem uma) e a revisão são as telas comuns; a dos valores é só daqui. */
const MOBILE_STEPS: readonly StepDecl[] = [
    { id: "account", order: 3000 },
    { id: STEP_ID, order: 4000, covers: ["amount", "date"] },
    { id: "classification", order: 6000, parts: ["classification"] },
    { id: "review", order: 9000 },
];

const NATURES: readonly OperationNature[] = ["PAY", "RECEIVE"];

/** O título de uma tela é fixo: a mesma tela é declarada uma vez para pagar e outra para receber. */
const perNature = (screen: (wording: ReturnType<typeof paymentWording>) => Pick<StepScreen, "id" | "title" | "description" | "schema" | "Component">): StepScreen[] =>
    NATURES.map((nature) => ({
        ...screen(paymentWording(nature)),
        field: "kind",
        requireValid: true,
        keepFieldFocus: true,
        when: (draft) => (draft.nature ?? "PAY") === nature,
    }));

/**
 * A base de liquidar um ciclo: meio de pagamento, o que foi pago, quando e, se faltar, a categoria. Abre pelo endereço. A
 * regra é `core/bases/pay-cycle`.
 */
export const payCycleBaseView: OperationBaseView<"PAY_CYCLE"> = {
    key: "PAY_CYCLE",
    steps: { desktop: DESKTOP_STEPS, mobile: MOBILE_STEPS },
    heading: ({ nature }) => {
        const { submit, stepDescription } = paymentWording(nature);
        return { title: submit, description: stepDescription, submitText: submit };
    },
    screens: {
        [STEP_ID]: {
            desktop: [{ id: STEP_ID, title: "Pagamento", field: "kind", schema: PaymentStepSchema, Component: PaymentStepDesktop }],
            mobile: [
                ...perNature((wording) => ({ id: AMOUNT_SCREEN_ID, title: wording.amountTitle, schema: PaymentAmountStepSchema, Component: PaymentAmountMobile })),
                ...perNature((wording) => ({ id: DATE_SCREEN_ID, title: wording.dateTitle, schema: PaymentDateStepSchema, Component: PaymentDateMobile })),
            ],
        },
    },
    editAt: { amount: AMOUNT_SCREEN_ID, dueDate: DATE_SCREEN_ID },
    summary: ({ kind, nature, base }) => {
        const slice = kind?.key === "PAY_CYCLE" ? kind.slice : undefined;
        if (!slice) return null;
        const wording = paymentWording(nature);
        const isTotalFixed = slice.remaining > 0;
        const open = slice.total - (base?.amount ?? 0);
        const money = (id: string, label: string, cents: number, stepId?: string): SummaryRow => ({ id, label, value: { kind: "money", cents }, stepId });
        return {
            id: "summary.pay-cycle",
            order: 900,
            title: wording.summaryTitle,
            icon: "CalendarCheck",
            rows: [
                { id: "agreement", label: "Acordo", value: { kind: "text", text: slice.preview.agreement.name } },
                { id: "dueDate", label: "Vencimento do ciclo", value: { kind: "date", iso: slice.preview.dueDate } },
                isTotalFixed ? money("total", wording.missing, slice.total) : money("total", "Valor da conta", slice.total, AMOUNT_SCREEN_ID),
                ...(open > 0 ? [money("open", "Fica em aberto", open)] : []),
            ],
        };
    },
};
