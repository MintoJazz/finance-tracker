import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ICategoryRepository } from "@/modules/categories/application/interfaces/category-repository.interface";
import type { ISpaceAccessProvider } from "@/modules/space/application/interfaces/space-access-provider.interface";
import { success } from "@/types/result.types";
import type {
    IInstallmentRepository,
    InstallmentRecord,
    UpdateInstallmentNameRepositoryDTO,
} from "../interfaces/installment-repository.interface";
import type { IInstallmentUnitOfWork } from "../interfaces/installment-uow.interface";
import { UpdateInstallmentNameUseCase } from "./update-installment-name.use-case";

const session = { contextId: 10, partyId: 1 };

function makeUseCase(opts: {
    canManageBalances?: boolean;
    existing?: InstallmentRecord | null;
    onUpdate?: (dto: UpdateInstallmentNameRepositoryDTO) => void;
}) {
    const installmentRepo: IInstallmentRepository = {
        create: async () => ({ id: 1, name: "x" }),
        findCardById: async () => null,
        findByIdAndContextId: async () => opts.existing ?? null,
        listParcelsStatus: async () => [],
        updateName: async (dto) => {
            opts.onUpdate?.(dto);
            return {
                id: dto.id,
                name: dto.newName.trim(),
                updatedEntriesCount: dto.syncEntryDescriptions ? 6 : 0,
            };
        },
        changeCategory: async () => ({ id: 1, subcategoryId: 2, updatedEntriesCount: 0 }),
        changeCard: async () => ({ id: 1, cardId: 2, updatedEntriesCount: 0 }),
        adjustValues: async () => ({ id: 1, updatedCount: 0, addedCount: 0, cancelledCount: 0 }),
        adjustDeadlines: async () => ({ id: 1, dueDay: 1, effectiveFrom: "2026-01-01" }),
    };

    const unitOfWork: IInstallmentUnitOfWork = {
        run: (work) =>
            work({
                agreementRepo: { saveSettlementRule: async () => {} },
                categoryRepo: {} as ICategoryRepository,
                installmentRepo,
            }),
    };

    const accessProvider = {
        execute: async () =>
            success({
                canViewBalances: true,
                canManageBalances: opts.canManageBalances ?? true,
            }),
    } as unknown as ISpaceAccessProvider;

    return new UpdateInstallmentNameUseCase(unitOfWork, accessProvider);
}

describe("UpdateInstallmentNameUseCase", () => {
    it("atualiza nome e repassa syncEntryDescriptions ao repositório", async () => {
        let captured: UpdateInstallmentNameRepositoryDTO | null = null;
        const useCase = makeUseCase({
            existing: { id: 5, name: "Notebook", parentId: 20, isArchived: false },
            onUpdate: (dto) => {
                captured = dto;
            },
        });

        const result = await useCase.execute({
            session,
            id: 5,
            data: { name: "MacBook Pro", syncEntryDescriptions: true },
        });

        assert.equal(result.success, true);
        if (result.success) {
            assert.equal(result.data.name, "MacBook Pro");
            assert.equal(result.data.updatedEntriesCount, 6);
        }
        assert.deepEqual(captured, {
            id: 5,
            contextId: 10,
            oldName: "Notebook",
            newName: "MacBook Pro",
            syncEntryDescriptions: true,
        });
    });

    it("bloqueia quando sem permissão canManageBalances", async () => {
        const useCase = makeUseCase({
            canManageBalances: false,
            existing: { id: 5, name: "Notebook", parentId: 20, isArchived: false },
        });
        const result = await useCase.execute({
            session,
            id: 5,
            data: { name: "MacBook", syncEntryDescriptions: false },
        });
        assert.equal(result.success, false);
        if (!result.success) assert.match(result.error, /permissão/i);
    });

    it("retorna erro quando parcelamento não existe", async () => {
        const useCase = makeUseCase({ existing: null });
        const result = await useCase.execute({
            session,
            id: 5,
            data: { name: "MacBook", syncEntryDescriptions: true },
        });
        assert.equal(result.success, false);
        if (!result.success) assert.match(result.error, /não encontrado/i);
    });

    it("bloqueia parcelamento arquivado", async () => {
        const useCase = makeUseCase({
            existing: { id: 5, name: "Notebook", parentId: 20, isArchived: true },
        });
        const result = await useCase.execute({
            session,
            id: 5,
            data: { name: "MacBook", syncEntryDescriptions: true },
        });
        assert.equal(result.success, false);
        if (!result.success) assert.match(result.error, /arquivados/i);
    });
});
