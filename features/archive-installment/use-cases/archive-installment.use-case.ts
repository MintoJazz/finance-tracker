import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { ArchiveInstallmentInput, ArchiveInstallmentResult } from "../schemas/archive-installment.schema";

export type ArchiveInstallmentDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
};

/** Simulação: confere acesso e não grava. O arquivamento real mexe no razão e é tarefa própria. */
export function makeArchiveInstallment({ findSpaceAccess }: ArchiveInstallmentDeps) {
    return (session: Session, { id }: ArchiveInstallmentInput): Promise<Result<ArchiveInstallmentResult>> =>
        runWithSpaceAccess(session, { useCase: "ArchiveInstallment", permission: "canManageBalances", deniedMessage: "Sem permissão para gerenciar os parcelamentos deste contexto!" }, findSpaceAccess, async () =>
            success({ id, mocked: true as const }),
        );
}
