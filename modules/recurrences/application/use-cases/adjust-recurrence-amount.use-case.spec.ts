import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { AgreementContract } from "@/domain/agreements/models/agreement.schema";
import type { ISpaceAccessProvider } from "@/modules/space/application/interfaces/space-access-provider.interface";
import { failure, success } from "@/types/result.types";
import { AdjustRecurrenceAmountUseCase, type AdjustRecurrenceAmountTx } from "./adjust-recurrence-amount.use-case";

const session = { contextId: 100, partyId: 5 };
const now = () => new Date(2026, 10, 17, 10); // 17/11/2026

const manage: ISpaceAccessProvider = {
    execute: async () => success({ canViewBalances: true, canManageBalances: true }),
};

const contract: AgreementContract = {
    balanceId: 7,
    frequency: "MONTHLY",
    interval: 1,
    startsAt: "2026-01-01",
    endsAt: null,
    rules: [{ id: 1, dueDay: 15, dueMonth: null, closingDay: null, closingMonth: null, effectiveFrom: "2026-01-01" }],
    amountEntries: [{ amount: 100000, effectiveAt: "2026-01-01" }],
};

interface Options {
    access?: ISpaceAccessProvider;
    found?: { isArchived: boolean } | null;
    stored?: Partial<AgreementContract>;
}

function setup({ access = manage, found = { isArchived: false }, stored = {} }: Options = {}) {
    const writes: Parameters<AdjustRecurrenceAmountTx["addAmountEntry"]>[0][] = [];
    const tx: AdjustRecurrenceAmountTx = {
        findContract: async () => ({ ...contract, ...stored }),
        addAmountEntry: async (row) => void writes.push(row),
    };
    const useCase = new AdjustRecurrenceAmountUseCase(
        { findByIdAndContextId: async () => found && { id: 7, name: "Aluguel", isActive: true, ...found } },
        (work) => work(tx),
        access,
        now
    );
    return {
        writes,
        run: (change: object = {}) =>
            useCase.execute({ session, balanceId: 7, data: { amount: 150000, effectiveMode: "NOW", ...change } }),
    };
}

describe("AdjustRecurrenceAmountUseCase", () => {
    it("grava a variação com o motivo padrão 'Ajuste de valor'", async () => {
        const s = setup();
        assert.deepEqual(
            await s.run(),
            success({ id: 7, name: "Aluguel", effectiveAt: "2026-11-17", amount: 150000, delta: 50000 })
        );
        assert.deepEqual(s.writes, [{ agreementId: 7, delta: 50000, effectiveAt: now(), reason: "Ajuste de valor" }]);
    });

    it("recusa encerrada, arquivada, não encontrada e sem permissão, sem gravar", async () => {
        const cases: [Options, string][] = [
            [{ stored: { endsAt: "2026-10-01" } }, "Não é possível ajustar uma recorrência encerrada."],
            [{ found: { isArchived: true } }, "Não é possível ajustar uma recorrência arquivada."],
            [{ found: null }, "Recorrência não encontrada."],
            [
                { access: { execute: async () => success({ canViewBalances: true, canManageBalances: false }) } },
                "Sem permissão para gerenciar as recorrências deste contexto!",
            ],
            [{ access: { execute: async () => failure("Sem acesso") } }, "Sem acesso"],
        ];
        for (const [options, message] of cases) {
            const s = setup(options);
            assert.deepEqual(await s.run(), failure(message));
            assert.deepEqual(s.writes, []);
        }
    });
});
