import { z } from "zod";
import { paymentAmountsRefusal, type CyclePaymentAmounts } from "@/domain/cycles/core/cycle-payment-amounts";
import { FUTURE_PAYMENT_DATE_MESSAGE } from "@/domain/cycles/core/plan-cycle-payment";
import { BaseSliceSchema } from "@/domain/operations/models/operation-draft.schema";
import { PayCycleSliceSchema } from "@/domain/operations/models/pay-cycle.schema";
import { toCivilString } from "@/lib/civil-date";

const kind = z.object({ key: z.literal("PAY_CYCLE"), slice: PayCycleSliceSchema });
const amounts = { base: BaseSliceSchema.pick({ amount: true, accountKind: true }), kind };
const date = { base: BaseSliceSchema.pick({ dueDate: true }) };

const refineAmounts = ({ base, kind: { slice } }: { base: { amount: CyclePaymentAmounts["amount"]; accountKind: string }; kind: z.infer<typeof kind> }, ctx: z.RefinementCtx) => {
    const message = paymentAmountsRefusal({ total: slice.total, amount: base.amount }, { hasEntries: slice.remaining > 0, onCard: base.accountKind === "CREDIT" });
    if (message) ctx.addIssue({ code: "custom", path: ["base", "amount"], message });
};
// "Hoje" é o dia local de quem preenche, lido na hora de validar.
const refineDate = ({ base }: { base: { dueDate: string } }, ctx: z.RefinementCtx) => {
    if (base.dueDate > toCivilString(new Date())) ctx.addIssue({ code: "custom", path: ["base", "dueDate"], message: FUTURE_PAYMENT_DATE_MESSAGE });
};

/** Um pedaço do rascunho por tela: o valor e a data no mobile, os dois juntos no desktop. */
export const PaymentAmountStepSchema = z.object(amounts).superRefine(refineAmounts);
export const PaymentDateStepSchema = z.object(date).superRefine(refineDate);
export const PaymentStepSchema = z.object({ base: amounts.base.extend(date.base.shape), kind }).superRefine(refineAmounts).superRefine(refineDate);
