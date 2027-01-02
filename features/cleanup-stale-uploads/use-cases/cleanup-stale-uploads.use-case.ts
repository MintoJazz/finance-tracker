import { chunk, CLEANUP_BATCH_SIZE, staleThreshold, unusedThreshold } from "@/domain/storage/core/attachment-rules";
import type { Attachment } from "@/domain/storage/models/attachment.schema";
import { runSafely } from "@/lib/server/run-safely";
import { success, type Result } from "@/types/result.types";

export type CleanupStaleUploadsDeps = {
    findStalePending: (olderThan: Date) => Promise<Attachment[]>;
    findConfirmedUntil: (olderThan: Date) => Promise<Attachment[]>;
    /** Das chaves informadas, as que alguém ainda usa. */
    findKeysInUse: (keys: string[]) => Promise<string[]>;
    deleteObject: (key: string) => Promise<void>;
    deleteAttachment: (id: string) => Promise<void>;
    now?: () => Date;
};

export type CleanupStaleUploadsResult = { cleanedCount: number; deletedIds: string[]; failedIds: string[] };

/**
 * Apaga os envios abandonados e os anexos confirmados que ninguém usa: primeiro o objeto, depois o
 * registro. Se o objeto não sai do storage, o registro fica e a próxima execução tenta de novo.
 */
export function makeCleanupStaleUploads(deps: CleanupStaleUploadsDeps) {
    const { findStalePending, findConfirmedUntil, findKeysInUse, deleteObject, deleteAttachment, now = () => new Date() } = deps;

    return (): Promise<Result<CleanupStaleUploadsResult>> =>
        runSafely("CleanupStaleUploads", async () => {
            const at = now();
            const deletedIds: string[] = [];
            const failedIds: string[] = [];

            const remove = async (batch: Attachment[]) => {
                const objects = await Promise.allSettled(batch.map((attachment) => deleteObject(attachment.key)));

                const removable: Attachment[] = [];
                objects.forEach((outcome, index) => {
                    if (outcome.status === "fulfilled") return removable.push(batch[index]);

                    console.error(`[CleanupStaleUploads] Falha ao excluir objeto key=${batch[index].key}:`, outcome.reason);
                    failedIds.push(batch[index].id);
                });

                const records = await Promise.allSettled(removable.map((attachment) => deleteAttachment(attachment.id)));
                records.forEach((outcome, index) => {
                    if (outcome.status === "fulfilled") return deletedIds.push(removable[index].id);

                    console.error(`[CleanupStaleUploads] Falha ao excluir registro id=${removable[index].id}:`, outcome.reason);
                    failedIds.push(removable[index].id);
                });
            };

            for (const batch of chunk(await findStalePending(staleThreshold(at)), CLEANUP_BATCH_SIZE)) await remove(batch);

            for (const batch of chunk(await findConfirmedUntil(unusedThreshold(at)), CLEANUP_BATCH_SIZE)) {
                // Consulta a cada lote, perto da exclusão, para não apagar o que acabou de entrar em uso.
                const inUse = new Set(await findKeysInUse(batch.map((attachment) => attachment.key)));
                await remove(batch.filter((attachment) => !inUse.has(attachment.key)));
            }

            return success({ cleanedCount: deletedIds.length, deletedIds, failedIds });
        });
}
