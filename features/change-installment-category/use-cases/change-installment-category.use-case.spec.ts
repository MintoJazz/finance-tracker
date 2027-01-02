import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { CategoryPrismaRepository } from "@/domain/categories/infra/repositories/category-prisma.repository";
import type {
    ChangeInstallmentCategoryRepositoryDTO,
    InstallmentParcelStatusRecord,
    InstallmentRecord,
} from "@/domain/installments/models/installment-records";
import { makeChangeInstallmentCategory } from "./change-installment-category.use-case";

const session = { contextId: 10, partyId: 1 };

function makeUseCase(opts: {
    canManageBalances?: boolean;
    existing?: InstallmentRecord | null;
    parcels?: InstallmentParcelStatusRecord[];
    onChangeCategory?: (dto: ChangeInstallmentCategoryRepositoryDTO) => void;
}) {
    const categoryRepo = Object.assign(new CategoryPrismaRepository(), {
        findByIdAndContextId: async (id: number) => ({
            id,
            contextId: 10,
            name: id === 100 ? "Categoria" : "Subcategoria",
            parentId: id === 100 ? null : 100,
            removedAt: null,
            isActive: true,
        }),
        create: async () => ({ id: 999, name: "Nova" }),
    } as unknown as Partial<CategoryPrismaRepository>);

    const tx = {
        lockBalance: async () => {},
        findByIdAndContextId: async () => opts.existing ?? null,
        listParcelsStatus: async () => opts.parcels ?? [],
        resolveSubcategoryId: categoryRepo.resolveSubcategoryId,
        changeCategory: async (dto: ChangeInstallmentCategoryRepositoryDTO) => {
            opts.onChangeCategory?.(dto);
            return {
                id: dto.id,
                subcategoryId: dto.subcategoryId,
                updatedEntriesCount: dto.accrualEntryIds === "ALL" ? 3 : dto.accrualEntryIds.length,
            };
        },
    };
    const findSpaceAccess = async () => ({
        canViewBalances: true,
        canManageBalances: opts.canManageBalances ?? true,
    });

    const run = makeChangeInstallmentCategory({ findSpaceAccess, runInTransaction: (work) => work(tx) });
    return {
        execute: ({ session, id, data }: { session: { contextId: number; partyId: number }; id: number; data: Omit<Parameters<typeof run>[1], "id"> }) =>
            run(session, { ...data, id } as Parameters<typeof run>[1]),
    };
}

describe("ChangeInstallmentCategory", () => {
    it("escopo ALL envia accrualEntryIds='ALL' sem consultar parcelas consolidadas", async () => {
        let captured: ChangeInstallmentCategoryRepositoryDTO | null = null;
        const useCase = makeUseCase({
            existing: { id: 5, name: "Notebook", parentId: 20, isArchived: false },
            onChangeCategory: (dto) => {
                captured = dto;
            },
        });

        const result = await useCase.execute({
            session,
            id: 5,
            data: {
                categoryId: 100,
                newCategory: null,
                subcategoryId: 200,
                newSubcategory: null,
                scope: "ALL",
            },
        });

        assert.equal(result.success, true);
        assert.deepEqual(captured, {
            id: 5,
            contextId: 10,
            subcategoryId: 200,
            accrualEntryIds: "ALL",
        });
    });

    it("escopo OPEN_ONLY envia somente accrualEntryIds das parcelas não consolidadas", async () => {
        let captured: ChangeInstallmentCategoryRepositoryDTO | null = null;
        const useCase = makeUseCase({
            existing: { id: 5, name: "Notebook", parentId: 20, isArchived: false },
            parcels: [
                {
                    accrualEntryId: 10,
                    transferEntryId: 11,
                    cardId: 50,
                    refDate: "2026-01-15",
                    amount: 1000,
                    isPaid: true,
                    isConsolidated: true,
                    settledAmount: 0,
                },
                {
                    accrualEntryId: 20,
                    transferEntryId: 21,
                    cardId: 50,
                    refDate: "2026-02-15",
                    amount: 1000,
                    isPaid: false,
                    isConsolidated: false,
                    settledAmount: 0,
                },
                {
                    accrualEntryId: 30,
                    transferEntryId: 31,
                    cardId: 50,
                    refDate: "2026-03-15",
                    amount: 1000,
                    isPaid: false,
                    isConsolidated: false,
                    settledAmount: 0,
                },
            ],
            onChangeCategory: (dto) => {
                captured = dto;
            },
        });

        const result = await useCase.execute({
            session,
            id: 5,
            data: {
                categoryId: 100,
                newCategory: null,
                subcategoryId: 200,
                newSubcategory: null,
                scope: "OPEN_ONLY",
            },
        });

        assert.equal(result.success, true);
        assert.deepEqual(captured, {
            id: 5,
            contextId: 10,
            subcategoryId: 200,
            accrualEntryIds: [20, 30],
        });
    });

    it("escopo OPEN_ONLY falha quando todas as parcelas já estão consolidadas", async () => {
        const useCase = makeUseCase({
            existing: { id: 5, name: "Notebook", parentId: 20, isArchived: false },
            parcels: [
                {
                    accrualEntryId: 10,
                    transferEntryId: 11,
                    cardId: 50,
                    refDate: "2026-01-15",
                    amount: 1000,
                    isPaid: true,
                    isConsolidated: true,
                    settledAmount: 0,
                },
            ],
        });

        const result = await useCase.execute({
            session,
            id: 5,
            data: {
                categoryId: 100,
                newCategory: null,
                subcategoryId: 200,
                newSubcategory: null,
                scope: "OPEN_ONLY",
            },
        });

        assert.equal(result.success, false);
        if (!result.success) assert.match(result.error, /consolidadas/i);
    });

    it("bloqueia parcelamento arquivado", async () => {
        const useCase = makeUseCase({
            existing: { id: 5, name: "Notebook", parentId: 20, isArchived: true },
        });
        const result = await useCase.execute({
            session,
            id: 5,
            data: {
                categoryId: 100,
                newCategory: null,
                subcategoryId: 200,
                newSubcategory: null,
                scope: "ALL",
            },
        });
        assert.equal(result.success, false);
        if (!result.success) assert.match(result.error, /arquivados/i);
    });
});
