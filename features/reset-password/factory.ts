import "server-only";
import { attemptRepository, authQueries, authRepository, challengeRepository, hashPassword } from "@/domain/auth/infra/instances";
import { spaceQueries } from "@/domain/space/infra/instances";
import { issueAuthCode, reserveCodeSend, verifyAuthCode } from "@/features/auth-code/factory";
import { randomId } from "@/lib/server/random";
import { makeCompletePasswordReset } from "./use-cases/complete-password-reset.use-case";
import { makeStartPasswordReset } from "./use-cases/start-password-reset.use-case";
import { makeVerifyResetCode } from "./use-cases/verify-reset-code.use-case";

export const startPasswordReset = makeStartPasswordReset({
    reserveCodeSend,
    findCredential: authQueries.findByEmail,
    issueCode: issueAuthCode,
});

export const verifyResetCode = makeVerifyResetCode({
    verifyCode: verifyAuthCode,
    generateId: randomId,
    saveChallenge: challengeRepository.save,
});

export const completePasswordReset = makeCompletePasswordReset({
    findChallenge: challengeRepository.findById,
    consume: challengeRepository.consume,
    findCredential: authQueries.findByEmail,
    hashPassword,
    replacePassword: authRepository.replacePassword,
    clearAttempts: attemptRepository.clear,
    findDefaultSpace: spaceQueries.findDefaultByParty,
    findActiveSpaces: spaceQueries.findActiveByParty,
});
