/** Integração do repositório de anexos contra o banco semeado com `storage-fixtures` (DIR-TEST-003). */
import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/server/prisma";
import { STORAGE_FIXTURES as F } from "@/prisma/seed/presets/storage-fixtures.preset";
import { attachmentRepository as repository } from "../instances";

async function fixture(key: string) {
  const row = await prisma.attachment.findUnique({ where: { key } });
  if (!row) throw new Error(`fixture "${key}" não existe: rode npm run db:seed:reset`);
  return row;
}

afterAll(() => prisma.$disconnect());

describe("AttachmentPrismaRepository", () => {
  it("findById devolve o anexo com os campos do domínio, e null para id inexistente", async () => {
    const row = await fixture(F.confirmedAvatar.key);

    const found = await repository.findById(row.id);

    expect(found).toMatchObject({
      id: row.id,
      key: F.confirmedAvatar.key,
      mimeType: "image/jpeg",
      size: F.confirmedAvatar.size,
      status: "CONFIRMED",
      ownerPartyId: row.ownerPartyId,
      contextId: null,
    });
    expect(found?.confirmedAt).toEqual(new Date(F.confirmedAvatar.confirmedAt));
    expect(await repository.findById("00000000-0000-4000-8000-000000000000")).toBeNull();
  });

  it("findById de anexo ligado a um espaço traz o contexto", async () => {
    const row = await fixture(F.confirmedInContext.key);

    const found = await repository.findById(row.id);

    expect(found?.contextId).not.toBeNull();
  });

  it("findStalePending devolve só pendentes com createdAt até o limiar", async () => {
    const stale = await fixture(F.stalePending.key);
    const recent = await fixture(F.recentPending.key);
    const confirmed = await fixture(F.confirmedAvatar.key);

    const found = await repository.findStalePending(new Date("2026-06-01T00:00:00Z"));
    const ids = found.map((a) => a.id);

    expect(ids).toContain(stale.id);
    expect(ids).not.toContain(recent.id);
    expect(ids).not.toContain(confirmed.id);
    expect(found.every((a) => a.status === "PENDING")).toBe(true);
  });

  it("findStalePending com limiar anterior ao anexo não o devolve", async () => {
    const stale = await fixture(F.stalePending.key);

    const found = await repository.findStalePending(new Date("2025-12-31T00:00:00Z"));

    expect(found.map((a) => a.id)).not.toContain(stale.id);
  });

  it("findConfirmedUntil devolve só confirmados até o limiar", async () => {
    const confirmed = await fixture(F.confirmedAvatar.key);
    const stale = await fixture(F.stalePending.key);

    const ids = (await repository.findConfirmedUntil(new Date(F.confirmedAvatar.confirmedAt))).map((a) => a.id);

    expect(ids).toContain(confirmed.id);
    expect(ids).not.toContain(stale.id);
    expect(ids).not.toContain((await fixture(F.confirmedInContext.key)).id);
  });

  it("createPending → markConfirmed → delete percorre o ciclo e respeita o invariante de confirmação", async () => {
    const owner = await fixture(F.confirmedAvatar.key);
    const key = `fixtures/anexos/spec-${Date.now()}.png`;
    try {
      const created = await repository.createPending({
        key, mimeType: "image/png", size: 10, ownerPartyId: owner.ownerPartyId,
      });
      expect(created).toMatchObject({ status: "PENDING", confirmedAt: null, contextId: null });

      const at = new Date("2026-02-02T10:00:00Z");
      const confirmed = await repository.markConfirmed(created.id, at);
      expect(confirmed.status).toBe("CONFIRMED");
      expect(confirmed.confirmedAt).toEqual(at);
    } finally {
      const row = await prisma.attachment.findUnique({ where: { key } });
      if (row) await repository.delete(row.id);
    }
    expect(await prisma.attachment.findUnique({ where: { key } })).toBeNull();
  });
});
