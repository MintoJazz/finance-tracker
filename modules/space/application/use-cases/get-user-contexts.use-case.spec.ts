import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { UserContextOption } from "@/modules/space/models/context.schema";
import { GetUserContextsUseCase } from "./get-user-contexts.use-case";

const options: UserContextOption[] = [
  { id: 3, name: "Pessoal", role: "OWNER", isDefault: true },
  { id: 9, name: "Casa", role: "ADMIN", isDefault: false },
];

function setup(found: UserContextOption[] | null | Error) {
  const calls: number[] = [];
  const useCase = new GetUserContextsUseCase({
    createContextWithOwner: async () => {
      throw new Error("não usado");
    },
    findDefaultByParty: async () => null,
    findActiveContextsByParty: async (partyId) => {
      calls.push(partyId);
      if (found instanceof Error) throw found;
      return found as UserContextOption[];
    },
  });
  return { useCase, calls };
}

describe("GetUserContextsUseCase", () => {
  it("devolve os espaços ativos da pessoa", async () => {
    const { useCase, calls } = setup(options);

    const result = await useCase.execute({ partyId: 7 });

    assert.deepEqual(result, { success: true, data: options });
    assert.deepEqual(calls, [7]);
  });

  it("devolve lista vazia quando a pessoa não tem espaços", async () => {
    const { useCase } = setup([]);

    assert.deepEqual(await useCase.execute({ partyId: 7 }), { success: true, data: [] });
  });

  it("rejeita partyId inválido sem consultar o banco", async () => {
    for (const partyId of [0, -4]) {
      const { useCase, calls } = setup(options);

      const result = await useCase.execute({ partyId });

      assert.deepEqual(result, { success: false, error: "Identificador de usuário inválido." });
      assert.equal(calls.length, 0);
    }
  });

  it("esconde o erro inesperado atrás de uma mensagem genérica", async () => {
    const original = console.error;
    console.error = () => {};
    try {
      const { useCase } = setup(new Error("banco fora do ar"));

      const result = await useCase.execute({ partyId: 7 });

      assert.deepEqual(result, { success: false, error: "Ocorreu um erro ao carregar os contextos do usuário." });
    } finally {
      console.error = original;
    }
  });
});
