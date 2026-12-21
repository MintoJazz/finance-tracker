import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeArchiveInstallment } from "./archive-installment.use-case";

const session = { partyId: 5, contextId: 100 };

beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
});

const archive = (allowed: boolean) =>
    makeArchiveInstallment({ findSpaceAccess: async () => ({ canManageBalances: allowed }) })(session, { id: 42 });

describe("archiveInstallment (simulado)", () => {
    it("devolve a simulação para quem pode gerenciar", async () => {
        expect(await archive(true)).toEqual({ success: true, data: { id: 42, mocked: true } });
    });

    it("recusa sem permissão", async () => {
        expect((await archive(false)).success).toBe(false);
    });
});
