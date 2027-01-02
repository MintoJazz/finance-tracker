import { describe, expect, it } from "vitest";
import type { AgreementAccount, SettlementLink } from "@/domain/agreements/models/agreement-account.schema";
import { makeGetOneTime } from "./get-one-time.use-case";

const DUE = "2027-01-15";
const account: AgreementAccount = {
    id: 60, name: "Conserto", icon: null, color: null, type: "PAYABLE", isEnabled: true, isArchived: false, createdAt: "2026-12-30",
    category: { id: 9, name: "Reparos", icon: null, color: null },
    contract: { frequency: "ONCE", interval: 1, startsAt: DUE, endsAt: DUE, rules: [] },
};
const get = (links: SettlementLink[]) =>
    makeGetOneTime({
        findSpaceAccess: async () => ({ canManageBalances: true }),
        runInTransaction: (work) =>
            work({
                listAgreementAccounts: async () => [account],
                listSettlementLinks: async () => links,
                findContract: async () => ({ amountEntries: [{ amount: 80000, effectiveAt: DUE }, { amount: 5000, effectiveAt: DUE }] }),
                listLiveEntries: async () => [
                    { id: 1, type: "ACCRUAL", competenceDate: DUE, movements: [{ balanceId: 60, amount: -85000 }, { balanceId: 9, amount: 85000 }] },
                    { id: 2, type: "SETTLEMENT", competenceDate: DUE, movements: [{ balanceId: 20, amount: -5000 }, { balanceId: 60, amount: 5000 }] },
                ],
            }),
    })({ partyId: 5, contextId: 1 }, 60);

describe("getOneTime", () => {
    it("traz o que a edição mostra, com o que já foi pago", async () => {
        expect(await get([])).toEqual({
            success: true,
            data: { name: "Conserto", nature: "PAY", categoryId: 9, account: null, state: { accrualId: 1, amount: 85000, contractAmount: 85000, dueDate: DUE, paid: 5000, isSettled: false } },
        });
    });

    it.each([["WALLET", "WALLET"], ["CREDIT", "CREDIT"]] as const)("com o meio de pagamento sugerido (%s)", async (type, kind) => {
        expect(await get([{ balanceId: 60, direction: "OUT", mode: "AUTO", other: { balanceId: 20, contextId: 1, type } }])).toMatchObject({ data: { account: { id: 20, kind } } });
    });
});
