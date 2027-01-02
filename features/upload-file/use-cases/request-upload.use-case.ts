import { buildAttachmentKey, validateUploadRequest } from "@/domain/storage/core/upload-rules";
import type { CreatePendingAttachment, RequestUploadInput, RequestUploadResult } from "@/domain/storage/models/attachment.schema";
import type { CreateUploadUrlParams } from "@/domain/storage/models/file-storage.schema";
import { runSafely } from "@/lib/server/run-safely";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";

export type RequestUploadDeps = {
    createPending: (data: CreatePendingAttachment) => Promise<unknown>;
    createUploadUrl: (params: CreateUploadUrlParams) => Promise<string>;
};

const UPLOAD_URL_EXPIRES_IN_SEC = 300;

export function makeRequestUpload({ createPending, createUploadUrl }: RequestUploadDeps) {
    return (session: Session, { mimeType, size }: RequestUploadInput): Promise<Result<RequestUploadResult>> =>
        runSafely("RequestUpload", async () => {
            validateUploadRequest(mimeType, size);

            const attachmentId = crypto.randomUUID();
            const key = buildAttachmentKey(session.partyId, attachmentId, mimeType);

            await createPending({ id: attachmentId, key, mimeType, size, ownerPartyId: session.partyId });

            const uploadUrl = await createUploadUrl({ key, mimeType, size, expiresInSec: UPLOAD_URL_EXPIRES_IN_SEC });
            return success({ attachmentId, uploadUrl });
        });
}
