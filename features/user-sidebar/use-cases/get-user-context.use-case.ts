import { resolveAvatarSource } from "@/domain/auth/core/avatar-url";
import type { Profile } from "@/domain/auth/models/profile.schema";
import type { UserContextOption } from "@/domain/space/models/user-context-option.schema";
import { runSafely } from "@/lib/server/run-safely";
import { failure, success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";

/** Perfil + espaços do usuário logado + espaço ativo da sessão, para a sidebar do layout privado. */
export type UserContextData = {
    profile: Profile;
    contexts: UserContextOption[];
    activeContextId: number;
};

export type GetUserContextDeps = {
    findProfile: (partyId: number) => Promise<Profile | null>;
    /** Capacidade de `list-user-spaces`, injetada pela factory (`DIR-ARQ-020`). */
    listSpaces: (partyId: number) => Promise<Result<UserContextOption[]>>;
    createDownloadUrl: (key: string, expiresInSec?: number) => Promise<string>;
};

const DOWNLOAD_URL_TTL_SEC = 86400;

export function makeGetUserContext(deps: GetUserContextDeps) {
    async function loadProfile(partyId: number): Promise<Result<Profile>> {
        if (!Number.isInteger(partyId) || partyId <= 0) return failure("Identificador de usuário inválido.");

        const profile = await deps.findProfile(partyId);
        if (!profile) return failure("Perfil de usuário não encontrado.");

        const key = profile.avatarUrl;
        const avatarUrl =
            key && resolveAvatarSource(key) === "key"
                ? await deps.createDownloadUrl(key, DOWNLOAD_URL_TTL_SEC).catch((error) => {
                      console.error("[GetUserContext] Falha ao gerar URL de download do avatar:", error);
                      return null;
                  })
                : key;

        return success({ ...profile, avatarUrl });
    }

    return (session: Session): Promise<Result<UserContextData>> =>
        runSafely("GetUserContext", async () => {
            const [profile, spaces] = await Promise.all([loadProfile(session.partyId), deps.listSpaces(session.partyId)]);
            if (!profile.success) return failure(profile.error);
            if (!spaces.success) return failure(spaces.error);

            return success({ profile: profile.data, contexts: spaces.data, activeContextId: session.contextId });
        });
}
