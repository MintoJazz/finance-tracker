import type { SessionPayload } from "@/modules/auth/infra/cryptography/jwt-utils";
import { CategoryDomainError } from "@/modules/categories/application/policies/category.policy";
import { resolveSubcategoryId } from "@/modules/categories/application/services/category-classification.resolver";
import type {
    ChangeInstallmentCategoryValues,
    InstallmentCategoryScope,
} from "@/modules/installments/models/schemas/installment-category.schema";
import type { ISpaceAccessProvider } from "@/modules/space/application/interfaces/space-access-provider.interface";
import { failure, success, type Result } from "@/types/result.types";
import type { IInstallmentUnitOfWork } from "../interfaces/installment-uow.interface";
import {
    InstallmentDomainError,
    InstallmentPolicy,
} from "../policies/installment.policy";

export interface ChangeInstallmentCategoryUseCaseDTO {
    session: SessionPayload;
    id: number;
    data: ChangeInstallmentCategoryValues;
}

export interface ChangeInstallmentCategoryResult {
    id: number;
    subcategoryId: number;
    scope: InstallmentCategoryScope;
    updatedEntriesCount: number;
}

export class ChangeInstallmentCategoryUseCase {
    constructor(
        private readonly unitOfWork: IInstallmentUnitOfWork,
        private readonly getSpaceAccess: ISpaceAccessProvider
    ) {}

    async execute({
        session,
        id,
        data,
    }: ChangeInstallmentCategoryUseCaseDTO): Promise<
        Result<ChangeInstallmentCategoryResult>
    > {
        try {
            const access = await this.getSpaceAccess.execute(session);
            if (!access.success || !access.data) {
                return failure(access.error ?? "Acesso negado ao contexto financeiro");
            }
            if (!access.data.canManageBalances) {
                return failure(
                    "Sem permissão para gerenciar os parcelamentos deste contexto!"
                );
            }

            const contextId = session.contextId;

            const updated = await this.unitOfWork.run(
                async ({ categoryRepo, installmentRepo }) => {
                    const existing = await installmentRepo.findByIdAndContextId(
                        id,
                        contextId
                    );
                    if (!existing) {
                        throw new InstallmentDomainError(
                            "Parcelamento não encontrado.",
                            "INSTALLMENT_NOT_FOUND"
                        );
                    }

                    InstallmentPolicy.assertNotArchived(existing.isArchived);

                    let accrualEntryIds: number[] | "ALL" = "ALL";
                    if (data.scope === "OPEN_ONLY") {
                        const parcels = await installmentRepo.listParcelsStatus(
                            id,
                            contextId
                        );
                        const openIds = parcels
                            .filter((p) => !p.isConsolidated)
                            .map((p) => p.accrualEntryId);
                        InstallmentPolicy.assertHasOpenParcels(
                            parcels.length - openIds.length,
                            parcels.length
                        );
                        accrualEntryIds = openIds;
                    }

                    const subcategoryId = await resolveSubcategoryId(
                        categoryRepo,
                        contextId,
                        data
                    );

                    const result = await installmentRepo.changeCategory({
                        id,
                        contextId,
                        subcategoryId,
                        accrualEntryIds,
                    });

                    return {
                        ...result,
                        scope: data.scope,
                    };
                }
            );

            return success(updated);
        } catch (err) {
            if (
                err instanceof InstallmentDomainError ||
                err instanceof CategoryDomainError
            ) {
                return failure(err.message);
            }
            console.error("[ChangeInstallmentCategoryUseCase] Falha crítica:", err);
            return failure("Ocorreu um erro interno. Tente novamente mais tarde.");
        }
    }
}
