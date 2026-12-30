import { describe, expect, it } from "vitest";
import { interpretFlow, type FlowDraft, type StepDecl } from "@/domain/operations/core/flow";
import { INTENT_RULES } from "@/domain/operations/core/intents";
import type { BaseSlice, PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import type { PayCycleSlice } from "@/domain/operations/models/pay-cycle.schema";
import { addCivilDays, toCivilString } from "@/lib/civil-date";
import { payCycleExtension } from "./presentation";

const options = { accounts: [], categories: [], subcategories: [] };
const today = toCivilString(new Date());
const agreement = { id: 40, name: "Aluguel", icon: null, color: null };

/** Conta de R$ 3.000 sem lançamento, paga inteira na carteira. */
const draft = ({ slice, base, nature = "PAY" }: { slice?: Partial<PayCycleSlice>; base?: Partial<BaseSlice>; nature?: "PAY" | "RECEIVE" } = {}): PartialOperationDraft => ({
    nature,
    base: { accountId: 3, accountKind: "WALLET", amount: 300000, dueDate: today, description: "", ...base },
    intents: {
        PAY_CYCLE: { cycle: { type: "RECURRENCE", id: 40, from: "2026-12-01" }, remaining: 0, total: 300000, preview: { agreement, parcel: null, dueDate: "2026-12-10", expected: 300000 }, ...slice },
    },
});

const screens = (viewport: "desktop" | "mobile", current = draft()) => (payCycleExtension.steps.payment[viewport] ?? []).filter((screen) => screen.when?.(current) ?? true);

describe("payCycleExtension: passos", () => {
    const BASE: StepDecl[] = [
        { id: "details", order: 2000 },
        { id: "account", order: 3000, part: "account" },
        { id: "amount", order: 4000 },
        { id: "classification", order: 5000, part: "classification" },
        { id: "review", order: 9000 },
    ];
    const steps = (current: PartialOperationDraft, viewport: "desktop" | "mobile") =>
        interpretFlow(current as FlowDraft, BASE, [{ key: payCycleExtension.key, ...payCycleExtension.flow }], INTENT_RULES).steps.flatMap(({ id }) =>
            id === "payment" ? screens(viewport, current).map((screen) => screen.id) : [id],
        );

    it.each(["PAY", "RECEIVE"] as const)("%s: conta, valores e data, revisão; 3 no computador e 4 no celular", (nature) => {
        expect(steps(draft({ nature }), "desktop")).toEqual(["account", "payment", "review"]);
        expect(steps(draft({ nature }), "mobile")).toEqual(["account", "payment.amount", "payment.date", "review"]);
    });

    it("as outras operações continuam com os passos da base", () => {
        expect(steps({ nature: "PAY", base: {}, intents: {} }, "desktop")).toEqual(["details", "account", "amount", "classification", "review"]);
    });

    it("no recebimento, os textos mudam", () => {
        expect(screens("mobile", draft({ nature: "RECEIVE" })).map(({ title }) => title)).toEqual(["Valor do recebimento", "Data do recebimento"]);
    });
});

describe("payCycleExtension: o que deixa continuar", () => {
    const accepts = (viewport: "desktop" | "mobile", current: PartialOperationDraft) => screens(viewport).map(({ schema }) => schema.safeParse(current).success);

    it.each<[string, PartialOperationDraft, boolean, boolean]>([
        ["a conta inteira", draft(), true, true],
        ["uma parte dela", draft({ base: { amount: 200000 } }), true, true],
        ["nada", draft({ base: { amount: 0 } }), false, true],
        ["mais do que a conta", draft({ base: { amount: 300001 } }), false, true],
        ["parte no cartão", draft({ base: { amount: 200000, accountKind: "CREDIT" } }), false, true],
        ["parte do que falta numa parcela", draft({ slice: { remaining: 40000, total: 40000 }, base: { amount: 20000 } }), true, true],
        ["conta sem valor", draft({ slice: { total: 0 }, base: { amount: 0 } }), false, true],
        ["amanhã", draft({ base: { dueDate: addCivilDays(today, 1) } }), true, false],
        ["sem data", draft({ base: { dueDate: "" } }), true, false],
    ])("%s", (_, current, amount, date) => {
        expect(accepts("mobile", current)).toEqual([amount, date]);
        expect(accepts("desktop", current)).toEqual([amount && date]);
    });
});

describe("payCycleExtension.summary", () => {
    const rows = (current: PartialOperationDraft) => payCycleExtension.summary?.(current, options)?.rows.map(({ id, label, value, stepId }) => [id, label, value?.kind === "money" ? value.cents : null, stepId]);

    it("conta paga em parte: mostra o total, editável, e o que fica em aberto", () => {
        expect(rows(draft({ base: { amount: 200000 } }))).toEqual([
            ["agreement", "Acordo", null, undefined],
            ["dueDate", "Vencimento do ciclo", null, undefined],
            ["total", "Valor da conta", 300000, "payment.amount"],
            ["open", "Fica em aberto", 100000, undefined],
        ]);
    });

    it("ciclo já lançado e pago inteiro: o que falta é fixo e nada fica em aberto", () => {
        expect(rows(draft({ slice: { remaining: 300000 } }))?.slice(2)).toEqual([["total", "Falta pagar", 300000, undefined]]);
    });

    it("a receber muda os textos", () => {
        const current = draft({ slice: { remaining: 300000 }, nature: "RECEIVE" });
        expect(payCycleExtension.summary?.(current, options)?.title).toBe("Recebimento de Ciclo");
        expect(rows(current)?.[2][1]).toBe("Falta receber");
    });

    it("não aparece em outra operação", () => {
        expect(payCycleExtension.summary?.({ base: {}, intents: {} }, options)).toBeNull();
    });
});
