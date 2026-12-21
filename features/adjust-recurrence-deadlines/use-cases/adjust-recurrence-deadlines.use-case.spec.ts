import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AgreementContract } from "@/domain/agreements/models/agreement.schema";
import { makeAdjustRecurrenceDeadlines, type AdjustRecurrenceDeadlinesTx } from "./adjust-recurrence-deadlines.use-case";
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
    amountEntries: [],
    rules: [{ id: 1, effectiveFrom: "2026-01-01", dueDay: 10, dueMonth: null, closingDay: null, closingMonth: null }],
};
const now = () => new Date(2026, 2, 20, 9);

function setup({ access = "ok" as Access, isArchived = false, over = {} as Partial<AgreementContract> } = {}) {
    const rules: Parameters<AdjustRecurrenceDeadlinesTx["saveRule"]>[0][] = [];
    const tx: AdjustRecurrenceDeadlinesTx = {
        findContract: async () => ({ ...contract, ...over }),
        saveRule: async (rule) => void rules.push(rule),
    };
    const adjust = makeAdjustRecurrenceDeadlines({
        findSpaceAccess: findSpaceAccess(access),
        findByIdAndContextId: async () => ({ id: 7, name: "Aluguel", isActive: true, isArchived }),
        runInTransaction: (work) => work(tx),
        now,
    });
    const run = (data: Partial<Parameters<typeof adjust>[1]> = {}) =>
        adjust(session, { id: 7, frequency: "MONTHLY", dueDay: 25, hasCustomClosingDate: false, effectiveMode: "NOW", ...data });
    return { rules, run };
}

describe("adjustRecurrenceDeadlines", () => {
    it("cria regra nova sem tocar na anterior", async () => {
        const { rules, run } = setup();
        expect(await run()).toMatchObject({ success: true, data: { effectiveFrom: "2026-03-20" } });
        expect(rules).toEqual([{ agreementId: 7, effectiveFrom: "2026-03-20", dueDay: 25, dueMonth: null, closingDay: null, closingMonth: null }]);
    });

    it("programa para uma data futura com fechamento personalizado", async () => {
        const { rules, run } = setup();
        await run({ effectiveMode: "DATE", effectiveFrom: "2026-05-01", hasCustomClosingDate: true, closingDay: 15 });
        expect(rules[0]).toMatchObject({ effectiveFrom: "2026-05-01", closingDay: 15 });
    });

    it.each([
        ["arquivada", { isArchived: true }, "Não é possível ajustar uma recorrência arquivada."],
        ["encerrada", { over: { endsAt: "2026-02-28" } }, "Não é possível ajustar uma recorrência encerrada."],
        ["sem permissão", { access: "no-permission" as const }, "Sem permissão para gerenciar as recorrências deste contexto!"],
    ])("recusa %s", async (_, options, error) => {
        const { rules, run } = setup(options);
        expect(await run()).toEqual({ success: false, error });
        expect(rules).toEqual([]);
    });
});
