import "server-only";
import { after } from "next/server";
import { attemptRepository, challengeRepository } from "@/domain/auth/infra/instances";
import { keyedHash } from "@/lib/server/keyed-hash";
import { sendMail } from "@/lib/server/mailer";
import { randomCode, randomId } from "@/lib/server/random";
import { makeDeliverAuthEmail } from "./deliver-auth-email";
import { makeIssueAuthCode } from "./use-cases/issue-auth-code.use-case";
import { makeResendAuthCode } from "./use-cases/resend-auth-code.use-case";
import { makeReserveCodeSend } from "./use-cases/reserve-code-send.use-case";
import { makeVerifyAuthCode } from "./use-cases/verify-auth-code.use-case";

const hashCode = (challengeId: string, code: string) => keyedHash("auth-code", `${challengeId}:${code}`);
const deliver = makeDeliverAuthEmail({ sendMail, runAfterResponse: after });

export const reserveCodeSend = makeReserveCodeSend({
    registerAttempts: attemptRepository.registerAttempts,
    purgeExpired: async (before) => {
        await Promise.all([challengeRepository.deleteExpiredBefore(before), attemptRepository.deleteExpiredBefore(before)]);
    },
});

export const issueAuthCode = makeIssueAuthCode({
    generateId: randomId,
    generateCode: randomCode,
    hashCode,
    saveChallenge: challengeRepository.save,
    deliver,
    clearAttempts: attemptRepository.clear,
});

export const resendAuthCode = makeResendAuthCode({
    findChallenge: challengeRepository.findById,
    reserveCodeSend,
    generateCode: randomCode,
    hashCode,
    replaceCode: challengeRepository.replaceCode,
    deliver,
    clearAttempts: attemptRepository.clear,
});

export const verifyAuthCode = makeVerifyAuthCode({
    findChallenge: challengeRepository.findById,
    registerAttempt: challengeRepository.registerAttempt,
    hashCode,
    consume: challengeRepository.consume,
});
