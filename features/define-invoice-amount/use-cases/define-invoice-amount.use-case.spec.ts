import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LiveEntry } from "@/domain/movements/models/entry.schema";
import { makeClearInvoiceAmount, makeDefineInvoiceAmount } from "./define-invoice-amount.use-case";
import { makeGetInvoiceAmount } from "./get-invoice-amount.use-case";

const session = { partyId: 10, contextId: 1 };
const ref = { cardId: 7, from: "2026-11-11" };
const purchase: LiveEntry = { id: 1, type: "DIRECT", competenceDate: "2026-11-20", movements: [{ balanceId: 7, amount: -300 }, { balanceId: 9, amount: 300 }] };
const adjustment: LiveEntry = { id: 2, type: "ADJUSTMENT", competenceDate: "2026-12-10", movements: [{ balanceId: 7, amount: -700 }] };

beforeEach(() => void vi.spyOn(console, "warn").mockImplementation(() => {}));

function setup({ entries = [purchase], isArchived = false, canManageBalances = true }: { entries?: LiveEntry[]; isArchived?: boolean; canManageBalances?: boolean } = {}) {
    const calls: string[] = [];
    const tx = {
        lockBalance: async (_: number, id: number) => void calls.push(`trava ${id}`),
        findCard: async () => ({ id: 7, name: "Nubank", contextId: 1, isArchived }),
        loadCycle: async () => ({
            cycle: { ref: { type: "CARD_INVOICE" as const, id: 7, from: ref.from }, to: "2026-12-10", dueDate: "2026-12-17", description: "Nubank", direction: "DEBIT" as const, hasEntries: true, remaining: 300, expected: 0, categoryId: null, competence: null },
        }),
        listLiveEntries: async (_: number, __: number, period: { from: string; to: string } | null) => (calls.push(`lê ${period?.from} a ${period?.to}`), entries),
        createReversal: async (_: number, id: number) => (calls.push(`estorna ${id}`), { id: 90 }),
        createEntry: async (_: number, { type, competenceDate, movements }: { type: string; competenceDate: string; movements: { amount: number }[] }) => (calls.push(`${type} ${competenceDate} ${movements[0].amount}`), { id: 91 }),
    };
    const deps = { findSpaceAccess: async () => ({ canManageBalances }), runInTransaction: <T>(work: (ports: typeof tx) => Promise<T>) => work(tx), now: () => new Date(2026, 11, 30) };
    return {
        calls,
        define: (amount: number, from = ref.from) => makeDefineInvoiceAmount(deps)(session, { ...ref, from, amount }),
        clear: () => makeClearInvoiceAmount(deps)(session, ref),
        preview: () => makeGetInvoiceAmount(deps)(session, ref),
    };
}
const READ = ["trava 7", "lê 2026-11-11 a 2026-12-10"];

describe("makeDefineInvoiceAmount", () => {
    it("trava o cartão, lê a fatura e grava só a diferença, no último dia da fechada", async () => {
        const { define, calls } = setup();
        expect(await define(1000)).toMatchObject({ success: true });
        expect(calls).toEqual([...READ, "ADJUSTMENT 2026-12-10 -700"]);
    });

    it("definir de novo estorna o ajuste antes de gravar o novo", async () => {
        const { define, calls } = setup({ entries: [purchase, adjustment] });
        await define(1200);
        expect(calls).toEqual([...READ, "estorna 2", "ADJUSTMENT 2026-12-10 -900"]);
    });

    it("o mesmo total não grava nada", async () => {
        const { define, calls } = setup({ entries: [purchase, adjustment] });
        expect(await define(1000)).toMatchObject({ success: true });
        expect(calls).toEqual(READ);
    });

    it("recusa fatura futura, cartão arquivado e quem não tem permissão, sem gravar", async () => {
        const future = setup();
        expect(await future.define(1000, "2027-01-11")).toMatchObject({ success: false, error: expect.stringMatching(/ainda não começou/) });
        const archived = setup({ isArchived: true });
        expect(await archived.define(1000)).toMatchObject({ success: false, error: expect.stringMatching(/arquivado/) });
        const denied = setup({ canManageBalances: false });
        expect(await denied.define(1000)).toMatchObject({ success: false, error: expect.stringMatching(/Sem permissão/) });
        expect([future.calls, archived.calls, denied.calls]).toEqual([["trava 7"], ["trava 7"], []]);
    });
});

describe("makeClearInvoiceAmount", () => {
    it("só estorna o ajuste", async () => {
        const { clear, calls } = setup({ entries: [purchase, adjustment] });
        expect(await clear()).toMatchObject({ success: true });
        expect(calls).toEqual([...READ, "estorna 2"]);
    });
});

describe("makeGetInvoiceAmount", () => {
    it("mostra o total de agora, o que já foi lançado e se há um valor a remover", async () => {
        expect(await setup({ entries: [purchase, adjustment] }).preview()).toEqual({ success: true, data: { cardName: "Nubank", dueDate: "2026-12-17", total: 1000, launched: 300, isDefined: true } });
        expect(await setup().preview()).toMatchObject({ data: { total: 300, isDefined: false } });
    });
});
