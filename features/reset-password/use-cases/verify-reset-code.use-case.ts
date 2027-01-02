import { codeExpiresAt } from "@/domain/auth/core/code-policy";
import type { AuthChallenge, AuthCodePurpose, VerifyCodeInput } from "@/domain/auth/models/challenge.schema";
import { runSafely } from "@/lib/server/run-safely";
import { success, type Result } from "@/types/result.types";

export type VerifyResetCodeDeps = {
    verifyCode: (input: VerifyCodeInput & { purpose: AuthCodePurpose }) => Promise<Result<AuthChallenge>>;
    generateId: () => string;
    saveChallenge: (challenge: AuthChallenge) => Promise<void>;
    now?: () => Date;
};

/** Troca o código certo por uma permissão de uso único para gravar a senha nova, válida por 10 minutos. */
export function makeVerifyResetCode({ now = () => new Date(), ...deps }: VerifyResetCodeDeps) {
    return (input: VerifyCodeInput): Promise<Result<{ grantId: string }>> =>
        runSafely("VerifyResetCode", async () => {
            const verified = await deps.verifyCode({ ...input, purpose: "PASSWORD_RESET" });
            if (!verified.success) return verified;

            const createdAt = now();
            const grantId = deps.generateId();
            await deps.saveChallenge({
                id: grantId,
                purpose: "PASSWORD_RESET_GRANT",
                email: verified.data.email,
                codeHash: "",
                isDecoy: false,
                payload: null,
                createdAt,
                expiresAt: codeExpiresAt(createdAt),
            });
            return success({ grantId });
        });
}
