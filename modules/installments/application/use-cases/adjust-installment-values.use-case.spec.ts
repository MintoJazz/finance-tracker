import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CategoryPrismaRepository } from "@/domain/categories/infra/repositories/category-prisma.repository";
import type { ISpaceAccessProvider } from "@/modules/space/application/interfaces/space-access-provider.interface";
import { failure, success } from "@/types/result.types";
import type {
    AdjustInstallmentValuesRepositoryDTO,
    IInstallmentRepository,
    InstallmentParcelStatusRecord,
    InstallmentRecord,
} from "../interfaces/installment-repository.interface";
import type { IInstallmentUnitOfWork } from "../interfaces/installment-uow.interface";
import type { InstallmentCardRecord } from "@/domain/installments/models/installment-records";
import { AdjustInstallmentValuesUseCase } from "./adjust-installment-values.use-case";

const session = { contextId: 10, partyId: 7 };

function makeUseCase(opts: {
    accessFailure?: string;
    canManageBalances?: boolean;
    existing?: InstallmentRecord | null;
    card?: InstallmentCardRecord | null;
    parcels?: InstallmentParcelStatusRecord[];
    onAdjustValues?: (dto: AdjustInstallmentValuesRepositoryDTO) => void;
    throwUnexpected?: Error;
}) {
    const categoryRepo = {} as unknown as CategoryPrismaRepository;

    const installmentRepo: IInstallmentRepository = {
        create: async () => ({ id: 1, name: "x" }),
        findCardById: async () => opts.card ?? null,
        findByIdAndContextId: async () => opts.existing ?? null,
        listParcelsStatus: async () => opts.parcels ?? [],
        updateName: async () => ({ id: 1, name: "x", updatedEntriesCount: 0 }),
        changeCategory: async () => ({
            id: 1,
            subcategoryId: 1,
            updatedEntriesCount: 0,
        }),
        changeCard: async () => ({ id: 1, cardId: 1, updatedEntriesCount: 0 }),
        adjustValues: async (dto) => {
            if (opts.throwUnexpected) throw opts.throwUnexpected;
            opts.onAdjustValues?.(dto);
            return {
                id: dto.id,
                updatedCount: dto.updates.length,
                addedCount: dto.additions.length,
                cancelledCount: dto.cancellations.length,
            };
        },
        adjustDeadlines: async () => ({ id: 1, dueDay: 1, effectiveFrom: "2026-01-01" }),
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

    return new AdjustInstallmentValuesUseCase(unitOfWork, accessProvider);
}

const activeCard: InstallmentCardRecord = {
    id: 99,
    balanceType: "CREDIT",
    isArchived: false,
};

const activeInstallment: InstallmentRecord = {
    id: 5,
    name: "Notebook",
    parentId: 20,
    isArchived: false,
};

const sampleInvoiceParcels: InstallmentParcelStatusRecord[] = [
    {
        accrualEntryId: 10,
        transferEntryId: 11,
        cardId: 99,
        refDate: "2026-01-15",
        amount: 10000,
        isPaid: true,
        isConsolidated: true,
    },
    {
        accrualEntryId: 20,
        transferEntryId: 21,
        cardId: 99,
        refDate: "2026-02-15",
        amount: 10000,
        isPaid: false,
        isConsolidated: false,
    },
    {
        accrualEntryId: 30,
        transferEntryId: 31,
        cardId: 99,
        refDate: "2026-03-15",
        amount: 10000,
        isPaid: false,
        isConsolidated: false,
    },
    {
        accrualEntryId: 40,
        transferEntryId: 41,
        cardId: 99,
        refDate: "2026-04-15",
        amount: 10000,
        isPaid: false,
        isConsolidated: false,
    },
];

describe("AdjustInstallmentValuesUseCase", () => {
    it("modo TOTAL_AMOUNT com dízima atualiza somente parcelas em aberto e joga resto na última", async () => {
        const captured: AdjustInstallmentValuesRepositoryDTO[] = [];
        const useCase = makeUseCase({
            existing: activeInstallment,
            card: activeCard,
            parcels: sampleInvoiceParcels,
            onAdjustValues: (dto) => {
                captured.push(dto);
            },
        });

        // 1 consolidada (10000) + 3 abertas; novo total 20000 -> restante 10000 em 3x (3333, 3333, 3334)
        const result = await useCase.execute({
            session,
            id: 5,
            data: {
                totalInstallments: 4,
                editMode: "TOTAL_AMOUNT",
                installmentAmount: 3333,
                totalAmount: 20000,
            },
        });

        assert.equal(result.success, true);
        if (result.success) {
            assert.deepEqual(result.data, {
                id: 5,
                totalInstallments: 4,
                totalAmount: 20000,
                updatedCount: 3,
                addedCount: 0,
                cancelledCount: 0,
            });
        }

        assert.equal(captured.length, 1);
        const dto = captured[0];
        assert.equal(dto.cardId, 99);
        assert.equal(dto.newEndsAt, "2026-04-15");
        assert.deepEqual(dto.updates, [
            {
                accrualEntryId: 20,
                transferEntryId: 21,
                newAmount: 3333,
                description: "Notebook (2/4)",
            },
            {
                accrualEntryId: 30,
                transferEntryId: 31,
                newAmount: 3333,
                description: "Notebook (3/4)",
            },
            {
                accrualEntryId: 40,
                transferEntryId: 41,
                newAmount: 3334,
                description: "Notebook (4/4)",
            },
        ]);
        assert.deepEqual(dto.cancellations, []);
        assert.deepEqual(dto.additions, []);
    });

    it("expansão de parcelas com mesmo valor mantém abertas intactas e adiciona novas mensais", async () => {
        const captured: AdjustInstallmentValuesRepositoryDTO[] = [];
        const useCase = makeUseCase({
            existing: activeInstallment,
            card: activeCard,
            parcels: sampleInvoiceParcels,
            onAdjustValues: (dto) => {
                captured.push(dto);
            },
        });

        const result = await useCase.execute({
            session,
            id: 5,
            data: {
                totalInstallments: 6,
                editMode: "INSTALLMENT_AMOUNT",
                installmentAmount: 10000,
                totalAmount: 60000,
            },
        });

        assert.equal(result.success, true);
        if (result.success) {
            assert.deepEqual(result.data, {
                id: 5,
                totalInstallments: 6,
                totalAmount: 60000,
                updatedCount: 0,
                addedCount: 2,
                cancelledCount: 0,
            });
        }

        assert.equal(captured.length, 1);
        const dto = captured[0];
        assert.deepEqual(dto.updates, []);
        assert.deepEqual(dto.cancellations, []);
        assert.deepEqual(dto.additions, [
            { date: "2026-05-15", amount: 10000, description: "Notebook (5/6)" },
            { date: "2026-06-15", amount: 10000, description: "Notebook (6/6)" },
        ]);
        assert.equal(dto.newEndsAt, "2026-06-15");
    });

    it("redução até o total consolidado (targetOpenCount = 0) cancela todas as abertas e recua endsAt", async () => {
        const captured: AdjustInstallmentValuesRepositoryDTO[] = [];
        const useCase = makeUseCase({
            existing: activeInstallment,
            card: activeCard,
            parcels: sampleInvoiceParcels,
            onAdjustValues: (dto) => {
                captured.push(dto);
            },
        });

        const result = await useCase.execute({
            session,
            id: 5,
            data: {
                totalInstallments: 1,
                editMode: "INSTALLMENT_AMOUNT",
                installmentAmount: 10000,
                totalAmount: 10000,
            },
        });

        assert.equal(result.success, true);
        if (result.success) {
            assert.deepEqual(result.data, {
                id: 5,
                totalInstallments: 1,
                totalAmount: 10000,
                updatedCount: 0,
                addedCount: 0,
                cancelledCount: 3,
            });
        }

        assert.equal(captured.length, 1);
        const dto = captured[0];
        assert.deepEqual(dto.updates, []);
        assert.deepEqual(dto.additions, []);
        assert.deepEqual(dto.cancellations, [
            { accrualEntryId: 20, transferEntryId: 21 },
            { accrualEntryId: 30, transferEntryId: 31 },
            { accrualEntryId: 40, transferEntryId: 41 },
        ]);
        assert.equal(dto.newEndsAt, "2026-01-15");
        assert.deepEqual(dto.openTailAmounts, []);
    });

    it("parcelamento Mês a Mês não exige cartão e envia cardId = null", async () => {
        const captured: AdjustInstallmentValuesRepositoryDTO[] = [];
        const useCase = makeUseCase({
            existing: activeInstallment,
            card: null,
            parcels: [
                {
                    accrualEntryId: 10,
                    transferEntryId: null,
                    cardId: null,
                    refDate: "2026-01-15",
                    amount: 5000,
                    isPaid: false,
                    isConsolidated: false,
                },
                {
                    accrualEntryId: 20,
                    transferEntryId: null,
                    cardId: null,
                    refDate: "2026-02-15",
                    amount: 5000,
                    isPaid: false,
                    isConsolidated: false,
                },
            ],
            onAdjustValues: (dto) => {
                captured.push(dto);
            },
        });

        const result = await useCase.execute({
            session,
            id: 5,
            data: {
                totalInstallments: 3,
                editMode: "INSTALLMENT_AMOUNT",
                installmentAmount: 6000,
                totalAmount: 18000,
            },
        });

        assert.equal(result.success, true);
        assert.equal(captured.length, 1);
        const dto = captured[0];
        assert.equal(dto.cardId, null);
        assert.equal(dto.updates.length, 2);
        assert.equal(dto.additions.length, 1);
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
                data: {
                    totalInstallments: 4,
                    editMode: "INSTALLMENT_AMOUNT",
                    installmentAmount: 10000,
                    totalAmount: 40000,
                },
            });

            assert.equal(result.success, false);
            if (!result.success) assert.equal(result.error, "Sem acesso");
            assert.equal(warns.length, 1);
            assert.match(warns[0], /\[AdjustInstallmentValuesUseCase\]/);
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
                data: {
                    totalInstallments: 4,
                    editMode: "INSTALLMENT_AMOUNT",
                    installmentAmount: 10000,
                    totalAmount: 40000,
                },
            });

            assert.equal(result.success, false);
            if (!result.success) assert.match(result.error, /permissão/i);
            assert.equal(warns.length, 1);
            assert.match(warns[0], /\[AdjustInstallmentValuesUseCase\]/);
            assert.match(warns[0], /partyId=7/);
            assert.match(warns[0], /contextId=10/);
        } finally {
            console.warn = originalWarn;
        }
    });

    it("bloqueia parcelamento inexistente, arquivado ou 100% consolidado", async () => {
        const notFound = await makeUseCase({ existing: null }).execute({
            session,
            id: 5,
            data: {
                totalInstallments: 4,
                editMode: "INSTALLMENT_AMOUNT",
                installmentAmount: 10000,
                totalAmount: 40000,
            },
        });
        assert.equal(notFound.success, false);
        if (!notFound.success) assert.match(notFound.error, /não encontrado/i);

        const archived = await makeUseCase({
            existing: { ...activeInstallment, isArchived: true },
        }).execute({
            session,
            id: 5,
            data: {
                totalInstallments: 4,
                editMode: "INSTALLMENT_AMOUNT",
                installmentAmount: 10000,
                totalAmount: 40000,
            },
        });
        assert.equal(archived.success, false);
        if (!archived.success) assert.match(archived.error, /arquivados/i);

        const fullyConsolidated = await makeUseCase({
            existing: activeInstallment,
            parcels: [sampleInvoiceParcels[0]],
        }).execute({
            session,
            id: 5,
            data: {
                totalInstallments: 2,
                editMode: "INSTALLMENT_AMOUNT",
                installmentAmount: 10000,
                totalAmount: 20000,
            },
        });
        assert.equal(fullyConsolidated.success, false);
        if (!fullyConsolidated.success) {
            assert.match(fullyConsolidated.error, /consolidadas/i);
        }
    });

    it("bloqueia criação de novos TRANSFERs quando o cartão do parcelamento está arquivado", async () => {
        const useCase = makeUseCase({
            existing: activeInstallment,
            card: { ...activeCard, isArchived: true },
            parcels: sampleInvoiceParcels,
        });

        const result = await useCase.execute({
            session,
            id: 5,
            data: {
                totalInstallments: 5,
                editMode: "INSTALLMENT_AMOUNT",
                installmentAmount: 12000,
                totalAmount: 58000,
            },
        });

        assert.equal(result.success, false);
        if (!result.success) assert.match(result.error, /arquivado/i);
    });

    it("retorna mensagem genérica em erro inesperado sem vazar error.message", async () => {
        const originalError = console.error;
        console.error = () => {};
        try {
            const useCase = makeUseCase({
                existing: activeInstallment,
                card: activeCard,
                parcels: sampleInvoiceParcels,
                throwUnexpected: new Error("prisma timeout secret"),
            });

            const result = await useCase.execute({
                session,
                id: 5,
                data: {
                    totalInstallments: 4,
                    editMode: "INSTALLMENT_AMOUNT",
                    installmentAmount: 12000,
                    totalAmount: 46000,
                },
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
