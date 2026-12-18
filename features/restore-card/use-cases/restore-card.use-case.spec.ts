import { describe, expect, it, vi } from "vitest";
import { makeRestoreCard } from "./restore-card.use-case";

const session = { partyId: 3, contextId: 10 };
const ref = { id: 7, name: "Nubank" };

function setup({ canManage = true, card = { isArchived: true } as { isArchived: boolean } | null } = {}) {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const writes: unknown[] = [];
    const run = makeRestoreCard({
        findSpaceAccess: async () => ({ canManageBalances: canManage }),
        findByIdAndContextId: async () => card && { ...ref, contextId: 10, ...card },
        restore: async (...args) => (writes.push(args), ref),
    });
    return { writes, run: () => run(session, { id: 7 }) };
}

describe("restoreCard", () => {
    it("grava no cartão do contexto da sessão", async () => {
        const { run, writes } = setup();
        expect(await run()).toEqual({ success: true, data: ref });
        expect(writes).toEqual([[7, 10]]);
    });

    it("cartão no estado errado não é gravado", async () => {
        const { run, writes } = setup({ card: { isArchived: false } });
        expect(await run()).toEqual({ success: false, error: "Este cartão não está arquivado." });
        expect(writes).toEqual([]);
    });

    it("não grava sem permissão ou sem cartão", async () => {
        for (const options of [{ canManage: false }, { card: null }]) {
            const { run, writes } = setup(options);
            expect((await run()).success).toBe(false);
            expect(writes).toEqual([]);
        }
    });
});
