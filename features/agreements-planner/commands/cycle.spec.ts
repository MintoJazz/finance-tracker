import { describe, expect, it, vi } from "vitest";
import { resolveActions } from "@/components/actions/resolve";
import { PayCycleSeedSchema } from "@/domain/operations/models/pay-cycle.schema";
import type { PlannerCycle } from "../types";
import { option, plannerCycle } from "../use-cases/planner-fixtures";
import { PLANNER_CYCLE_COMMANDS, PLANNER_CYCLE_DRAWER_COMMANDS } from "./cycle";

const contextOf = (cycle: PlannerCycle) => ({
    item: cycle, findCycle: () => cycle, onUndoPayment: vi.fn(), onWaiveCycle: vi.fn(), onUndoWaiver: vi.fn(), onCancelOneTime: vi.fn(), isRecurrenceEnabled: () => null, onSetRecurrenceEnabled: vi.fn(),
});
const payment = (patch: Partial<PlannerCycle> = {}, commands = PLANNER_CYCLE_COMMANDS) =>
    resolveActions(commands, contextOf(plannerCycle(7, 1000, patch))).find(({ id }) => id === "pay-cycle");

describe("Marcar pagamento", () => {
    it.each<[string, Partial<PlannerCycle>]>([
        ["pendente", {}],
        ["atrasado", { status: "OVERDUE" }],
        ["pago em parte", { status: "PARTIAL", paid: 400, remaining: 600 }],
        ["previsto, sem lançamento", { status: "PROJECTED", hasEntries: false }],
        ["vencido sem registro", { status: "UNRECORDED", hasEntries: false, remaining: 0 }],
        ["a receber", { direction: "CREDIT" }],
    ])("aparece no ciclo %s, no menu e na gaveta", (_name, patch) => {
        expect(payment(patch)?.label).toBe("Marcar pagamento");
        expect(payment(patch, PLANNER_CYCLE_DRAWER_COMMANDS)).toBeDefined();
    });

    it.each<[string, Partial<PlannerCycle>]>([
        ["pago", { status: "PAID", remaining: 0 }],
        ["transferido para a fatura", { status: "TRANSFERRED", remaining: 0 }],
        ["dispensado", { status: "WAIVED", remaining: 0 }],
        ["lançado e sem nada a pagar", { remaining: 0 }],
        ["com outra pessoa", { counterparty: { party: option(2, "Bruno"), mode: "MANUAL" } }],
    ])("não aparece no ciclo %s", (_name, patch) => {
        expect(payment(patch)).toBeUndefined();
    });

    it("não aparece no ciclo que já saiu da lista", () => {
        const context = { ...contextOf(plannerCycle(7, 1000)), findCycle: () => undefined };
        expect(resolveActions(PLANNER_CYCLE_DRAWER_COMMANDS, context)).toEqual([]);
    });

    it("abre a operação com o acordo e o início do ciclo, sem valor nem conta", () => {
        const url = new URL(payment({ agreement: { type: "RECURRENCE", target: option(7, "Aluguel") } })?.href ?? "", "http://x");
        expect(url.pathname).toBe("/operations/new");
        const intent = JSON.parse(url.searchParams.get("kind") ?? "");
        expect(intent.key).toBe("PAY_CYCLE");
        expect(PayCycleSeedSchema.parse(intent.slice)).toEqual({ cycle: { type: "RECURRENCE", id: 7, from: "2026-12-01" } });
        expect([...url.searchParams.keys()]).toEqual(["kind"]);
    });
});

