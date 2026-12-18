import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeUpdateCard, type UpdateCardTx } from "./update-card.use-case";

const session = { partyId: 3, contextId: 10 };
const data = { id: 7, name: "Itaú", limit: 100000, closingDay: 3, dueDay: 10 };
const ref = { id: 7, name: "Itaú" };

beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
});

function setup({ canManage = true, card = { isArchived: false } as { isArchived: boolean } | null, scheduled = false } = {}) {
    const writes: unknown[][] = [];
    const tx: UpdateCardTx = {
        findContract: async () => ({
            balanceId: 7,
            frequency: "MONTHLY",
            interval: 1,
            startsAt: "2026-01-01",
            endsAt: null,
            rules: [{ id: 1, dueDay: 10, dueMonth: null, closingDay: 3, closingMonth: null, effectiveFrom: "2026-01-01" }],
            amountEntries: [
                { amount: 100000, effectiveAt: "2026-01-01" },
                ...(scheduled ? [{ amount: 5000, effectiveAt: "2099-01-01" }] : []),
            ],
        }),
        rename: async (...args) => (writes.push(["rename", ...args]), ref),
        addAmountEntry: async ({ agreementId, delta }) => void writes.push(["limit", agreementId, delta]),
        saveRule: async ({ agreementId, closingDay, dueDay }) => void writes.push(["rule", agreementId, { closingDay, dueDay }]),
    };
    const updateCard = makeUpdateCard({
        findSpaceAccess: async () => ({ canManageBalances: canManage }),
        findByIdAndContextId: async () => card && { ...ref, contextId: 10, ...card },
        runInTransaction: (work) => work(tx),
    });
    return { writes, run: (change: Partial<typeof data> = {}) => updateCard(session, { ...data, ...change }) };
}

describe("updateCard", () => {
    it("sem mudança de limite e de dias, grava só o nome", async () => {
        const { run, writes } = setup();
        expect(await run()).toEqual({ success: true, data: ref });
        expect(writes).toEqual([["rename", 7, 10, "Itaú"]]);
    });

    it("grava a diferença de limite e a nova regra", async () => {
        const { run, writes } = setup();
        await run({ limit: 120000, dueDay: 12 });
        expect(writes).toEqual([
            ["rename", 7, 10, "Itaú"],
            ["limit", 7, 20000],
            ["rule", 7, { closingDay: 3, dueDay: 12 }],
        ]);
    });

    it("recusa trocar o limite com ajuste agendado", async () => {
        const { run, writes } = setup({ scheduled: true });
        expect(await run({ limit: 120000 })).toEqual({
            success: false,
            error: "Já existe um ajuste agendado para depois dessa data.",
        });
        expect(writes).toEqual([]);
    });

    it("não grava sem permissão, sem cartão ou com cartão arquivado", async () => {
        for (const options of [{ canManage: false }, { card: null }, { card: { isArchived: true } }]) {
            const { run, writes } = setup(options);
            expect((await run()).success).toBe(false);
            expect(writes).toEqual([]);
        }
    });
});
