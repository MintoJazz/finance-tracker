import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { failure, success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RestoreInstallmentInput } from "../schemas/restore-installment.schema";

export type RestoreInstallmentDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    findInstallmentById: (id: number, contextId: number) => Promise<InstallmentSummary | null>;
    restoreAccount: (balanceId: number, contextId: number) => Promise<void>;
};

export function makeRestoreInstallment({ findSpaceAccess, findInstallmentById, restoreAccount }: RestoreInstallmentDeps) {
    return (session: Session, { id }: RestoreInstallmentInput): Promise<Result<void>> =>
        runWithSpaceAccess(session, { useCase: "RestoreInstallment", permission: "canManageBalances", deniedMessage: "Sem permissão para gerenciar os parcelamentos deste contexto!" }, findSpaceAccess, async () => {
            const installment = await findInstallmentById(id, session.contextId);
            if (!installment) return failure("Parcelamento não encontrado.");
            if (!installment.isArchived) return failure("Este parcelamento não está arquivado.");
            // Encerrado sem nenhuma parcela: não há o que trazer de volta (`DIR-DOM-041`).
            if (installment.totalInstallments === 0) return failure("Este parcelamento foi encerrado sem nenhuma parcela e não pode ser desarquivado.");

            await restoreAccount(id, session.contextId);
            return success(undefined);
        });
}