describe("Desfazer pagamento", () => {
    const undo = (patch: Partial<PlannerCycle>, commands = PLANNER_CYCLE_COMMANDS) => {
        const context = contextOf(plannerCycle(7, 1000, patch));
        return { context, action: resolveActions(commands, context).find(({ id }) => id === "undo-payment") };
    };
    const of = (type: PlannerCycle["agreement"]["type"]) => ({ agreement: { type, target: option(7, "Acordo") } });
    const PAID = { status: "PAID", paid: 1000, remaining: 0 } as const;

    it.each<[string, Partial<PlannerCycle>]>([
        ["recorrência paga", { ...of("RECURRENCE"), ...PAID }],
        ["parcela paga", { ...of("INSTALLMENT"), ...PAID }],
        ["fatura paga", { ...of("CARD_INVOICE"), ...PAID }],
        ["pontual pago", { ...of("ONE_TIME"), ...PAID }],
        ["recebimento", { ...PAID, direction: "CREDIT" }],
        ["pago em parte", { status: "PARTIAL", paid: 400, remaining: 600 }],
        ["atrasado e pago em parte", { status: "OVERDUE", paid: 400, remaining: 600 }],
        ["recorrência na fatura", { ...of("RECURRENCE"), status: "TRANSFERRED", paid: 0, transferred: 1000, remaining: 0 }],
        ["pontual na fatura", { ...of("ONE_TIME"), status: "TRANSFERRED", paid: 0, transferred: 1000, remaining: 0 }],
    ])("aparece em %s, no menu e na gaveta, e recebe o ciclo", (_name, patch) => {
        expect(undo(patch, PLANNER_CYCLE_DRAWER_COMMANDS).action).toBeDefined();
        const { context, action } = undo(patch);
        void action?.onClick?.();
        expect(context.onUndoPayment).toHaveBeenCalledWith(context.item);
    });

    it.each<[string, Partial<PlannerCycle>]>([
        ["ciclo sem pagamento", { paid: 0 }],
        ["ciclo dispensado", { status: "WAIVED", paid: 0, remaining: 0 }],
        ["parcela lançada no cartão", { ...of("INSTALLMENT"), status: "PAID", paid: null, transferred: null, remaining: 0 }],
        ["fatura com dívida cedida, sem pagamento", { ...of("CARD_INVOICE"), status: "TRANSFERRED", paid: 0, transferred: 1000, remaining: 0 }],
        ["acordo com outra pessoa", { ...PAID, counterparty: { party: option(2, "Bruno"), mode: "AUTO" } }],
    ])("não aparece em %s", (_name, patch) => {
        expect(undo(patch).action).toBeUndefined();
    });
});

describe("Editar lançamento", () => {
    const edit = (patch: Partial<PlannerCycle>, commands = PLANNER_CYCLE_COMMANDS) =>
        resolveActions(commands, contextOf(plannerCycle(7, 1000, { agreement: { type: "ONE_TIME", target: option(7, "Conserto") }, ...patch }))).find(({ id }) => id === "edit-one-time");

    it.each<[string, Partial<PlannerCycle>]>([
        ["em aberto", {}],
        ["atrasado", { status: "OVERDUE" }],
        ["pago em parte", { status: "PARTIAL", paid: 400, remaining: 600 }],
        ["pago", { status: "PAID", paid: 1000, remaining: 0 }],
        ["enviado para a fatura", { status: "TRANSFERRED", paid: 0, transferred: 1000, remaining: 0 }],
    ])("abre a edição do pontual %s, no menu e na gaveta", (_name, patch) => {
        for (const commands of [PLANNER_CYCLE_COMMANDS, PLANNER_CYCLE_DRAWER_COMMANDS]) expect(edit(patch, commands)?.href).toBe("/planner/one-time/7/edit");
    });

    it.each<[string, Partial<PlannerCycle>]>([
        ["com outra pessoa", { counterparty: { party: option(2, "Bruno"), mode: "MANUAL" } }],
        ["de recorrência", { agreement: { type: "RECURRENCE", target: option(7, "Aluguel") } }],
    ])("não aparece no ciclo %s", (_name, patch) => {
        expect(edit(patch)).toBeUndefined();
    });
});

describe("Cancelar lançamento", () => {
    const cancel = (patch: Partial<PlannerCycle>, commands = PLANNER_CYCLE_COMMANDS) => {
        const context = contextOf(plannerCycle(7, 1000, { agreement: { type: "ONE_TIME", target: option(7, "Conserto") }, ...patch }));
        return { context, action: resolveActions(commands, context).find(({ id }) => id === "cancel-one-time") };
    };

    it("aparece no pontual sem pagamento, no menu e na gaveta, e recebe o ciclo", () => {
        for (const patch of [{}, { status: "OVERDUE" }, { direction: "CREDIT" }] as const) {
            expect(cancel(patch, PLANNER_CYCLE_DRAWER_COMMANDS).action).toBeDefined();
            const { context, action } = cancel(patch);
            void action?.onClick?.();
            expect(context.onCancelOneTime).toHaveBeenCalledWith(context.item);
        }
    });

    it.each<[string, Partial<PlannerCycle>]>([
        ["pago", { status: "PAID", paid: 1000, remaining: 0 }],
        ["pago em parte", { status: "PARTIAL", paid: 400, remaining: 600 }],
        ["enviado para a fatura", { status: "TRANSFERRED", paid: 0, transferred: 1000, remaining: 0 }],
        ["com outra pessoa", { counterparty: { party: option(2, "Bruno"), mode: "MANUAL" } }],
        ["de recorrência", { agreement: { type: "RECURRENCE", target: option(7, "Aluguel") } }],
    ])("não aparece no ciclo %s", (_name, patch) => {
        expect(cancel(patch).action).toBeUndefined();
    });
});

