import { describe, expect, it } from "vitest";
import type { CycleToPay } from "@/domain/cycles/core/plan-cycle-payment";
import type { EntryRecord } from "@/domain/movements/models/entry.schema";
import { makeSettleCycle, type SettleCycleInput, type SettleCycleTx } from "./settle-cycle";

const ref = { type: "RECURRENCE", id: 40, from: "2026-12-01" } as const;
const cycle: CycleToPay = {
    ref, to: "2026-12-31", dueDate: "2026-12-10", description: "Streaming", direction: "DEBIT",
    hasEntries: false, remaining: 0, expected: 2190, categoryId: 7, competence: null,
};
const input: SettleCycleInput = { cycle: ref, remaining: 0, total: 2190, amount: 2190, paidOn: "2026-12-30", payer: { kind: "WALLET", id: 3 }, invoiceOn: null, categoryId: null };

function setup(deps: Partial<SettleCycleTx> = {}) {
    const calls: string[] = [];
    const created: EntryRecord[] = [];
    const settle = makeSettleCycle({
        lockBalance: async (_, id) => void calls.push(`trava ${id}`),
        loadCycleToPay: async () => {
            calls.push("lê");
            return { cycle, period: null, agreement: { id: 40, name: "Streaming", icon: null, color: null }, parcel: null, cardId: null, walletId: null };
        },
        findWallet: async (id) => ({ id, name: "Carteira", contextId: 1, isArchived: false }),
        findCard: async (id) => ({ id, name: "Cartão", contextId: 1, isArchived: false }),
        findInvoicePeriod: async (_, date) => {
            calls.push(`fatura de ${date}`);
            return { from: "2026-12-26", to: "2027-01-25" };
        },
        createEntry: async (_, entry) => ({ id: 100 + created.push(entry) }),
        setAgreementCategory: async (id, _, categoryId) => void calls.push(`categoria ${categoryId} no acordo ${id}`),
        now: () => new Date(2026, 11, 30, 23, 30),
        ...deps,
    });
    return { settle, calls, created };
}

describe("makeSettleCycle", () => {
    it("trava antes de ler, grava a conta e a baixa e devolve a baixa", async () => {
        const { settle, calls, created } = setup();
        expect(await settle(1, input)).toEqual({ id: 102 });
        expect(calls).toEqual(["trava 40", "lê"]);
        expect(created.map(({ type }) => type)).toEqual(["ACCRUAL", "SETTLEMENT"]);
    });

    it("paga em parte: a conta grava o total e a baixa o que foi pago", async () => {
        const { settle, created } = setup();
        await settle(1, { ...input, total: 300000, amount: 200000 });
        expect(created.map(({ type, movements }) => [type, Math.abs(movements[0].amount)])).toEqual([["ACCRUAL", 300000], ["SETTLEMENT", 200000]]);
    });

    it("no cartão, busca a fatura do dia do pagamento", async () => {
        const { settle, calls, created } = setup();
        await settle(1, { ...input, paidOn: "2026-12-28", payer: { kind: "CREDIT", id: 9 } });
        expect(calls).toContain("fatura de 2026-12-28");
        expect(created[1]).toMatchObject({ type: "TRANSFER", competenceDate: "2026-12-26" });
    });

    it("no cartão, a fatura escolhida vale no lugar da do dia do pagamento", async () => {
        const { settle, calls } = setup();
        await settle(1, { ...input, paidOn: "2026-12-10", payer: { kind: "CREDIT", id: 9 }, invoiceOn: "2026-12-26" });
        expect(calls).toContain("fatura de 2026-12-26");
    });

    it("recusa, sem gravar, quando o restante não é o que a tela mostrava", async () => {
        const { settle, created } = setup();
        await expect(settle(1, { ...input, remaining: 2190 })).rejects.toThrow(/mudou enquanto/);
        expect(created).toEqual([]);
    });

    describe("acordo sem categoria", () => {
        const loaded = { period: null, agreement: { id: 40, name: "Streaming", icon: null, color: null }, parcel: null, cardId: null, walletId: null };
        const unclassified = { loadCycleToPay: async () => ({ ...loaded, cycle: { ...cycle, categoryId: null } }) };

        it("grava a escolhida no acordo e na conta", async () => {
            const { settle, calls, created } = setup(unclassified);
            await settle(1, { ...input, categoryId: 11 });
            expect(calls).toContain("categoria 11 no acordo 40");
            expect(created[0].movements.map(({ balanceId }) => balanceId)).toContain(11);
        });

        it("recusa sem uma escolhida, e não troca a que o acordo ganhou nesse meio tempo", async () => {
            const without = setup(unclassified);
            await expect(without.settle(1, input)).rejects.toThrow(/Escolha a categoria/);
            const { settle, calls, created } = setup();
            await expect(settle(1, { ...input, categoryId: 11 })).rejects.toThrow(/ganhou uma categoria/);
            expect([without.created, created]).toEqual([[], []]);
            expect(calls).not.toContain("categoria 11 no acordo 40");
        });
    });

    it("recusa a conta que não aceita lançamento", async () => {
        const wallet = setup({ findWallet: async (id) => ({ id, name: "Carteira", contextId: 1, isArchived: true }) });
        await expect(wallet.settle(1, input)).rejects.toThrow(/arquivada/);
        const card = setup({ findCard: async () => null });
        await expect(card.settle(1, { ...input, payer: { kind: "CREDIT", id: 9 } })).rejects.toThrow(/não encontrado/);
    });
});
