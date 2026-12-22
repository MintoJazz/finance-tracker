import type { SessionPayload } from "@/modules/auth/models/session.schema";
import { Result } from "@/types/result.types";

export interface SpaceAccessPermissions {
    canViewBalances: boolean;
    canManageBalances: boolean;
}

export interface ISpaceAccessProvider {
    execute(session: SessionPayload): Promise<Result<SpaceAccessPermissions>>;
}
