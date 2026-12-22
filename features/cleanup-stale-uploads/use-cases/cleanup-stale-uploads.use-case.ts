import { chunk, CLEANUP_BATCH_SIZE, staleThreshold } from "@/domain/storage/core/attachment-rules";
import type { Attachment } from "@/domain/storage/models/attachment.schema";
import { runSafely } from "@/lib/server/run-safely";
import { success, type Result } from "@/types/result.types";

export type CleanupStaleUploadsDeps = {
    findStalePending: (olderThan: Date) => Promise<Attachment[]>;
    deleteObject: (key: string) => Promise<void>;
    deleteAttachment: (id: string) => Promise<void>;
};

export type CleanupStaleUploadsResult = { cleanedCount: number; deletedIds: string[]; failedIds: string[] };

/**
 * Apaga os pendentes abandonados: primeiro o objeto, depois o registro. Se o objeto não sai do
 * storage, o registro fica e a próxima execução tenta de novo.
 */
export function makeCleanupStaleUploads({ findStalePending, deleteObject, deleteAttachment }: CleanupStaleUploadsDeps) {
    return (olderThan?: Date): Promise<Result<CleanupStaleUploadsResult>> =>
        runSafely("CleanupStaleUploads", async () => {
            const stale = await findStalePending(olderThan ?? staleThreshold(new Date()));

            const deletedIds: string[] = [];
            const failedIds: string[] = [];

            for (const batch of chunk(stale, CLEANUP_BATCH_SIZE)) {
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
            }

            return success({ cleanedCount: deletedIds.length, deletedIds, failedIds });
        });
}
