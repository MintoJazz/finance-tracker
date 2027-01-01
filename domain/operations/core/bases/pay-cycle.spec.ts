import { describe, expect, it } from "vitest";
import { FUTURE_PAYMENT_DATE_MESSAGE } from "@/domain/cycles/core/plan-cycle-payment";
import { futureDateRefusal } from "../base-parts";
import { INTENT_RULES } from "../intents";
import { compileOperation } from "../compiler";
import type { DraftShape } from "../intents/intent.types";
import { payCycleBase } from "./pay-cycle";

const cycle = { type: "RECURRENCE" as const, id: 40, from: "2026-12-01" };
const agreement = { id: 40, name: "Aluguel", icon: null, color: null };
const slice = { cycle, remaining: 0, total: 3000, needsCategory: false, preview: { agreement, parcel: null, dueDate: "2026-12-10", period: null, expected: 3000 } };
const draft: DraftShape = {
    nature: "PAY",
    base: { accountId: 3, accountKind: "WALLET", amount: 2190, dueDate: "2026-12-30", description: "" },
    kind: { key: "PAY_CYCLE", slice },
    intents: {},
};

describe("payCycleBase", () => {
    it("o plano tem só a baixa do ciclo, com o valor, a data e a conta da base, e o total da conta", () => {
        const plan = compileOperation(draft, []);
        expect(plan.nodes).toEqual([
            {
                id: "payCycle.payment",
                action: "PAY_CYCLE",
                input: { cycle, remaining: 0, total: 3000, amount: 2190, paidOn: "2026-12-30", accountKind: "WALLET", invoiceOn: null },
                refs: { account: { kind: "existing", id: 3 } },
            },
        ]);
        expect(plan.pointers.mainEntry).toEqual({ kind: "node", nodeId: "payCycle.payment" });
    });

    it("a fatura escolhida vai para o pagamento", () => {
        const CHOOSE_CARD_INVOICE = { from: "2026-12-26", to: "2027-01-25", dueDate: "2027-02-02", label: "Fevereiro 2027" };
        const plan = compileOperation({ ...draft, base: { ...draft.base, accountKind: "CREDIT" }, intents: { CHOOSE_CARD_INVOICE } }, INTENT_RULES);
        expect(plan.nodes.map(({ action, input }) => [action, input.invoiceOn])).toEqual([["PAY_CYCLE", "2026-12-26"]]);
    });

    it("o acordo sem categoria ganha o nó que a resolve, e o pagamento a usa", () => {
        const plan = compileOperation({ ...draft, categoryId: 1, subcategoryId: 11, kind: { key: "PAY_CYCLE", slice: { ...slice, needsCategory: true } } }, []);
        expect(plan.nodes.map(({ action }) => action)).toEqual(["RESOLVE_CLASSIFICATION", "PAY_CYCLE"]);
        expect(plan.nodes[0].input).toMatchObject({ categoryId: 1, subcategoryId: 11 });
        expect(plan.nodes[1].refs).toEqual({ account: { kind: "existing", id: 3 }, category: { kind: "node", nodeId: "base.classification" } });
    });

    it.each([
        ["RECURRENCE", true],
        ["ONE_TIME", true],
        ["INSTALLMENT", false],
        ["CARD_INVOICE", false],
    ] as const)("%s aceita cartão: %s; a carteira serve sempre", (type, accepts) => {
        const typed = { ...slice, cycle: { ...cycle, type } };
        expect(payCycleBase.acceptsAccount?.("CREDIT", typed)).toBe(accepts);
        expect(payCycleBase.acceptsAccount?.("WALLET", typed)).toBe(true);
    });

    it("recusa data futura com a mesma mensagem da gravação; sem a intenção, a operação aceita", () => {
        expect(futureDateRefusal(draft, [])).toBe(FUTURE_PAYMENT_DATE_MESSAGE);
        expect(futureDateRefusal({}, [])).toBeNull();
    });

    it("o endereço traz só o ciclo; a operação exige também o que foi lido ao abrir, com um total maior que zero", () => {
        expect(payCycleBase.seed?.safeParse({ cycle }).success).toBe(true);
        expect(payCycleBase.seed?.safeParse({ cycle: { ...cycle, from: "ontem" } }).success).toBe(false);
        expect(payCycleBase.slice.safeParse({ cycle }).success).toBe(false);
        expect(payCycleBase.slice.safeParse(slice).success).toBe(true);
        expect(payCycleBase.slice.safeParse({ ...slice, total: 0 }).success).toBe(false);
    });
});
