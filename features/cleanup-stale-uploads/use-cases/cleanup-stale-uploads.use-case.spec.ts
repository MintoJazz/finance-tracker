import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Attachment } from "@/domain/storage/models/attachment.schema";
import { makeCleanupStaleUploads } from "./cleanup-stale-uploads.use-case";

const INTERNAL = "Ocorreu um erro interno. Tente novamente mais tarde.";
const stale = (id: string): Attachment => ({
    id,
    key: `k/${id}`,
    purpose: "AVATAR",
    mimeType: "image/png",
    size: 1,
    status: "PENDING",
    ownerPartyId: 1,
    contextId: null,
    createdAt: new Date(0),
    confirmedAt: null,
});

beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
});

function setup(items: Attachment[], { objectFails = [] as string[], recordFails = [] as string[], listFails = false } = {}) {
    const thresholds: Date[] = [];
    const objects: string[] = [];
    const records: string[] = [];
    const cleanup = makeCleanupStaleUploads({
        findStalePending: async (olderThan) => {
            if (listFails) throw new Error("db");
            thresholds.push(olderThan);
            return items;
        },
        deleteObject: async (key) => {
            if (objectFails.some((id) => key.endsWith(id))) throw new Error("s3");
            objects.push(key);
        },
        deleteAttachment: async (id) => {
            if (recordFails.includes(id)) throw new Error("db");
            records.push(id);
        },
    });
    return { cleanup, thresholds, objects, records };
}

describe("cleanupStaleUploads", () => {
    it("apaga objeto e registro de cada pendente antigo", async () => {
        const { cleanup, objects, records } = setup([stale("a"), stale("b")]);

        expect(await cleanup()).toEqual({ success: true, data: { cleanedCount: 2, deletedIds: ["a", "b"], failedIds: [] } });
        expect(objects).toEqual(["k/a", "k/b"]);
        expect(records).toEqual(["a", "b"]);
    });

    it("sem limiar usa uma hora atrás; com limiar usa o informado", async () => {
        const before = Date.now();
        const first = setup([]);
        await first.cleanup();
        const after = Date.now();
        expect(first.thresholds[0].getTime()).toBeGreaterThanOrEqual(before - 3_600_000);
        expect(first.thresholds[0].getTime()).toBeLessThanOrEqual(after - 3_600_000);

        const limit = new Date("2026-01-01T00:00:00Z");
        const second = setup([]);
        await second.cleanup(limit);
        expect(second.thresholds[0]).toBe(limit);
    });

    it("falha no storage mantém o registro para a próxima execução", async () => {
        const { cleanup, records } = setup([stale("a"), stale("b")], { objectFails: ["a"] });

        expect(await cleanup()).toEqual({ success: true, data: { cleanedCount: 1, deletedIds: ["b"], failedIds: ["a"] } });
        expect(records).toEqual(["b"]);
    });

    it("falha ao apagar o registro conta como falha", async () => {
        const { cleanup } = setup([stale("a")], { recordFails: ["a"] });

        expect(await cleanup()).toEqual({ success: true, data: { cleanedCount: 0, deletedIds: [], failedIds: ["a"] } });
    });

    it("processa mais de um lote de 20", async () => {
        const { cleanup } = setup(Array.from({ length: 45 }, (_, i) => stale(`i${i}`)));

        const result = await cleanup();

        expect(result.success && result.data.cleanedCount).toBe(45);
    });

    it("erro ao listar vira falha genérica", async () => {
        expect(await setup([], { listFails: true }).cleanup()).toEqual({ success: false, error: INTERNAL });
    });
});
