import { describe, expect, it, vi } from "vitest";
import { resolveActions } from "@/components/actions/resolve";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { RECURRENCE_CYCLE_COMMANDS, RECURRENCE_CYCLE_SIDE_COMMANDS } from "./cycle";

const item: CycleListItem = {
    from: "2026-12-01", to: "2026-12-31", dueDate: "2026-12-10", title: "Dezembro 2026", subtitle: null, agreement: null,
    direction: "DEBIT", status: "SETTLED", amount: 2190, paid: 0, transferred: 0, remaining: 0, links: [],
};

function resolve(patch: Partial<CycleListItem>, isArchived = false) {
    const context = { item: { ...item, ...patch }, isArchived, recurrenceId: 7, onUndoPayment: vi.fn() };
    return { context, actions: resolveActions(RECURRENCE_CYCLE_COMMANDS, context) };
}

describe("RECURRENCE_CYCLE_COMMANDS", () => {
    it.each([
        ["pago na carteira", { paid: 2190 }],
        ["pago em parte", { paid: 500, remaining: 1690 }],
        ["pago no cartão", { transferred: 2190 }],
    ])("desfazer aparece no ciclo %s e recebe o ciclo", (_name, patch) => {
        const { context, actions } = resolve(patch);
        expect(actions.map(({ id }) => id)).toEqual(["undo-payment"]);
        void actions[0]?.onClick?.();
        expect(context.onUndoPayment).toHaveBeenCalledWith(context.item);
    });

    it("não aparece sem pagamento", () => {
        expect(resolve({ status: "PENDING", remaining: 2190 }).actions).toEqual([]);
        expect(resolve({ paid: null, transferred: null }).actions).toEqual([]);
    });

    it("não aparece na recorrência arquivada", () => {
        expect(resolve({ paid: 2190 }, true).actions).toEqual([]);
    });
});

describe("RECURRENCE_CYCLE_SIDE_COMMANDS", () => {
    const pay = (patch: Partial<CycleListItem>, isArchived = false) =>
        resolveActions(RECURRENCE_CYCLE_SIDE_COMMANDS, resolve(patch, isArchived).context).find(({ id }) => id === "pay-cycle");

    it("marcar pagamento abre a operação no ciclo", () => {
        const href = pay({ status: "OVERDUE", remaining: 2190 })?.href;
        expect(new URL(href ?? "", "http://localhost").searchParams.get("kind")).toBe(
            JSON.stringify({ key: "PAY_CYCLE", slice: { cycle: { type: "RECURRENCE", id: 7, from: "2026-12-01" } } }),
        );
    });

    it("some no ciclo concluído e na recorrência arquivada", () => {
        expect(pay({ status: "SETTLED" })).toBeUndefined();
        expect(pay({ status: "OVERDUE" }, true)).toBeUndefined();
    });
});
