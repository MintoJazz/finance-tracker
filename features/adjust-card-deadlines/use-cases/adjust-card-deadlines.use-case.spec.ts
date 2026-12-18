import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AgreementContract } from "@/domain/agreements/models/agreement.schema";
import { makeAdjustCardDeadlines, type AdjustCardDeadlinesTx } from "./adjust-card-deadlines.use-case";

const session = { partyId: 5, contextId: 100 };
const now = () => new Date(2026, 10, 17, 10); // 17/11/2026
const card = { id: 7, name: "Nubank", contextId: 100 };

const contract: AgreementContract = {
    balanceId: 7,
    frequency: "MONTHLY",
    interval: 1,
    startsAt: "2026-01-01",
    endsAt: null,
    rules: [{ id: 1, dueDay: 15, dueMonth: null, closingDay: 10, closingMonth: null, effectiveFrom: "2026-01-01" }],
    amountEntries: [{ amount: 100000, effectiveAt: "2026-01-01" }],
};

beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
});

interface Options {
    canManage?: boolean;
    found?: { isArchived: boolean } | null;
    stored?: Partial<AgreementContract>;
}

function setup({ canManage = true, found = { isArchived: false }, stored = {} }: Options = {}) {
    const writes: Parameters<AdjustCardDeadlinesTx["saveRule"]>[0][] = [];
    const lookups: number[] = [];
    const tx: AdjustCardDeadlinesTx = {
        findContract: async () => ({ ...contract, ...stored }),
        saveRule: async (row) => void writes.push(row),
    };
    const adjust = makeAdjustCardDeadlines({
        findSpaceAccess: async () => ({ canManageBalances: canManage }),
        findByIdAndContextId: async (_id, contextId) => (lookups.push(contextId), found && { ...card, ...found }),
        runInTransaction: (work) => work(tx),
        now,
    });
    return {
        writes,
        lookups,
        run: (change: object = {}) => adjust(session, { id: 7, dueDay: 12, closingDay: 5, effectiveMode: "NOW", ...change }),
    };
}

const failed = (error: string) => ({ success: false, error });

describe("adjustCardDeadlines", () => {
    it("grava a regra com vigência no dia civil", async () => {
        const s = setup();
        expect(await s.run()).toEqual({ success: true, data: { id: 7, name: "Nubank", effectiveFrom: "2026-11-17" } });
        expect(s.writes).toEqual([
            { agreementId: 7, effectiveFrom: "2026-11-17", dueDay: 12, dueMonth: null, closingDay: 5, closingMonth: null },
        ]);
    });

    it("fechamento é obrigatório", async () => {
        expect(await setup().run({ closingDay: null })).toEqual(failed("O dia de fechamento deve ser entre 1 e 31."));
    });

    it("NEXT_CYCLE: vigência no dia seguinte ao fim do ciclo vigente", async () => {
        const s = setup();
        await s.run({ effectiveMode: "NEXT_CYCLE" });
        expect(s.writes[0].effectiveFrom).toBe("2026-12-11");
    });

    it("recusa data passada", async () => {
        const s = setup();
        expect(await s.run({ effectiveMode: "DATE", effectiveFrom: "2026-11-16" })).toMatchObject({ success: false });
        expect(s.writes).toEqual([]);
    });

    it("recusa sem permissão, sem ler o cartão", async () => {
        const s = setup({ canManage: false });
        expect(await s.run()).toEqual(failed("Sem permissão para gerenciar os cartões deste contexto!"));
        expect(s.lookups).toEqual([]);
    });

    it("recusa cartão de outro contexto e cartão arquivado, sem gravar", async () => {
        const missing = setup({ found: null });
        expect(await missing.run()).toEqual(failed("Cartão não encontrado."));
        expect(missing.lookups).toEqual([100]);

        const archived = setup({ found: { isArchived: true } });
        expect(await archived.run()).toEqual(failed("Não é possível ajustar um cartão arquivado."));
        expect([...missing.writes, ...archived.writes]).toEqual([]);
    });
});
