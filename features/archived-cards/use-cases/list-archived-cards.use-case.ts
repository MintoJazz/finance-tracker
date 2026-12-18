import type { CardSummary } from "@/domain/cards/models/card.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import type { BaseFilter } from "@/types/filters.types";
import type { Page, PageRequest } from "@/types/pagination.types";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";

export type ListArchivedCardsDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    listCardsByContextId: (contextId: number, pageRequest: PageRequest, filter: BaseFilter) => Promise<Page<CardSummary>>;
};

export function makeListArchivedCards({ findSpaceAccess, listCardsByContextId }: ListArchivedCardsDeps) {
    return (session: Session, pageRequest: PageRequest): Promise<Result<Page<CardSummary>>> =>
        runWithSpaceAccess(
            session,
            { useCase: "ListArchivedCards", permission: "canViewBalances", deniedMessage: "Sem permissão para visualizar os cartões deste contexto!" },
            findSpaceAccess,
            async () => success(await listCardsByContextId(session.contextId, pageRequest, { archivedOnly: true })),
        );
}
