import { CODE_RESEND_SECONDS, codeCooldownKeys } from "@/domain/auth/core/attempt-rules";
import { codeExpiresAt, REQUEST_EXPIRED } from "@/domain/auth/core/code-policy";
import type { AttemptSource } from "@/domain/auth/models/attempt.schema";
import type { AuthChallenge, CodeTicket } from "@/domain/auth/models/challenge.schema";
import { runSafely } from "@/lib/server/run-safely";
import { failure, success, type Result } from "@/types/result.types";
import type { DeliverAuthEmail } from "../deliver-auth-email";
import { EMAIL_NOT_SENT } from "./issue-auth-code.use-case";

export type ResendAuthCodeDeps = {
    findChallenge: (id: string) => Promise<AuthChallenge | null>;
    reserveCodeSend: (source: AttemptSource) => Promise<Result<void>>;
    generateCode: () => string;
    hashCode: (challengeId: string, code: string) => string;
    replaceCode: (id: string, next: { codeHash: string; expiresAt: Date }) => Promise<boolean>;
    deliver: DeliverAuthEmail;
    clearAttempts: (keys: string[]) => Promise<void>;
    now?: () => Date;
};

/** Troca o código de um pedido em aberto, mesmo que o anterior já tenha vencido. O antigo deixa de valer. */
export function makeResendAuthCode({ now = () => new Date(), ...deps }: ResendAuthCodeDeps) {
    return (input: { challengeId: string; ip: string | null }): Promise<Result<CodeTicket>> =>
        runSafely("ResendAuthCode", async () => {
            const challenge = await deps.findChallenge(input.challengeId);
            if (!challenge || challenge.purpose === "PASSWORD_RESET_GRANT") return failure(REQUEST_EXPIRED);

            const reserved = await deps.reserveCodeSend({ email: challenge.email, ip: input.ip });
            if (!reserved.success) return reserved;

            const code = deps.generateCode();
            const replaced = await deps.replaceCode(challenge.id, {
                codeHash: deps.hashCode(challenge.id, code),
                expiresAt: codeExpiresAt(now()),
            });
            if (!replaced) return failure(REQUEST_EXPIRED);

            if (!(await deps.deliver(challenge, code))) {
                await deps.clearAttempts(codeCooldownKeys(challenge.email));
                return failure(EMAIL_NOT_SENT);
            }
            return success({ challengeId: challenge.id, resendInSeconds: CODE_RESEND_SECONDS });
        });
}
