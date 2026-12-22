import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";
import { failure, success } from "@/types/result.types";
import type { Profile } from "@/modules/auth/models/profile.schema";
import type { UserContextOption } from "@/domain/space/models/user-context-option.schema";
import {
  GetUserContextUseCase,
  type ProfileReader,
  type UserContextsReader,
} from "./get-user-context.use-case";

const profile: Profile = { id: 7, name: "Ana", email: "ana@example.com", avatarUrl: null, initials: "A" };
const contexts: UserContextOption[] = [{ id: 3, name: "Pessoal", role: "OWNER" }];

function makeUseCase(
  profileExecute: ProfileReader["execute"],
  contextsExecute: UserContextsReader["execute"],
) {
  return new GetUserContextUseCase({ execute: profileExecute }, { execute: contextsExecute });
}

describe("GetUserContextUseCase", () => {
  it("junta perfil, espaços e o espaço ativo da sessão", async () => {
    const useCase = makeUseCase(async () => success(profile), async () => success(contexts));

    const result = await useCase.execute({ partyId: 7, contextId: 3 });

    assert.deepEqual(result, { success: true, data: { profile, contexts, activeContextId: 3 } });
  });

  it("propaga a falha do perfil", async () => {
    const useCase = makeUseCase(async () => failure("Perfil de usuário não encontrado."), async () => success(contexts));

    const result = await useCase.execute({ partyId: 7, contextId: 3 });

    assert.deepEqual(result, { success: false, error: "Perfil de usuário não encontrado." });
  });

  it("propaga a falha dos espaços", async () => {
    const useCase = makeUseCase(async () => success(profile), async () => failure("Erro ao carregar espaços"));

    const result = await useCase.execute({ partyId: 7, contextId: 3 });

    assert.deepEqual(result, { success: false, error: "Erro ao carregar espaços" });
  });

  it("em exceção loga e devolve mensagem genérica (DIR-ARQ-004)", async () => {
    const consoleError = mock.method(console, "error", () => {});
    try {
      const useCase = makeUseCase(
        async () => {
          throw new Error("conexão recusada");
        },
        async () => success(contexts),
      );

      const result = await useCase.execute({ partyId: 7, contextId: 3 });

      assert.equal(result.success, false);
      assert.equal(!result.success && result.error, "Ocorreu um erro ao carregar os dados do usuário.");
      assert.equal(consoleError.mock.callCount(), 1);
    } finally {
      consoleError.mock.restore();
    }
  });
});
