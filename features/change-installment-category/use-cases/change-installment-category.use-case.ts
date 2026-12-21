import type { CategoryClassificationValues } from "@/domain/categories/models/category-classification.schema";
import { InstallmentDomainError, InstallmentPolicy } from "@/domain/installments/core/installment-errors";
import type { ChangeInstallmentCategoryRepositoryDTO, ChangeInstallmentCategoryRepositoryResult, InstallmentParcelStatusRecord, InstallmentRecord } from "@/domain/installments/models/installment-records";
import type { ChangeInstallmentCategoryInputValues, ChangeInstallmentCategoryResult } from "../schemas/change-installment-category.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";

export type ChangeInstallmentCategoryTx = {
    findByIdAndContextId: (id: number, contextId: number) => Promise<InstallmentRecord | null>;
    listParcelsStatus: (id: number, contextId: number) => Promise<InstallmentParcelStatusRecord[]>;
    resolveSubcategoryId: (contextId: number, data: CategoryClassificationValues) => Promise<number>;
    changeCategory: (data: ChangeInstallmentCategoryRepositoryDTO) => Promise<ChangeInstallmentCategoryRepositoryResult>;
};

export type ChangeInstallmentCategoryDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    runInTransaction: RunInTransaction<ChangeInstallmentCategoryTx>;
};

export function makeChangeInstallmentCategory({ findSpaceAccess, runInTransaction }: ChangeInstallmentCategoryDeps) {
    return (session: Session, { id, ...data }: ChangeInstallmentCategoryInputValues): Promise<Result<ChangeInstallmentCategoryResult>> =>
        runWithSpaceAccess(session, { useCase: "ChangeInstallmentCategory", permission: "canManageBalances", deniedMessage: "Sem permissão para gerenciar os parcelamentos deste contexto!" }, findSpaceAccess, async () => {
            const { contextId } = session;

            return success(
                await runInTransaction(async (tx) => {
                    const existing = await tx.findByIdAndContextId(id, contextId);
                    if (!existing) throw new InstallmentDomainError("Parcelamento não encontrado.", "INSTALLMENT_NOT_FOUND");
                    InstallmentPolicy.assertNotArchived(existing.isArchived);

                    let accrualEntryIds: number[] | "ALL" = "ALL";
                    if (data.scope === "OPEN_ONLY") {
                        const parcels = await tx.listParcelsStatus(id, contextId);
                        const openIds = parcels.filter((p) => !p.isConsolidated).map((p) => p.accrualEntryId);
                        InstallmentPolicy.assertHasOpenParcels(parcels.length - openIds.length, parcels.length);
                        accrualEntryIds = openIds;
                    }

                    const subcategoryId = await tx.resolveSubcategoryId(contextId, data);
                    const result = await tx.changeCategory({ id, contextId, subcategoryId, accrualEntryIds });
                    return { ...result, scope: data.scope };
                }),
            );
        });
}
