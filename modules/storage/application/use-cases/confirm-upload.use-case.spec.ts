import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { failure } from "@/types/result.types";
import type { Attachment } from "@/modules/storage/models/attachment.schema";
import { ConfirmUploadUseCase } from "./confirm-upload.use-case";

const ID = "5b1c1b0e-6a0f-4c1e-9d1b-0a5d2f7c9a11";
const session = { partyId: 7, contextId: 3 };
const pending: Attachment = {
  id: ID, key: "parties/7/avatar/x.png", purpose: "AVATAR", mimeType: "image/png", size: 1000,
  status: "PENDING", ownerPartyId: 7, contextId: null, createdAt: new Date(), confirmedAt: null,
};

let confirmedIds: string[];
beforeEach(() => { confirmedIds = []; });

function makeUseCase(found: Attachment | null, head: { size: number; mimeType: string } | null) {
  return new ConfirmUploadUseCase(
    {
      findById: async () => found,
      markConfirmed: async (id: string) => {
        confirmedIds.push(id);
        return { ...pending, status: "CONFIRMED" } as Attachment;
      },
    } as never,
    { head: async () => head } as never,
  );
}
const run = (useCase: ConfirmUploadUseCase, attachmentId = ID) => useCase.execute({ session, input: { attachmentId } });

describe("ConfirmUploadUseCase (caracterização)", () => {
  it("confirma quando o objeto existe e bate com o registro", async () => {
    const result = await run(makeUseCase(pending, { size: 1000, mimeType: "image/png" }));

    assert.deepEqual(result, { success: true, data: { attachmentId: ID, key: pending.key, status: "CONFIRMED" } });
    assert.deepEqual(confirmedIds, [pending.id]);
  });

  it("é idempotente para anexo já confirmado, sem consultar o storage nem gravar", async () => {
    const result = await run(makeUseCase({ ...pending, status: "CONFIRMED" }, null));

    assert.deepEqual(result, { success: true, data: { attachmentId: pending.id, key: pending.key, status: "CONFIRMED" } });
    assert.deepEqual(confirmedIds, []);
  });

  it("rejeita id inválido, anexo inexistente e dono diferente", async () => {
    assert.deepEqual(await run(makeUseCase(pending, null), "x"), failure("ID de anexo inválido"));
    assert.deepEqual(await run(makeUseCase(null, null)), failure("Anexo não encontrado"));
    assert.deepEqual(
      await run(makeUseCase({ ...pending, ownerPartyId: 99 }, null)),
      failure("Sem permissão para confirmar este anexo"),
    );
  });

  it("rejeita objeto ausente ou divergente do registro", async () => {
    assert.deepEqual(await run(makeUseCase(pending, null)), failure("Arquivo não encontrado no storage"));
    assert.deepEqual(await run(makeUseCase(pending, { size: 1, mimeType: "image/png" })), failure("Tamanho do arquivo diverge do registro"));
    assert.deepEqual(await run(makeUseCase(pending, { size: 1000, mimeType: "image/jpeg" })), failure("Tipo do arquivo diverge do registro"));
    assert.deepEqual(confirmedIds, []);
  });

  it("erro do storage vira falha genérica", async () => {
    const useCase = new ConfirmUploadUseCase(
      { findById: async () => pending } as never,
      { head: async () => { throw new Error("s3 fora do ar"); } } as never,
    );

    assert.deepEqual(await run(useCase), failure("Ocorreu um erro interno. Tente novamente mais tarde."));
  });
});
