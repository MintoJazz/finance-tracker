import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type {
    InstallmentParcelStatusRecord,
    InstallmentRecord,
} from "@/domain/installments/models/installment-records";
import { makeAdjustInstallmentDeadlines } from "./adjust-installment-deadlines.use-case";

const session = { contextId: 10, partyId: 7 };

interface Written {
    id: number;
    contextId: number;
    dueDay: number;
    effectiveFrom: string;
    newEndsAt: string;
    pruneFutureRulesAfter: string;
}

function makeUseCase(opts: {
    accessFailure?: string;
    canManageBalances?: boolean;
    existing?: InstallmentRecord | null;
    parcels?: InstallmentParcelStatusRecord[];
    onAdjustDeadlines?: (dto: Written) => void;
    throwUnexpected?: Error;
    closingDay?: number | null;
    onSaveRule?: (rule: { closingDay: number | null }) => void;
}) {
    // Só o contrato muda; as escritas em `agreements` são reunidas num único objeto.
    const written = {} as Written;
    const tx = {
        lockBalance: async () => {},
        findByIdAndContextId: async () => opts.existing ?? null,
        listParcelsStatus: async () => opts.parcels ?? [],
        findContract: async (id: number, contextId: number) => {
            Object.assign(written, { id, contextId });
            return {
                balanceId: id,
                frequency: "MONTHLY" as const,
                interval: 1,
                startsAt: "2026-01-10",
                endsAt: null,
                rules: [{ id: 1, dueDay: 10, dueMonth: null, closingDay: opts.closingDay ?? null, closingMonth: null, effectiveFrom: "2026-01-10" }],
                amountEntries: [],
            };
        },
        saveRule: async (rule: { effectiveFrom: string; dueDay: number; closingDay: number | null }) => {
            if (opts.throwUnexpected) throw opts.throwUnexpected;
            opts.onSaveRule?.(rule);
            Object.assign(written, { dueDay: rule.dueDay, effectiveFrom: rule.effectiveFrom });
            opts.onAdjustDeadlines?.(written);
        },
        deleteRulesAfter: async (_agreementId: number, after: string) => {
            written.pruneFutureRulesAfter = after;
        },
        updateEndsAt: async (_agreementId: number, endsAt: string) => {
            written.newEndsAt = endsAt;
        },
    };
    const findSpaceAccess = async () =>
        opts.accessFailure
            ? null
            : { canViewBalances: true, canManageBalances: opts.canManageBalances ?? true };

    const run = makeAdjustInstallmentDeadlines({ findSpaceAccess, runInTransaction: (work) => work(tx) });
    return {
        execute: ({ session, id, data }: { session: { contextId: number; partyId: number }; id: number; data: Omit<Parameters<typeof run>[1], "id"> }) =>
            run(session, { ...data, id } as Parameters<typeof run>[1]),
    };
}

const activeInstallment: InstallmentRecord = {
    id: 5,
    name: "Curso",
    parentId: 20,
    isArchived: false,
};

