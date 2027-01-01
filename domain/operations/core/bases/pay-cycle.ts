import { cycleAcceptsCard, FUTURE_PAYMENT_DATE_MESSAGE } from "@/domain/cycles/core/plan-cycle-payment";
import { PayCycleSeedSchema, PayCycleSliceSchema, type PayCycleSlice } from "../../models/pay-cycle.schema";
import type { OperationBase } from "./base.types";
import { addClassificationNode } from "./classification-node";

export const PAY_CYCLE_NODE_ID = "payCycle.payment";

/**
 * Pagar um ciclo: a baixa do ciclo com o valor, a data e a conta da base e, no
 * ciclo sem lançamento, a conta inteira.
 * A descrição e a categoria são do acordo; a que ainda falta nele é escolhida aqui. O que pode ser pago é de `cycles`, conferido ao gravar.
 */
export const payCycleBase: OperationBase<"PAY_CYCLE", PayCycleSlice> = {
    key: "PAY_CYCLE",
    slice: PayCycleSliceSchema,
    seed: PayCycleSeedSchema,
    parts: (slice) => (slice?.needsCategory ? ["account", "amount", "classification"] : ["account", "amount"]),
    acceptsAccount: (kind, { cycle }) => kind === "WALLET" || cycleAcceptsCard({ ref: cycle, direction: "DEBIT" }),
    refusesFutureDate: FUTURE_PAYMENT_DATE_MESSAGE,
    plan: ({ draft, pointers, replaced, addNode }, { cycle, remaining, total }) => {
        const { base } = draft;
        if (!replaced.has("classification")) pointers.counterpart = addClassificationNode({ draft, addNode });
        pointers.mainEntry = addNode({
            id: PAY_CYCLE_NODE_ID,
            action: "PAY_CYCLE",
            input: { cycle, remaining, total, amount: base.amount, paidOn: base.dueDate, accountKind: base.accountKind, invoiceOn: null },
            refs: { account: pointers.account!, ...(pointers.counterpart && { category: pointers.counterpart }) },
        });
    },
};
