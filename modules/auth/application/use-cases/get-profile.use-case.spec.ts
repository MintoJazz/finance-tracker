import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";
import type { Profile } from "@/modules/auth/models/profile.schema";
import { GetProfileUseCase } from "./get-profile.use-case";

const profile = (avatarUrl: string | null): Profile => ({
  id: 7,
  name: "Ana",
  email: "ana@teste.com",
  avatarUrl,
  initials: "A",
});

function setup(found: Profile | null, options: { storageFails?: boolean; withStorage?: boolean } = {}) {
  const signed: Array<[string, number | undefined]> = [];
  const useCase = new GetProfileUseCase(
    {
      findById: async () => null,
      findProfileById: async () => found,
      findByDocumentNumber: async () => null,
      create: async () => ({}) as never,
      updateAvatar: async () => {},
    },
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
  return { useCase, signed };
}

describe("GetProfileUseCase", () => {
  it("recusa identificador inválido", async () => {
    const { useCase } = setup(profile(null));

    assert.deepEqual(await useCase.execute({ partyId: 0 }), { success: false, error: "Identificador de usuário inválido." });
  });

  it("recusa perfil inexistente", async () => {
    const { useCase } = setup(null);

    assert.deepEqual(await useCase.execute({ partyId: 7 }), { success: false, error: "Perfil de usuário não encontrado." });
  });

  it("assina a chave do storage por 24 h", async () => {
    const { useCase, signed } = setup(profile("avatars/a.png"));

    const result = await useCase.execute({ partyId: 7 });

    assert.deepEqual(result, { success: true, data: profile("https://cdn/avatars/a.png") });
    assert.deepEqual(signed, [["avatars/a.png", 86400]]);
  });

  it("mantém URL completa e caminho absoluto sem assinar", async () => {
    for (const value of ["https://x.com/a.png", "http://x.com/a.png", "/a.png"]) {
      const { useCase, signed } = setup(profile(value));

      assert.deepEqual(await useCase.execute({ partyId: 7 }), { success: true, data: profile(value) });
      assert.deepEqual(signed, []);
    }
  });

  it("sem avatar ou sem storage, devolve o perfil como veio", async () => {
    assert.deepEqual(await setup(profile(null)).useCase.execute({ partyId: 7 }), { success: true, data: profile(null) });
    assert.deepEqual(await setup(profile("k.png"), { withStorage: false }).useCase.execute({ partyId: 7 }), {
      success: true,
      data: profile("k.png"),
    });
  });

  it("se a assinatura falhar, devolve o perfil sem avatar", async () => {
    const consoleError = mock.method(console, "error", () => {});
    try {
      const { useCase } = setup(profile("k.png"), { storageFails: true });

      assert.deepEqual(await useCase.execute({ partyId: 7 }), { success: true, data: profile(null) });
    } finally {
      consoleError.mock.restore();
    }
  });
});
