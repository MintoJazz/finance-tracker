import "server-only";
import { partyRepository } from "@/domain/auth/infra/instances";
import { attachmentRepository, fileStorage } from "@/domain/storage/infra/instances";
import { makeCleanupStaleUploads } from "./use-cases/cleanup-stale-uploads.use-case";

export const cleanupStaleUploads = makeCleanupStaleUploads({
    findStalePending: attachmentRepository.findStalePending,
    findConfirmedUntil: attachmentRepository.findConfirmedUntil,
    // Todo lugar que guardar a chave de um anexo precisa entrar aqui, senão o arquivo é apagado (DIR-DB-035).
    findKeysInUse: partyRepository.findAvatarKeysInUse,
    deleteObject: fileStorage.delete,
    deleteAttachment: attachmentRepository.delete,
});
