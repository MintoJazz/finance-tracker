import { InstallmentDomainError, InstallmentPolicy } from "@/domain/installments/core/installment-errors";
import type { InstallmentRecord, UpdateInstallmentNameRepositoryDTO, UpdateInstallmentNameRepositoryResult } from "@/domain/installments/models/installment-records";
import type { UpdateInstallmentNameInputValues, UpdateInstallmentNameResult } from "../schemas/update-installment-name.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";

export type UpdateInstallmentNameTx = {
    findByIdAndContextId: (id: number, contextId: number) => Promise<InstallmentRecord | null>;
    updateName: (data: UpdateInstallmentNameRepositoryDTO) => Promise<UpdateInstallmentNameRepositoryResult>;
};

export type UpdateInstallmentNameDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    runInTransaction: RunInTransaction<UpdateInstallmentNameTx>;
};

export function makeUpdateInstallmentName({ findSpaceAccess, runInTransaction }: UpdateInstallmentNameDeps) {
    return (session: Session, { id, name, syncEntryDescriptions }: UpdateInstallmentNameInputValues): Promise<Result<UpdateInstallmentNameResult>> =>
        runWithSpaceAccess(session, { useCase: "UpdateInstallmentName", permission: "canManageBalances", deniedMessage: "Sem permissão para gerenciar os parcelamentos deste contexto!" }, findSpaceAccess, async () => {
            const { contextId } = session;

            return success(
                await runInTransaction(async (tx) => {
                    const existing = await tx.findByIdAndContextId(id, contextId);
                    if (!existing) throw new InstallmentDomainError("Parcelamento não encontrado.", "INSTALLMENT_NOT_FOUND");
                    InstallmentPolicy.assertNotArchived(existing.isArchived);

                    return tx.updateName({ id, contextId, oldName: existing.name, newName: name, syncEntryDescriptions });
                }),
            );
        });
}
