import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { failure } from "@/types/result.types";
import type { Attachment } from "@/modules/storage/models/attachment.schema";
import { CleanupStaleUploadsUseCase } from "./cleanup-stale-uploads.use-case";

const stale = (id: string): Attachment => ({
  id, key: `k/${id}`, purpose: "AVATAR", mimeType: "image/png", size: 1, status: "PENDING",
  ownerPartyId: 1, contextId: null, createdAt: new Date(0), confirmedAt: null,
});

function setup(items: Attachment[], opts: { s3Fails?: string[]; dbFails?: string[] } = {}) {
  const thresholds: Date[] = [];
  const storageDeleted: string[] = [];
  const dbDeleted: string[] = [];
  const useCase = new CleanupStaleUploadsUseCase(
    {
      findStalePending: async (olderThan: Date) => { thresholds.push(olderThan); return items; },
      delete: async (id: string) => {
        if (opts.dbFails?.includes(id)) throw new Error("db");
        dbDeleted.push(id);
      },
    } as never,
    {
      delete: async (key: string) => {
        if (opts.s3Fails?.some((id) => key.endsWith(id))) throw new Error("s3");
        storageDeleted.push(key);
      },
    } as never,
  );
  return { useCase, thresholds, storageDeleted, dbDeleted };
}

describe("CleanupStaleUploadsUseCase (caracterização)", () => {
  it("apaga objeto e registro de cada pendente antigo", async () => {
    const { useCase, storageDeleted, dbDeleted } = setup([stale("a"), stale("b")]);

    const result = await useCase.execute();

    assert.deepEqual(result, { success: true, data: { cleanedCount: 2, deletedIds: ["a", "b"], failedIds: [] } });
    assert.deepEqual(storageDeleted, ["k/a", "k/b"]);
    assert.deepEqual(dbDeleted, ["a", "b"]);
  });

  it("sem limiar informado, usa uma hora atrás; com limiar, usa o informado", async () => {
    const before = Date.now();
    const first = setup([]);
    await first.useCase.execute();
    const after = Date.now();
    const at = first.thresholds[0].getTime();
    assert.ok(at >= before - 3_600_000 && at <= after - 3_600_000);

    const limit = new Date("2026-01-01T00:00:00Z");
    const second = setup([]);
    await second.useCase.execute({ olderThan: limit });
    assert.equal(second.thresholds[0], limit);
  });

  it("falha no storage mantém o registro para a próxima execução", async () => {
    const { useCase, dbDeleted } = setup([stale("a"), stale("b")], { s3Fails: ["a"] });

    const result = await useCase.execute();

    assert.deepEqual(result, { success: true, data: { cleanedCount: 1, deletedIds: ["b"], failedIds: ["a"] } });
    assert.deepEqual(dbDeleted, ["b"]);
  });

  it("falha ao apagar o registro conta como falha", async () => {
    const { useCase } = setup([stale("a")], { dbFails: ["a"] });

    assert.deepEqual(await useCase.execute(), { success: true, data: { cleanedCount: 0, deletedIds: [], failedIds: ["a"] } });
  });

  it("processa em lotes de 20", async () => {
    const items = Array.from({ length: 45 }, (_, i) => stale(`i${i}`));
    const { useCase } = setup(items);

    const result = await useCase.execute();

    assert.ok(result.success);
    assert.equal(result.data.cleanedCount, 45);
  });

  it("erro ao listar vira falha genérica", async () => {
    const useCase = new CleanupStaleUploadsUseCase(
      { findStalePending: async () => { throw new Error("db"); } } as never,
      {} as never,
    );

    assert.deepEqual(await useCase.execute(), failure("Ocorreu um erro interno. Tente novamente mais tarde."));
  });
});