describe("Vencido sem registro", () => {
    const recurrence = { agreement: { type: "RECURRENCE", target: option(7, "Aluguel") } } as const;
    const UNRECORDED = { ...recurrence, status: "UNRECORDED", hasEntries: false, remaining: 0 } as const;
    const of = (patch: Partial<PlannerCycle>) => {
        const context = contextOf(plannerCycle(7, 1000, patch));
        const menus = [PLANNER_CYCLE_COMMANDS, PLANNER_CYCLE_DRAWER_COMMANDS].map((commands) =>
            resolveActions(commands, context).filter(({ id }) => /bill|waive|waiver/.test(id)),
        );
        expect(menus[0].map(({ id }) => id)).toEqual(menus[1].map(({ id }) => id));
        return { context, actions: menus[0], labels: menus[0].map(({ label }) => label) };
    };

    it("a pagar: oferece a conta e a dispensa, ao lado do pagamento", () => {
        const { context, actions, labels } = of(UNRECORDED);
        expect(labels).toEqual(["Ainda vou pagar", "Não houve cobrança"]);
        expect(actions[0].href).toBe("/planner/recurrence/7/bill/2026-12-01");
        void actions[1].onClick?.();
        expect(context.onWaiveCycle).toHaveBeenCalledWith(context.item);
        expect(payment(UNRECORDED)).toBeDefined();
    });

    it("a receber: o texto fala em receber", () => {
        expect(of({ ...UNRECORDED, direction: "CREDIT" }).labels).toEqual(["Ainda vou receber", "Não houve recebimento"]);
    });

    it("dispensado: só desfaz", () => {
        const { context, actions, labels } = of({ ...recurrence, status: "WAIVED", remaining: 0 });
        expect(labels).toEqual(["Desfazer dispensa"]);
        void actions[0].onClick?.();
        expect(context.onUndoWaiver).toHaveBeenCalledWith(context.item);
    });

    it.each<[string, Partial<PlannerCycle>]>([
        ["atrasado", { ...recurrence, status: "OVERDUE" }],
        ["pago", { ...recurrence, status: "PAID", remaining: 0 }],
        ["com outra pessoa", { ...UNRECORDED, counterparty: { party: option(2, "Bruno"), mode: "MANUAL" } }],
        ["de outro tipo de acordo", { ...UNRECORDED, agreement: { type: "ONE_TIME", target: option(7, "Dentista") } }],
    ])("não aparecem no ciclo %s", (_name, patch) => {
        expect(of(patch).labels).toEqual([]);
    });
});

describe("Acordo arquivado", () => {
    it.each<PlannerCycle["agreement"]["type"]>(["RECURRENCE", "INSTALLMENT", "ONE_TIME"])("o ciclo pago de %s não tem ação na gaveta", (type) => {
        const cycle = plannerCycle(7, 1000, { status: "PAID", paid: 1000, remaining: 0, agreement: { type, target: option(7, "Aluguel") } });
        expect(resolveActions(PLANNER_CYCLE_DRAWER_COMMANDS, contextOf(cycle)).length).toBeGreaterThan(0);
        expect(resolveActions(PLANNER_CYCLE_DRAWER_COMMANDS, contextOf({ ...cycle, isArchived: true }))).toEqual([]);
    });
});

describe("Definir valor", () => {
    const amount = (patch: Partial<PlannerCycle>, commands = PLANNER_CYCLE_COMMANDS) =>
        resolveActions(commands, contextOf(plannerCycle(7, 1000, patch))).find(({ id }) => id === "define-invoice-amount");
    const invoice = { agreement: { type: "CARD_INVOICE", target: option(7, "Nubank") }, from: "2026-01-11" } as const;

    it("aparece na fatura, no menu e na gaveta, também na paga", () => {
        expect(amount(invoice)?.href).toBe("/planner/invoice/7/amount/2026-01-11");
        expect(amount({ ...invoice, status: "PAID", remaining: 0 }, PLANNER_CYCLE_DRAWER_COMMANDS)).toBeDefined();
    });

    it("não aparece na futura, no cartão arquivado nem em outro acordo", () => {
        expect(amount({ ...invoice, from: "2999-01-11" })).toBeUndefined();
        expect(amount({ ...invoice, isArchived: true })).toBeUndefined();
        expect(amount({ from: "2026-01-11" })).toBeUndefined();
    });
});
