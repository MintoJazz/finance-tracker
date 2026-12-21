import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type {
    InstallmentRecord,
    UpdateInstallmentNameRepositoryDTO,
} from "@/domain/installments/models/installment-records";
import { makeUpdateInstallmentName } from "./update-installment-name.use-case";

const session = { contextId: 10, partyId: 1 };

function makeUseCase(opts: {
    canManageBalances?: boolean;
    existing?: InstallmentRecord | null;
    onUpdate?: (dto: UpdateInstallmentNameRepositoryDTO) => void;
}) {
    const tx = {
        findByIdAndContextId: async () => opts.existing ?? null,
        updateName: async (dto: UpdateInstallmentNameRepositoryDTO) => {
            opts.onUpdate?.(dto);
            return {
                id: dto.id,
                name: dto.newName.trim(),
                updatedEntriesCount: dto.syncEntryDescriptions ? 6 : 0,
            };
        },
    };
    const findSpaceAccess = async () => ({
        canViewBalances: true,
        canManageBalances: opts.canManageBalances ?? true,
    });

    const run = makeUpdateInstallmentName({ findSpaceAccess, runInTransaction: (work) => work(tx) });
    return {
        execute: ({ session, id, data }: { session: { contextId: number; partyId: number }; id: number; data: Omit<Parameters<typeof run>[1], "id"> }) =>
            run(session, { ...data, id } as Parameters<typeof run>[1]),
    };
}

describe("UpdateInstallmentName", () => {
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
