import { loginAttemptKeys } from "@/domain/auth/core/attempt-rules";
import { isExpired, REQUEST_EXPIRED } from "@/domain/auth/core/code-policy";
import type { AuthChallenge } from "@/domain/auth/models/challenge.schema";
import type { Credential } from "@/domain/auth/models/credential.schema";
import { runSafely } from "@/lib/server/run-safely";
import { failure, success, type Result } from "@/types/result.types";
import type { CompleteResetInput } from "../schemas/reset-password.schema";

export type CompletePasswordResetDeps = {
    findChallenge: (id: string) => Promise<AuthChallenge | null>;
    consume: (id: string) => Promise<boolean>;
    findCredential: (email: string) => Promise<Credential | null>;
    hashPassword: (password: string) => Promise<string>;
    /** Grava a senha e derruba as sessões abertas. */
    replacePassword: (partyId: number, passwordHash: string, at: Date) => Promise<void>;
    clearAttempts: (keys: string[]) => Promise<void>;
    findDefaultSpace: (partyId: number) => Promise<{ contextId: number } | null>;
    findActiveSpaces: (partyId: number) => Promise<Array<{ id: number }>>;
    now?: () => Date;
};

/** `contextId` é `null` quando a senha foi trocada, mas a pessoa não tem espaço ativo para entrar. */
export type CompletePasswordResetData = { partyId: number; contextId: number | null };

/** Grava a senha nova com a permissão dada pelo código; quem abre a sessão neste aparelho é a action. */
export function makeCompletePasswordReset({ now = () => new Date(), ...deps }: CompletePasswordResetDeps) {
    return ({ grantId, password, ip }: CompleteResetInput & { ip: string | null }): Promise<Result<CompletePasswordResetData>> =>
        runSafely("CompletePasswordReset", async () => {
            const at = now();
            const grant = await deps.findChallenge(grantId);
            if (!grant || grant.purpose !== "PASSWORD_RESET_GRANT" || isExpired(grant, at)) return failure(REQUEST_EXPIRED);

            const passwordHash = await deps.hashPassword(password);
            if (!(await deps.consume(grantId))) return failure(REQUEST_EXPIRED);

            const credential = await deps.findCredential(grant.email);
            if (!credential) return failure(REQUEST_EXPIRED);

            const { partyId } = credential;
            await deps.replacePassword(partyId, passwordHash, at);
            await deps.clearAttempts(loginAttemptKeys({ email: grant.email, ip }));

            const defaultSpace = await deps.findDefaultSpace(partyId);
            const contextId = defaultSpace?.contextId ?? (await deps.findActiveSpaces(partyId))[0]?.id ?? null;
            return success({ partyId, contextId });
        });
}
