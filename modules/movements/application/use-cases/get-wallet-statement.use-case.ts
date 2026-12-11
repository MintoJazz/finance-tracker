import type { PageRequest } from "@/types/pagination.types";
import type { SessionPayload } from "@/modules/auth/models/session.schema";
import { failure, success, type Result } from "@/types/result.types";
import type { MovementEntryFilters } from "@/modules/movements/models/movement-entry.schema";
import type { MovementStatement } from "@/modules/movements/models/movement-list-item.schema";
import type { ISpaceAccessProvider } from "@/modules/space/application/interfaces/space-access-provider.interface";
import type { IBalanceLookupProvider } from "../interfaces/balance-lookup-provider.interface";
import type { IWalletStatementQueries } from "../interfaces/wallet-statement-queries.interface";

export interface GetWalletStatementUseCaseDTO {
    session: SessionPayload;
    walletId: number;
    pageRequest: PageRequest;
    filter?: Partial<MovementEntryFilters>;
}

/** Extrato de uma carteira, projetado na perspectiva dela. */
export class GetWalletStatementUseCase {
    constructor(
        private readonly statementQueries: IWalletStatementQueries,
        private readonly spaceAccessProvider: ISpaceAccessProvider,
        private readonly balanceLookupProvider: IBalanceLookupProvider
    ) {}

    async execute({
        session,
        walletId,
        pageRequest,
        filter,
    }: GetWalletStatementUseCaseDTO): Promise<Result<MovementStatement>> {
        try {
            const {
                success: accessSuccess,
                data: accessData,
                error,
            } = await this.spaceAccessProvider.execute(session);

            if (!accessSuccess || !accessData) {
                console.warn(
                    `[GetWalletStatementUseCase] Falha de acesso ao espaço para partyId=${session.partyId}, contextId=${session.contextId}:`,
                    error
                );
                return failure(error ?? "Falha ao validar acesso ao contexto.");
            }

            if (!accessData.canViewBalances) {
                console.warn(
                    `[GetWalletStatementUseCase] Permissão canViewBalances negada para partyId=${session.partyId}, contextId=${session.contextId}`
                );
                return failure(
                    "Sem permissão para visualizar as movimentações deste contexto!"
                );
            }

            const wallet = await this.balanceLookupProvider.findWalletById(
                walletId,
                session.contextId
            );
            if (!wallet) {
                return failure("Carteira não encontrada.");
            }

            const page = await this.statementQueries.list(walletId, pageRequest, filter);
            return success({ page, typeOptions: this.statementQueries.typeOptions() });
        } catch (error) {
            console.error("[GetWalletStatementUseCase] Falha crítica:", error);
            return failure("Ocorreu um erro interno. Tente novamente mais tarde.");
        }
    }
}
