import type { SubcategoryOption } from "@/domain/categories/models/category.schema";
import type { EntityOption } from "@/types/entity.types";
import type { InstallmentFormOptions } from "../schemas/form-options.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";

export type GetFormOptionsDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    listActiveCategoryOptions: (contextId: number) => Promise<EntityOption[]>;
    listActiveSubcategoryOptions: (contextId: number) => Promise<SubcategoryOption[]>;
    listCardOptions: (contextId: number) => Promise<EntityOption[]>;
};

export function makeGetFormOptions({ findSpaceAccess, listActiveCategoryOptions, listActiveSubcategoryOptions, listCardOptions }: GetFormOptionsDeps) {
    return (session: Session): Promise<Result<InstallmentFormOptions>> =>
        runWithSpaceAccess(session, { useCase: "GetInstallmentFormOptions", permission: "canViewBalances", deniedMessage: "Sem permissão para visualizar as opções deste contexto!" }, findSpaceAccess, async () => {
            const [categories, subcategories, cards] = await Promise.all([
                listActiveCategoryOptions(session.contextId),
                listActiveSubcategoryOptions(session.contextId),
                listCardOptions(session.contextId),
            ]);
            return success({ categories, subcategories, cards });
        });
}
