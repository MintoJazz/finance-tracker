import "server-only";
import { attemptRepository } from "@/domain/auth/infra/instances";
import { attachmentRepository, fileStorage } from "@/domain/storage/infra/instances";
import { makeConfirmUpload } from "./use-cases/confirm-upload.use-case";
import { makeRequestUpload } from "./use-cases/request-upload.use-case";

export const requestUpload = makeRequestUpload({
    registerAttempts: attemptRepository.registerAttempts,
    createPending: attachmentRepository.createPending,
    createUploadUrl: fileStorage.createUploadUrl,
});

export const confirmUpload = makeConfirmUpload({
    findById: attachmentRepository.findById,
    markConfirmed: attachmentRepository.markConfirmed,
    head: fileStorage.head,
});
