import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";

export type ListArchivedInstallmentsDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    listArchivedInstallments: (contextId: number) => Promise<InstallmentSummary[]>;
};

export function makeListArchivedInstallments({ findSpaceAccess, listArchivedInstallments }: ListArchivedInstallmentsDeps) {
    return (session: Session): Promise<Result<InstallmentSummary[]>> =>
        runWithSpaceAccess(session, { useCase: "ListArchivedInstallments", permission: "canViewBalances", deniedMessage: "Sem permissão para visualizar as parcelamentos deste contexto!" }, findSpaceAccess, async () =>
            success(await listArchivedInstallments(session.contextId)),
        );
}