describe("AdjustInstallmentDeadlines", () => {
    it("versiona CycleRule a partir da 1ª parcela em aberto e aplica clamp em meses curtos", async () => {
        let captured: Written | null = null;
        const useCase = makeUseCase({
            existing: activeInstallment,
            parcels: [
                {
                    accrualEntryId: 10,
                    transferEntryId: null,
                    cardId: null,
                    refDate: "2027-01-10",
                    amount: 10000,
                    isPaid: true,
                    isConsolidated: true,
                    settledAmount: 0,
                },
                {
                    accrualEntryId: 20,
                    transferEntryId: null,
                    cardId: null,
                    refDate: "2027-02-10",
                    amount: 10000,
                    isPaid: false,
                    isConsolidated: false,
                    settledAmount: 0,
                },
                {
                    accrualEntryId: 30,
                    transferEntryId: null,
                    cardId: null,
                    refDate: "2027-04-10",
                    amount: 10000,
                    isPaid: false,
                    isConsolidated: false,
                    settledAmount: 0,
                },
            ],
            onAdjustDeadlines: (dto) => {
                captured = dto;
            },
        });

        const result = await useCase.execute({
            session,
            id: 5,
            data: { dueDay: 31 },
        });

        assert.equal(result.success, true);
        if (result.success) {
            assert.deepEqual(result.data, {
                id: 5,
                dueDay: 31,
                effectiveFrom: "2027-02-10",
                affectedCount: 2,
                newNextDueDate: "2027-02-28",
                newEndsAt: "2027-04-30",
            });
        }
        assert.deepEqual(captured, {
            id: 5,
            contextId: 10,
            dueDay: 31,
            effectiveFrom: "2027-02-10",
            newEndsAt: "2027-04-30",
            pruneFutureRulesAfter: "2027-02-10",
        });
    });

    it("quando todas as parcelas estão em aberto, usa a 1ª parcela como effectiveFrom", async () => {
        let captured: Written | null = null;
        const useCase = makeUseCase({
            existing: activeInstallment,
            parcels: [
                {
                    accrualEntryId: 10,
                    transferEntryId: null,
                    cardId: null,
                    refDate: "2027-05-15",
                    amount: 10000,
                    isPaid: false,
                    isConsolidated: false,
                    settledAmount: 0,
                },
                {
                    accrualEntryId: 20,
                    transferEntryId: null,
                    cardId: null,
                    refDate: "2027-06-15",
                    amount: 10000,
                    isPaid: false,
                    isConsolidated: false,
                    settledAmount: 0,
                },
            ],
            onAdjustDeadlines: (dto) => {
                captured = dto;
            },
        });

        const result = await useCase.execute({
            session,
            id: 5,
            data: { dueDay: 22 },
        });

        assert.equal(result.success, true);
        if (result.success) {
            assert.deepEqual(result.data, {
                id: 5,
                dueDay: 22,
                effectiveFrom: "2027-05-15",
                affectedCount: 2,
                newNextDueDate: "2027-05-22",
                newEndsAt: "2027-06-22",
            });
        }
        assert.deepEqual(captured, {
            id: 5,
            contextId: 10,
            dueDay: 22,
            effectiveFrom: "2027-05-15",
            newEndsAt: "2027-06-22",
            pruneFutureRulesAfter: "2027-05-15",
        });
    });

    it("preserva regras históricas quando há parcela consolidada posterior à 1ª em aberto", async () => {
        let captured: Written | null = null;
        const useCase = makeUseCase({
            existing: activeInstallment,
            parcels: [
                {
                    accrualEntryId: 10,
                    transferEntryId: null,
                    cardId: null,
                    refDate: "2027-01-10",
                    amount: 10000,
                    isPaid: false,
                    isConsolidated: false,
                    settledAmount: 0,
                },
                {
                    accrualEntryId: 20,
                    transferEntryId: null,
                    cardId: null,
                    refDate: "2027-02-10",
                    amount: 10000,
                    isPaid: true,
                    isConsolidated: true,
                    settledAmount: 0,
                },
                {
                    accrualEntryId: 30,
                    transferEntryId: null,
                    cardId: null,
                    refDate: "2027-03-10",
                    amount: 10000,
                    isPaid: false,
                    isConsolidated: false,
                    settledAmount: 0,
                },
            ],
            onAdjustDeadlines: (dto) => {
                captured = dto;
            },
        });

        const result = await useCase.execute({
            session,
            id: 5,
            data: { dueDay: 20 },
        });

        assert.equal(result.success, true);
        assert.deepEqual(captured, {
            id: 5,
            contextId: 10,
            dueDay: 20,
            effectiveFrom: "2027-01-10",
            newEndsAt: "2027-03-20",
            pruneFutureRulesAfter: "2027-02-10",
        });
    });

    it("nega acesso ao contexto e registra console.warn com partyId e contextId", async () => {
        const warns: string[] = [];
        const originalWarn = console.warn;
        console.warn = (...args: unknown[]) => {
            warns.push(args.map(String).join(" "));
        };
        try {
            const useCase = makeUseCase({ accessFailure: "Sem acesso" });
            const result = await useCase.execute({
                session,
                id: 5,
                data: { dueDay: 15 },
            });

            assert.equal(result.success, false);
            if (!result.success) assert.match(result.error, /permissão/i);
            assert.equal(warns.length, 1);
            assert.match(warns[0], /\[AdjustInstallmentDeadlines\]/);
            assert.match(warns[0], /partyId=7/);
            assert.match(warns[0], /contextId=10/);
        } finally {
            console.warn = originalWarn;
        }
    });

    it("nega permissão canManageBalances e registra console.warn padronizado", async () => {
        const warns: string[] = [];
        const originalWarn = console.warn;
        console.warn = (...args: unknown[]) => {
            warns.push(args.map(String).join(" "));
        };
        try {
            const useCase = makeUseCase({ canManageBalances: false });
            const result = await useCase.execute({
                session,
                id: 5,
                data: { dueDay: 15 },
            });

            assert.equal(result.success, false);
            if (!result.success) assert.match(result.error, /permissão/i);
            assert.equal(warns.length, 1);
            assert.match(warns[0], /\[AdjustInstallmentDeadlines\]/);
            assert.match(warns[0], /partyId=7/);
            assert.match(warns[0], /contextId=10/);
        } finally {
            console.warn = originalWarn;
        }
    });

    it("retorna falha quando parcelamento não existe", async () => {
        const useCase = makeUseCase({ existing: null });
        const result = await useCase.execute({
            session,
            id: 5,
            data: { dueDay: 15 },
        });
        assert.equal(result.success, false);
        if (!result.success) assert.match(result.error, /não encontrado/i);
    });

    it("bloqueia parcelamento arquivado", async () => {
        const useCase = makeUseCase({
            existing: { ...activeInstallment, isArchived: true },
        });
        const result = await useCase.execute({
            session,
            id: 5,
            data: { dueDay: 15 },
        });
        assert.equal(result.success, false);
        if (!result.success) assert.match(result.error, /arquivados/i);
    });

    it("bloqueia parcelamento Em Fatura (INVOICE)", async () => {
        const useCase = makeUseCase({
            existing: activeInstallment,
            parcels: [
                {
                    accrualEntryId: 10,
                    transferEntryId: 11,
                    cardId: 50,
                    refDate: "2027-01-15",
                    amount: 10000,
                    isPaid: false,
                    isConsolidated: false,
                    settledAmount: 0,
                },
            ],
        });
        const result = await useCase.execute({
            session,
            id: 5,
            data: { dueDay: 20 },
        });
        assert.equal(result.success, false);
        if (!result.success) assert.match(result.error, /mês a mês/i);
    });

    it("bloqueia parcelamento 100% consolidado", async () => {
        const useCase = makeUseCase({
            existing: activeInstallment,
            parcels: [
                {
                    accrualEntryId: 10,
                    transferEntryId: null,
                    cardId: null,
                    refDate: "2027-01-15",
                    amount: 10000,
                    isPaid: true,
                    isConsolidated: true,
                    settledAmount: 0,
                },
            ],
        });
        const result = await useCase.execute({
            session,
            id: 5,
            data: { dueDay: 20 },
        });
        assert.equal(result.success, false);
        if (!result.success) assert.match(result.error, /consolidadas/i);
    });

    it("rejeita dia de vencimento fora do intervalo 1..31", async () => {
        const useCase = makeUseCase({
            existing: activeInstallment,
            parcels: [
                {
                    accrualEntryId: 10,
                    transferEntryId: null,
                    cardId: null,
                    refDate: "2027-01-15",
                    amount: 10000,
                    isPaid: false,
                    isConsolidated: false,
                    settledAmount: 0,
                },
            ],
        });
        const result = await useCase.execute({
            session,
            id: 5,
            data: { dueDay: 32 },
        });
        assert.equal(result.success, false);
        if (!result.success) assert.match(result.error, /1 e 31/);
    });

    it("retorna mensagem genérica em erro inesperado sem vazar error.message", async () => {
        const originalError = console.error;
        console.error = () => {};
        try {
            const useCase = makeUseCase({
                existing: activeInstallment,
                parcels: [
                    {
                        accrualEntryId: 10,
                        transferEntryId: null,
                        cardId: null,
                        refDate: "2027-01-15",
                        amount: 10000,
                        isPaid: false,
                        isConsolidated: false,
                        settledAmount: 0,
                    },
                ],
                throwUnexpected: new Error("prisma connection reset secret"),
            });

            const result = await useCase.execute({
                session,
                id: 5,
                data: { dueDay: 20 },
            });
            assert.equal(result.success, false);
            if (!result.success) {
                assert.equal(
                    result.error,
                    "Ocorreu um erro interno. Tente novamente mais tarde."
                );
                assert.doesNotMatch(result.error, /prisma/i);
            }
        } finally {
            console.error = originalError;
        }
    });

    it("a versão nova da regra preserva o dia de fechamento vigente", async () => {
        const rules: { closingDay: number | null }[] = [];
        const useCase = makeUseCase({
            existing: activeInstallment,
            closingDay: 3,
            parcels: [
                {
                    accrualEntryId: 20,
                    transferEntryId: null,
                    cardId: null,
                    refDate: "2027-02-10",
                    amount: 10000,
                    isPaid: false,
                    isConsolidated: false,
                    settledAmount: 0,
                },
            ],
            onSaveRule: (rule) => rules.push(rule),
        });

        await useCase.execute({ session, id: 5, data: { dueDay: 20 } });

        assert.equal(rules[0].closingDay, 3);
    });
});
