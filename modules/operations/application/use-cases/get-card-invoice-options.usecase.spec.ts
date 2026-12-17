import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SessionPayload } from "@/modules/auth/models/session.schema";
import type { ISpaceAccessProvider } from "@/modules/space/application/interfaces/space-access-provider.interface";
import type { AggregateCyclesParams } from "@/domain/cycles/core/cycle.types";
import { GetCardInvoiceOptionsUseCase } from "./get-card-invoice-options.usecase";
import type { CycleReader } from "./get-card-invoice-options.usecase";

const session = { partyId: 1, contextId: 1 } as SessionPayload;
const today = new Date(2026, 4, 15);
const rule = {
    id: 1, agreementId: 62, dueDay: 28, dueMonth: null, closingDay: 20, closingMonth: null,
    effectiveFrom: new Date("2026-01-01T00:00:00.000Z"),
};

function make({ canViewBalances = true, rules = [rule] } = {}) {
    const calls: AggregateCyclesParams[] = [];
    const queries = {
        findCycleRulesInWindow: async () => rules,
        aggregateCycleOptions: async (params: AggregateCyclesParams) => {
            calls.push(params);
            return [];
        },
    } as unknown as CycleReader;
    const access = {
        execute: async () => ({ success: true, data: { canViewBalances } }),
    } as unknown as ISpaceAccessProvider;
    return { useCase: new GetCardInvoiceOptionsUseCase(queries, access), calls };
}

describe("GetCardInvoiceOptionsUseCase", () => {
    it("agrega as faturas do ano do offset, como cartão e com projeção", async () => {
        const { useCase, calls } = make();
        const result = await useCase.execute({ session, balanceId: 62, offset: 1, today, statuses: ["OPEN"] });
        assert.ok(result.success);
        const [params] = calls;
        assert.equal(params.balanceType, "CREDIT");
        assert.equal(params.includeProjected, true);
        assert.equal(params.isOnce, false);
        assert.deepEqual(params.statuses, ["OPEN"]);
        assert.ok(params.windows.length >= 12);
        assert.ok(params.windows.every((w) => w.dueDate.getFullYear() === 2027));
    });

    it("sem permissão não consulta", async () => {
        const { useCase, calls } = make({ canViewBalances: false });
        const result = await useCase.execute({ session, balanceId: 62, today });
        assert.equal(result.success, false);
        assert.equal(calls.length, 0);
    });

    it("cartão sem regra falha com mensagem própria", async () => {
        const result = await make({ rules: [] }).useCase.execute({ session, balanceId: 62, today });
        assert.equal(result.error, "Nenhuma regra de fechamento/vencimento encontrada para este cartão.");
    });
});
