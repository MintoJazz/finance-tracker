import type { Session as SessionPayload } from "@/types/session.types";
import { Result } from "@/types/result.types";

export interface SpaceAccessPermissions {
    canViewBalances: boolean;
    canManageBalances: boolean;
}

export interface ISpaceAccessProvider {
    execute(session: SessionPayload): Promise<Result<SpaceAccessPermissions>>;
}
