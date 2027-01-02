import { CODE_RESEND_SECONDS, codeCooldownKeys } from "@/domain/auth/core/attempt-rules";
import { codeExpiresAt } from "@/domain/auth/core/code-policy";
import type { AuthChallenge, AuthCodePurpose, CodeTicket, PendingSignup } from "@/domain/auth/models/challenge.schema";
import { runSafely } from "@/lib/server/run-safely";
import { failure, success, type Result } from "@/types/result.types";
import type { DeliverAuthEmail } from "../deliver-auth-email";

export type IssueAuthCodeDeps = {
    generateId: () => string;
    generateCode: () => string;
    hashCode: (challengeId: string, code: string) => string;
    saveChallenge: (challenge: AuthChallenge) => Promise<void>;
    deliver: DeliverAuthEmail;
    clearAttempts: (keys: string[]) => Promise<void>;
    now?: () => Date;
};

export type IssueAuthCodeInput = {
    purpose: AuthCodePurpose;
    email: string;
    isDecoy: boolean;
    payload: PendingSignup | null;
};

export const EMAIL_NOT_SENT = "Não conseguimos enviar o e-mail. Tente de novo em instantes.";

/** Abre um pedido, envia o código e devolve o bilhete que o navegador usa para confirmar. */
export function makeIssueAuthCode({ now = () => new Date(), ...deps }: IssueAuthCodeDeps) {
    return ({ payload, ...input }: IssueAuthCodeInput): Promise<Result<CodeTicket>> =>
        runSafely("IssueAuthCode", async () => {
            const createdAt = now();
            const id = deps.generateId();
            const code = deps.generateCode();

            await deps.saveChallenge({
                ...input,
                id,
                codeHash: deps.hashCode(id, code),
                // Pedido que nunca vai dar certo não guarda nome nem senha.
                payload: input.isDecoy ? null : payload,
                createdAt,
                expiresAt: codeExpiresAt(createdAt),
            });

            if (!(await deps.deliver(input, code))) {
                await deps.clearAttempts(codeCooldownKeys(input.email));
                return failure(EMAIL_NOT_SENT);
            }
            return success({ challengeId: id, resendInSeconds: CODE_RESEND_SECONDS });
        });
}
