import { describe, expect, it, vi } from "vitest";
import { makeGetCardDetails } from "./get-card-details.use-case";

const session = { partyId: 3, contextId: 10 };

function setup(canViewBalances: boolean) {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const reads: unknown[] = [];
    const getCardDetails = makeGetCardDetails({
        findSpaceAccess: async () => ({ canViewBalances }),
        findCardDetailsById: async (...args) => (reads.push(args), null),
    });
    return { reads, run: () => getCardDetails(session, 7) };
}

describe("getCardDetails", () => {
    it("lê no contexto da sessão", async () => {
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
