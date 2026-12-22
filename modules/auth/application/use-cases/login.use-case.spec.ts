import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";
import { LoginUseCase } from "./login.use-case";

const auth = { partyId: 7, email: "ana@teste.com", passwordHash: "hash" };

function setup(
  options: {
    auth?: typeof auth | null;
    passwordOk?: boolean;
    defaultContext?: { contextId: number } | null;
    active?: Array<{ id: number }>;
    failWith?: Error;
  } = {},
) {
  const calls = { lastLogin: [] as number[], compared: [] as Array<[string, string]> };
  const useCase = new LoginUseCase(
    {
      findByEmail: async () => {
        if (options.failWith) throw options.failWith;
        return options.auth === undefined ? (auth as never) : (options.auth as never);
      },
      create: async () => {
        throw new Error("não usado");
      },
      updateLastLoginAt: async (partyId) => {
        calls.lastLogin.push(partyId);
      },
    },
    {
      hash: async () => "x",
      compare: async (plain, hash) => {
        calls.compared.push([plain, hash]);
        return options.passwordOk ?? true;
      },
    },
    {
      findDefaultByParty: async () => (options.defaultContext === undefined ? { contextId: 3 } : options.defaultContext),
      findActiveByParty: async () => options.active ?? [],
    },
  );
  return { useCase, calls };
}

const input = { email: "ana@teste.com", password: "123456" };

describe("LoginUseCase", () => {
  it("autentica e devolve o espaço padrão", async () => {
    const { useCase, calls } = setup();

    const result = await useCase.execute(input);

    assert.deepEqual(result, { success: true, data: { partyId: 7, email: "ana@teste.com", contextId: 3 } });
    assert.deepEqual(calls.lastLogin, [7]);
    assert.deepEqual(calls.compared, [["123456", "hash"]]);
  });

  it("recusa e-mail desconhecido com a mesma mensagem da senha errada", async () => {
    const { useCase, calls } = setup({ auth: null });

    assert.deepEqual(await useCase.execute(input), { success: false, error: "E-mail ou senha inválidos." });
    assert.deepEqual(calls.lastLogin, []);
  });

  it("recusa senha errada sem registrar o login", async () => {
    const { useCase, calls } = setup({ passwordOk: false });

    assert.deepEqual(await useCase.execute(input), { success: false, error: "E-mail ou senha inválidos." });
    assert.deepEqual(calls.lastLogin, []);
  });

  it("recusa entrada inválida com a primeira mensagem do schema", async () => {
    const { useCase } = setup();

    const result = await useCase.execute({ email: "nao-e-email", password: "x" });

    assert.equal(result.success, false);
  });

  it("sem espaço próprio ativo, usa o primeiro espaço ativo (e não o id da pessoa)", async () => {
    const { useCase } = setup({ defaultContext: null, active: [{ id: 42 }, { id: 43 }] });

    assert.deepEqual(await useCase.execute(input), {
      success: true,
      data: { partyId: 7, email: "ana@teste.com", contextId: 42 },
    });
  });

  it("sem nenhum espaço ativo, recusa o login", async () => {
    const { useCase } = setup({ defaultContext: null, active: [] });

    assert.deepEqual(await useCase.execute(input), {
      success: false,
      error: "Você não pertence a nenhum espaço ativo.",
    });
  });

  it("em exceção loga e devolve mensagem genérica", async () => {
    const consoleError = mock.method(console, "error", () => {});
    try {
      const { useCase } = setup({ failWith: new Error("conexão recusada") });

      assert.deepEqual(await useCase.execute(input), {
        success: false,
        error: "Ocorreu um erro interno. Tente novamente mais tarde.",
      });
      assert.equal(consoleError.mock.callCount(), 1);
    } finally {
      consoleError.mock.restore();
    }
  });
});
