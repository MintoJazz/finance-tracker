import type { AttemptSource } from "@/domain/auth/models/attempt.schema";
import type { AuthCodePurpose, CodeTicket } from "@/domain/auth/models/challenge.schema";
import type { Credential } from "@/domain/auth/models/credential.schema";
import { runSafely } from "@/lib/server/run-safely";
import type { Result } from "@/types/result.types";

export type StartPasswordResetDeps = {
    reserveCodeSend: (source: AttemptSource) => Promise<Result<void>>;
    findCredential: (email: string) => Promise<Credential | null>;
    issueCode: (input: { purpose: AuthCodePurpose; email: string; isDecoy: boolean; payload: null }) => Promise<Result<CodeTicket>>;
};

/** Envia o código de troca de senha. Sem conta com este e-mail, a resposta é a mesma e nada é enviado. */
export function makeStartPasswordReset(deps: StartPasswordResetDeps) {
    return (source: AttemptSource): Promise<Result<CodeTicket>> =>
        runSafely("StartPasswordReset", async () => {
            const reserved = await deps.reserveCodeSend(source);
            if (!reserved.success) return reserved;

            const credential = await deps.findCredential(source.email);
            return deps.issueCode({
                purpose: "PASSWORD_RESET",
                email: source.email,
                isDecoy: credential === null,
                payload: null,
            });
        });
}
