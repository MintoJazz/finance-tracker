import type { SessionPayload } from "@/modules/auth/models/session.schema";
import type { SubcategoryOption } from "@/domain/categories/models/category.schema";
import type { ISpaceAccessProvider } from "@/modules/space/application/interfaces/space-access-provider.interface";
import type { InstallmentFormOptions } from "@/modules/installments/models/schemas/installment-form-options.schema";
import { failure, success, type Result } from "@/types/result.types";
import type { EntityOption } from "@/types/entity.types";

type CardOptions = { listCardOptions(contextId: number): Promise<EntityOption[]> };

export interface GetInstallmentFormOptionsUseCaseDTO {
    session: SessionPayload;
}

type CategoryOptionsQueries = {
    listActiveCategoryOptions(contextId: number): Promise<EntityOption[]>;
    listActiveSubcategoryOptions(contextId: number): Promise<SubcategoryOption[]>;
};

export class GetInstallmentFormOptionsUseCase {
    constructor(
        private readonly categoryQueries: CategoryOptionsQueries,
        private readonly cardQueries: CardOptions,
        private readonly getSpaceAccess: ISpaceAccessProvider
    ) {}

    async execute({
        session,
    }: GetInstallmentFormOptionsUseCaseDTO): Promise<Result<InstallmentFormOptions>> {
        try {
            const {
                success: accessSuccess,
                data: accessData,
                error,
            } = await this.getSpaceAccess.execute(session);

            if (!accessSuccess || !accessData) {
                return failure(error ?? "Acesso negado ao contexto financeiro");
            }

            if (!accessData.canViewBalances) {
                return failure(
                    "Sem permissão para visualizar as opções deste contexto!"
                );
            }

            const [categories, subcategories, cards] = await Promise.all([
                this.categoryQueries.listActiveCategoryOptions(session.contextId),
                this.categoryQueries.listActiveSubcategoryOptions(session.contextId),
                this.cardQueries.listCardOptions(session.contextId),
            ]);

            return success({ categories, subcategories, cards });
        } catch (err) {
            console.error("[GetInstallmentFormOptionsUseCase] Falha crítica:", err);
            return failure("Ocorreu um erro interno ao carregar as opções do formulário.");
        }
    }
}
