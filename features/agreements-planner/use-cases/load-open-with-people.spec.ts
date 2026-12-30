import { describe, expect, it, vi } from "vitest";
import type { AgreementAccount, SettlementLink } from "@/domain/agreements/models/agreement-account.schema";
import { makeLoadOpenWithPeople } from "./load-open-with-people";
import { option } from "./planner-fixtures";

const OWN = 1;
const BRUNO = 2;
const EDUARDA = 5;

const account = (id: number, type: AgreementAccount["type"]): AgreementAccount => ({
    ...option(id, `Cobrança ${id}`), type, isEnabled: true, createdAt: "2026-01-01", category: null,
    contract: { frequency: "ONCE", interval: 1, startsAt: "2026-01-01", endsAt: null, rules: [] },
});
const link = (balanceId: number, contextId: number): SettlementLink => ({
    balanceId, direction: "OUT", mode: "MANUAL", other: { balanceId: balanceId + 100, contextId, type: "RECEIVABLE" },
});

function load(accounts: AgreementAccount[], links: SettlementLink[], sums: Record<number, number>, partyIds = [BRUNO]) {
    return makeLoadOpenWithPeople({
        listAgreementAccounts: async () => accounts,
        listSettlementLinks: async () => links,
        sumByBalance: async (ids) => new Map(ids.map((id) => [id, sums[id] ?? 0])),
    })(OWN, partyIds);
}

describe("makeLoadOpenWithPeople", () => {
    it("soma todas as cobranças da pessoa, sem as de outra e sem as contas do próprio espaço", async () => {
        const accounts = [10, 11, 12, 13].map((id) => account(id, "PAYABLE"));
        const links = [link(10, BRUNO), link(11, BRUNO), link(12, EDUARDA)];
        expect(await load(accounts, links, { 10: -10_000, 11: -7_000, 12: -500, 13: -900 })).toEqual([
            { partyId: BRUNO, type: "PAYABLE", open: 17_000 },
        ]);
    });

    it("os dois sentidos ficam separados", async () => {
        expect(
            await load([account(10, "PAYABLE"), account(11, "RECEIVABLE")], [link(10, BRUNO), link(11, BRUNO)], { 10: -10_000, 11: 4_000 }),
        ).toEqual([
            { partyId: BRUNO, type: "PAYABLE", open: 10_000 },
            { partyId: BRUNO, type: "RECEIVABLE", open: 4_000 },
        ]);
    });

    it("cobrança paga a mais não abate as outras", async () => {
        expect(
            await load([account(10, "PAYABLE"), account(11, "PAYABLE")], [link(10, BRUNO), link(11, BRUNO)], { 10: 300, 11: -1_000 }),
        ).toEqual([{ partyId: BRUNO, type: "PAYABLE", open: 1_000 }]);
    });

    it("sem pessoa na simulação, não busca", async () => {
        const listAgreementAccounts = vi.fn();
        const run = makeLoadOpenWithPeople({ listAgreementAccounts, listSettlementLinks: vi.fn(), sumByBalance: vi.fn() });
        expect(await run(OWN, [])).toEqual([]);
        expect(listAgreementAccounts).not.toHaveBeenCalled();
    });
});
