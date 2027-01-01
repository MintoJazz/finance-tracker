import { describe, expect, it } from "vitest";
import type { CycleToPay } from "@/domain/cycles/core/plan-cycle-payment";
import { RecordCycleBillSchema, type RecordCycleBillInput } from "../schemas/record-cycle-bill.schema";
import { makeRecordCycleBill } from "./record-cycle-bill.use-case";

const ref = { type: "RECURRENCE", id: 40, from: "2026-12-01" } as const;
const input: RecordCycleBillInput = { cycle: ref, amount: 3000, hasCategory: false };
const withCategory: RecordCycleBillInput = { ...input, hasCategory: true, subcategoryId: 9 };

function setup(patch: Partial<CycleToPay> = {}, canManageBalances = true) {
    const calls: string[] = [];
    const record = makeRecordCycleBill({
        findSpaceAccess: async () => ({ canManageBalances }),
        runInTransaction: (work) =>
            work({
                lockBalance: async (_, id) => void calls.push(`trava ${id}`),
                loadCycle: async () => ({ cycle: { ref, to: "2026-12-31", dueDate: "2026-12-10", description: "Luz", direction: "DEBIT", hasEntries: false, remaining: 0, expected: 2190, categoryId: 7, competence: null, ...patch } }),
                resolveSubcategoryId: async (_, { subcategoryId }) => subcategoryId ?? 0,
                setAgreementCategory: async (id, _, categoryId) => void calls.push(`categoria ${categoryId} no acordo ${id}`),
                createEntry: async (_, { type, dueDate, movements }) => {
                    calls.push([type, dueDate, ...movements.map(({ balanceId, amount }) => `${balanceId}:${amount}`)].join(" "));
                    return { id: 1 };
                },
            }),
        now: () => new Date(2026, 11, 30),
    });
    return { record: (data = input) => record({ partyId: 10, contextId: 1 }, data), calls };
}

describe("makeRecordCycleBill", () => {
    it("trava o acordo e grava só a conta, com o valor informado", async () => {
        const { record, calls } = setup();
        expect(await record()).toMatchObject({ success: true });
        expect(calls).toEqual(["trava 40", "ACCRUAL 2026-12-10 40:-3000 7:3000"]);
    });

    it("acordo sem categoria: a escolhida fica nele", async () => {
        const { record, calls } = setup({ categoryId: null });
        expect(await record(withCategory)).toMatchObject({ success: true });
        expect(calls).toEqual(["trava 40", "categoria 9 no acordo 40", "ACCRUAL 2026-12-10 40:-3000 9:3000"]);
    });

    it.each<[string, Partial<CycleToPay>, RecordCycleBillInput, RegExp]>([
        ["sem categoria e sem escolher", { categoryId: null }, input, /Escolha a categoria/],
        ["que ganhou categoria com a tela aberta", {}, withCategory, /ganhou uma categoria/],
        ["que ganhou registro", { hasEntries: true }, input, /já tem registro/],
    ])("acordo %s: recusa sem gravar", async (_name, patch, data, message) => {
        const { record, calls } = setup(patch);
        expect(await record(data)).toMatchObject({ success: false, error: expect.stringMatching(message) });
        expect(calls).toEqual(["trava 40"]);
    });

    it("sem permissão, nem lê", async () => {
        const { record, calls } = setup({}, false);
        expect(await record()).toMatchObject({ success: false, error: expect.stringMatching(/Sem permissão/) });
        expect(calls).toEqual([]);
    });
});

describe("RecordCycleBillSchema", () => {
    it("exige valor acima de zero e, com a categoria pedida, a escolha dela", () => {
        expect(RecordCycleBillSchema.safeParse(input).success).toBe(true);
        expect(RecordCycleBillSchema.safeParse({ ...input, amount: 0 }).success).toBe(false);
        expect(RecordCycleBillSchema.safeParse({ ...input, hasCategory: true }).success).toBe(false);
        expect(RecordCycleBillSchema.safeParse(withCategory).success).toBe(true);
    });
});
