import type { MovementEntryFilters } from "@/domain/movements/models/movement-entry.schema";
import type {
    MovementListItem,
    MovementStatement,
    MovementTypeOption,
} from "@/domain/movements/models/movement-list-item.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import type { Page, PageRequest } from "@/types/pagination.types";
import { failure, success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";

export type ListCardStatementEntriesDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    /** Confirma que o cartão existe no contexto; arquivado também conta (DIR-ARQ-010). */
    findCardById: (id: number, contextId: number) => Promise<{ id: number } | null>;
    listStatement: (
        cardId: number,
        pageRequest: PageRequest,
        filter?: Partial<MovementEntryFilters>,
    ) => Promise<Page<MovementListItem>>;
    statementTypeOptions: () => MovementTypeOption[];
};

export type ListCardStatementEntriesQuery = {
    cardId: number;
    pageRequest: PageRequest;
    filter?: Partial<MovementEntryFilters>;
};

/** Extrato de um cartão (lançamentos da fatura), projetado na perspectiva dele. */
export function makeListCardStatementEntries({
    findSpaceAccess,
    findCardById,
    listStatement,
    statementTypeOptions,
}: ListCardStatementEntriesDeps) {
    return (
        session: Session,
        { cardId, pageRequest, filter }: ListCardStatementEntriesQuery,
    ): Promise<Result<MovementStatement>> =>
        runWithSpaceAccess(
            session,
            {
                useCase: "ListCardStatementEntries",
                permission: "canViewBalances",
                deniedMessage: "Sem permissão para visualizar as movimentações deste contexto!",
            },
            findSpaceAccess,
            async () => {
                const card = await findCardById(cardId, session.contextId);
                if (!card) return failure("Cartão não encontrado.");

                const page = await listStatement(cardId, pageRequest, filter);
                return success({ page, typeOptions: statementTypeOptions() });
            },
        );
}
