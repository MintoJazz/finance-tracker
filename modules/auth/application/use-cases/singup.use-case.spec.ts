import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";
import { Prisma } from "@/prisma/generated/prisma/client";
import { SignupUseCase } from "./singup.use-case";

const form = {
  email: "Ana@Teste.com",
  password: "123456",
  confirmPassword: "123456",
  name: "Ana Souza",
  documentNumber: "529.982.247-25",
  phone: "53999999999",
  birthDate: null,
};

function uniqueViolation(target: string[]) {
  return new Prisma.PrismaClientKnownRequestError("duplicado", { code: "P2002", clientVersion: "test", meta: { target } });
}

/** Forma real com o adapter do Prisma 7: sem `target`, só o nome do índice. */
function uniqueViolationByIndex(index: string) {
  return new Prisma.PrismaClientKnownRequestError("duplicado", {
    code: "P2002",
    clientVersion: "test",
    meta: { driverAdapterError: { cause: { kind: "UniqueConstraintViolation", constraint: { index } } } },
  });
}

function setup(options: { emailTaken?: boolean; documentTaken?: boolean; failInTx?: Error } = {}) {
  const created: string[] = [];
  const useCase = new SignupUseCase(
    {
      findByEmail: async () => (options.emailTaken ? ({ partyId: 1 } as never) : null),
      create: async () => ({ email: "ana@teste.com" }) as never,
      updateLastLoginAt: async () => {},
    },
    {
      findById: async () => null,
      findProfileById: async () => null,
      findByDocumentNumber: async () => (options.documentTaken ? ({ id: 1 } as never) : null),
      create: async () => ({ id: 1 }) as never,
      updateAvatar: async () => {},
    },
    { hash: async () => "hash", compare: async () => true },
    {
      run: async (work) => {
        if (options.failInTx) throw options.failInTx;
        return work({
          partyRepo: {
            findById: async () => null,
            findProfileById: async () => null,
            findByDocumentNumber: async () => null,
            updateAvatar: async () => {},
            create: async (data: { name: string; documentNumber: string }) => {
              created.push(`party:${data.documentNumber}`);
              return { id: 9, name: data.name } as never;
            },
          },
          authRepo: {
            findByEmail: async () => null,
            updateLastLoginAt: async () => {},
            create: async (data: { email: string; passwordHash: string }) => {
              created.push(`auth:${data.email}:${data.passwordHash}`);
              return { email: data.email } as never;
            },
          },
          contextRepo: {
            createWithOwner: async (data: { name: string; ownerPartyId: number }) => {
              created.push(`space:${data.name}:${data.ownerPartyId}`);
              return { id: 4, name: data.name };
            },
          },
        } as never);
      },
    },
  );
  return { useCase, created };
}

describe("SignupUseCase", () => {
  it("cria pessoa, credencial e espaço na mesma transação, com e-mail em minúsculas e CPF só com dígitos", async () => {
    const { useCase, created } = setup();

    const result = await useCase.execute(form);

    assert.deepEqual(result, {
      success: true,
      data: { partyId: 9, contextId: 4, name: "Ana Souza", email: "ana@teste.com" },
    });
    assert.deepEqual(created, ["party:52998224725", "auth:ana@teste.com:hash", "space:Espaço de Ana Souza:9"]);
  });

  it("recusa e-mail já cadastrado antes de abrir a transação", async () => {
    const { useCase, created } = setup({ emailTaken: true });

    assert.deepEqual(await useCase.execute(form), { success: false, error: "E-mail já cadastrado" });
    assert.deepEqual(created, []);
  });

  it("recusa CPF já cadastrado", async () => {
    const { useCase } = setup({ documentTaken: true });

    assert.deepEqual(await useCase.execute(form), { success: false, error: "CPF já cadastrado" });
  });

  it("recusa senhas diferentes", async () => {
    const { useCase } = setup();

    assert.deepEqual(await useCase.execute({ ...form, confirmPassword: "outra" }), {
      success: false,
      error: "As senhas não coincidem",
    });
  });

  it("recusa CPF com menos de 11 dígitos", async () => {
    const { useCase } = setup();

    assert.deepEqual(await useCase.execute({ ...form, documentNumber: "123.456.789-0" }), {
      success: false,
      error: "CPF deve conter 11 dígitos",
    });
  });

  it("traduz a corrida de unicidade (P2002) por alvo", async () => {
    const cases: Array<[string[], string]> = [
      [["email"], "E-mail já cadastrado"],
      [["documentNumber"], "CPF já cadastrado"],
      [["outro"], "Registro duplicado encontrado"],
    ];
    for (const [target, error] of cases) {
      const { useCase } = setup({ failInTx: uniqueViolation(target) });

      assert.deepEqual(await useCase.execute(form), { success: false, error });
    }
  });

  it("traduz a corrida de unicidade na forma do adapter do Prisma 7 (só o nome do índice)", async () => {
    const cases: Array<[string, string]> = [
      ["Auth_email_key", "E-mail já cadastrado"],
      ["Party_documentNumber_key", "CPF já cadastrado"],
      ["Outra_chave_key", "Registro duplicado encontrado"],
    ];
    for (const [index, error] of cases) {
      const { useCase } = setup({ failInTx: uniqueViolationByIndex(index) });

      assert.deepEqual(await useCase.execute(form), { success: false, error });
    }
  });

  it("em exceção inesperada loga e devolve mensagem genérica", async () => {
    const consoleError = mock.method(console, "error", () => {});
    try {
      const { useCase } = setup({ failInTx: new Error("conexão recusada") });

      assert.deepEqual(await useCase.execute(form), { success: false, error: "Erro ao cadastrar usuário" });
      assert.equal(consoleError.mock.callCount(), 1);
    } finally {
      consoleError.mock.restore();
    }
  });
});
