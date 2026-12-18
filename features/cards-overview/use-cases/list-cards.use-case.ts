import type { CardSummary } from "@/domain/cards/models/card.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import type { BaseFilter } from "@/types/filters.types";
import type { Page, PageRequest } from "@/types/pagination.types";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";

export type ListCardsDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    listCardsByContextId: (contextId: number, pageRequest: PageRequest, filter: BaseFilter) => Promise<Page<CardSummary>>;
};

export function makeListCards({ findSpaceAccess, listCardsByContextId }: ListCardsDeps) {
    return (session: Session, { pageRequest, search }: { pageRequest: PageRequest; search?: string }): Promise<Result<Page<CardSummary>>> =>
        runWithSpaceAccess(
            session,
            { useCase: "ListCards", permission: "canViewBalances", deniedMessage: "Sem permissão para visualizar os cartões deste contexto!" },
            findSpaceAccess,
            async () => success(await listCardsByContextId(session.contextId, pageRequest, { search })),
        );
}
