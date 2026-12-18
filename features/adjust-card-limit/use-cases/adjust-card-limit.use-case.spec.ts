import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AgreementContract } from "@/domain/agreements/models/agreement.schema";
import { makeAdjustCardLimit, type AdjustCardLimitTx } from "./adjust-card-limit.use-case";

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
    const writes: Parameters<AdjustCardLimitTx["addAmountEntry"]>[0][] = [];
    const lookups: number[] = [];
    const tx: AdjustCardLimitTx = {
        findContract: async () => ({ ...contract, ...stored }),
        addAmountEntry: async (row) => void writes.push(row),
    };
    const adjust = makeAdjustCardLimit({
        findSpaceAccess: async () => ({ canManageBalances: canManage }),
        findByIdAndContextId: async (_id, contextId) => (lookups.push(contextId), found && { ...card, ...found }),
        runInTransaction: (work) => work(tx),
        now,
    });
    return {
        writes,
        lookups,
        run: (change: object = {}) => adjust(session, { id: 7, amount: 150000, effectiveMode: "NOW", ...change }),
    };
}

const failed = (error: string) => ({ success: false, error });

describe("adjustCardLimit", () => {
    it("grava a variação (delta), não o valor absoluto", async () => {
        const s = setup();
        expect(await s.run()).toEqual({
            success: true,
            data: { id: 7, name: "Nubank", effectiveAt: "2026-11-17", amount: 150000, delta: 50000 },
        });
        expect(s.writes).toEqual([{ agreementId: 7, delta: 50000, effectiveAt: now(), reason: "Ajuste de limite" }]);
    });

    it("aceita redução e usa o motivo informado", async () => {
        const s = setup();
        await s.run({ amount: 60000, reason: "  Corte  " });
        expect(s.writes[0]).toMatchObject({ delta: -40000, reason: "Corte" });
    });

    it("NEXT_CYCLE grava com vigência futura em meio-dia local", async () => {
        const s = setup();
        expect(await s.run({ effectiveMode: "NEXT_CYCLE" })).toMatchObject({ data: { effectiveAt: "2026-12-11" } });
        expect(s.writes[0].effectiveAt).toEqual(new Date(2026, 11, 11, 12));
    });

    it("recusa valor igual ao vigente, data passada e ajuste já agendado depois", async () => {
        expect(await setup().run({ amount: 100000 })).toEqual(failed("O valor informado é igual ao valor vigente nessa data."));
        expect(await setup().run({ effectiveMode: "DATE", effectiveFrom: "2026-11-01" })).toMatchObject({ success: false });

        const scheduled = setup({ stored: { amountEntries: [...contract.amountEntries, { amount: 20000, effectiveAt: "2026-12-20" }] } });
        expect(await scheduled.run({ amount: 130000 })).toEqual(failed("Já existe um ajuste agendado para depois dessa data."));
        expect(scheduled.writes).toEqual([]);
    });

    it("erro inesperado vira mensagem genérica", async () => {
        const adjust = makeAdjustCardLimit({
            findSpaceAccess: async () => ({ canManageBalances: true }),
            findByIdAndContextId: async () => ({ ...card, isArchived: false }),
            runInTransaction: async () => {
                throw new Error("db down");
            },
        });
        expect(await adjust(session, { id: 7, amount: 1, effectiveMode: "NOW" })).toEqual(
            failed("Ocorreu um erro interno. Tente novamente mais tarde."),
        );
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
