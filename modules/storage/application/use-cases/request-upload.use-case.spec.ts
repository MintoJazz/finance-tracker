import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { failure, success } from "@/types/result.types";
import type { Attachment } from "@/modules/storage/models/attachment.schema";
import type { CreatePendingAttachmentDTO } from "../interfaces/attachment-repository.interface";
import { RequestUploadUseCase } from "./request-upload.use-case";

const session = { partyId: 7, contextId: 3 };
const png = { name: "a.png", mimeType: "image/png", size: 1000, purpose: "AVATAR" as const };
const pdf = { name: "r.pdf", mimeType: "application/pdf", size: 1000, purpose: "ENTRY_RECEIPT" as const };

let created: CreatePendingAttachmentDTO[];
let uploadParams: unknown[];
let accessCalls: unknown[];

function makeUseCase(access: () => Promise<unknown>) {
  return new RequestUploadUseCase(
    {
      createPending: async (data: CreatePendingAttachmentDTO) => {
        created.push(data);
        return data as unknown as Attachment;
      },
    } as never,
    {
      createUploadUrl: async (params: unknown) => {
        uploadParams.push(params);
        return "https://s3.test/put";
      },
    } as never,
    {
      execute: async (dto: unknown) => {
        accessCalls.push(dto);
        return access();
      },
    } as never,
  );
}
const allowed = (perms: Record<string, boolean>) => async () => success(perms);

beforeEach(() => {
  created = [];
  uploadParams = [];
  accessCalls = [];
});

describe("RequestUploadUseCase (caracterização)", () => {
  it("avatar: grava pendente sem contexto, na chave do party, e devolve a URL", async () => {
    const result = await makeUseCase(allowed({})).execute({ session, input: png });

    assert.ok(result.success);
    assert.equal(result.data.uploadUrl, "https://s3.test/put");
    assert.equal(created.length, 1);
    assert.equal(created[0].id, result.data.attachmentId);
    assert.equal(created[0].key, `parties/7/avatar/${result.data.attachmentId}.png`);
    assert.equal(created[0].contextId, null);
    assert.equal(created[0].ownerPartyId, 7);
    assert.deepEqual(accessCalls, []);
    assert.deepEqual(uploadParams, [{ key: created[0].key, mimeType: "image/png", size: 1000, expiresInSec: 300 }]);
  });

  it("rejeita tipo não permitido e tamanho acima do limite", async () => {
    const useCase = makeUseCase(allowed({}));

    assert.deepEqual(await useCase.execute({ session, input: { ...png, mimeType: "application/pdf" } }), failure("Tipo de arquivo não permitido"));
    assert.deepEqual(
      await useCase.execute({ session, input: { ...png, size: 5 * 1024 * 1024 + 1 } }),
      failure("Tamanho do arquivo excede o limite permitido"),
    );
    assert.equal(created.length, 0);
  });

  it("rejeita entrada inválida com a mensagem do schema", async () => {
    const result = await makeUseCase(allowed({})).execute({ session, input: { ...png, size: 0 } });

    assert.deepEqual(result, failure("O tamanho do arquivo deve ser positivo"));
  });

  it("comprovante: com permissão de gerenciar, grava com o contexto", async () => {
    const result = await makeUseCase(allowed({ canViewBalances: true, canManageBalances: true })).execute({ session, input: pdf });

    assert.ok(result.success);
    assert.equal(created[0].contextId, 3);
    assert.equal(created[0].key, `contexts/3/receipts/${result.data.attachmentId}.pdf`);
    assert.deepEqual(accessCalls, [{ contextId: 3, partyId: 7 }]);
  });

  it("comprovante: sem permissão de gerenciar, nega", async () => {
    const result = await makeUseCase(allowed({ canViewBalances: true, canManageBalances: false })).execute({ session, input: pdf });

    assert.deepEqual(result, failure("Sem permissão para anexar arquivos neste contexto"));
    assert.equal(created.length, 0);
  });

  it("comprovante: acesso negado devolve a mensagem do espaço", async () => {
    const result = await makeUseCase(async () => failure("Sem permissão para acessar este contexto!")).execute({ session, input: pdf });

    assert.deepEqual(result, failure("Sem permissão para acessar este contexto!"));
  });

  it("erro inesperado vira falha genérica", async () => {
    const useCase = new RequestUploadUseCase(
      { createPending: async () => { throw new Error("boom"); } } as never,
      {} as never,
      {} as never,
    );

    const result = await useCase.execute({ session, input: png });

    assert.deepEqual(result, failure("Ocorreu um erro interno. Tente novamente mais tarde."));
  });
});
