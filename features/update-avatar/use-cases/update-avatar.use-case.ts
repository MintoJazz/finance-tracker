import type { Attachment } from "@/domain/storage/models/attachment.schema";
import { runSafely } from "@/lib/server/run-safely";
import { failure, success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";

export type UpdateAvatarDeps = {
    findAttachment: (id: string) => Promise<Attachment | null>;
    saveAvatar: (partyId: number, key: string) => Promise<void>;
    createDownloadUrl: (key: string, expiresInSec?: number) => Promise<string>;
};

const DOWNLOAD_URL_TTL_SEC = 86400;

/** Vincula o anexo confirmado do próprio usuário ao perfil e devolve a URL para exibir. */
export function makeUpdateAvatar(deps: UpdateAvatarDeps) {
    return (session: Session, attachmentId: string): Promise<Result<{ avatarUrl: string }>> =>
        runSafely("UpdateAvatar", async () => {
            const attachment = await deps.findAttachment(attachmentId);
            if (!attachment) return failure("Anexo não encontrado");
            if (attachment.ownerPartyId !== session.partyId) return failure("Sem permissão para utilizar este anexo");
            if (attachment.status !== "CONFIRMED") return failure("O upload da foto ainda não foi confirmado");

            await deps.saveAvatar(session.partyId, attachment.key);

            // O avatar já está gravado: se a assinatura falhar, a tela recebe a chave e a próxima leitura assina de novo.
            const avatarUrl = await deps.createDownloadUrl(attachment.key, DOWNLOAD_URL_TTL_SEC).catch(() => attachment.key);

            return success({ avatarUrl });
        });
}
