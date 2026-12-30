import { cycleAcceptsCard, FUTURE_PAYMENT_DATE_MESSAGE } from "@/domain/cycles/core/plan-cycle-payment";
import { PayCycleSeedSchema, PayCycleSliceSchema, type PayCycleSlice } from "../../models/pay-cycle.schema";
import type { IntentRule } from "./intent.types";

export const PAY_CYCLE_NODE_ID = "payCycle.payment";

/**
 * Pagar um ciclo: no lugar do lançamento comum, a baixa do ciclo com o valor, a data e a conta da base e, no
 * ciclo sem lançamento, a conta inteira.
 * A descrição e a categoria são do acordo. O que pode ser pago é de `cycles`, conferido ao gravar.
 */
export const payCycleRule: IntentRule<"PAY_CYCLE", PayCycleSlice> = {
    key: "PAY_CYCLE",
    slice: PayCycleSliceSchema,
    seed: PayCycleSeedSchema,
    replaces: ["entry", "classification", "description"],
    acceptsAccount: (kind, { cycle }) => kind === "WALLET" || cycleAcceptsCard({ ref: cycle, direction: "DEBIT" }),
    refusesFutureDate: FUTURE_PAYMENT_DATE_MESSAGE,
    plan: ({ draft: { base }, pointers, addNode }, { cycle, remaining, total }) => {
        pointers.mainEntry = addNode({
            id: PAY_CYCLE_NODE_ID,
            action: "PAY_CYCLE",
            input: { cycle, remaining, total, amount: base.amount, paidOn: base.dueDate, accountKind: base.accountKind },
            refs: { account: pointers.account! },
        });
    },
};
