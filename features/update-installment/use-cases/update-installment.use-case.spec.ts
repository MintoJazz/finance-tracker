import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { NewSettlementRuleVersion, SettlementRuleVersion } from "@/domain/agreements/models/agreement.schema";
import type { WalletEntity } from "@/domain/wallets/models/wallet.schema";
import type {
    InstallmentRecord,
    UpdateInstallmentNameRepositoryDTO,
} from "@/domain/installments/models/installment-records";
import { makeUpdateInstallment } from "./update-installment.use-case";

const session = { contextId: 10, partyId: 1 };

function makeUseCase(opts: {
    canManageBalances?: boolean;
    existing?: InstallmentRecord | null;
    onUpdate?: (dto: UpdateInstallmentNameRepositoryDTO) => void;
    rule?: SettlementRuleVersion;
    rules?: unknown[];
}) {
    const tx = {
        findWallet: async () => ({ id: 8, name: "Conta", isArchived: false }) as WalletEntity,
        findSettlementRule: async () => opts.rule ?? null,
        saveSettlementRule: async ({ agreementId, destinationBalanceId }: NewSettlementRuleVersion) => void opts.rules?.push([agreementId, destinationBalanceId]),
        deleteSettlementRules: async (id: number) => void opts.rules?.push(["delete", id]),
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

    const run = makeUpdateInstallment({ findSpaceAccess, runInTransaction: (work) => work(tx) });
    return {
        execute: ({ session, id, data }: { session: { contextId: number; partyId: number }; id: number; data: Omit<Parameters<typeof run>[1], "id"> }) =>
            run(session, { ...data, id } as Parameters<typeof run>[1]),
    };
}

describe("UpdateInstallment", () => {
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

    it("troca e tira a carteira do mês a mês; sem o campo, mantém", async () => {
        const existing = { id: 5, name: "Notebook", parentId: 20, isArchived: false };
        const rule: SettlementRuleVersion = { agreementId: 5, destinationBalanceId: 9, destinationType: "WALLET", mode: "AUTO", effectiveFrom: "2026-01-01" };
        for (const [walletId, expected] of [[8, [[5, 8]]], [null, [["delete", 5]]], [undefined, []]] as const) {
            const rules: unknown[] = [];
            const result = await makeUseCase({ existing, rule, rules }).execute({ session, id: 5, data: { name: "Notebook", syncEntryDescriptions: true, walletId } });
            assert.equal(result.success, true);
            assert.deepEqual(rules, expected);
        }
    });

    it("não troca o destino de um parcelamento em fatura", async () => {
        const rules: unknown[] = [];
        const useCase = makeUseCase({
            existing: { id: 5, name: "Notebook", parentId: 20, isArchived: false },
            rule: { agreementId: 5, destinationBalanceId: 7, destinationType: "CREDIT", mode: "AUTO", effectiveFrom: "2026-01-01" },
            rules,
        });
        for (const walletId of [8, null]) {
            const result = await useCase.execute({ session, id: 5, data: { name: "Notebook", syncEntryDescriptions: true, walletId } });
            assert.equal(result.success, false);
            if (!result.success) assert.match(result.error, /Trocar cartão/);
        }
        assert.deepEqual(rules, []);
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
