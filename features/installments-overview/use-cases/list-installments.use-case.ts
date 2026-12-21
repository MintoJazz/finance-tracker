import type { InstallmentFilters, InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { Page, PageRequest } from "@/types/pagination.types";

export type ListInstallmentsDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    listInstallments: (contextId: number, pageRequest: PageRequest, filters: InstallmentFilters) => Promise<Page<InstallmentSummary>>;
};

export function makeListInstallments({ findSpaceAccess, listInstallments }: ListInstallmentsDeps) {
    return (
        session: Session,
        { pageRequest, filters }: { pageRequest: PageRequest; filters: InstallmentFilters },
    ): Promise<Result<Page<InstallmentSummary>>> =>
        runWithSpaceAccess(session, { useCase: "ListInstallments", permission: "canViewBalances", deniedMessage: "Sem permissão para visualizar os parcelamentos deste contexto!" }, findSpaceAccess, async () =>
            success(await listInstallments(session.contextId, pageRequest, filters)),
        );
}
