import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Attachment } from "@/domain/storage/models/attachment.schema";
import { makeCleanupStaleUploads } from "./cleanup-stale-uploads.use-case";

const INTERNAL = "Ocorreu um erro interno. Tente novamente mais tarde.";
const stale = (id: string): Attachment => ({
    id,
    key: `k/${id}`,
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

const NOW = new Date("2026-03-02T12:00:00Z");
const confirmed = (id: string): Attachment => ({ ...stale(id), status: "CONFIRMED", confirmedAt: new Date(0) });

function setup(
    items: Attachment[],
    { confirmedItems = [] as Attachment[], inUse = [] as string[], usageFails = false, objectFails = [] as string[], recordFails = [] as string[], listFails = false } = {},
) {
    const thresholds: Date[] = [];
    const confirmedThresholds: Date[] = [];
    const objects: string[] = [];
    const records: string[] = [];
    const cleanup = makeCleanupStaleUploads({
        findStalePending: async (olderThan) => {
            if (listFails) throw new Error("db");
            thresholds.push(olderThan);
            return items;
        },
        findConfirmedUntil: async (olderThan) => {
            confirmedThresholds.push(olderThan);
            return confirmedItems;
        },
        findKeysInUse: async (keys) => {
            if (usageFails) throw new Error("db");
            return keys.filter((key) => inUse.includes(key));
        },
        now: () => NOW,
        deleteObject: async (key) => {
            if (objectFails.some((id) => key.endsWith(id))) throw new Error("s3");
            objects.push(key);
        },
        deleteAttachment: async (id) => {
            if (recordFails.includes(id)) throw new Error("db");
            records.push(id);
        },
    });
    return { cleanup, thresholds, confirmedThresholds, objects, records };
}

describe("cleanupStaleUploads", () => {
    it("apaga objeto e registro de cada pendente antigo", async () => {
        const { cleanup, objects, records } = setup([stale("a"), stale("b")]);

        expect(await cleanup()).toEqual({ success: true, data: { cleanedCount: 2, deletedIds: ["a", "b"], failedIds: [] } });
        expect(objects).toEqual(["k/a", "k/b"]);
        expect(records).toEqual(["a", "b"]);
    });

    it("pendente conta a partir de uma hora; confirmado, de um dia", async () => {
        const { cleanup, thresholds, confirmedThresholds } = setup([]);

        await cleanup();

        expect(thresholds).toEqual([new Date("2026-03-02T11:00:00Z")]);
        expect(confirmedThresholds).toEqual([new Date("2026-03-01T12:00:00Z")]);
    });

    it("apaga o confirmado que ninguém usa e mantém o que está em uso", async () => {
        const { cleanup, objects, records } = setup([], { confirmedItems: [confirmed("velha"), confirmed("atual")], inUse: ["k/atual"] });

        expect(await cleanup()).toEqual({ success: true, data: { cleanedCount: 1, deletedIds: ["velha"], failedIds: [] } });
        expect(objects).toEqual(["k/velha"]);
        expect(records).toEqual(["velha"]);
    });

    it("sem saber o que está em uso, não apaga nenhum confirmado", async () => {
        const { cleanup, objects } = setup([], { confirmedItems: [confirmed("a")], usageFails: true });

        expect(await cleanup()).toEqual({ success: false, error: INTERNAL });
        expect(objects).toEqual([]);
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
