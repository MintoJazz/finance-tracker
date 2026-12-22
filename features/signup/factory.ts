import "server-only";
import {
    authQueries,
    bindAuthRepository,
    bindPartyRepository,
    hashPassword,
    partyQueries,
} from "@/domain/auth/infra/instances";
import { bindSpaceRepository } from "@/domain/space/infra/instances";
import { makeRunInTransaction } from "@/lib/server/run-in-transaction";
import { makeSignup } from "./use-cases/signup.use-case";

export const signup = makeSignup({
    findCredential: authQueries.findByEmail,
    findPartyByDocument: partyQueries.findByDocumentNumber,
    hashPassword,
    runInTransaction: makeRunInTransaction((client) => ({
        createParty: bindPartyRepository(client).create,
        createCredential: bindAuthRepository(client).create,
        createSpace: bindSpaceRepository(client).createWithOwner,
    })),
});
