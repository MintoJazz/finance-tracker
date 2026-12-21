import type { SessionPayload } from "@/modules/auth/models/session.schema";
import type { ISpaceAccessProvider } from "@/modules/space/application/interfaces/space-access-provider.interface";
import { failure, success, type Result } from "@/types/result.types";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import type { IInstallmentQueries } from "../interfaces/installment-queries.interface";

export interface GetInstallmentByIdUseCaseDTO {
    session: SessionPayload;
    balanceId: number;
}

export class GetInstallmentByIdUseCase {
    constructor(
        private readonly installmentQueries: IInstallmentQueries,
        private readonly spaceAccessProvider: ISpaceAccessProvider
    ) {}

    async execute({
        session,
        balanceId,
    }: GetInstallmentByIdUseCaseDTO): Promise<Result<InstallmentSummary>> {
        try {
            const {
                success: accessSuccess,
                data: access,
                error,
            } = await this.spaceAccessProvider.execute(session);

            if (!accessSuccess || !access) {
                return failure(error ?? "Acesso negado ao contexto financeiro");
            }

            if (!access.canViewBalances) {
                return failure(
                    "Sem permissão para visualizar os parcelamentos deste contexto!"
                );
            }

            const item = await this.installmentQueries.findInstallmentById(
                balanceId,
                session.contextId
            );

            if (!item) {
                return failure("Parcelamento não encontrado.");
            }

            return success(item);
        } catch (error) {
            console.error("[GetInstallmentByIdUseCase] Falha crítica:", error);
            return failure(
                "Ocorreu um erro interno ao carregar o parcelamento. Tente novamente mais tarde."
            );
        }
    }
}
