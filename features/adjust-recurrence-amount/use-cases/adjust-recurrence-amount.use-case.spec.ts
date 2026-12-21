import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AgreementContract } from "@/domain/agreements/models/agreement.schema";
import { makeAdjustRecurrenceAmount, type AdjustRecurrenceAmountTx } from "./adjust-recurrence-amount.use-case";
const session = { partyId: 5, contextId: 100 };
type Access = "ok" | "no-permission" | "not-member";
const INTERNAL = "Ocorreu um erro interno. Tente novamente mais tarde.";

const findSpaceAccess = (access: Access = "ok") => async () =>
    access === "not-member" ? null : { canViewBalances: access === "ok", canManageBalances: access === "ok" };

beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
});

const contract: AgreementContract = {
    balanceId: 7,
    startsAt: "2026-01-01",
    endsAt: null,
    frequency: "MONTHLY",
    interval: 1,
    amountEntries: [{ amount: 100000, effectiveAt: "2026-01-01" }],
    rules: [{ id: 1, effectiveFrom: "2026-01-01", dueDay: 10, dueMonth: null, closingDay: null, closingMonth: null }],
};
const now = () => new Date(2026, 2, 20, 9);

function setup({
    access = "ok" as Access,
    found = { isArchived: false } as { isArchived: boolean } | null,
    over = {} as Partial<AgreementContract>,
} = {}) {
    const saved: Parameters<AdjustRecurrenceAmountTx["addAmountEntry"]>[0][] = [];
    const tx: AdjustRecurrenceAmountTx = {
        findContract: async () => ({ ...contract, ...over }),
        addAmountEntry: async (entry) => void saved.push(entry),
    };
    const adjust = makeAdjustRecurrenceAmount({
        findSpaceAccess: findSpaceAccess(access),
        findByIdAndContextId: async () => found && { id: 7, name: "Aluguel", isActive: true, ...found },
        runInTransaction: (work) => work(tx),
        now,
    });
    return { saved, run: (amount: number) => adjust(session, { id: 7, amount, effectiveMode: "NOW" }) };
}

describe("adjustRecurrenceAmount", () => {
    it("grava o delta até o valor informado a partir de hoje", async () => {
        const { saved, run } = setup();
        expect(await run(120000)).toMatchObject({ success: true, data: { id: 7, delta: 20000, amount: 120000, effectiveAt: "2026-03-20" } });
        expect(saved).toEqual([{ agreementId: 7, delta: 20000, effectiveAt: now(), reason: "Ajuste de valor" }]);
    });

    it.each([
        ["inexistente", { found: null }, 120000, "Recorrência não encontrada."],
        ["arquivada", { found: { isArchived: true } }, 120000, "Não é possível ajustar uma recorrência arquivada."],
        ["encerrada", { over: { endsAt: "2026-02-28" } }, 120000, "Não é possível ajustar uma recorrência encerrada."],
        ["valor igual ao vigente", {}, 100000, "O valor informado é igual ao valor vigente nessa data."],
        ["sem permissão", { access: "no-permission" as const }, 120000, "Sem permissão para gerenciar as recorrências deste contexto!"],
    ])("recusa %s", async (_, options, amount, error) => {
        const { saved, run } = setup(options);
        expect(await run(amount)).toEqual({ success: false, error });
        expect(saved).toEqual([]);
    });
});
