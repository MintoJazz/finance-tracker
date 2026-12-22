import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ContextMemberType } from "@/modules/space/models/context-member.schema";
import { SwitchContextUseCase } from "./switch-context.use-case";

const member = (status: ContextMemberType["status"], role: ContextMemberType["role"] = "MEMBER") =>
  ({ contextId: 3, partyId: 7, role, status }) as ContextMemberType;

function setup(found: ContextMemberType | null | Error) {
  const calls: Array<[number, number]> = [];
  const useCase = new SwitchContextUseCase({
    findByContextAndParty: async (contextId, partyId) => {
      calls.push([contextId, partyId]);
      if (found instanceof Error) throw found;
      return found;
    },
  });
  return { useCase, calls };
}

describe("SwitchContextUseCase", () => {
  it("troca para o espaço em que a pessoa é membro ativo, de qualquer papel", async () => {
    for (const role of ["OWNER", "ADMIN", "MEMBER", "DEPENDENT"] as const) {
      const { useCase, calls } = setup(member("ACTIVE", role));

      const result = await useCase.execute({ partyId: 7, targetContextId: 3 });

      assert.deepEqual(result, { success: true, data: { contextId: 3 } });
      assert.deepEqual(calls, [[3, 7]]);
    }
  });

  it("nega quando não há vínculo", async () => {
    const { useCase } = setup(null);

    const result = await useCase.execute({ partyId: 7, targetContextId: 3 });

    assert.deepEqual(result, { success: false, error: "Você não tem permissão para acessar este espaço financeiro." });
  });

  for (const status of ["PENDING", "REMOVED"] as const) {
    it(`nega quando o vínculo está ${status}`, async () => {
      const { useCase } = setup(member(status, "OWNER"));

      const result = await useCase.execute({ partyId: 7, targetContextId: 3 });

      assert.deepEqual(result, { success: false, error: "Você não tem permissão para acessar este espaço financeiro." });
    });
  }

  it("rejeita ids inválidos sem consultar o banco", async () => {
    for (const input of [
      { partyId: 0, targetContextId: 3 },
      { partyId: 7, targetContextId: 0 },
      { partyId: -1, targetContextId: -1 },
    ]) {
      const { useCase, calls } = setup(member("ACTIVE"));

      const result = await useCase.execute(input);

      assert.deepEqual(result, { success: false, error: "Parâmetros de contexto inválidos." });
      assert.equal(calls.length, 0);
    }
  });

  it("esconde o erro inesperado atrás de uma mensagem genérica", async () => {
    const original = console.error;
    console.error = () => {};
    try {
      const { useCase } = setup(new Error("banco fora do ar"));

      const result = await useCase.execute({ partyId: 7, targetContextId: 3 });

      assert.deepEqual(result, { success: false, error: "Ocorreu um erro ao alternar de contexto." });
    } finally {
      console.error = original;
    }
  });
});
