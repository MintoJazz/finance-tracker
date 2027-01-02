import { InstallmentDomainError, InstallmentPolicy } from "@/domain/installments/core/installment-errors";
import type { InstallmentParcelStatusRecord, InstallmentRecord } from "@/domain/installments/models/installment-records";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";
import type { ArchiveInstallmentInput } from "../schemas/archive-installment.schema";

export type ArchiveInstallmentTx = {
    lockBalance: (contextId: number, balanceId: number) => Promise<void>;
    findByIdAndContextId: (id: number, contextId: number) => Promise<InstallmentRecord | null>;
    listParcelsStatus: (id: number, contextId: number) => Promise<InstallmentParcelStatusRecord[]>;
    archiveAccount: (balanceId: number, contextId: number) => Promise<void>;
};

export type ArchiveInstallmentDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    runInTransaction: RunInTransaction<ArchiveInstallmentTx>;
};

/** Guarda o parcelamento quitado (`DIR-DOM-041`): nenhuma parcela, pagamento ou saldo muda. */
export function makeArchiveInstallment({ findSpaceAccess, runInTransaction }: ArchiveInstallmentDeps) {
    return (session: Session, { id }: ArchiveInstallmentInput): Promise<Result<void>> =>
        runWithSpaceAccess(session, { useCase: "ArchiveInstallment", permission: "canManageBalances", deniedMessage: "Sem permissão para gerenciar os parcelamentos deste contexto!" }, findSpaceAccess, async () => {
            const { contextId } = session;
            await runInTransaction(async (tx) => {
                // Desfazer um pagamento ao mesmo tempo espera a vez e encontra a conta já arquivada.
                await tx.lockBalance(contextId, id);
                const installment = await tx.findByIdAndContextId(id, contextId);
                if (!installment) throw new InstallmentDomainError("Parcelamento não encontrado.", "INSTALLMENT_NOT_FOUND");
                if (installment.isArchived) throw new InstallmentDomainError("Este parcelamento já está arquivado.", "INSTALLMENT_ARCHIVED");

                InstallmentPolicy.assertCanArchive(await tx.listParcelsStatus(id, contextId));
                await tx.archiveAccount(id, contextId);
            });
            return success(undefined);
        });
}
