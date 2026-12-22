import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";
import type { Attachment } from "@/domain/storage/models/attachment.schema";
import { UpdateAvatarUseCase } from "./update-avatar.use-case";

const attachment = (over: Partial<Attachment> = {}) =>
  ({ id: "a1", key: "avatars/a1.png", ownerPartyId: 7, status: "CONFIRMED", ...over }) as Attachment;

function setup(found: Attachment | null, options: { withStorage?: boolean; storageFails?: boolean; updateFails?: boolean } = {}) {
  const saved: Array<[number, string]> = [];
  const signed: Array<[string, number | undefined]> = [];
  const useCase = new UpdateAvatarUseCase(
    {
      findById: async () => null,
      findProfileById: async () => null,
      findByDocumentNumber: async () => null,
      create: async () => ({}) as never,
      updateAvatar: async (partyId, key) => {
        if (options.updateFails) throw new Error("falha");
        saved.push([partyId, key]);
      },
    },
    { findById: async () => found },
    options.withStorage === false
      ? undefined
      : {
          createDownloadUrl: async (key, expiresInSec) => {
            if (options.storageFails) throw new Error("s3 fora do ar");
            signed.push([key, expiresInSec]);
            return `https://cdn/${key}`;
          },
        },
  );
  return { useCase, saved, signed };
}

const input = { partyId: 7, attachmentId: "a1" };

describe("UpdateAvatarUseCase", () => {
  it("grava a chave do anexo confirmado e devolve a URL assinada por 24 h", async () => {
    const { useCase, saved, signed } = setup(attachment());

    assert.deepEqual(await useCase.execute(input), { success: true, data: { avatarUrl: "https://cdn/avatars/a1.png" } });
    assert.deepEqual(saved, [[7, "avatars/a1.png"]]);
    assert.deepEqual(signed, [["avatars/a1.png", 86400]]);
  });

  it("sem storage, devolve a própria chave", async () => {
    const { useCase } = setup(attachment(), { withStorage: false });

    assert.deepEqual(await useCase.execute(input), { success: true, data: { avatarUrl: "avatars/a1.png" } });
  });

  it("se a assinatura falhar, mantém o avatar gravado e devolve a chave", async () => {
    const { useCase, saved } = setup(attachment(), { storageFails: true });

    assert.deepEqual(await useCase.execute(input), { success: true, data: { avatarUrl: "avatars/a1.png" } });
    assert.equal(saved.length, 1);
  });

  it("recusa anexo inexistente", async () => {
    const { useCase, saved } = setup(null);

    assert.deepEqual(await useCase.execute(input), { success: false, error: "Anexo não encontrado" });
    assert.deepEqual(saved, []);
  });

  it("recusa anexo de outra pessoa", async () => {
    const { useCase, saved } = setup(attachment({ ownerPartyId: 8 }));

    assert.deepEqual(await useCase.execute(input), { success: false, error: "Sem permissão para utilizar este anexo" });
    assert.deepEqual(saved, []);
  });

  it("recusa anexo não confirmado", async () => {
    const { useCase, saved } = setup(attachment({ status: "PENDING" }));

    assert.deepEqual(await useCase.execute(input), {
      success: false,
      error: "O upload da foto ainda não foi confirmado",
    });
    assert.deepEqual(saved, []);
  });

  it("em exceção loga e devolve mensagem genérica", async () => {
    const consoleError = mock.method(console, "error", () => {});
    try {
      const { useCase } = setup(attachment(), { updateFails: true });

      assert.deepEqual(await useCase.execute(input), { success: false, error: "Erro ao salvar foto de perfil" });
      assert.equal(consoleError.mock.callCount(), 1);
    } finally {
      consoleError.mock.restore();
    }
  });
});
