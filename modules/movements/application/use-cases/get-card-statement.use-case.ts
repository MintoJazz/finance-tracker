import type { PageRequest } from "@/types/pagination.types";
import type { SessionPayload } from "@/modules/auth/models/session.schema";
import { failure, success, type Result } from "@/types/result.types";
import type { MovementEntryFilters } from "@/modules/movements/models/movement-entry.schema";
import type { MovementStatement } from "@/modules/movements/models/movement-list-item.schema";
import type { ISpaceAccessProvider } from "@/modules/space/application/interfaces/space-access-provider.interface";
import type { IBalanceLookupProvider } from "../interfaces/balance-lookup-provider.interface";
import type { ICardStatementQueries } from "../interfaces/card-statement-queries.interface";

export interface GetCardStatementUseCaseDTO {
    session: SessionPayload;
    cardId: number;
    pageRequest: PageRequest;
    filter?: Partial<MovementEntryFilters>;
}

/** Extrato de um cartão (lançamentos da fatura), projetado na perspectiva dele. */
export class GetCardStatementUseCase {
    constructor(
        private readonly statementQueries: ICardStatementQueries,
        private readonly spaceAccessProvider: ISpaceAccessProvider,
        private readonly balanceLookupProvider: IBalanceLookupProvider
    ) {}

    async execute({
        session,
        cardId,
        pageRequest,
        filter,
    }: GetCardStatementUseCaseDTO): Promise<Result<MovementStatement>> {
        try {
            const {
                success: accessSuccess,
                data: accessData,
                error,
            } = await this.spaceAccessProvider.execute(session);

            if (!accessSuccess || !accessData) {
                console.warn(
                    `[GetCardStatementUseCase] Falha de acesso ao espaço para partyId=${session.partyId}, contextId=${session.contextId}:`,
                    error
                );
                return failure(error ?? "Falha ao validar acesso ao contexto.");
            }

            if (!accessData.canViewBalances) {
                console.warn(
                    `[GetCardStatementUseCase] Permissão canViewBalances negada para partyId=${session.partyId}, contextId=${session.contextId}`
                );
                return failure(
                    "Sem permissão para visualizar as movimentações deste contexto!"
                );
            }

            const card = this.balanceLookupProvider.findCardById
                ? await this.balanceLookupProvider.findCardById(cardId, session.contextId)
                : null;
            if (!card) {
                return failure("Cartão não encontrado.");
            }

            const page = await this.statementQueries.list(cardId, pageRequest, filter);
            return success({ page, typeOptions: this.statementQueries.typeOptions() });
        } catch (error) {
            console.error("[GetCardStatementUseCase] Falha crítica:", error);
            return failure("Ocorreu um erro interno. Tente novamente mais tarde.");
        }
    }
}
