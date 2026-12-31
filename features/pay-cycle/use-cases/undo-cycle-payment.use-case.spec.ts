import { describe, expect, it } from "vitest";
import type { LiveEntry } from "@/domain/movements/models/entry.schema";
import { makeUndoCyclePayment, type UndoCyclePaymentTx } from "./undo-cycle-payment.use-case";

const session = { partyId: 10, contextId: 1 };
const ref = { type: "RECURRENCE", id: 40, from: "2026-12-01" } as const;
const period = { from: "2026-12-01", to: "2026-12-31" };
const invoice = { from: "2026-12-26", to: "2027-01-25" };
const live = (id: number, type: LiveEntry["type"], ...movements: [number, number][]): LiveEntry => ({
    id, type, competenceDate: "2026-12-26", movements: movements.map(([balanceId, amount]) => ({ balanceId, amount })),
});

function setup(entries: Record<number, LiveEntry[]>, canManageBalances = true) {
    const calls: string[] = [];
    const tx: UndoCyclePaymentTx = {
        lockBalance: async (_, id) => void calls.push(`trava ${id}`),
        loadCycleToPay: async () => ({
            period, agreement: { id: 40, name: "Streaming", icon: null, color: null }, parcel: null, cardId: null, walletId: null,
            cycle: { ref, to: period.to, dueDate: "2026-12-10", description: "Streaming", direction: "DEBIT", hasEntries: true, remaining: 0, expected: 2190, categoryId: 7, competence: null },
        }),
        listLiveEntries: async (id, _, range) => {
            calls.push(`lista ${id} de ${range?.from}`);
            return entries[id] ?? [];
        },
        findInvoicePeriod: async () => invoice,
        createReversal: async (_, id) => {
            calls.push(`estorna ${id}`);
            return { id: id + 100 };
        },
    };
    const undo = makeUndoCyclePayment({ findSpaceAccess: async () => ({ canManageBalances }), runInTransaction: (work) => work(tx), now: () => new Date(2026, 11, 30) });
    return { undo: () => undo(session, ref), calls };
}

const bill = live(1, "ACCRUAL", [40, -500], [7, 500]);

describe("makeUndoCyclePayment", () => {
    it("na carteira: trava, lê o ciclo e estorna o pagamento e a conta", async () => {
        const { undo, calls } = setup({ 40: [bill, live(2, "SETTLEMENT", [3, -500], [40, 500])] });
        expect(await undo()).toMatchObject({ success: true });
        expect(calls).toEqual(["trava 40", "lista 40 de 2026-12-01", "estorna 2", "estorna 1"]);
    });

    it("no cartão com a fatura em aberto: trava o cartão e estorna", async () => {
        const transfer = live(2, "TRANSFER", [9, -500], [40, 500]);
        const { undo, calls } = setup({ 40: [bill, transfer], 9: [transfer] });
        expect(await undo()).toMatchObject({ success: true });
        expect(calls).toEqual(["trava 40", "lista 40 de 2026-12-01", "trava 9", "lista 9 de 2026-12-26", "estorna 2", "estorna 1"]);
    });

    it("no cartão com a fatura paga: recusa sem estornar", async () => {
        const { undo, calls } = setup({ 40: [bill, live(2, "TRANSFER", [9, -500], [40, 500])], 9: [live(3, "SETTLEMENT", [3, -500], [9, 500])] });
        expect(await undo()).toMatchObject({ success: false, error: expect.stringContaining("fatura") });
        expect(calls.some((call) => call.startsWith("estorna"))).toBe(false);
    });

    it("sem permissão: não abre a transação", async () => {
        const { undo, calls } = setup({}, false);
        expect(await undo()).toMatchObject({ success: false });
        expect(calls).toEqual([]);
    });
});
