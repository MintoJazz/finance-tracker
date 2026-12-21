import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";

export type GetInstallmentDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    findInstallmentById: (id: number, contextId: number) => Promise<InstallmentSummary | null>;
};

/** `success(null)` quando o parcelamento não existe no contexto; `failure` é recusa ou falha. */
export function makeGetInstallment({ findSpaceAccess, findInstallmentById }: GetInstallmentDeps) {
    return (session: Session, id: number): Promise<Result<InstallmentSummary | null>> =>
        runWithSpaceAccess(session, { useCase: "GetInstallment", permission: "canViewBalances", deniedMessage: "Sem permissão para visualizar os parcelamentos deste contexto!" }, findSpaceAccess, async () =>
            success(await findInstallmentById(id, session.contextId)),
        );
}
