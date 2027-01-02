import "server-only";
import { authQueries, bindAuthRepository, bindPartyRepository, hashPassword } from "@/domain/auth/infra/instances";
import { bindSpaceRepository } from "@/domain/space/infra/instances";
import { issueAuthCode, reserveCodeSend, verifyAuthCode } from "@/features/auth-code/factory";
import { makeRunInTransaction } from "@/lib/server/run-in-transaction";
import { makeCompleteSignup } from "./use-cases/complete-signup.use-case";
import { makeStartSignup } from "./use-cases/start-signup.use-case";

export const startSignup = makeStartSignup({
    reserveCodeSend,
    findCredential: authQueries.findByEmail,
    hashPassword,
    issueCode: issueAuthCode,
});

export const completeSignup = makeCompleteSignup({
    verifyCode: verifyAuthCode,
    runInTransaction: makeRunInTransaction((client) => ({
        createParty: bindPartyRepository(client).create,
        createCredential: bindAuthRepository(client).create,
        createSpace: bindSpaceRepository(client).createWithOwner,
    })),
});
