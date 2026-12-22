import "server-only";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { attachmentRepository, fileStorage } from "@/domain/storage/infra/instances";
import { makeConfirmUpload } from "./use-cases/confirm-upload.use-case";
import { makeRequestUpload } from "./use-cases/request-upload.use-case";

export const requestUpload = makeRequestUpload({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    createPending: attachmentRepository.createPending,
    createUploadUrl: fileStorage.createUploadUrl,
});

export const confirmUpload = makeConfirmUpload({
    findById: attachmentRepository.findById,
    markConfirmed: attachmentRepository.markConfirmed,
    head: fileStorage.head,
});
