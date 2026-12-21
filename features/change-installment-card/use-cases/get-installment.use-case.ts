import { isFullyConsolidated } from "@/domain/installments/core/installment-status";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";

export type GetInstallmentDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    findInstallmentById: (id: number, contextId: number) => Promise<InstallmentSummary | null>;
};

/** `success(null)` quando não existe no contexto ou não aceita a operação (em fatura, não arquivado e com parcela em aberto). */
export function makeGetInstallment({ findSpaceAccess, findInstallmentById }: GetInstallmentDeps) {
    return (session: Session, id: number): Promise<Result<InstallmentSummary | null>> =>
        runWithSpaceAccess(session, { useCase: "GetInstallment", permission: "canViewBalances", deniedMessage: "Sem permissão para visualizar os parcelamentos deste contexto!" }, findSpaceAccess, async () => {
            const installment = await findInstallmentById(id, session.contextId);
            return success(installment && !installment.isArchived && installment.type === "INVOICE" && !isFullyConsolidated(installment) ? installment : null);
        });
}
