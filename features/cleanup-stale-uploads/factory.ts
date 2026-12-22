import "server-only";
import { attachmentRepository, fileStorage } from "@/domain/storage/infra/instances";
import { makeCleanupStaleUploads } from "./use-cases/cleanup-stale-uploads.use-case";

export const cleanupStaleUploads = makeCleanupStaleUploads({
    findStalePending: attachmentRepository.findStalePending,
    deleteObject: fileStorage.delete,
    deleteAttachment: attachmentRepository.delete,
});
