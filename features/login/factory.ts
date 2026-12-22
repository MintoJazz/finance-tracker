import "server-only";
import { authQueries, authRepository, comparePassword } from "@/domain/auth/infra/instances";
import { spaceQueries } from "@/domain/space/infra/instances";
import { makeLogin } from "./use-cases/login.use-case";

export const login = makeLogin({
    findCredential: authQueries.findByEmail,
    comparePassword,
    markLogin: authRepository.updateLastLoginAt,
    findDefaultSpace: spaceQueries.findDefaultByParty,
    findActiveSpaces: spaceQueries.findActiveByParty,
});
