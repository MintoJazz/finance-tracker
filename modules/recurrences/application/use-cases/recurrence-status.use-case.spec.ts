import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { failure, success } from "@/types/result.types";
import type { ISpaceAccessProvider } from "@/modules/space/application/interfaces/space-access-provider.interface";
import type { IRecurrenceRepository } from "../interfaces/recurrence-repository.interface";
import { ArchiveRecurrenceUseCase } from "./archive-recurrence.use-case";
import { RestoreRecurrenceUseCase } from "./restore-recurrence.use-case";
import { SetRecurrenceActiveUseCase } from "./set-recurrence-active.use-case";
import { GetRecurrenceFormOptionsUseCase } from "./get-recurrence-form-options.use-case";

const session = { partyId: 1, contextId: 7 };

const access = (canManageBalances = true, canViewBalances = true) =>
    ({
        execute: async () => success({ canManageBalances, canViewBalances }),
    }) as unknown as ISpaceAccessProvider;

function setup(record: { isArchived?: boolean; isActive?: boolean } | null = {}) {
    const calls: unknown[] = [];
    const found = record && { id: 3, name: "Aluguel", isArchived: false, isActive: true, ...record };
    const repository = {
        findByIdAndContextId: async () => found,
        archive: async (...args: unknown[]) => (calls.push(["archive", ...args]), { id: 3, name: "Aluguel" }),
        restore: async (...args: unknown[]) => (calls.push(["restore", ...args]), { id: 3, name: "Aluguel" }),
        setActive: async (...args: unknown[]) => (calls.push(["setActive", ...args]), { id: 3, name: "Aluguel", isActive: args[2] }),
    } as unknown as IRecurrenceRepository;
    return { repository, calls };
}

describe("arquivar, restaurar e ativar recorrência", () => {
    it("arquiva no contexto da sessão", async () => {
        const { repository, calls } = setup();
        const result = await new ArchiveRecurrenceUseCase(repository, access()).execute({ session, data: { id: 3 } });
        assert.equal(result.success, true);
        assert.deepEqual(calls, [["archive", 3, 7]]);
    });

    it("não arquiva inexistente, já arquivada ou sem permissão", async () => {
        for (const [record, allowed, message] of [
            [null, true, "Recorrência não encontrada."],
            [{ isArchived: true }, true, "Esta recorrência já está arquivada."],
            [{}, false, "Sem permissão para gerenciar as recorrências deste contexto!"],
        ] as const) {
            const { repository, calls } = setup(record);
            const result = await new ArchiveRecurrenceUseCase(repository, access(allowed)).execute({ session, data: { id: 3 } });
            assert.equal(result.success, false);
            assert.equal(!result.success && result.error, message);
            assert.deepEqual(calls, []);
        }
    });

    it("restaura só a arquivada", async () => {
        const archived = setup({ isArchived: true });
        const ok = await new RestoreRecurrenceUseCase(archived.repository, access()).execute({ session, data: { id: 3 } });
        assert.equal(ok.success, true);
        assert.deepEqual(archived.calls, [["restore", 3, 7]]);

        const active = setup();
        const refused = await new RestoreRecurrenceUseCase(active.repository, access()).execute({ session, data: { id: 3 } });
        assert.equal(refused.success, false);
        assert.deepEqual(active.calls, []);
    });

    it("ativa e desativa, menos a arquivada", async () => {
        const live = setup();
        const ok = await new SetRecurrenceActiveUseCase(live.repository, access()).execute({ session, data: { id: 3, isActive: false } });
        assert.equal(ok.success, true);
        assert.deepEqual(live.calls, [["setActive", 3, 7, false]]);

        const archived = setup({ isArchived: true });
        const refused = await new SetRecurrenceActiveUseCase(archived.repository, access()).execute({ session, data: { id: 3, isActive: true } });
        assert.equal(refused.success, false);
        assert.deepEqual(archived.calls, []);
    });

    it("não vaza o erro inesperado", async () => {
        const repository = { findByIdAndContextId: async () => { throw new Error("segredo"); } } as unknown as IRecurrenceRepository;
        const result = await new ArchiveRecurrenceUseCase(repository, access()).execute({ session, data: { id: 3 } });
        assert.equal(!result.success && result.error, "Ocorreu um erro interno. Tente novamente mais tarde.");
    });
});

describe("opções do formulário de recorrência", () => {
    const queries = {
        listActiveCategoryOptions: async () => [{ id: 1, name: "Casa", icon: null, color: null }],
        listActiveSubcategoryOptions: async () => [],
    };

    it("devolve categorias e subcategorias para quem pode ver", async () => {
        const result = await new GetRecurrenceFormOptionsUseCase(queries, access()).execute({ session });
        assert.equal(result.success && result.data.categories.length, 1);
    });

    it("recusa sem acesso ou sem permissão", async () => {
        const denied = { execute: async () => failure("Contexto não encontrado") } as unknown as ISpaceAccessProvider;
        for (const provider of [denied, access(true, false)]) {
            const result = await new GetRecurrenceFormOptionsUseCase(queries, provider).execute({ session });
            assert.equal(result.success, false);
        }
    });
});
