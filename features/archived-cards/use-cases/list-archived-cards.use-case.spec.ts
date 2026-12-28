import { describe, expect, it, vi } from "vitest";
import { makeListArchivedCards } from "./list-archived-cards.use-case";

const session = { partyId: 3, contextId: 10 };
const pageRequest = { page: 1, pageSize: 10 };
const page = { data: [], total: 0, unfilteredTotal: 0, pageIndex: 0, pageSize: 10, pageCount: 0 };

function setup(canViewBalances: boolean) {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const reads: unknown[] = [];
    const list = makeListArchivedCards({
        findSpaceAccess: async () => ({ canViewBalances }),
        listCardsByContextId: async (...args) => (reads.push(args), page),
    });
    return { reads, run: () => list(session, pageRequest) };
}

describe("listArchivedCards", () => {
    it("lista no contexto da sessão", async () => {
        const { run, reads } = setup(true);
        expect(await run()).toEqual({ success: true, data: page });
        expect(reads).toEqual([[10, pageRequest, { archivedOnly: true }]]);
    });

    it("sem permissão não lê", async () => {
        const { run, reads } = setup(false);
        expect((await run()).success).toBe(false);
        expect(reads).toEqual([]);
    });
});
