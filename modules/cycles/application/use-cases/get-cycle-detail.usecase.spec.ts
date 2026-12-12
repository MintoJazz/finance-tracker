import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SessionPayload } from "@/modules/auth/models/session.schema";
import type { ISpaceAccessProvider } from "@/modules/space/application/interfaces/space-access-provider.interface";
import type { ICycleQueries } from "../interfaces/cycle-queries.interface";
import { GetCycleDetailUseCase } from "./get-cycle-detail.usecase";

const session = { partyId: 1, contextId: 1 } as SessionPayload;
const access = {
    execute: async () => ({ success: true, data: { canViewBalances: true } }),
} as unknown as ISpaceAccessProvider;

/** Cartão que fecha dia 28 e vence dia 5. */
function makeUseCase(startsAt: string, endsAt: string | null) {
    const queries = {
        findAgreementContext: async () => ({
            balanceId: 62,
            balanceName: "Cartão",
            balanceType: "CREDIT",
            isActive: true,
            frequency: "MONTHLY",
            interval: 1,
            startsAt: new Date(startsAt),
            endsAt: endsAt ? new Date(endsAt) : null,
        }),
        findCycleRulesInWindow: async () => [
            {
                id: 1,
                agreementId: 62,
                dueDay: 5,
                dueMonth: null,
                closingDay: 28,
                closingMonth: null,
                effectiveFrom: new Date(startsAt),
            },
        ],
        aggregateCycles: async ({ windows }: { windows: { label: string; dueDate: Date }[] }) =>
            windows.map(({ label, dueDate }) => ({ label, dueDate, closingDate: null, settlementDate: null })),
    } as unknown as ICycleQueries;
    return new GetCycleDetailUseCase(queries, access);
}

const contains = (range: { from: string; to: string }, date: string) =>
    range.from <= date && date <= range.to;

describe("GetCycleDetailUseCase - ciclo aberto quando nenhum é pedido", () => {
    const today = new Date(2026, 11, 12);

    it("contrato em vigor abre no ciclo de hoje", async () => {
        const result = await makeUseCase("2026-01-01", null).execute({ session, balanceId: 62, today });
        assert.ok(result.success && result.data);
        assert.ok(contains(result.data.cycle.range, "2026-12-12"));
        assert.ok(result.data.navigation.next);
    });

    it("contrato encerrado abre no último ciclo, sem próximo", async () => {
        const result = await makeUseCase("2026-01-01", "2026-06-30").execute({ session, balanceId: 62, today });
        assert.ok(result.success && result.data);
        assert.ok(contains(result.data.cycle.range, "2026-06-30"));
        assert.equal(result.data.navigation.next, null);
        assert.ok(result.data.navigation.prev);
    });

    it("contrato que ainda não começou abre no primeiro ciclo, sem anterior", async () => {
        const result = await makeUseCase("2027-02-01", null).execute({ session, balanceId: 62, today });
        assert.ok(result.success && result.data);
        assert.ok(contains(result.data.cycle.range, "2027-02-01"));
        assert.equal(result.data.navigation.prev, null);
    });

    it("ciclo pedido fora da vigência continua recusado", async () => {
        const result = await makeUseCase("2026-01-01", "2026-06-30").execute({
            session,
            balanceId: 62,
            range: { from: "2026-11-29", to: "2026-12-28" },
            today,
        });
        assert.equal(result.success, false);
    });
});
