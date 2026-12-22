import "server-only";
import { partyRepository } from "@/domain/auth/infra/instances";
import { attachmentRepository, fileStorage } from "@/domain/storage/infra/instances";
import { makeUpdateAvatar } from "./use-cases/update-avatar.use-case";

export const updateAvatar = makeUpdateAvatar({
    findAttachment: attachmentRepository.findById,
    saveAvatar: partyRepository.updateAvatar,
    createDownloadUrl: fileStorage.createDownloadUrl,
});
