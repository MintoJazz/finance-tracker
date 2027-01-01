import { describe, expect, it } from "vitest";
import { interpretFlow, type FlowDraft } from "@/domain/operations/core/flow";
import { INTENT_RULES } from "@/domain/operations/core/intents";
import type { BaseSlice, PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import type { PayCycleSlice } from "@/domain/operations/models/pay-cycle.schema";
import { addCivilDays, toCivilString } from "@/lib/civil-date";
import { payCycleBaseView } from "./presentation";

const options = { accounts: [], categories: [], subcategories: [] };
const today = toCivilString(new Date());
const agreement = { id: 40, name: "Aluguel", icon: null, color: null };

/** Conta de R$ 3.000 sem lançamento, paga inteira na carteira. */
const draft = ({ slice, base, nature = "PAY" }: { slice?: Partial<PayCycleSlice>; base?: Partial<BaseSlice>; nature?: "PAY" | "RECEIVE" } = {}): PartialOperationDraft => ({
    nature,
    base: { accountId: 3, accountKind: "WALLET", amount: 300000, dueDate: today, description: "", ...base },
    kind: {
        key: "PAY_CYCLE",
        slice: { cycle: { type: "RECURRENCE", id: 40, from: "2026-12-01" }, remaining: 0, total: 300000, needsCategory: false, preview: { agreement, parcel: null, dueDate: "2026-12-10", period: null, expected: 300000 }, ...slice },
    },
    intents: {},
});

const screens = (viewport: "desktop" | "mobile", current = draft()) => (payCycleBaseView.screens?.payment[viewport] ?? []).filter((screen) => screen.when?.(current) ?? true);

describe("payCycleBaseView: passos", () => {
    const steps = (current: PartialOperationDraft, viewport: "desktop" | "mobile") =>
        interpretFlow(current as FlowDraft, payCycleBaseView.steps[viewport], [], INTENT_RULES).steps.flatMap(({ id }) =>
            id === "payment" ? screens(viewport, current).map((screen) => screen.id) : [id],
        );

    it.each(["PAY", "RECEIVE"] as const)("%s: tudo numa etapa no computador; conta, valor, data e revisão no celular", (nature) => {
        expect(steps(draft({ nature }), "desktop")).toEqual(["payment"]);
        expect(steps(draft({ nature }), "mobile")).toEqual(["account", "payment.amount", "payment.date", "review"]);
    });

    it("o acordo sem categoria a pede por último, na mesma etapa do computador", () => {
        const current = draft({ slice: { needsCategory: true } });
        expect(steps(current, "mobile")).toEqual(["account", "payment.amount", "payment.date", "classification", "review"]);
        const missing = (patch: Partial<PartialOperationDraft>) => screens("desktop")[0].schema.safeParse({ ...current, ...patch }).error?.issues.map(({ path }) => path.join("."));
        expect(missing({})).toEqual(["subcategoryId"]);
        expect(missing({ categoryId: 1, subcategoryId: 11 })).toBeUndefined();
    });

    it("no computador, a conta também é exigida ali", () => {
        const { base, ...rest } = draft();
        expect(screens("desktop")[0].schema.safeParse({ ...rest, base: { ...base, accountId: null } }).error?.issues.map(({ path }) => path.join("."))).toEqual(["base.accountId"]);
    });

    it("no recebimento, os textos mudam", () => {
        expect(screens("mobile", draft({ nature: "RECEIVE" })).map(({ title }) => title)).toEqual(["Valor do recebimento", "Data do recebimento"]);
    });
});

describe("payCycleBaseView: o que deixa continuar", () => {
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

describe("payCycleBaseView.summary", () => {
    const rows = (current: PartialOperationDraft) => payCycleBaseView.summary?.(current, options)?.rows.map(({ id, label, value, stepId }) => [id, label, value?.kind === "money" ? value.cents : null, stepId]);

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
        expect(payCycleBaseView.summary?.(current, options)?.title).toBe("Recebimento de Ciclo");
        expect(rows(current)?.[2][1]).toBe("Falta receber");
    });

    it("não aparece em outra operação", () => {
        expect(payCycleBaseView.summary?.({ base: {}, intents: {} }, options)).toBeNull();
    });
});
