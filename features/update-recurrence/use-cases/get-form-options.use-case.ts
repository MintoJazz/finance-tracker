import type { CategoryOptions, SubcategoryOption } from "@/domain/categories/models/category.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { EntityOption } from "@/types/entity.types";

export type GetFormOptionsDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    listActiveCategoryOptions: (contextId: number) => Promise<EntityOption[]>;
    listActiveSubcategoryOptions: (contextId: number) => Promise<SubcategoryOption[]>;
};

export function makeGetFormOptions({ findSpaceAccess, listActiveCategoryOptions, listActiveSubcategoryOptions }: GetFormOptionsDeps) {
    return (session: Session): Promise<Result<CategoryOptions>> =>
        runWithSpaceAccess(session, { useCase: "GetRecurrenceFormOptions", permission: "canViewBalances", deniedMessage: "Sem permissão para visualizar as categorias deste contexto!" }, findSpaceAccess, async () => {
            const [categories, subcategories] = await Promise.all([
                listActiveCategoryOptions(session.contextId),
                listActiveSubcategoryOptions(session.contextId),
            ]);
            return success({ categories, subcategories });
        });
}
