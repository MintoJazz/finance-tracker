import {
    CODE_EXPIRED,
    CODE_MAX_ATTEMPTS,
    isExpired,
    REQUEST_EXPIRED,
    TOO_MANY_CODE_ATTEMPTS,
    wrongCodeMessage,
} from "@/domain/auth/core/code-policy";
import type { AuthChallenge, AuthCodePurpose, VerifyCodeInput } from "@/domain/auth/models/challenge.schema";
import { runSafely } from "@/lib/server/run-safely";
import { failure, success, type Result } from "@/types/result.types";

export type VerifyAuthCodeDeps = {
    findChallenge: (id: string) => Promise<AuthChallenge | null>;
    registerAttempt: (id: string) => Promise<number | null>;
    hashCode: (challengeId: string, code: string) => string;
    consume: (id: string) => Promise<boolean>;
    now?: () => Date;
};

/**
 * Confere o código e gasta o pedido: o mesmo código não serve duas vezes. A tentativa é contada antes
 * da comparação, para pedidos simultâneos não passarem do limite.
 */
export function makeVerifyAuthCode({ now = () => new Date(), ...deps }: VerifyAuthCodeDeps) {
    return ({ purpose, challengeId, code }: VerifyCodeInput & { purpose: AuthCodePurpose }): Promise<Result<AuthChallenge>> =>
        runSafely("VerifyAuthCode", async () => {
            const challenge = await deps.findChallenge(challengeId);
            if (!challenge || challenge.purpose !== purpose) return failure(REQUEST_EXPIRED);
            if (isExpired(challenge, now())) return failure(CODE_EXPIRED);

            const attempts = await deps.registerAttempt(challengeId);
            if (attempts === null) return failure(REQUEST_EXPIRED);
            if (attempts > CODE_MAX_ATTEMPTS) return failure(TOO_MANY_CODE_ATTEMPTS);

            const matches = deps.hashCode(challengeId, code) === challenge.codeHash;
            if (!matches || challenge.isDecoy) return failure(wrongCodeMessage(attempts));

            return (await deps.consume(challengeId)) ? success(challenge) : failure(REQUEST_EXPIRED);
        });
}
