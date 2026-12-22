import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ContextMemberType } from "@/modules/space/models/context-member.schema";
import { GetSpaceAccessUseCase } from "./get-acess.use-case";

const member = (role: ContextMemberType["role"], status: ContextMemberType["status"]) =>
  ({ contextId: 3, partyId: 7, role, status }) as ContextMemberType;

function setup(found: ContextMemberType | null | Error) {
  return new GetSpaceAccessUseCase({
    findByContextAndParty: async () => {
      if (found instanceof Error) throw found;
      return found;
    },
  });
}

async function silenced<T>(method: "warn" | "error", run: () => Promise<T>): Promise<T> {
  const original = console[method];
  console[method] = () => {};
  try {
    return await run();
  } finally {
    console[method] = original;
  }
}

describe("GetSpaceAccessUseCase", () => {
  it("deriva as permissões do papel do membro ativo", async () => {
    const expected = {
      OWNER: { canViewBalances: true, canManageBalances: true },
      ADMIN: { canViewBalances: true, canManageBalances: true },
      MEMBER: { canViewBalances: true, canManageBalances: false },
      DEPENDENT: { canViewBalances: false, canManageBalances: false },
    } as const;

    for (const [role, access] of Object.entries(expected)) {
      const result = await setup(member(role as ContextMemberType["role"], "ACTIVE")).execute({ contextId: 3, partyId: 7 });

      assert.deepEqual(result, { success: true, data: access });
    }
  });

  it("nega tudo a membro PENDING ou REMOVED, mesmo dono", async () => {
    for (const status of ["PENDING", "REMOVED"] as const) {
      const result = await setup(member("OWNER", status)).execute({ contextId: 3, partyId: 7 });

      assert.deepEqual(result, { success: true, data: { canViewBalances: false, canManageBalances: false } });
    }
  });

  it("falha quando não há vínculo", async () => {
    const result = await silenced("warn", () => setup(null).execute({ contextId: 3, partyId: 7 }));

    assert.deepEqual(result, { success: false, error: "Sem permissão para acessar este contexto!" });
  });

  it("esconde o erro inesperado atrás de uma mensagem genérica", async () => {
    const result = await silenced("error", () => setup(new Error("banco fora do ar")).execute({ contextId: 3, partyId: 7 }));

    assert.deepEqual(result, { success: false, error: "Ocorreu um erro interno. Tente novamente mais tarde." });
  });
});
