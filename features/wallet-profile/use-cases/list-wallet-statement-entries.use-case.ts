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

export type ListWalletStatementEntriesDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    /** Confirma que a carteira existe no contexto; arquivada também conta (DIR-ARQ-010). */
    findWalletById: (id: number, contextId: number) => Promise<{ id: number } | null>;
    listStatement: (
        walletId: number,
        pageRequest: PageRequest,
        filter?: Partial<MovementEntryFilters>,
    ) => Promise<Page<MovementListItem>>;
    statementTypeOptions: () => MovementTypeOption[];
};

export type ListWalletStatementEntriesQuery = {
    walletId: number;
    pageRequest: PageRequest;
    filter?: Partial<MovementEntryFilters>;
};

/** Extrato de uma carteira, projetado na perspectiva dela. */
export function makeListWalletStatementEntries({
    findSpaceAccess,
    findWalletById,
    listStatement,
    statementTypeOptions,
}: ListWalletStatementEntriesDeps) {
    return (
        session: Session,
        { walletId, pageRequest, filter }: ListWalletStatementEntriesQuery,
    ): Promise<Result<MovementStatement>> =>
        runWithSpaceAccess(
            session,
            {
                useCase: "ListWalletStatementEntries",
                permission: "canViewBalances",
                deniedMessage: "Sem permissão para visualizar as movimentações deste contexto!",
            },
            findSpaceAccess,
            async () => {
                const wallet = await findWalletById(walletId, session.contextId);
                if (!wallet) return failure("Carteira não encontrada.");

                const page = await listStatement(walletId, pageRequest, filter);
                return success({ page, typeOptions: statementTypeOptions() });
            },
        );
}
