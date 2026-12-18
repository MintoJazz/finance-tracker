import { describe, expect, it, vi } from "vitest";
import { makeGetCard } from "./get-card.use-case";

const session = { partyId: 3, contextId: 10 };

function setup(canViewBalances: boolean) {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const reads: unknown[] = [];
    const getCard = makeGetCard({
        findSpaceAccess: async () => ({ canViewBalances }),
        findCardById: async (...args) => (reads.push(args), null),
    });
    return { reads, run: () => getCard(session, 7) };
}

describe("getCard", () => {
    it("lê no contexto da sessão e devolve null quando não existe", async () => {
        const { run, reads } = setup(true);
        expect(await run()).toEqual({ success: true, data: null });
        expect(reads).toEqual([[7, 10]]);
    });

    it("sem permissão não lê", async () => {
        const { run, reads } = setup(false);
        expect((await run()).success).toBe(false);
        expect(reads).toEqual([]);
    });
});
