import type { EntityOption } from "@/types/entity.types";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";

export type GetFormOptionsDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    listCardOptions: (contextId: number) => Promise<EntityOption[]>;
};

export function makeGetFormOptions({ findSpaceAccess, listCardOptions }: GetFormOptionsDeps) {
    return (session: Session): Promise<Result<EntityOption[]>> =>
        runWithSpaceAccess(session, { useCase: "GetInstallmentFormOptions", permission: "canViewBalances", deniedMessage: "Sem permissão para visualizar as opções deste contexto!" }, findSpaceAccess, async () => {
            return success(await listCardOptions(session.contextId));
        });
}
