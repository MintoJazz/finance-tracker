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

/** A categoria (só no acordo que não tem uma), o meio de pagamento e a revisão são as telas comuns; a dos valores é só daqui. */
const STEPS: readonly StepDecl[] = [
    { id: "classification", order: 2500, parts: ["classification"] },
    { id: "account", order: 3000 },
    { id: STEP_ID, order: 4000 },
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
 * A base de liquidar um ciclo: meio de pagamento, o que foi pago e quando, revisão. Abre pelo endereço. A
 * regra é `core/bases/pay-cycle`.
 */
export const payCycleBaseView: OperationBaseView<"PAY_CYCLE"> = {
    key: "PAY_CYCLE",
    steps: { desktop: STEPS, mobile: STEPS },
    screens: {
        [STEP_ID]: {
            desktop: perNature((wording) => ({ id: STEP_ID, title: "Valores e data", description: wording.stepDescription, schema: PaymentStepSchema, Component: PaymentStepDesktop })),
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
