import { describe, expect, it, vi } from "vitest";
import { makeCreateCard } from "./create-card.use-case";

const session = { partyId: 3, contextId: 10 };
const values = { name: "Nubank", limit: 100000, closingDay: 3, dueDay: 10 };

function setup(canManageBalances: boolean) {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const writes: unknown[] = [];
    const createCard = makeCreateCard({
        findSpaceAccess: async () => ({ canManageBalances }),
        create: async (data) => (writes.push(data), { id: 1, name: data.name }),
    });
    return { writes, run: () => createCard(session, values) };
}

describe("createCard", () => {
    it("cria no contexto da sessão", async () => {
        const { run, writes } = setup(true);
        expect(await run()).toEqual({ success: true, data: { id: 1, name: "Nubank" } });
        expect(writes).toEqual([expect.objectContaining({ ...values, contextId: 10 })]);
    });

    it("sem permissão não cria", async () => {
        const { run, writes } = setup(false);
        expect((await run()).success).toBe(false);
        expect(writes).toEqual([]);
    });
});
