import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ICategoryRepository } from "@/modules/categories/application/interfaces/category-repository.interface";
import type { ISpaceAccessProvider } from "@/modules/space/application/interfaces/space-access-provider.interface";
import { failure, success } from "@/types/result.types";
import type {
    AdjustInstallmentDeadlinesRepositoryDTO,
    IInstallmentRepository,
    InstallmentParcelStatusRecord,
    InstallmentRecord,
} from "../interfaces/installment-repository.interface";
import type { IInstallmentUnitOfWork } from "../interfaces/installment-uow.interface";
import { AdjustInstallmentDeadlinesUseCase } from "./adjust-installment-deadlines.use-case";

const session = { contextId: 10, partyId: 7 };

function makeUseCase(opts: {
    accessFailure?: string;
    canManageBalances?: boolean;
    existing?: InstallmentRecord | null;
    parcels?: InstallmentParcelStatusRecord[];
    onAdjustDeadlines?: (dto: AdjustInstallmentDeadlinesRepositoryDTO) => void;
    throwUnexpected?: Error;
}) {
    const categoryRepo = {} as unknown as ICategoryRepository;

    const installmentRepo: IInstallmentRepository = {
        create: async () => ({ id: 1, name: "x" }),
        findCardById: async () => null,
        findByIdAndContextId: async () => opts.existing ?? null,
        listParcelsStatus: async () => opts.parcels ?? [],
        updateName: async () => ({ id: 1, name: "x", updatedEntriesCount: 0 }),
        changeCategory: async () => ({
            id: 1,
            subcategoryId: 1,
            updatedEntriesCount: 0,
        }),
        changeCard: async () => ({ id: 1, cardId: 1, updatedEntriesCount: 0 }),
        adjustValues: async () => ({
            id: 1,
            updatedCount: 0,
            addedCount: 0,
            cancelledCount: 0,
        }),
        adjustDeadlines: async (dto) => {
            if (opts.throwUnexpected) throw opts.throwUnexpected;
            opts.onAdjustDeadlines?.(dto);
            return {
                id: dto.id,
                dueDay: dto.dueDay,
                effectiveFrom: dto.effectiveFrom,
            };
        },
    };

    const unitOfWork: IInstallmentUnitOfWork = {
        run: (work) => work({ agreementRepo: { saveSettlementRule: async () => {} }, categoryRepo, installmentRepo }),
    };

    const accessProvider = {
        execute: async () =>
            opts.accessFailure
                ? failure(opts.accessFailure)
                : success({
                      canViewBalances: true,
                      canManageBalances: opts.canManageBalances ?? true,
                  }),
    } as unknown as ISpaceAccessProvider;

    return new AdjustInstallmentDeadlinesUseCase(unitOfWork, accessProvider);
}

const activeInstallment: InstallmentRecord = {
    id: 5,
    name: "Curso",
    parentId: 20,
    isArchived: false,
};

describe("AdjustInstallmentDeadlinesUseCase", () => {
    it("versiona CycleRule a partir da 1ª parcela em aberto e aplica clamp em meses curtos", async () => {
        let captured: AdjustInstallmentDeadlinesRepositoryDTO | null = null;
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
                },
                {
                    accrualEntryId: 20,
                    transferEntryId: null,
                    cardId: null,
                    refDate: "2027-02-10",
                    amount: 10000,
                    isPaid: false,
                    isConsolidated: false,
                },
                {
                    accrualEntryId: 30,
                    transferEntryId: null,
                    cardId: null,
                    refDate: "2027-04-10",
                    amount: 10000,
                    isPaid: false,
                    isConsolidated: false,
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
        let captured: AdjustInstallmentDeadlinesRepositoryDTO | null = null;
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
                },
                {
                    accrualEntryId: 20,
                    transferEntryId: null,
                    cardId: null,
                    refDate: "2027-06-15",
                    amount: 10000,
                    isPaid: false,
                    isConsolidated: false,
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
        let captured: AdjustInstallmentDeadlinesRepositoryDTO | null = null;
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
                },
                {
                    accrualEntryId: 20,
                    transferEntryId: null,
                    cardId: null,
                    refDate: "2027-02-10",
                    amount: 10000,
                    isPaid: true,
                    isConsolidated: true,
                },
                {
                    accrualEntryId: 30,
                    transferEntryId: null,
                    cardId: null,
                    refDate: "2027-03-10",
                    amount: 10000,
                    isPaid: false,
                    isConsolidated: false,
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
            if (!result.success) assert.equal(result.error, "Sem acesso");
            assert.equal(warns.length, 1);
            assert.match(warns[0], /\[AdjustInstallmentDeadlinesUseCase\]/);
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
            assert.match(warns[0], /\[AdjustInstallmentDeadlinesUseCase\]/);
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
});
