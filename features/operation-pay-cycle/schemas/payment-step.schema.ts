import { z } from "zod";
import { CategoryClassificationBaseSchema, refineNamedClassification } from "@/domain/categories/models/category-classification.schema";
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

/** No celular, um pedaço do rascunho por tela. */
export const PaymentAmountStepSchema = z.object(amounts).superRefine(refineAmounts);
export const PaymentDateStepSchema = z.object(date).superRefine(refineDate);
const AccountSchema = z.object({ base: BaseSliceSchema.pick({ accountId: true }) });
const MissingCategorySchema = z.object({ kind, ...CategoryClassificationBaseSchema.shape }).superRefine((draft, ctx) => {
    if (draft.kind.slice.needsCategory) refineNamedClassification(draft, ctx);
});

/** No computador, tudo numa tela: também a conta e, no acordo que não tem uma, a categoria. Separados, os erros de todos aparecem juntos. */
export const PaymentStepSchema = AccountSchema.and(PaymentAmountStepSchema).and(PaymentDateStepSchema).and(MissingCategorySchema);
