import { describe, expect, it } from "vitest";
import type { AgreementAccount, SettlementLink } from "@/domain/agreements/models/agreement-account.schema";
import type { LiveEntry } from "@/domain/movements/models/entry.schema";
import { makeCancelOneTime } from "./cancel-one-time.use-case";

const account = (type: AgreementAccount["type"] = "PAYABLE", frequency: AgreementAccount["contract"]["frequency"] = "ONCE"): AgreementAccount => ({
    id: 60, name: "Conserto", icon: null, color: null, type, isEnabled: true, isArchived: false, createdAt: "2026-12-30", category: null,
    contract: { frequency, interval: 1, startsAt: "2027-01-15", endsAt: "2027-01-15", rules: [] },
});
const live = (id: number, type: LiveEntry["type"]): LiveEntry => ({ id, type, competenceDate: "2027-01-15", movements: [] });
const otherSpace: SettlementLink = { balanceId: 60, direction: "OUT", mode: "MANUAL", other: { balanceId: 9, contextId: 2, type: "RECEIVABLE" } };

function setup({ accounts = [account()], links = [] as SettlementLink[], entries = [live(1, "ACCRUAL")], canManageBalances = true } = {}) {
    const calls: string[] = [];
    const cancel = makeCancelOneTime({
        findSpaceAccess: async () => ({ canManageBalances }),
        runInTransaction: (work) =>
            work({
                lockBalance: async (_, id) => void calls.push(`trava ${id}`),
                listAgreementAccounts: async () => accounts,
                listSettlementLinks: async () => links,
                listLiveEntries: async () => entries,
                createReversal: async (_, id) => {
                    calls.push(`estorna ${id}`);
                    return { id: id + 100 };
                },
                archiveAccount: async (id) => void calls.push(`arquiva ${id}`),
            }),
    });
    return { calls, run: () => cancel({ partyId: 5, contextId: 1 }, { id: 60 }) };
}

describe("cancelOneTime", () => {
    it.each(["PAYABLE", "RECEIVABLE"] as const)("%s: trava, estorna e só então arquiva", async (type) => {
        const { calls, run } = setup({ accounts: [account(type)] });
        expect(await run()).toEqual({ success: true, data: undefined });
        expect(calls).toEqual(["trava 60", "estorna 1", "arquiva 60"]);
    });

    it.each([
        ["com pagamento", { entries: [live(1, "ACCRUAL"), live(2, "SETTLEMENT")] }, "Desfaça primeiro"],
        ["recorrência", { accounts: [account("PAYABLE", "MONTHLY")] }, "não existe mais"],
        ["cartão", { accounts: [account("CREDIT")] }, "não existe mais"],
        ["já cancelado", { accounts: [] }, "não existe mais"],
        ["com outra pessoa", { links: [otherSpace] }, "outra pessoa"],
        ["sem permissão", { canManageBalances: false }, "Sem permissão"],
    ])("não cancela: %s", async (_, options, message) => {
        const { calls, run } = setup(options);
        expect(await run()).toEqual({ success: false, error: expect.stringContaining(message) });
        expect(calls.filter((call) => !call.startsWith("trava"))).toEqual([]);
    });
});
