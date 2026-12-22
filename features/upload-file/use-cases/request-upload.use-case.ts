import { buildAttachmentKey, UPLOAD_POLICIES, validateUploadRequest } from "@/domain/storage/core/upload-policies";
import type { CreatePendingAttachment, RequestUploadInput } from "@/domain/storage/models/attachment.schema";
import type { CreateUploadUrlParams } from "@/domain/storage/models/file-storage.schema";
import type { SpacePermission } from "@/domain/space/models/space-access.schema";
import { runSafely } from "@/lib/server/run-safely";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";

export type RequestUploadDeps = {
    findSpaceAccess: FindSpaceAccess<SpacePermission>;
    createPending: (data: CreatePendingAttachment) => Promise<unknown>;
    createUploadUrl: (params: CreateUploadUrlParams) => Promise<string>;
};

export type RequestUploadResult = { attachmentId: string; uploadUrl: string };

const UPLOAD_URL_EXPIRES_IN_SEC = 300;

export function makeRequestUpload({ findSpaceAccess, createPending, createUploadUrl }: RequestUploadDeps) {
    return (session: Session, input: RequestUploadInput): Promise<Result<RequestUploadResult>> => {
        const { mimeType, size, purpose } = input;
        const policy = UPLOAD_POLICIES[purpose];

        const work = async (): Promise<Result<RequestUploadResult>> => {
            validateUploadRequest(purpose, mimeType, size);

            const attachmentId = crypto.randomUUID();
            const key = buildAttachmentKey(purpose, session, attachmentId, mimeType);

            await createPending({
                id: attachmentId,
                key,
                purpose,
                mimeType,
                size,
                ownerPartyId: session.partyId,
                // Só grava contexto quando a finalidade pertence a um contexto.
                contextId: policy.requiresContextAccess ? session.contextId : null,
            });

            const uploadUrl = await createUploadUrl({ key, mimeType, size, expiresInSec: UPLOAD_URL_EXPIRES_IN_SEC });
            return success({ attachmentId, uploadUrl });
        };

        if (!policy.requiresContextAccess) return runSafely("RequestUpload", work);

        return runWithSpaceAccess(
            session,
            {
                useCase: "RequestUpload",
                permission: policy.requiredPermission ?? "canViewBalances",
                deniedMessage: "Sem permissão para anexar arquivos neste contexto",
            },
            findSpaceAccess,
            work,
        );
    };
}
