import "server-only";
import {
    attemptRepository,
    authQueries,
    authRepository,
    comparePassword,
    UNKNOWN_ACCOUNT_HASH,
} from "@/domain/auth/infra/instances";
import { spaceQueries } from "@/domain/space/infra/instances";
import { makeLogin } from "./use-cases/login.use-case";

export const login = makeLogin({
    registerAttempts: attemptRepository.registerAttempts,
    clearAttempts: attemptRepository.clear,
    findCredential: authQueries.findByEmail,
    comparePassword,
    unknownAccountHash: UNKNOWN_ACCOUNT_HASH,
    markLogin: authRepository.updateLastLoginAt,
    findDefaultSpace: spaceQueries.findDefaultByParty,
    findActiveSpaces: spaceQueries.findActiveByParty,
});
