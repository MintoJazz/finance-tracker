import type { UserContextOption } from "@/domain/space/models/user-context-option.schema";
import { runSafely } from "@/lib/server/run-safely";
import { failure, success, type Result } from "@/types/result.types";

export type ListUserSpacesDeps = {
    findActiveByParty: (partyId: number) => Promise<UserContextOption[]>;
};

export function makeListUserSpaces({ findActiveByParty }: ListUserSpacesDeps) {
    return (partyId: number): Promise<Result<UserContextOption[]>> =>
        runSafely("ListUserSpaces", async () => {
            if (!Number.isInteger(partyId) || partyId <= 0) return failure("Identificador de usuário inválido.");

            return success(await findActiveByParty(partyId));
        });
}
