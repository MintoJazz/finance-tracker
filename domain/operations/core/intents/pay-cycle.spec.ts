import { describe, expect, it } from "vitest";
import { FUTURE_PAYMENT_DATE_MESSAGE } from "@/domain/cycles/core/plan-cycle-payment";
import { futureDateRefusal } from "../base-parts";
import { compileOperation } from "../compiler";
import type { DraftShape } from "./intent.types";
import { payCycleRule } from "./pay-cycle";

const cycle = { type: "RECURRENCE" as const, id: 40, from: "2026-12-01" };
const agreement = { id: 40, name: "Aluguel", icon: null, color: null };
const slice = { cycle, remaining: 0, total: 3000, preview: { agreement, parcel: null, dueDate: "2026-12-10", expected: 3000 } };
const draft: DraftShape = {
    nature: "PAY",
    base: { accountId: 3, accountKind: "WALLET", amount: 2190, dueDate: "2026-12-30", description: "" },
    intents: { PAY_CYCLE: slice },
};

describe("payCycleRule", () => {
    it("o plano tem só a baixa do ciclo, com o valor, a data e a conta da base, e o total da conta", () => {
        const plan = compileOperation(draft, [payCycleRule]);
        expect(plan.nodes).toEqual([
            {
                id: "payCycle.payment",
                action: "PAY_CYCLE",
                input: { cycle, remaining: 0, total: 3000, amount: 2190, paidOn: "2026-12-30", accountKind: "WALLET" },
                refs: { account: { kind: "existing", id: 3 } },
            },
        ]);
        expect(plan.pointers.mainEntry).toEqual({ kind: "node", nodeId: "payCycle.payment" });
    });

    it.each([
        ["RECURRENCE", true],
        ["ONE_TIME", true],
        ["INSTALLMENT", false],
        ["CARD_INVOICE", false],
    ] as const)("%s aceita cartão: %s; a carteira serve sempre", (type, accepts) => {
        const typed = { ...slice, cycle: { ...cycle, type } };
        expect(payCycleRule.acceptsAccount?.("CREDIT", typed)).toBe(accepts);
        expect(payCycleRule.acceptsAccount?.("WALLET", typed)).toBe(true);
    });

    it("recusa data futura com a mesma mensagem da gravação; sem a intenção, a operação aceita", () => {
        expect(futureDateRefusal(draft, [payCycleRule])).toBe(FUTURE_PAYMENT_DATE_MESSAGE);
        expect(futureDateRefusal({ intents: {} }, [payCycleRule])).toBeNull();
    });

    it("o endereço traz só o ciclo; a operação exige também o que foi lido ao abrir, com um total maior que zero", () => {
        expect(payCycleRule.seed?.safeParse({ cycle }).success).toBe(true);
        expect(payCycleRule.seed?.safeParse({ cycle: { ...cycle, from: "ontem" } }).success).toBe(false);
        expect(payCycleRule.slice.safeParse({ cycle }).success).toBe(false);
        expect(payCycleRule.slice.safeParse(slice).success).toBe(true);
        expect(payCycleRule.slice.safeParse({ ...slice, total: 0 }).success).toBe(false);
    });
});
