import { assertStoredObjectMatches, resolveConfirmation } from "@/domain/storage/core/attachment-rules";
import type { Attachment, AttachmentStatus } from "@/domain/storage/models/attachment.schema";
import type { StorageObjectMetadata } from "@/domain/storage/models/file-storage.schema";
import { runSafely } from "@/lib/server/run-safely";
import { failure, success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";

export type ConfirmUploadDeps = {
    findById: (id: string) => Promise<Attachment | null>;
    markConfirmed: (id: string) => Promise<Attachment>;
    head: (key: string) => Promise<StorageObjectMetadata | null>;
};

export type ConfirmUploadResult = { attachmentId: string; key: string; status: AttachmentStatus };

export function makeConfirmUpload({ findById, markConfirmed, head }: ConfirmUploadDeps) {
    return (session: Session, attachmentId: string): Promise<Result<ConfirmUploadResult>> =>
        runSafely("ConfirmUpload", async () => {
            const attachment = await findById(attachmentId);
            if (!attachment) return failure("Anexo não encontrado");

            if (resolveConfirmation(attachment, session.partyId) === "ALREADY_CONFIRMED") {
                return success({ attachmentId: attachment.id, key: attachment.key, status: attachment.status });
            }

            const stored = await head(attachment.key);
            if (!stored) return failure("Arquivo não encontrado no storage");
            assertStoredObjectMatches(attachment, stored);

            const confirmed = await markConfirmed(attachment.id);
            return success({ attachmentId: confirmed.id, key: confirmed.key, status: confirmed.status });
        });
}
