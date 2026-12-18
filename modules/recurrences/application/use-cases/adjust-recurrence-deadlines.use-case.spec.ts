import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { AgreementContract } from "@/domain/agreements/models/agreement.schema";
import type { ISpaceAccessProvider } from "@/modules/space/application/interfaces/space-access-provider.interface";
import { failure, success } from "@/types/result.types";
import { AdjustRecurrenceDeadlinesUseCase, type AdjustRecurrenceDeadlinesTx } from "./adjust-recurrence-deadlines.use-case";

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
    const writes: Parameters<AdjustRecurrenceDeadlinesTx["saveRule"]>[0][] = [];
    const tx: AdjustRecurrenceDeadlinesTx = {
        findContract: async () => ({ ...contract, ...stored }),
        saveRule: async (row) => void writes.push(row),
    };
    const useCase = new AdjustRecurrenceDeadlinesUseCase(
        { findByIdAndContextId: async () => found && { id: 7, name: "Aluguel", isActive: true, ...found } },
        (work) => work(tx),
        access,
        now
    );
    return {
        writes,
        run: (change: object = {}) =>
            useCase.execute({ session, balanceId: 7, data: { dueDay: 12, effectiveMode: "NOW", ...change } }),
    };
}

describe("AdjustRecurrenceDeadlinesUseCase", () => {
    it("mensal sem fechamento customizado zera fechamento e meses", async () => {
        const s = setup();
        assert.ok((await s.run({ hasCustomClosingDate: false, closingDay: 5, dueMonth: 3, closingMonth: 3 })).success);
        assert.deepEqual(s.writes, [
            { agreementId: 7, effectiveFrom: "2026-11-17", dueDay: 12, dueMonth: null, closingDay: null, closingMonth: null },
        ]);
    });

    it("a frequência vem do contrato: semanal aceita 0–6 e recusa 15", async () => {
        const stored = { frequency: "WEEKLY" as const };
        assert.ok((await setup({ stored }).run({ dueDay: 3 })).success);
        assert.deepEqual(await setup({ stored }).run({ dueDay: 15 }), failure("Selecione o dia da semana do vencimento."));
    });

    it("anual exige dia e mês e grava os meses", async () => {
        const s = setup({ stored: { frequency: "YEARLY" } });
        assert.deepEqual(await s.run({ dueDay: 20, dueMonth: null }), failure("Informe o dia e o mês de vencimento."));
        assert.ok((await s.run({ dueDay: 20, dueMonth: 12, hasCustomClosingDate: true, closingDay: 5, closingMonth: 11 })).success);
        assert.equal(s.writes[0].dueMonth, 12);
        assert.equal(s.writes[0].closingMonth, 11);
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
