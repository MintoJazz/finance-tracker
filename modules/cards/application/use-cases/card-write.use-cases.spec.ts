import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DomainError } from "@/lib/domain-error";
import { ArchiveCardUseCase } from "./archive-card.use-case";
import { CreateCardUseCase } from "./create-card.use-case";
import { RestoreCardUseCase } from "./restore-card.use-case";
import { UpdateCardUseCase } from "./update-card.use-case";

const session = { partyId: 1, contextId: 7 } as never;
const values = { name: "Nubank", limit: 100000, closingDay: 3, dueDay: 10 };
const ref = { id: 1, name: "Nubank" };

function setup({ canManage = true, card = { isArchived: false } as { isArchived: boolean } | null } = {}) {
    const writes: unknown[][] = [];
    const repository = {
        findByIdAndContextId: async () => card && { ...ref, contextId: 7, ...card },
        create: async (data: unknown) => (writes.push(["create", data]), ref),
        update: async (...args: unknown[]) => (writes.push(["update", ...args]), ref),
        archive: async (...args: unknown[]) => (writes.push(["archive", ...args]), ref),
        restore: async (...args: unknown[]) => (writes.push(["restore", ...args]), ref),
    };
    const access = {
        execute: async () => ({ success: true, data: { canManageBalances: canManage, canViewBalances: true } }),
    } as never;
    return { writes, repository, access };
}

describe("escritas do cartão", () => {
    it("cria no contexto da sessão", async () => {
        const { writes, repository, access } = setup();
        const result = await new CreateCardUseCase(repository, access).execute({ session, data: values });
        assert.deepEqual(result, { success: true, data: ref });
        assert.deepEqual(writes, [["create", { contextId: 7, ...values }]]);
    });

    it("não escreve sem permissão", async () => {
        const { writes, repository, access } = setup({ canManage: false });
        const data = { id: 1, ...values };
        const results = [
            await new CreateCardUseCase(repository, access).execute({ session, data: values }),
            await new UpdateCardUseCase(repository, access).execute({ session, data }),
            await new ArchiveCardUseCase(repository, access).execute({ session, data }),
            await new RestoreCardUseCase(repository, access).execute({ session, data }),
        ];
        assert.ok(results.every((result) => !result.success));
        assert.deepEqual(writes, []);
    });

    it("edita nome, limite e prazos de um cartão ativo", async () => {
        const { writes, repository, access } = setup();
        await new UpdateCardUseCase(repository, access).execute({ session, data: { id: 1, ...values } });
        assert.deepEqual(writes, [["update", 1, 7, values]]);
    });

    it("devolve a mensagem da regra de negócio recusada na edição", async () => {
        const { repository, access } = setup();
        repository.update = async () => {
            throw new DomainError("Já existe um ajuste agendado para depois dessa data.");
        };
        const result = await new UpdateCardUseCase(repository, access).execute({ session, data: { id: 1, ...values } });
        assert.equal(result.success, false);
        assert.equal(result.error, "Já existe um ajuste agendado para depois dessa data.");
    });

    it("arquiva o ativo e restaura o arquivado", async () => {
        const active = setup();
        await new ArchiveCardUseCase(active.repository, active.access).execute({ session, data: { id: 1 } });
        const archived = setup({ card: { isArchived: true } });
        await new RestoreCardUseCase(archived.repository, archived.access).execute({ session, data: { id: 1 } });
        assert.deepEqual([...active.writes, ...archived.writes], [["archive", 1, 7], ["restore", 1, 7]]);
    });

    it("recusa cartão inexistente ou no estado errado", async () => {
        const archived = setup({ card: { isArchived: true } });
        const active = setup();
        const missing = setup({ card: null });
        const results = [
            await new UpdateCardUseCase(archived.repository, archived.access).execute({ session, data: { id: 1, ...values } }),
            await new ArchiveCardUseCase(archived.repository, archived.access).execute({ session, data: { id: 1 } }),
            await new RestoreCardUseCase(active.repository, active.access).execute({ session, data: { id: 1 } }),
            await new ArchiveCardUseCase(missing.repository, missing.access).execute({ session, data: { id: 1 } }),
        ];
        assert.ok(results.every((result) => !result.success));
        assert.deepEqual([...archived.writes, ...active.writes, ...missing.writes], []);
    });
});
